/* ==========================================================================
   js/data.js — Dados iniciais, cartões, persistência (localStorage + IndexedDB) e Backup JSON
   ========================================================================== */

const STORAGE_KEY = 'conselheiro_micael_adria_v2';
const LEGACY_STORAGE_KEY = 'conselheiro_micael_adria_v1';
const IDB_NAME = 'conselheiro_casal_db';
const IDB_STORE = 'state_store';
const IDB_KEY = 'main_state';
const VALID_TABS = ['saldo', 'despesas', 'mes', 'meta', 'compras', 'negociacoes', 'notificacoes'];

const BANK_CARD_THEMES = [
  {
    id: 'nubank',
    label: 'Nubank',
    mark: 'nu',
    markClass: 'lowercase tracking-tighter text-2xl font-black leading-none',
    tier: 'gold',
    network: 'mastercard',
    hasChip: false,
    hasContactless: false,
    dotColor: '#820AD1',
    gradient: 'linear-gradient(135deg, #8A05BE 0%, #820AD1 55%, #6606A8 100%)',
    isLight: false,
    keywords: ['nubank', 'nu bank', 'roxinho', 'ultravioleta', 'nu ']
  },
  {
    id: 'sicredi',
    label: 'Sicredi',
    mark: 'Sicredi',
    markClass: 'tracking-tight text-lg font-extrabold leading-none',
    tier: 'internacional',
    network: 'mastercard',
    hasChip: true,
    hasContactless: true,
    dotColor: '#3AA829',
    gradient: 'linear-gradient(135deg, #52c43a 0%, #3aa829 55%, #23881a 100%)',
    isLight: false,
    keywords: ['sicredi']
  },
  {
    id: 'neon',
    label: 'Neon',
    mark: 'neon',
    markClass: 'lowercase tracking-tight text-xl font-black leading-none',
    tier: '',
    network: 'visa',
    hasChip: true,
    hasContactless: true,
    dotColor: '#00B8EE',
    gradient: 'linear-gradient(125deg, #009dff 0%, #00c4ea 58%, #00e2d6 100%)',
    isLight: false,
    keywords: ['neon']
  },
  {
    id: 'mercadopago',
    label: 'Mercado Pago',
    mark: 'mercado pago',
    markClass: 'lowercase tracking-tight text-base font-extrabold leading-none',
    tier: '',
    network: 'visa',
    hasChip: true,
    hasContactless: true,
    dotColor: '#1E232B',
    gradient: 'linear-gradient(145deg, #313744 0%, #1d2129 52%, #111318 100%)',
    isLight: false,
    keywords: ['mercado pago', 'mercadopago', 'mercado livre', 'mp']
  },
  {
    id: 'inter',
    label: 'Inter',
    mark: 'inter',
    markClass: 'lowercase tracking-tight text-xl font-black leading-none',
    tier: 'gold',
    network: 'mastercard',
    hasChip: true,
    hasContactless: true,
    dotColor: '#FF7A00',
    gradient: 'linear-gradient(135deg, #ff9429 0%, #ff7a00 55%, #c95100 100%)',
    isLight: false,
    keywords: ['inter', 'banco inter']
  },
  {
    id: 'itau',
    label: 'Itaú',
    mark: 'itaú',
    markClass: 'lowercase tracking-tight text-xl font-black leading-none',
    tier: 'click',
    network: 'mastercard',
    hasChip: true,
    hasContactless: true,
    dotColor: '#EC7000',
    gradient: 'linear-gradient(135deg, #ff7b00 0%, #ec7000 52%, #003399 135%)',
    isLight: false,
    keywords: ['itau', 'itaú', 'personnalite', 'personnalité', 'uniclass', 'iti']
  },
  {
    id: 'bradesco',
    label: 'Bradesco',
    mark: 'bradesco',
    markClass: 'lowercase tracking-tight text-lg font-extrabold leading-none',
    tier: 'crédito',
    network: 'visa',
    hasChip: true,
    hasContactless: true,
    dotColor: '#CC092F',
    gradient: 'linear-gradient(135deg, #e61c42 0%, #cc092f 55%, #7f041d 100%)',
    isLight: false,
    keywords: ['bradesco', 'elo nanquim', 'bradescard']
  },
  {
    id: 'santander',
    label: 'Santander',
    mark: 'Santander',
    markClass: 'tracking-tight text-lg font-extrabold leading-none',
    tier: 'sx',
    network: 'visa',
    hasChip: true,
    hasContactless: true,
    dotColor: '#EC0000',
    gradient: 'linear-gradient(135deg, #ff2424 0%, #ec0000 55%, #940000 100%)',
    isLight: false,
    keywords: ['santander', 'way', 'free']
  },
  {
    id: 'bb',
    label: 'Banco do Brasil',
    mark: 'BB',
    markClass: 'tracking-tight text-xl font-black leading-none text-[#F8D117]',
    tier: 'ourocard',
    network: 'visa',
    hasChip: true,
    hasContactless: true,
    dotColor: '#003882',
    gradient: 'linear-gradient(135deg, #0046a3 0%, #003882 58%, #001f4d 100%)',
    isLight: false,
    keywords: ['banco do brasil', 'ourocard', 'bb']
  },
  {
    id: 'caixa',
    label: 'Caixa',
    mark: 'CAIXA',
    markClass: 'tracking-wide text-lg font-black leading-none',
    tier: 'crédito',
    network: 'visa',
    hasChip: true,
    hasContactless: true,
    dotColor: '#005CA9',
    gradient: 'linear-gradient(135deg, #0077cc 0%, #005ca9 58%, #003466 100%)',
    isLight: false,
    keywords: ['caixa', 'cef']
  },
  {
    id: 'c6',
    label: 'C6 Bank',
    mark: 'C6 BANK',
    markClass: 'tracking-widest text-sm font-extrabold leading-none',
    tier: 'carbon',
    network: 'mastercard',
    hasChip: true,
    hasContactless: true,
    dotColor: '#18181B',
    gradient: 'linear-gradient(135deg, #27272a 0%, #141417 58%, #09090b 100%)',
    isLight: false,
    keywords: ['c6', 'c6 bank', 'carbon']
  },
  {
    id: 'picpay',
    label: 'PicPay',
    mark: 'PicPay',
    markClass: 'tracking-tight text-lg font-extrabold leading-none',
    tier: 'card',
    network: 'mastercard',
    hasChip: true,
    hasContactless: true,
    dotColor: '#11C76F',
    gradient: 'linear-gradient(135deg, #21c25e 0%, #11a34a 55%, #08662d 100%)',
    isLight: false,
    keywords: ['picpay', 'pic pay']
  },
  {
    id: 'xp',
    label: 'XP',
    mark: 'XP',
    markClass: 'tracking-wider text-xl font-black leading-none',
    tier: 'infinite',
    network: 'visa',
    hasChip: true,
    hasContactless: true,
    dotColor: '#0F172A',
    gradient: 'linear-gradient(135deg, #1f2937 0%, #0f172a 58%, #020617 100%)',
    isLight: false,
    keywords: ['xp', 'rico']
  },
  {
    id: 'btg',
    label: 'BTG Pactual',
    mark: 'BTG',
    markClass: 'tracking-wider text-lg font-black leading-none',
    tier: 'black',
    network: 'mastercard',
    hasChip: true,
    hasContactless: true,
    dotColor: '#0B1F3A',
    gradient: 'linear-gradient(135deg, #16335b 0%, #0b1f3a 58%, #040d1a 100%)',
    isLight: false,
    keywords: ['btg', 'pactual']
  },
  {
    id: 'will',
    label: 'Will Bank',
    mark: 'will',
    markClass: 'lowercase tracking-tight text-2xl font-black leading-none',
    tier: 'crédito',
    network: 'mastercard',
    hasChip: true,
    hasContactless: true,
    dotColor: '#F5C400',
    gradient: 'linear-gradient(135deg, #ffe033 0%, #f5c400 60%, #d4a300 100%)',
    isLight: true,
    keywords: ['will', 'will bank']
  },
  {
    id: 'pagbank',
    label: 'PagBank',
    mark: 'PagBank',
    markClass: 'tracking-tight text-lg font-extrabold leading-none',
    tier: 'crédito',
    network: 'visa',
    hasChip: true,
    hasContactless: true,
    dotColor: '#00A868',
    gradient: 'linear-gradient(135deg, #00b872 0%, #008a56 55%, #004f31 100%)',
    isLight: false,
    keywords: ['pagbank', 'pagseguro']
  },
  {
    id: 'pan',
    label: 'Banco Pan',
    mark: 'PAN',
    markClass: 'tracking-wider text-lg font-black leading-none',
    tier: 'crédito',
    network: 'mastercard',
    hasChip: true,
    hasContactless: true,
    dotColor: '#0095DB',
    gradient: 'linear-gradient(135deg, #00b2ff 0%, #0082d6 55%, #004a80 100%)',
    isLight: false,
    keywords: ['pan', 'banco pan']
  },
  {
    id: 'next',
    label: 'Next',
    mark: 'next',
    markClass: 'lowercase tracking-tight text-xl font-black leading-none',
    tier: 'crédito',
    network: 'visa',
    hasChip: true,
    hasContactless: true,
    dotColor: '#00C853',
    gradient: 'linear-gradient(135deg, #00e65c 0%, #00b248 58%, #006b2b 100%)',
    isLight: false,
    keywords: ['next']
  },
  {
    id: 'padrao',
    label: 'Outro / Padrão',
    mark: '',
    markClass: 'tracking-tight text-base font-extrabold leading-none',
    tier: 'crédito',
    network: 'mastercard',
    hasChip: true,
    hasContactless: true,
    dotColor: '#475569',
    gradient: 'linear-gradient(135deg, #334155 0%, #1e293b 58%, #0f172a 100%)',
    isLight: false,
    keywords: []
  }
];

