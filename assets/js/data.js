/* ============================================================================
   BAM! — data.js
   Unica fonte di verità: configurazione, categorie, menu, opzioni del builder.
   Per aggiungere un piatto basta una riga qui: la UI si adegua da sola.
   ========================================================================== */
(function (window) {
  'use strict';

  const BAM = (window.BAM = window.BAM || {});

  /* -------------------------------------------------------------------------
     Configurazione globale
     ---------------------------------------------------------------------- */
  BAM.config = {
    brand: 'BAM!',
    whatsappNumber: '393331234567', // prefisso internazionale, senza "+" né spazi
    basePrice: 9.5,                 // prezzo base del burger custom
    comboPrice: 2.5,                // supplemento Fries & Drink
    locale: 'it-IT',
    currency: 'EUR',
    storageKey: 'bam.cart.v1',
    // orari per giorno (0 = domenica): [apertura, chiusura] in ore decimali
    hours: {
      0: [12, 23], 1: [12, 23], 2: [12, 23], 3: [12, 23], 4: [12, 23],
      5: [12, 24], 6: [12, 24]
    },
    booking: {
      slots: ['19:00', '19:30', '20:00', '20:30', '21:00', '21:30', '22:00'],
      maxParty: 8
    }
  };

  /* -------------------------------------------------------------------------
     Categorie / filtri (l'ordine è quello dei chip)
     ---------------------------------------------------------------------- */
  BAM.categories = [
    { id: 'all',    label: 'Tutti' },
    { id: 'burger', label: 'Smash Burger' },
    { id: 'veggie', label: 'Veggie' },
    { id: 'spicy',  label: 'Piccante' },
    { id: 'sides',  label: 'Loaded Fries & Sides' },
    { id: 'drinks', label: 'Drink & Shake' },
    { id: 'gf',     label: 'Senza glutine' }
  ];

  /* -------------------------------------------------------------------------
     Menu
     tags: burger | veggie | sides | drinks | spicy | gf | best | drop
     ---------------------------------------------------------------------- */
  BAM.menu = [
    // --- Smash burger ---
    {
      id: 'classic-bam', name: 'Classic BAM!',
      category: 'burger', group: 'burger', tags: ['burger', 'best'], price: 9.5,
      desc: 'Smash 180 g, cheddar fuso, cetriolini, BAM! Sauce, potato bun tostato al burro.',
      ingredients: 'manzo cheddar cetriolini cipolla salsa bam'
    },
    {
      id: 'double-trouble', name: 'Double Trouble',
      category: 'burger', group: 'burger', tags: ['burger', 'best'], price: 12.5,
      desc: 'Doppio smash, doppio cheddar, bacon croccante, cipolla crispy, BAM! Sauce.',
      ingredients: 'manzo doppio cheddar bacon cipolla crispy'
    },
    {
      id: 'spicy-dynamite', name: 'Spicy Dynamite',
      category: 'burger', group: 'burger', tags: ['burger', 'spicy'], price: 11,
      desc: 'Smash 180 g, Monterey Jack, jalapeño freschi, chipotle mayo, hot honey.',
      ingredients: 'manzo jack jalapeno piccante chipotle hot honey'
    },
    {
      id: 'truffle-blast', name: 'Truffle Blast',
      category: 'burger', group: 'burger', tags: ['burger'], price: 12.9,
      desc: 'Smash 180 g, cheddar, funghi salteati, crema al tartufo, rucola.',
      ingredients: 'manzo cheddar funghi tartufo rucola'
    },
    {
      id: 'green-smash', name: 'Green Smash',
      category: 'veggie', group: 'veggie', tags: ['veggie', 'burger'], price: 10.5,
      desc: 'Smash di ceci e lenticchie, cheddar vegano, avocado, pomodoro, salsa verde.',
      ingredients: 'ceci lenticchie vegano avocado pomodoro'
    },
    {
      id: 'truffle-bomb', name: 'The Truffle Bomb',
      category: 'burger', group: 'burger', tags: ['burger', 'drop', 'spicy'], price: 13.9,
      desc: 'Drop del mese: doppio smash, cheddar, crema al tartufo, cipolla crispy, bacon.',
      ingredients: 'manzo doppio cheddar tartufo bacon cipolla crispy'
    },

    // --- Fries & sides ---
    {
      id: 'loaded-cheddar', name: 'Loaded Cheddar Fries',
      category: 'sides', group: 'sides', tags: ['sides'], price: 6.5,
      desc: 'Patatine croccanti, cheddar fuso, bacon, cipolla crispy, BAM! Sauce.',
      ingredients: 'patatine cheddar bacon cipolla crispy'
    },
    {
      id: 'loaded-pulled', name: 'Pulled & Hot Fries',
      category: 'sides', group: 'sides', tags: ['sides', 'spicy'], price: 7.5,
      desc: 'Patatine, pulled pork, jalapeño, chipotle mayo, formaggio fuso.',
      ingredients: 'patatine pulled pork jalapeno piccante chipotle'
    },
    {
      id: 'fries-classic', name: 'Skin-on Fries',
      category: 'sides', group: 'sides', tags: ['sides', 'veggie', 'gf'], price: 4,
      desc: 'Patate con la buccia, doppia frittura, sale affumicato.',
      ingredients: 'patate sale affumicato'
    },
    {
      id: 'onion-rings', name: 'Onion Rings (6 pz)',
      category: 'sides', group: 'sides', tags: ['sides', 'veggie'], price: 5,
      desc: 'Anelli di cipolla croccanti, pastella alla birra, salsa BBQ.',
      ingredients: 'cipolla pastella birra bbq'
    },
    {
      id: 'coleslaw', name: 'Smoky Coleslaw',
      category: 'sides', group: 'sides', tags: ['sides', 'veggie', 'gf'], price: 4,
      desc: 'Cavolo cappuccio, carota, maionese affumicata, semi di senape.',
      ingredients: 'cavolo carota maionese senape'
    },

    // --- Drink & shake ---
    {
      id: 'thick-shake', name: 'Thick Shake Vaniglia',
      category: 'drinks', group: 'drinks', tags: ['drinks'], price: 5.5,
      desc: 'Gelato artigianale alla vaniglia, latte intero, panna montata.',
      ingredients: 'gelato vaniglia latte panna'
    },
    {
      id: 'choco-shake', name: 'Choco Bomb Shake',
      category: 'drinks', group: 'drinks', tags: ['drinks'], price: 6,
      desc: 'Cioccolato fondente, gelato, brownie sbriciolato, panna.',
      ingredients: 'cioccolato gelato brownie panna'
    },
    {
      id: 'craft-lemonade', name: 'Craft Lemonade',
      category: 'drinks', group: 'drinks', tags: ['drinks', 'veggie', 'gf'], price: 3.5,
      desc: 'Limoni freschi, zucchero di canna, menta, soda.',
      ingredients: 'limone menta soda'
    },
    {
      id: 'iced-tea', name: 'Peach Iced Tea',
      category: 'drinks', group: 'drinks', tags: ['drinks', 'veggie', 'gf'], price: 3,
      desc: 'Tè nero freddo, pesca, limone, ghiaccio.',
      ingredients: 'te pesca limone'
    },
    {
      id: 'craft-beer', name: 'Birra Artigianale',
      category: 'drinks', group: 'drinks', tags: ['drinks'], price: 5,
      desc: 'Lager del birrificio di quartiere, 33 cl. Sempre ghiacciata.',
      ingredients: 'birra lager'
    },

    // --- Salse extra ---
    {
      id: 'sauce-bam', name: 'BAM! Sauce',
      category: 'sides', group: 'sauces', tags: ['sides', 'gf'], price: 1,
      desc: 'La nostra salsa signature: segreta, cremosa, leggermente piccante.',
      ingredients: 'salsa segreta'
    },
    {
      id: 'sauce-bbq', name: 'Smoky BBQ',
      category: 'sides', group: 'sauces', tags: ['sides', 'gf'], price: 1,
      desc: 'BBQ affumicata fatta in casa.',
      ingredients: 'bbq affumicata'
    },
    {
      id: 'sauce-chipotle', name: 'Chipotle Mayo',
      category: 'sides', group: 'sauces', tags: ['sides', 'spicy', 'gf'], price: 1,
      desc: 'Maionese al peperoncino chipotle.',
      ingredients: 'maionese chipotle piccante'
    },
    {
      id: 'sauce-truffle', name: 'Truffle Cream',
      category: 'sides', group: 'sauces', tags: ['sides', 'gf'], price: 1.2,
      desc: 'Crema al tartufo nero.',
      ingredients: 'tartufo crema'
    }
  ];


  /* -------------------------------------------------------------------------
     Gruppi del menu (ordine di stampa della lista)
     ---------------------------------------------------------------------- */
  BAM.menuGroups = [
    { id: 'burger', label: 'Smash burger' },
    { id: 'veggie', label: 'Veggie' },
    { id: 'sides',  label: 'Fries & sides' },
    { id: 'drinks', label: 'Drink & shake' },
    { id: 'sauces', label: 'Salse' }
  ];

  /* -------------------------------------------------------------------------
     Builder: gruppi e opzioni
     ---------------------------------------------------------------------- */
  BAM.builderGroups = [
    {
      id: 'patty', title: '1 · Strati di carne', hint: 'Scegli la tua potenza', multi: false,
      options: [
        { value: 'single', label: 'Single', note: '1× · 180 g', price: 0 },
        { value: 'double', label: 'Double BAM!', note: '2× · 360 g', price: 3 },
        { value: 'triple', label: 'Triple Monster', note: '3× · 540 g', price: 5.5 }
      ]
    },
    {
      id: 'cheese', title: '2 · Formaggio', hint: 'Scegli il tuo fuso', multi: false,
      options: [
        { value: 'cheddar', label: 'Cheddar fuso', price: 0 },
        { value: 'jack', label: 'Monterey Jack', price: 0.5 },
        { value: 'gorgonzola', label: 'Gorgonzola dolce', price: 1 },
        { value: 'double-cheddar', label: 'Doppio cheddar', price: 1.5 },
        { value: 'none', label: 'Senza', price: 0 }
      ]
    },
    {
      id: 'extras', title: '3 · Extra croccanti', hint: 'Multipli consentiti', multi: true,
      options: [
        { value: 'bacon', label: 'Bacon croccante', price: 1.5 },
        { value: 'onion', label: 'Cipolla caramellata', price: 0.8 },
        { value: 'pickles', label: 'Cetriolini home-made', price: 0.7 },
        { value: 'jalapeno', label: 'Jalapeño freschi', price: 0.9 },
        { value: 'crispy', label: 'Cipolla crispy', price: 1 }
      ]
    },
    {
      id: 'sauce', title: '4 · Salsa signature', hint: 'Scegli la tua vibe', multi: false,
      options: [
        { value: 'bam', label: 'BAM! Sauce', price: 0 },
        { value: 'bbq', label: 'Smoky BBQ', price: 0 },
        { value: 'chipotle', label: 'Chipotle mayo', price: 0 },
        { value: 'truffle', label: 'Truffle cream', price: 1.2 }
      ]
    }
  ];

  /* Nomi brevi usati nel vassoio e nei colori dei layer in anteprima */
  BAM.layerMeta = {
    bun:    { label: 'Potato bun', color: '#D0873A' },
    patty:  { label: 'Manzo smash', color: '#8A5238' },
    cheese: { label: 'Formaggio', color: '#FFB800' },
    extras: { label: 'Extra', color: '#FF3B1F' },
    sauce:  { label: 'Salsa', color: '#FF8A73' }
  };

  /* Nome breve per il titolo del burger custom */
  BAM.shortNames = {
    patty: { single: 'Single', double: 'Double', triple: 'Triple' },
    cheese: {
      cheddar: 'Cheddar', jack: 'Jack', gorgonzola: 'Gorgonzola',
      'double-cheddar': 'Doppio cheddar', none: 'Senza formaggio'
    }
  };

  /* -------------------------------------------------------------------------
     Fascia delle promesse (testo statico, nessun nastro scorrevole)
     ---------------------------------------------------------------------- */
  BAM.claims = [
    'Smashed daily',
    'Zero surgelati',
    'Potato bun al burro',
    'Salse fatte in casa',
    'Ritiro in 12 minuti'
  ];
})(window);
