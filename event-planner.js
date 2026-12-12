(() => {
  'use strict';

  const data = window.MythriBusinessData;
  const costing = window.MythriCosting;
  const stats = document.getElementById('business-statistics');
  const countFormat = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 1 });

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  if (stats && data?.statistics) {
    const figures = data.statistics;
    const definitions = [
      ['happyClients', 'Happy clients', 'And so many moments to remember.'],
      ['completedEvents', 'Celebrations completed', 'Thoughtfully planned, from start to finish.'],
      ['yearsExperience', 'Years of experience', 'Bringing people and details together.']
    ];
    const cards = [];
    definitions.forEach(([key, label, description]) => {
      const value = figures[key];
      if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return;
      if (key !== 'yearsExperience' && !Number.isSafeInteger(value)) return;
      const suffix = figures[`${key}Suffix`] === '+' ? '+' : '';
      const card = element('article', 'business-stat');
      const flower = element('span', 'stat-flower', '✳');
      flower.setAttribute('aria-hidden', 'true');
      card.append(flower, element('strong', 'business-stat-value', `${countFormat.format(value)}${suffix}`), element('h3', '', label), element('p', '', description));
      cards.push(card);
    });
    if (cards.length) stats.replaceChildren(...cards);
  }

  const form = document.getElementById('event-estimator');
  if (!form || !data?.pricing?.adjustments || !costing) return;

  const pricing = data.pricing;
  const results = document.getElementById('estimate-results');
  const grid = document.getElementById('estimate-grid');
  const status = document.getElementById('planner-status');
  const gift = form.elements.namedItem('gift');
  const giftQuantity = form.elements.namedItem('giftQuantity');
  const giftDetails = form.elements.namedItem('giftDetails');
  const giftBudget = form.elements.namedItem('giftBudget');
  const decorChoices = Array.from(form.querySelectorAll('input[name="decor"]'));
  const eventLabels = { housewarming: 'Housewarming / Gruha Pravesh', birthday: 'Kids’ birthday', milestone: 'Milestone birthday', other: 'Another celebration' };
  const decorLabels = { none: 'No decoration', flowers: 'Flower decoration', cloth: 'Cloth decoration', balloons: 'Balloon decoration', mixed: 'Flowers and balloons', themed: 'Custom theme / stage' };
  const foodLabels = { none: 'No catering', veg: 'Vegetarian', nonveg: 'Non-vegetarian' };
  const giftLabels = { none: 'No return gifts', activity: 'Kids’ activity sets', keepsake: 'Traditional keepsakes', sweets: 'Sweets / gift hampers', custom: 'Custom return gifts' };
  const giftBudgetLabels = { tier: 'Package allowance', '250-500': '₹250–₹500 per gift', '500-750': '₹500–₹750 per gift', '750-1000': '₹750–₹1,000 per gift', 'above-1000': 'Above ₹1,000 per gift' };

  function clearResults() {
    results.hidden = true;
    status.textContent = '';
  }

  function updateDecorSelection(changed) {
    const none = decorChoices.find((choice) => choice.value === 'none');
    if (changed?.checked && changed === none) {
      decorChoices.forEach((choice) => { if (choice !== none) choice.checked = false; });
    } else if (decorChoices.some((choice) => choice !== none && choice.checked)) {
      none.checked = false;
    }
    decorChoices.forEach((choice) => choice.closest('label').classList.toggle('is-selected', choice.checked));
    decorChoices[0].setCustomValidity(decorChoices.some((choice) => choice.checked) ? '' : 'Choose a decoration style, or select no decoration needed.');
  }

  function validateGiftIdea() {
    const words = giftDetails.value.trim().slice(0, 160).split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word));
    giftDetails.setCustomValidity(gift.value === 'custom' && words.length < 2 ? 'Please enter at least 2 words, for example “personalised art kits”.' : '');
  }

  function updateGiftFields() {
    const wanted = gift.value !== '' && gift.value !== 'none';
    const custom = gift.value === 'custom';
    document.getElementById('gift-quantity-field').hidden = !wanted;
    giftQuantity.disabled = !wanted;
    giftQuantity.required = wanted;
    document.getElementById('gift-budget-field').hidden = !wanted;
    giftBudget.disabled = !wanted;
    giftBudget.required = wanted;
    document.getElementById('gift-details-field').hidden = !custom;
    giftDetails.disabled = !custom;
    giftDetails.required = custom;
    if (!wanted) {
      giftQuantity.value = '';
      giftBudget.value = 'tier';
    }
    if (!custom) {
      giftDetails.value = '';
    }
    validateGiftIdea();
  }

  function numberField(name) {
    const raw = form.elements.namedItem(name).value.trim();
    return raw === '' ? NaN : Number(raw);
  }

  function readSelection() {
    return {
      eventType: form.elements.namedItem('eventType').value,
      guests: numberField('guests'),
      decor: decorChoices.filter((choice) => choice.checked).map((choice) => choice.value),
      chairs: numberField('chairs'),
      tables: numberField('tables'),
      food: form.elements.namedItem('food').value,
      gift: gift.value,
      giftQuantity: gift.value === 'none' ? 0 : numberField('giftQuantity'),
      giftBudget: giftBudget.disabled ? 'tier' : giftBudget.value
    };
  }

  function formatRange(minimum, maximum) {
    return maximum === null ? `${costing.formatMoney(minimum)}+` : `${costing.formatMoney(minimum)}–${costing.formatMoney(maximum)}`;
  }

  function tierPrice(tier) {
    const estimate = tier.finalEstimate;
    return Number.isFinite(estimate?.min) ? formatRange(estimate.min, estimate.max) : 'Quote required';
  }

  function priceLabel(tier) {
    if (!Number.isFinite(tier.finalEstimate?.min)) return 'Personal quote required';
    if (tier.needsQuote) return 'Estimated subtotal range · quoted services extra';
    return tier.finalEstimate.max === null ? 'Starting budget · no upper limit selected' : 'Approximate total range';
  }

  function draftMessage(selection, tier) {
    const lines = [
      'Hello Mythri Events! I used your event budget calculator.',
      '',
      `Occasion: ${eventLabels[selection.eventType]}`,
      `Guests: ${selection.guests}`,
      `Decoration: ${selection.decor.map((choice) => decorLabels[choice]).join(', ')}`,
      `Chairs: ${selection.chairs}`,
      `Tables: ${selection.tables}`,
      `Food: ${foodLabels[selection.food]}`,
      `Return gifts: ${giftLabels[selection.gift]}`
    ];
    if (selection.gift !== 'none') lines.push(`Gift quantity: ${selection.giftQuantity}`, `Gift budget: ${giftBudgetLabels[selection.giftBudget]}`);
    if (selection.gift === 'custom') lines.push(`Gift idea: ${giftDetails.value.trim().slice(0, 160)}`);
    lines.push('', `Preferred option: ${tier.label}`);
    if (Number.isFinite(tier.finalEstimate?.min)) {
      lines.push(`${priceLabel(tier)}: ${tierPrice(tier)}`);
      lines.push('Transportation and miscellaneous charges are included in the estimate.');
    } else {
      lines.push('Please provide a personal quote, including transportation and miscellaneous charges.');
    }
    const pending = tier.items.filter((item) => item.amount === null && !item.isBudgetRange).map((item) => item.label);
    if (pending.length) lines.push(`Please quote separately: ${pending.join(', ')}`);
    const extraScope = tier.excludedCharges.map((label) => label === 'Setup and coordination' ? 'additional setup and coordination, if required' : label);
    if (tier.needsQuote) lines.push('Quoted services may increase the range and the associated charges.');
    lines.push(`Not priced here: ${[...extraScope, 'venue', 'taxes'].join('; ')}.`);
    if (selection.food !== 'none') lines.push(pricing.foodNote);
    if (selection.gift !== 'none') lines.push(pricing.giftNote);
    if (tier.hasBudgetRange) lines.push('The gift range is a budget allowance, not a confirmed item price.');
    lines.push('I understand the final quote depends on the menu, date, location and confirmed scope.');
    return lines.join('\n');
  }

  function renderTier(selection, tier) {
    const card = element('article', `estimate-card estimate-card-${tier.id}`);
    card.id = `estimate-${tier.id}`;
    card.tabIndex = -1;
    const subtitles = { budget: 'Thoughtful essentials', premium: 'A little more detail', luxury: 'A statement celebration' };
    card.append(element('p', 'estimate-tier-note', subtitles[tier.id]), element('h4', '', tier.label));
    const estimate = tier.finalEstimate;
    const hasEstimate = Number.isFinite(estimate?.min);
    const bounded = hasEstimate && estimate.max !== null;
    const price = element('p', bounded ? 'estimate-price estimate-price-range' : 'estimate-price');
    if (bounded) {
      price.append(element('span', '', costing.formatMoney(estimate.min)), document.createTextNode(' – '), element('span', '', costing.formatMoney(estimate.max)));
    } else {
      price.textContent = tierPrice(tier);
    }
    card.append(price, element('p', 'estimate-price-label', priceLabel(tier)));
    card.append(element('p', 'estimate-menu-note', hasEstimate ? 'Transportation and miscellaneous charges are included in the amounts shown.' : 'Transportation and miscellaneous charges will be calculated with your quote.'));
    const breakdown = element('dl', 'estimate-breakdown');
    const units = { event: 'event', chair: 'chair', table: 'table', guest: 'plate', gift: 'gift' };
    tier.items.forEach((item) => {
      const needsQuote = item.amount === null && !item.isBudgetRange;
      const row = element('div', needsQuote ? 'estimate-line estimate-line-unpriced' : 'estimate-line');
      const term = element('dt', '', item.id === 'gift' ? giftLabels[selection.gift] : item.label);
      const unit = units[item.unit];
      const quantity = item.unit === 'event' ? 'Selected' : `${countFormat.format(item.quantity)} ${unit}${item.quantity === 1 ? '' : 's'}`;
      const detail = element('dd', '', quantity);
      if (needsQuote) detail.append(element('small', '', 'On request'));
      row.append(term, detail);
      breakdown.append(row);
    });
    card.append(breakdown);
    if (tier.needsQuote) card.append(element('p', 'estimate-pending', hasEstimate ? 'This is an incomplete estimate. Items marked “On request” may increase the range and the associated charges.' : 'Items marked “On request” need a personal quote. Charges will be calculated after the scope is confirmed.'));
    if (tier.hasBudgetRange) card.append(element('p', 'estimate-menu-note', tier.rangeMax === null ? 'Your gift budget has no upper limit. The amount shown is a starting budget, with final gift pricing confirmed separately.' : 'Your selected gift range is a budget allowance, not a confirmed item price.'));
    if (selection.food !== 'none') card.append(element('p', 'estimate-menu-note', pricing.foodNote));
    if (selection.gift !== 'none') card.append(element('p', 'estimate-menu-note', pricing.giftNote));
    const unpriced = tier.excludedCharges.map((label) => label === 'Setup and coordination' ? 'additional setup/coordination' : label);
    card.append(element('p', 'estimate-exclusions', `Not included: ${[...unpriced, 'venue', 'taxes'].join(', ')}. Any extra requirements are quoted separately.`));
    const discuss = element('a', 'button estimate-enquire', 'Discuss this option');
    discuss.href = `https://wa.me/919036544997?text=${encodeURIComponent(draftMessage(selection, tier))}`;
    discuss.target = '_blank';
    discuss.rel = 'noopener noreferrer';
    const arrow = element('span', '', '↗');
    arrow.setAttribute('aria-hidden', 'true');
    discuss.append(arrow);
    card.append(discuss);
    return card;
  }

  function renderQuickComparison(tiers) {
    const quick = document.getElementById('estimate-quick-compare');
    const hint = element('p', 'estimate-quick-hint', 'Tap an option to view your selected services.');
    const links = tiers.map((tier) => {
      const value = tierPrice(tier);
      const link = element('a', `estimate-quick-link estimate-quick-${tier.id}`);
      link.href = `#estimate-${tier.id}`;
      link.setAttribute('aria-label', `${tier.label}: ${value}. ${priceLabel(tier)}. View selected services.`);
      const estimate = tier.finalEstimate;
      const hasEstimate = Number.isFinite(estimate?.min);
      const bounded = hasEstimate && estimate.max !== null;
      const price = element('strong', bounded ? 'estimate-quick-price estimate-quick-price-range' : 'estimate-quick-price');
      if (bounded) {
        price.append(element('span', '', costing.formatMoney(estimate.min)), element('span', '', `– ${costing.formatMoney(estimate.max)}`));
      } else {
        price.textContent = value;
      }
      const label = !hasEstimate ? 'Quote' : tier.needsQuote ? 'Subtotal range' : estimate.max === null ? 'Starting budget' : 'Estimate range';
      link.append(element('span', 'estimate-quick-tier', tier.id === 'budget' ? 'Budget' : tier.label), price, element('small', '', label));
      return link;
    });
    quick.replaceChildren(hint, ...links);
  }

  form.addEventListener('input', clearResults);
  form.addEventListener('change', clearResults);
  form.addEventListener('invalid', clearResults, true);
  gift.addEventListener('change', updateGiftFields);
  giftDetails.addEventListener('input', validateGiftIdea);
  giftDetails.addEventListener('change', validateGiftIdea);
  decorChoices.forEach((choice) => choice.addEventListener('change', () => updateDecorSelection(choice)));

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    clearResults();
    validateGiftIdea();
    if (!form.reportValidity()) return;
    const selection = readSelection();
    const estimate = costing.calculate(selection, pricing.rates, pricing.adjustments);
    if (!estimate.valid) {
      status.textContent = estimate.errors.map((error) => error.message).join(' ');
      const first = form.elements.namedItem(estimate.errors[0]?.field);
      if (first?.focus) first.focus();
      else if (estimate.errors[0]?.field === 'decor') decorChoices[0].focus();
      return;
    }
    if (!pricing.confirmed) {
      status.textContent = 'Please contact Mythri Events for a personal estimate for these services.';
      return;
    }
    document.getElementById('estimate-selection-summary').textContent = `${eventLabels[selection.eventType]} · ${selection.guests} guests · ${selection.chairs} chairs · ${selection.tables} tables`;
    grid.replaceChildren(...estimate.tiers.map((tier) => renderTier(selection, tier)));
    renderQuickComparison(estimate.tiers);
    const setupExcluded = estimate.tiers.some((tier) => tier.excludedCharges.length > 0);
    document.getElementById('estimate-disclaimer').textContent = `${selection.food !== 'none' ? `${pricing.foodNote} ` : ''}${pricing.exclusions}${setupExcluded ? ' Any additional setup and coordination requirements are confirmed in the final quote.' : ''} These calculator estimates are separate from our full-service packages above and are not a booking confirmation.`;
    results.hidden = false;
    status.textContent = 'Your three estimate options are ready below.';
    document.getElementById('estimate-results-title').focus({ preventScroll: true });
    results.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  });

  updateDecorSelection();
  updateGiftFields();
  form.hidden = false;
  document.getElementById('planner-fallback').hidden = true;
})();