function resolveCardTheme(card) {
  const defaultTheme = BANK_CARD_THEMES[BANK_CARD_THEMES.length - 1];
  if (!card) return defaultTheme;
  const explicit = String(card.bank || '').trim().toLowerCase();
  if (explicit && explicit !== 'auto') {
    const found = BANK_CARD_THEMES.find(t => t.id === explicit);
    if (found) return found;
  }
  const rawName = String(card.name || '').trim().toLowerCase();
  if (!rawName) return defaultTheme;
  const normalized = rawName.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  for (const theme of BANK_CARD_THEMES) {
    if (!theme.keywords || theme.keywords.length === 0) continue;
    for (const kw of theme.keywords) {
      const nkw = kw.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
      if (!nkw) continue;
      if (nkw.length <= 4) {
        const re = new RegExp('(^|[^a-z0-9])' + nkw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([^a-z0-9]|$)', 'i');
        if (re.test(normalized)) return theme;
      } else if (normalized.includes(nkw)) {
        return theme;
      }
    }
  }
  return defaultTheme;
}

function getDefaultCards() {
  return [
    { id: 'card-sicredi', name: 'Sicredi', owner: 'Casal', bankLimit: 1500, safeLimit: 800, closingDay: 10 },
    { id: 'card-neon', name: 'Neon', owner: 'Micael', bankLimit: 3000, safeLimit: 1200, closingDay: 15 },
    { id: 'card-mp', name: 'Mercado Pago', owner: 'Adria', bankLimit: 700, safeLimit: 400, closingDay: 8 }
  ];
}

function getDefaultState() {
  const defaultMonth = typeof getDefaultMonthKey === 'function' ? getDefaultMonthKey() : '2027-01';
  return {
    activeTab: 'saldo',
    activeProfile: 'Casal', // 'Casal' | 'Micael' | 'Adria'
    activeMonth: defaultMonth,
    expenseCategoryFilter: 'all',
    expensePaymentFilter: 'all',
    expenseSearch: '',
    bannerDismissed: false,
    lastSavedAt: null,
    settings: {
      investmentGoal: 250,
      spendingLimitPct: 75,
      strategy: 'avalanche', // 'avalanche' | 'snowball'
      theme: 'light',
      jointDeposits: {},
      profilePhotos: {
        Casal: '',
        Micael: '',
        Adria: ''
      }
    },
    cards: getDefaultCards(),
    incomes: [
      { id: 'inc-1', name: 'Salário Micael', owner: 'Micael', category: 'Salário', amount: 3400, months: getAvailableMonthKeys() },
      { id: 'inc-2', name: 'Salário Adria', owner: 'Adria', category: 'Salário', amount: 2800, months: getAvailableMonthKeys() },
      { id: 'inc-3', name: 'Renda Extra Casal', owner: 'Casal', category: 'Renda Extra', amount: 450, months: getAvailableMonthKeys() }
    ],
    expenses: [
      { id: 'exp-1', name: 'Aluguel e Condomínio', owner: 'Casal', category: 'Fixa', paymentMethod: 'Pix', cardId: '', amount: 1550, monthlyAmounts: {}, excludedMonths: [], startMonth: '2027-01', endMonth: '', limit: 1600, isDebt: false, remainingMonths: 0, interestRate: 0, hasIof: false },
      { id: 'exp-2', name: 'Mercado e Feira', owner: 'Casal', category: 'Variável', paymentMethod: 'Cartão', cardId: 'card-sicredi', amount: 1180, monthlyAmounts: {}, excludedMonths: [], startMonth: '2027-01', endMonth: '', limit: 980, isDebt: false, remainingMonths: 0, interestRate: 0, hasIof: false },
      { id: 'exp-3', name: 'Cartão Rotativo / Fatura Parcelada', owner: 'Micael', category: 'Dívida', paymentMethod: 'Cartão', cardId: 'card-neon', amount: 920, monthlyAmounts: {}, excludedMonths: [], startMonth: '2027-01', endMonth: '', limit: 0, isDebt: true, remainingMonths: 7, interestRate: 9.8, hasIof: true },
      { id: 'exp-4', name: 'Delivery e Lazer Fim de Semana', owner: 'Casal', category: 'Variável', paymentMethod: 'Cartão', cardId: 'card-mp', amount: 640, monthlyAmounts: {}, excludedMonths: [], startMonth: '2027-01', endMonth: '', limit: 300, isDebt: false, remainingMonths: 0, interestRate: 0, hasIof: false },
      { id: 'exp-5', name: 'Empréstimo Pessoal Banco', owner: 'Adria', category: 'Dívida', paymentMethod: 'Boleto', cardId: '', amount: 580, monthlyAmounts: {}, excludedMonths: [], startMonth: '2027-01', endMonth: '', limit: 0, isDebt: true, remainingMonths: 4, interestRate: 4.2, hasIof: true },
      { id: 'exp-6', name: 'Transporte e Combustível', owner: 'Micael', category: 'Variável', paymentMethod: 'Pix', cardId: '', amount: 480, monthlyAmounts: {}, excludedMonths: [], startMonth: '2027-01', endMonth: '', limit: 450, isDebt: false, remainingMonths: 0, interestRate: 0, hasIof: false },
      { id: 'exp-7', name: 'Luz, Água e Internet', owner: 'Casal', category: 'Fixa', paymentMethod: 'Boleto', cardId: '', amount: 460, monthlyAmounts: {}, excludedMonths: [], startMonth: '2027-01', endMonth: '', limit: 480, isDebt: false, remainingMonths: 0, interestRate: 0, hasIof: false },
      { id: 'exp-8', name: 'Assinaturas e Apps', owner: 'Adria', category: 'Variável', paymentMethod: 'Cartão', cardId: 'card-mp', amount: 220, monthlyAmounts: {}, excludedMonths: [], startMonth: '2027-01', endMonth: '', limit: 100, isDebt: false, remainingMonths: 0, interestRate: 0, hasIof: false },
      { id: 'exp-9', name: 'Saúde e Farmácia', owner: 'Adria', category: 'Variável', paymentMethod: 'Pix', cardId: '', amount: 190, monthlyAmounts: {}, excludedMonths: [], startMonth: '2027-01', endMonth: '', limit: 220, isDebt: false, remainingMonths: 0, interestRate: 0, hasIof: false }
    ],
    negotiations: [
      {
        id: 'neg-1',
        creditor: 'Cartão Banco Digital (Serasa)',
        owner: 'Micael',
        originalAmount: 3800,
        negotiatedAmount: 1080,
        totalInstallments: 6,
        paidInstallments: 4,
        interestRate: 2.9,
        hasIof: true,
        dueDay: 10,
        nextDueDate: '2027-01-10',
        status: 'Em andamento'
      },
      {
        id: 'neg-2',
        creditor: 'Loja de Departamento (Serasa)',
        owner: 'Adria',
        originalAmount: 1950,
        negotiatedAmount: 640,
        totalInstallments: 4,
        paidInstallments: 3,
        interestRate: 1.9,
        hasIof: true,
        dueDay: 15,
        nextDueDate: '2027-01-15',
        status: 'Em andamento'
      },
      {
        id: 'neg-3',
        creditor: 'Financeira Crédito Pessoal (Serasa)',
        owner: 'Casal',
        originalAmount: 5400,
        negotiatedAmount: 2150,
        totalInstallments: 10,
        paidInstallments: 1,
        interestRate: 3.5,
        hasIof: true,
        dueDay: 20,
        nextDueDate: '2027-01-20',
        status: 'Em andamento'
      }
    ],
    futurePurchases: [
      { id: 'pur-1', name: 'Máquina de Lavar 12kg', owner: 'Casal', priority: 'Alta', price: 2200, saved: 400, purchased: false, purchasedAt: null, purchaseMode: 'save' },
      { id: 'pur-2', name: 'Curso de Especialização', owner: 'Adria', priority: 'Alta', price: 1200, saved: 350, purchased: false, purchasedAt: null, purchaseMode: 'save' },
      { id: 'pur-3', name: 'Notebook para Trabalho', owner: 'Micael', priority: 'Média', price: 3500, saved: 300, purchased: false, purchasedAt: null, purchaseMode: 'save' },
      { id: 'pur-4', name: 'Viagem de Fim de Ano', owner: 'Casal', priority: 'Baixa', price: 3000, saved: 250, purchased: false, purchasedAt: null, purchaseMode: 'save' }
    ],
    notifications: [],
    notifActorFilter: 'all',
    notifCategoryFilter: 'all'
  };
}

function sanitizeMonthlyAmounts(rawObj) {
  const clean = {};
  if (!rawObj || typeof rawObj !== 'object') return clean;
  Object.keys(rawObj).forEach(k => {
    if (/^\d{4}-\d{2}$/.test(k) && k >= '2027-01' && k <= '2027-12') {
      const v = Number(rawObj[k]);
      if (Number.isFinite(v) && v >= 0) clean[k] = v;
    }
  });
  return clean;
}

function sanitizeExcludedMonths(rawArr) {
  if (!Array.isArray(rawArr)) return [];
  const valid = rawArr.filter(k => /^\d{4}-\d{2}$/.test(String(k)) && k >= '2027-01' && k <= '2027-12');
  return Array.from(new Set(valid));
}

function sanitizeIncomeMonths(rawArr) {
  if (!Array.isArray(rawArr)) return typeof getAvailableMonthKeys === 'function' ? getAvailableMonthKeys() : [];
  const valid = rawArr.filter(k => /^\d{4}-\d{2}$/.test(String(k)) && k >= '2027-01' && k <= '2027-12');
  return Array.from(new Set(valid)).sort();
}


function sanitizeNotifications(rawArr) {
  if (!Array.isArray(rawArr)) return [];
  return rawArr
    .filter(item => item && typeof item === 'object' && item.title)
    .slice(0, 120)
    .map(item => ({
      id: String(item.id || ('ntf-' + Date.now())),
      at: String(item.at || new Date().toISOString()),
      actor: String(item.actor || 'Casal'),
      actorEmail: String(item.actorEmail || ''),
      category: String(item.category || 'sistema'),
      action: String(item.action || 'update'),
      title: String(item.title || ''),
      details: String(item.details || ''),
      owner: String(item.owner || 'Casal'),
      read: Boolean(item.read)
    }));
}

function normalizeState(parsed) {
  const def = getDefaultState();
  if (!parsed || typeof parsed !== 'object') return def;

  const cards = Array.isArray(parsed.cards)
    ? parsed.cards.map(c => ({
        bank: 'auto',
        ...c,
        bank: (c && c.bank) ? String(c.bank) : 'auto'
      }))
    : getDefaultCards();
  const incomes = Array.isArray(parsed.incomes)
    ? parsed.incomes.map(i => ({
        category: 'Salário',
        ...i,
        category: (i && i.category) ? String(i.category) : 'Salário',
        months: sanitizeIncomeMonths(i && i.months)
      }))
    : def.incomes;
  const negotiations = Array.isArray(parsed.negotiations)
    ? parsed.negotiations.map(n => {
        const rawDue = (n && /^\d{4}-\d{2}-\d{2}$/.test(String(n.nextDueDate || '').trim()))
          ? String(n.nextDueDate).trim()
          : '';
        const derivedDay = rawDue ? parseInt(rawDue.split('-')[2], 10) : 0;
        const dueDay = Math.min(31, Math.max(0, parseInt(n && n.dueDay, 10) || derivedDay || 0));
        return {
          dueDay: 0,
          nextDueDate: '',
          ...n,
          dueDay,
          nextDueDate: rawDue
        };
      })
    : def.negotiations;
  const futurePurchases = Array.isArray(parsed.futurePurchases)
    ? parsed.futurePurchases.map(p => ({
        purchased: false,
        purchasedAt: null,
        purchaseMode: 'save',
        purchaseCardId: '',
        purchaseCardName: '',
        purchaseInstallments: 0,
        purchaseInstallmentAmount: 0,
        purchaseStartMonth: '',
        purchaseDownPayment: 0,
        linkedExpenseId: '',
        linkedDownPaymentExpenseId: '',
        ...p,
        purchased: Boolean(p && p.purchased),
        purchasedAt: (p && p.purchased && p.purchasedAt) ? String(p.purchasedAt) : null,
        purchaseMode: (p && p.purchaseMode === 'card') ? 'card' : 'save',
        purchaseCardId: (p && p.purchaseCardId) ? String(p.purchaseCardId) : '',
        purchaseCardName: (p && p.purchaseCardName) ? String(p.purchaseCardName) : '',
        purchaseInstallments: Math.max(0, parseInt(p && p.purchaseInstallments, 10) || 0),
        purchaseInstallmentAmount: Math.max(0, Number(p && p.purchaseInstallmentAmount) || 0),
        purchaseStartMonth: (p && /^\d{4}-\d{2}$/.test(String(p.purchaseStartMonth || '')) && p.purchaseStartMonth >= '2027-01' && p.purchaseStartMonth <= '2027-12')
          ? p.purchaseStartMonth
          : '',
        purchaseDownPayment: Math.max(0, Number(p && p.purchaseDownPayment) || 0),
        linkedExpenseId: (p && p.linkedExpenseId) ? String(p.linkedExpenseId) : '',
        linkedDownPaymentExpenseId: (p && p.linkedDownPaymentExpenseId) ? String(p.linkedDownPaymentExpenseId) : ''
      }))
    : def.futurePurchases;
  const expenses = Array.isArray(parsed.expenses)
    ? parsed.expenses.map(e => ({
        paymentMethod: 'Pix',
        cardId: '',
        startMonth: '2027-01',
        endMonth: '',
        excludedMonths: [],
        paidMonths: [],
        monthlyAmounts: {},
        ...e,
        startMonth: (e && /^\d{4}-\d{2}$/.test(String(e.startMonth || '')) && e.startMonth >= '2027-01' && e.startMonth <= '2027-12')
          ? e.startMonth
          : '2027-01',
        endMonth: (e && /^\d{4}-\d{2}$/.test(String(e.endMonth || '')) && e.endMonth >= '2027-01' && e.endMonth <= '2027-12')
          ? e.endMonth
          : '',
        excludedMonths: sanitizeExcludedMonths(e && e.excludedMonths),
        paidMonths: sanitizeExcludedMonths(e && e.paidMonths),
        monthlyAmounts: sanitizeMonthlyAmounts(e && e.monthlyAmounts)
      }))
    : def.expenses;

  const safeMonth = typeof clampMonthKey === 'function'
    ? clampMonthKey(parsed.activeMonth || def.activeMonth)
    : '2027-01';

  const safeTab = VALID_TABS.includes(parsed.activeTab) ? parsed.activeTab : def.activeTab;

  return {
    activeTab: safeTab,
    activeProfile: ['Casal', 'Micael', 'Adria'].includes(parsed.activeProfile) ? parsed.activeProfile : def.activeProfile,
    activeMonth: safeMonth,
    expenseCategoryFilter: parsed.expenseCategoryFilter || 'all',
    expensePaymentFilter: parsed.expensePaymentFilter || 'all',
    expenseSearch: typeof parsed.expenseSearch === 'string' ? parsed.expenseSearch : '',
    bannerDismissed: Boolean(parsed.bannerDismissed),
    lastSavedAt: parsed.lastSavedAt || null,
    cards,
    incomes,
    expenses,
    negotiations,
    futurePurchases,
    notifications: sanitizeNotifications(parsed.notifications),
    notifActorFilter: typeof parsed.notifActorFilter === 'string' ? parsed.notifActorFilter : 'all',
    notifCategoryFilter: typeof parsed.notifCategoryFilter === 'string' ? parsed.notifCategoryFilter : 'all',
    settings: {
      ...def.settings,
      ...(parsed.settings || {}),
      jointDeposits: sanitizeMonthlyAmounts(parsed.settings && parsed.settings.jointDeposits),
      profilePhotos: {
        ...def.settings.profilePhotos,
        ...((parsed.settings && parsed.settings.profilePhotos) || {})
      }
    }
  };
}

/* --- Espelho em IndexedDB para evitar perda de dados --- */
let cachedStateDbPromise = null;

function openStateDB() {
  if (cachedStateDbPromise) return cachedStateDbPromise;
  cachedStateDbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      cachedStateDbPromise = null;
      return reject(new Error('No IndexedDB'));
    }
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => {
      const db = req.result;
      db.onclose = () => { cachedStateDbPromise = null; };
      resolve(db);
    };
    req.onerror = () => {
      cachedStateDbPromise = null;
      reject(req.error);
    };
  });
  return cachedStateDbPromise;
}

