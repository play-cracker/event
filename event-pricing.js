(function (root, factory) {
  'use strict';

  const api = factory();
  if (typeof module === 'object' && module && module.exports) module.exports = api;
  if (root) root.MythriCosting = api;
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null, function () {
  'use strict';

  const LIMIT = 10000;
  const PERCENT_SCALE = 10000;
  const TIERS = Object.freeze([
    Object.freeze({ id: 'budget', label: 'Budget Friendly' }),
    Object.freeze({ id: 'premium', label: 'Premium' }),
    Object.freeze({ id: 'luxury', label: 'Luxury' }),
  ]);
  const CHOICES = Object.freeze({
    eventType: Object.freeze(['housewarming', 'birthday', 'milestone', 'other']),
    decor: Object.freeze(['none', 'balloons', 'flowers', 'cloth', 'mixed', 'themed']),
    food: Object.freeze(['none', 'veg', 'nonveg']),
    gift: Object.freeze(['none', 'activity', 'keepsake', 'sweets', 'custom']),
    giftBudget: Object.freeze(['tier', '250-500', '500-750', '750-1000', 'above-1000']),
  });
  const GIFT_BUDGETS = Object.freeze({
    '250-500': Object.freeze({ min: 250, max: 500 }),
    '500-750': Object.freeze({ min: 500, max: 750 }),
    '750-1000': Object.freeze({ min: 750, max: 1000 }),
    'above-1000': Object.freeze({ min: 1000, max: null }),
  });
  const LABELS = Object.freeze({
    balloons: 'Balloon decor',
    flowers: 'Flower decor',
    cloth: 'Cloth decor',
    mixed: 'Flowers and balloons',
    themed: 'Themed decor',
    veg: 'Vegetarian catering',
    nonveg: 'Non-vegetarian catering',
    activity: 'Activity gifts',
    keepsake: 'Keepsake gifts',
    sweets: 'Sweet boxes',
    custom: 'Custom gifts',
  });
  const money = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });

  function isRecord(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
  }

  // Only read own data properties. Inherited values and executable accessors
  // cannot supply a field or rate, and user values never become object paths.
  function own(record, key) {
    if (!isRecord(record) || !Object.prototype.hasOwnProperty.call(record, key)) return undefined;
    const property = Object.getOwnPropertyDescriptor(record, key);
    return property && Object.prototype.hasOwnProperty.call(property, 'value') ? property.value : undefined;
  }

  function optionalOwn(record, key, fallback) {
    if (!Object.prototype.hasOwnProperty.call(record, key)) return key in record ? undefined : fallback;
    return own(record, key);
  }

  function decorChoices(value) {
    if (typeof value === 'string') return CHOICES.decor.includes(value) ? [value] : null;
    if (!Array.isArray(value)) return null;
    const length = Object.getOwnPropertyDescriptor(value, 'length')?.value;
    if (!Number.isSafeInteger(length) || length < 1 || length > CHOICES.decor.length) return null;
    const choices = [];
    const seen = new Set();
    for (let index = 0; index < length; index += 1) {
      const property = Object.getOwnPropertyDescriptor(value, String(index));
      if (!property || !Object.prototype.hasOwnProperty.call(property, 'value')) return null;
      const choice = property.value;
      if (typeof choice !== 'string' || !CHOICES.decor.includes(choice) || seen.has(choice)) return null;
      seen.add(choice);
      choices.push(choice);
    }
    if (seen.has('none') && choices.length > 1) return null;
    if (seen.has('mixed') && (seen.has('flowers') || seen.has('balloons'))) return null;
    return choices;
  }

  function validCount(value, minimum) {
    return typeof value === 'number' && Number.isSafeInteger(value) && value >= minimum && value <= LIMIT;
  }

  function paise(value) {
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return null;
    const scaled = value * 100;
    const rounded = Math.round(scaled);
    if (!Number.isSafeInteger(rounded)) return null;
    if (rounded === 0 && value !== 0) return null;
    // Allow ordinary binary representation noise (e.g. 19.99), but never
    // silently round a configured fractional-paise price to a different rate.
    if (Math.abs(scaled - rounded) > Math.max(1, Math.abs(scaled)) * Number.EPSILON * 4) return null;
    return rounded;
  }

  function adjustmentRules(value) {
    if (!isRecord(value)) return null;
    const marginPercent = own(value, 'marginPercent');
    const marginPoints = paise(marginPercent);
    if (marginPoints === null || marginPoints > PERCENT_SCALE) return null;
    const rules = { marginPercent, marginPoints };
    for (const name of ['transportation', 'miscellaneous']) {
      const fee = own(value, name);
      const maximumPaise = paise(own(fee, 'maximum'));
      const percentagePoints = paise(own(fee, 'percentage'));
      if (maximumPaise === null || percentagePoints === null || percentagePoints > PERCENT_SCALE) return null;
      rules[name] = { maximumPaise, percentagePoints };
    }
    return rules;
  }

  function safeAdd(left, right) {
    if (!Number.isSafeInteger(left) || left < 0 || !Number.isSafeInteger(right) || right < 0 || left > Number.MAX_SAFE_INTEGER - right) return null;
    return left + right;
  }

  // Split before multiplying: the large integer part and the bounded remainder
  // stay exact, even when an unsplit percentage product would exceed 2^53 - 1.
  function percentageFraction(amount, points) {
    if (!Number.isSafeInteger(amount) || amount < 0) return null;
    const quotient = Math.floor(amount / PERCENT_SCALE);
    if (points && quotient > Math.floor(Number.MAX_SAFE_INTEGER / points)) return null;
    const remainderProduct = (amount % PERCENT_SCALE) * points;
    const whole = safeAdd(quotient * points, Math.floor(remainderProduct / PERCENT_SCALE));
    return whole === null ? null : { whole, remainder: remainderProduct % PERCENT_SCALE };
  }

  function cappedFee(amount, rule) {
    const fee = percentageFraction(amount, rule.percentagePoints);
    if (!fee) return null;
    return fee.whole >= rule.maximumPaise ? { whole: rule.maximumPaise, remainder: 0 } : fee;
  }

  function adjustedEndpoint(amount, rules, upper) {
    const transportation = cappedFee(amount, rules.transportation);
    const miscellaneous = cappedFee(amount, rules.miscellaneous);
    if (!transportation || !miscellaneous) return null;
    const withTransportation = safeAdd(amount, transportation.whole);
    const withFees = withTransportation === null ? null : safeAdd(withTransportation, miscellaneous.whole);
    const fractionalFees = transportation.remainder + miscellaneous.remainder;
    const whole = withFees === null ? null : safeAdd(withFees, Math.floor(fractionalFees / PERCENT_SCALE));
    if (whole === null) return null;
    const remainder = fractionalFees % PERCENT_SCALE;
    const factor = PERCENT_SCALE + (upper ? rules.marginPoints : -rules.marginPoints);
    const scaled = percentageFraction(whole, factor);
    if (!scaled) return null;
    const denominator = PERCENT_SCALE * PERCENT_SCALE;
    const numerator = scaled.remainder * PERCENT_SCALE + remainder * factor;
    let rounded = safeAdd(scaled.whole, Math.floor(numerator / denominator));
    if (rounded !== null && upper && numerator % denominator) rounded = safeAdd(rounded, 1);
    return rounded === null ? null : { amount: rounded, transportation, miscellaneous };
  }

  function finalEstimate(minimum, maximum, hasPricedService, rules) {
    if (!hasPricedService) {
      return { min: null, max: null, transportation: { min: null, max: null }, miscellaneous: { min: null, max: null }, marginPercent: rules.marginPercent };
    }
    const lower = adjustedEndpoint(minimum, rules, false);
    const upper = maximum === null ? null : adjustedEndpoint(maximum, rules, true);
    if (!lower || (maximum !== null && !upper)) return null;
    const estimate = { min: lower.amount / 100, max: upper ? upper.amount / 100 : null, marginPercent: rules.marginPercent };
    for (const name of ['transportation', 'miscellaneous']) {
      const maxFee = upper ? safeAdd(upper[name].whole, upper[name].remainder ? 1 : 0) : rules[name].percentagePoints ? rules[name].maximumPaise : 0;
      if (maxFee === null) return null;
      estimate[name] = { min: lower[name].whole / 100, max: maxFee / 100 };
    }
    return estimate;
  }

  function invalid(errors) {
    return { valid: false, errors, tiers: [] };
  }

  function formatMoney(value) {
    const amount = paise(value);
    return amount === null ? 'On request' : money.format(amount === 0 ? 0 : amount / 100);
  }

  /**
   * Calculate service-only estimates; there is no package base or inferred rate.
   * Counts and rupee rates must be numbers. Missing/null rates mean "on request".
   * Gift-budget ranges are client allowances, never confirmed vendor prices.
   * A supplied third argument attaches independent capped charges and an
   * outward-rounded final range without changing the service-only fields.
   * Unknown setup is optional, explicitly excluded, and does not hide an
   * otherwise complete services total. Invalid input/config returns no tiers.
   */
  function calculate(input, rates, adjustments) {
    const errors = [];
    if (!isRecord(input)) return invalid([{ field: 'input', message: 'Enter the celebration details.' }]);
    const rules = arguments.length > 2 ? adjustmentRules(adjustments) : undefined;
    if (rules === null) return invalid([{ field: 'adjustments', message: 'The estimate adjustments must include valid own numeric fees and percentages.' }]);

    const values = Object.create(null);
    for (const field of ['eventType', 'food', 'gift']) {
      const value = own(input, field);
      if (typeof value !== 'string' || !CHOICES[field].includes(value)) {
        errors.push({ field, message: `Choose a valid ${field === 'eventType' ? 'celebration type' : field === 'food' ? 'food option' : 'gift option'}.` });
      } else {
        values[field] = value;
      }
    }

    const rawDecor = own(input, 'decor');
    values.decor = decorChoices(rawDecor);
    if (!values.decor) errors.push({ field: 'decor', message: 'Choose valid, distinct decor options. No decoration cannot be combined with another option, and mixed decor already includes flowers and balloons.' });

    for (const [field, minimum, label] of [
      ['guests', 1, 'Guest count'],
      ['chairs', 0, 'Chair count'],
      ['tables', 0, 'Table count'],
      ['giftQuantity', 0, 'Gift quantity'],
    ]) {
      const value = field === 'tables' ? optionalOwn(input, field, 0) : own(input, field);
      if (!validCount(value, minimum)) {
        errors.push({ field, message: `${label} must be a whole number from ${minimum} to ${LIMIT.toLocaleString('en-IN')}.` });
      } else {
        values[field] = value;
      }
    }
    if (values.gift && values.gift !== 'none' && values.giftQuantity === 0) {
      errors.push({ field: 'giftQuantity', message: 'Enter at least one gift, or choose no gifts.' });
    }
    values.giftBudget = 'tier';
    if (values.gift && values.gift !== 'none') {
      const budget = optionalOwn(input, 'giftBudget', 'tier');
      if (typeof budget !== 'string' || !CHOICES.giftBudget.includes(budget)) {
        errors.push({ field: 'giftBudget', message: 'Choose a valid per-gift budget range.' });
      } else {
        values.giftBudget = budget;
      }
    }
    if (errors.length) return invalid(errors);

    if (values.decor[0] === 'none' && values.chairs === 0 && values.tables === 0 && values.food === 'none' && values.gift === 'none') {
      return invalid([{ field: 'services', message: 'Choose at least one service to estimate.' }]);
    }

    const selected = [];
    for (const choice of values.decor) {
      if (choice !== 'none') {
        selected.push({ id: Array.isArray(rawDecor) ? `decor-${choice}` : 'decor', label: LABELS[choice], quantity: 1, unit: 'event', group: 'decor', choice });
      }
    }
    if (values.chairs > 0) {
      selected.push({ id: 'chairs', label: 'Chairs', quantity: values.chairs, unit: 'chair', group: 'chair' });
    }
    if (values.tables > 0) {
      selected.push({ id: 'tables', label: 'Tables', quantity: values.tables, unit: 'table', group: 'table' });
    }
    if (values.food !== 'none') {
      selected.push({ id: 'food', label: LABELS[values.food], quantity: values.guests, unit: 'guest', group: 'food', choice: values.food });
    }
    if (values.gift !== 'none') {
      selected.push({ id: 'gift', label: LABELS[values.gift], quantity: values.giftQuantity, unit: 'gift', group: 'gift', choice: values.gift });
    }

    function readRate(service, tier) {
      const group = own(rates, service.group);
      const rateSet = service.choice ? own(group, service.choice) : group;
      return own(rateSet, tier);
    }

    const tiers = TIERS.map((tier) => {
      const items = [];
      const excludedCharges = [];
      let knownPaise = 0;
      let needsQuote = false;
      let hasBudgetRange = false;
      let budgetMinPaise = 0;
      let budgetMaxPaise = 0;

      function addItem(service, rawRate, optional) {
        if (rawRate === null || rawRate === undefined) {
          if (optional) {
            excludedCharges.push(service.label);
            return;
          }
          needsQuote = true;
          items.push({ id: service.id, label: service.label, quantity: service.quantity, unit: service.unit, unitRate: null, amount: null });
          return;
        }

        const ratePaise = paise(rawRate);
        const field = `rates.${service.group}${service.choice ? `.${service.choice}` : ''}.${tier.id}`;
        if (ratePaise === null) {
          errors.push({ field, message: 'The configured rate must be a safe nonnegative amount with at most two decimal places.' });
          return;
        }
        const amountPaise = ratePaise * service.quantity;
        if (!Number.isSafeInteger(amountPaise) || !Number.isSafeInteger(knownPaise + amountPaise)) {
          errors.push({ field, message: 'The configured rate and quantity exceed the supported calculation range.' });
          return;
        }
        knownPaise += amountPaise;
        items.push({ id: service.id, label: service.label, quantity: service.quantity, unit: service.unit, unitRate: ratePaise / 100, amount: amountPaise / 100 });
      }

      for (const service of selected) {
        if (service.id === 'gift' && values.giftBudget !== 'tier') {
          const budget = GIFT_BUDGETS[values.giftBudget];
          budgetMinPaise = paise(budget.min) * service.quantity;
          budgetMaxPaise = budget.max === null ? null : paise(budget.max) * service.quantity;
          hasBudgetRange = true;
          items.push({
            id: service.id,
            label: `${service.label} budget allowance`,
            quantity: service.quantity,
            unit: service.unit,
            unitRate: null,
            amount: null,
            isBudgetRange: true,
            unitRateMin: budget.min,
            unitRateMax: budget.max,
            amountMin: budgetMinPaise / 100,
            amountMax: budgetMaxPaise === null ? null : budgetMaxPaise / 100,
          });
        } else {
          addItem(service, readRate(service, tier.id), false);
        }
      }
      addItem({ id: 'setup', label: 'Setup and coordination', quantity: 1, unit: 'event', group: 'setup' }, own(own(rates, 'setup'), tier.id), true);

      const rangeMinPaise = knownPaise + budgetMinPaise;
      const rangeMaxPaise = budgetMaxPaise === null ? null : knownPaise + budgetMaxPaise;
      if (hasBudgetRange && (!Number.isSafeInteger(rangeMinPaise) || (rangeMaxPaise !== null && !Number.isSafeInteger(rangeMaxPaise)))) {
        errors.push({ field: 'giftBudget', message: 'The configured rates and gift budget exceed the supported calculation range.' });
      }
      const result = {
        id: tier.id,
        label: tier.label,
        items,
        knownTotal: knownPaise / 100,
        total: needsQuote || hasBudgetRange ? null : knownPaise / 100,
        needsQuote,
        hasBudgetRange,
        rangeMin: hasBudgetRange ? rangeMinPaise / 100 : null,
        rangeMax: hasBudgetRange && rangeMaxPaise !== null ? rangeMaxPaise / 100 : null,
        excludedCharges,
      };
      if (rules) {
        const minimum = hasBudgetRange ? rangeMinPaise : knownPaise;
        const maximum = hasBudgetRange ? rangeMaxPaise : knownPaise;
        const hasPricedService = hasBudgetRange || knownPaise > 0 || items.some((item) => item.id !== 'setup' && item.amount !== null);
        const estimate = finalEstimate(minimum, maximum, hasPricedService, rules);
        if (estimate) {
          result.finalEstimate = estimate;
        } else {
          errors.push({ field: 'adjustments', message: 'The configured fees and margin exceed the supported calculation range.' });
        }
      }
      return result;
    });

    return errors.length ? invalid(errors) : { valid: true, errors: [], tiers };
  }

  return Object.freeze({ calculate, formatMoney });
});
