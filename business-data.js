// Confirmed by the business owner on 12 December 2026.
// Keep unknown figures/rates null; null means "quote required", never free.
window.MythriBusinessData = {
  statistics: {
    happyClients: 450,
    happyClientsSuffix: '+',
    completedEvents: null,
    completedEventsSuffix: '',
    yearsExperience: null,
    yearsExperienceSuffix: ''
  },
  pricing: {
    confirmed: true,
    foodNote: 'Subject to menu selection.',
    giftNote: 'Return-gift allowances are subject to final item selection.',
    exclusions: 'Venue, taxes and services not selected are quoted separately.',
    adjustments: {
      transportation: { maximum: 5000, percentage: 25 },
      miscellaneous: { maximum: 5000, percentage: 25 },
      marginPercent: 7
    },
    rates: {
      decor: {
        flowers: { budget: 12000, premium: 25000, luxury: 50000 },
        cloth: { budget: 4000, premium: 10000, luxury: 20000 },
        balloons: { budget: 10000, premium: 18000, luxury: 25000 },
        mixed: { budget: null, premium: null, luxury: null },
        themed: { budget: null, premium: null, luxury: null }
      },
      chair: { budget: 25, premium: 35, luxury: 45 },
      table: { budget: 600, premium: 1200, luxury: 2000 },
      food: {
        veg: { budget: 350, premium: 350, luxury: 350 },
        nonveg: { budget: 650, premium: 650, luxury: 650 }
      },
      gift: {
        activity: { budget: 150, premium: 450, luxury: 1000 },
        keepsake: { budget: 150, premium: 450, luxury: 1000 },
        sweets: { budget: 150, premium: 450, luxury: 1000 },
        custom: { budget: null, premium: null, luxury: null }
      },
      setup: { budget: null, premium: null, luxury: null }
    }
  }
};