function saveStateToIndexedDB(appState, preSerialized) {
  try {
    const payload = typeof preSerialized === 'string' ? preSerialized : JSON.stringify(appState);
    openStateDB().then(db => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(payload, IDB_KEY);
    }).catch(() => {});
  } catch (e) {
    // Ignora caso IndexedDB esteja indisponível
  }
}

function loadStateFromIndexedDB(callback) {
  try {
    openStateDB().then(db => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(IDB_KEY);
      req.onsuccess = () => {
        if (req.result) {
          try {
            callback(normalizeState(JSON.parse(req.result)));
          } catch (e) {
            callback(null);
          }
        } else {
          callback(null);
        }
      };
      req.onerror = () => callback(null);
    }).catch(() => callback(null));
  } catch (e) {
    callback(null);
  }
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return getDefaultState();
    return normalizeState(JSON.parse(raw));
  } catch (e) {
    return getDefaultState();
  }
}

function saveState(appState, options = {}) {
  let serialized = '';
  try {
    if (!options.skipTimestamp) {
      appState.lastSavedAt = new Date().toISOString();
    }
    serialized = JSON.stringify(appState);
    localStorage.setItem(STORAGE_KEY, serialized);
    if (appState?.settings?.theme) {
      localStorage.setItem('financas_theme', appState.settings.theme === 'dark' ? 'dark' : 'light');
    }
    if (!options.skipIdb) {
      saveStateToIndexedDB(appState, serialized);
    }
    if (!options.skipCloud && typeof window.pushStateToCloud === 'function') {
      window.pushStateToCloud(appState);
    }
    return true;
  } catch (e) {
    if (!options.skipIdb) {
      saveStateToIndexedDB(appState, serialized || undefined);
    }
    if (!options.skipCloud && typeof window.pushStateToCloud === 'function') {
      window.pushStateToCloud(appState);
    }
    return false;
  }
}

function matchesProfile(owner, activeProfile) {
  if (activeProfile === 'Casal') return true;
  return owner === activeProfile;
}

function sortCardsByOwner(cards, preferredOwner) {
  const list = Array.isArray(cards) ? [...cards] : [];
  const owner = preferredOwner || 'Casal';
  const orderMap = owner === 'Micael'
    ? { Micael: 0, Casal: 1, Adria: 2 }
    : owner === 'Adria'
    ? { Adria: 0, Casal: 1, Micael: 2 }
    : { Casal: 0, Micael: 1, Adria: 2 };

  return list
    .map((card, index) => ({ card, index }))
    .sort((a, b) => {
      const pa = Object.prototype.hasOwnProperty.call(orderMap, a.card?.owner) ? orderMap[a.card.owner] : 3;
      const pb = Object.prototype.hasOwnProperty.call(orderMap, b.card?.owner) ? orderMap[b.card.owner] : 3;
      if (pa !== pb) return pa - pb;
      return a.index - b.index;
    })
    .map(entry => entry.card);
}

function getFilteredData(appState) {
  return {
    incomes: appState.incomes.filter(i => matchesProfile(i.owner, appState.activeProfile)),
    expenses: appState.expenses.filter(e => matchesProfile(e.owner, appState.activeProfile)),
    negotiations: appState.negotiations.filter(n => matchesProfile(n.owner, appState.activeProfile)),
    futurePurchases: appState.futurePurchases.filter(p => matchesProfile(p.owner, appState.activeProfile)),
    cards: sortCardsByOwner(
      (appState.cards || []).filter(c => matchesProfile(c.owner, appState.activeProfile)),
      appState.activeProfile
    )
  };
}

function computeCardUsage(card, allExpenses, monthKey) {
  const rawKey = String(monthKey || '').trim();
  const activeKey = /^\d{4}-\d{2}$/.test(rawKey)
    ? rawKey
    : (typeof getDefaultMonthKey === 'function' ? getDefaultMonthKey() : '2027-01');
  const nextKey = typeof shiftMonthKeyRaw === 'function'
    ? shiftMonthKeyRaw(activeKey, 1)
    : shiftMonthKey(activeKey, 1);

  const linked = allExpenses.filter(e => e.paymentMethod === 'Cartão' && e.cardId === card.id);
  let monthlyCommitted = 0;
  let nextMonthCommitted = 0;
  let totalLimitUsed = 0;
  let activeCount = 0;
  let activeLinkedCount = 0;
  let paidCount = 0;

  linked.forEach(e => {
    const curVal = getExpenseAmountForMonth(e, activeKey);
    const nextVal = getExpenseAmountForMonth(e, nextKey);
    const curActive = typeof isExpenseActiveInMonth === 'function' ? isExpenseActiveInMonth(e, activeKey) : (curVal > 0);

    if (curVal > 0) activeCount += 1;
    if (curActive) {
      activeLinkedCount += 1;
      if (Array.isArray(e.paidMonths) && e.paidMonths.includes(activeKey)) {
        paidCount += 1;
      }
    }

    if (e.isDebt) {
      const nextActive = typeof isExpenseActiveInMonth === 'function' ? isExpenseActiveInMonth(e, nextKey) : (nextVal > 0);
      const curStatus = typeof getDebtStatusForMonth === 'function'
        ? getDebtStatusForMonth(e, activeKey)
        : { isActive: e.remainingMonths > 0, remainingAtMonth: e.remainingMonths };

      if (curActive && curStatus.isActive) {
        monthlyCommitted += curVal;
        totalLimitUsed += curVal * curStatus.remainingAtMonth;
      }
      if (nextActive) {
        nextMonthCommitted += nextVal;
      }
    } else {
      monthlyCommitted += curVal;
      nextMonthCommitted += nextVal;
      totalLimitUsed += curVal;
    }
  });

  const remainingBankLimit = Math.max(0, card.bankLimit - totalLimitUsed);
  const bankLimitPct = card.bankLimit > 0 ? Math.min(100, (totalLimitUsed / card.bankLimit) * 100) : 0;
  const remainingSafeLimit = card.safeLimit > 0 ? card.safeLimit - monthlyCommitted : null;
  const unpaidCount = Math.max(0, activeLinkedCount - paidCount);
  const isInvoicePaid = activeLinkedCount > 0 && unpaidCount === 0;

  return {
    activeKey,
    nextKey,
    linkedCount: activeCount,
    activeLinkedCount,
    paidCount,
    unpaidCount,
    isInvoicePaid,
    monthlyCommitted,
    nextMonthCommitted,
    totalLimitUsed,
    remainingBankLimit,
    bankLimitPct,
    remainingSafeLimit,
    isOverBank: totalLimitUsed > card.bankLimit,
    isOverSafe: card.safeLimit > 0 && monthlyCommitted > card.safeLimit
  };
}

function exportBackupJson(appState) {
  const payload = JSON.stringify(appState, null, 2);
  const blob = new Blob([payload], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const today = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `casal-financas-backup-${today}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function parseBackupJson(rawText) {
  const parsed = JSON.parse(rawText);
  if (!parsed || !Array.isArray(parsed.incomes) || !Array.isArray(parsed.expenses)) {
    throw new Error('Arquivo inválido');
  }
  return normalizeState(parsed);
}
