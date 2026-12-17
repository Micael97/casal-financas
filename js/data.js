/* ==========================================================================
   js/data.js — Dados iniciais, cartões, persistência (localStorage + IndexedDB) e Backup JSON
   ========================================================================== */

const STORAGE_KEY = 'conselheiro_micael_adria_v2';
const LEGACY_STORAGE_KEY = 'conselheiro_micael_adria_v1';
const IDB_NAME = 'conselheiro_casal_db';
const IDB_STORE = 'state_store';
const IDB_KEY = 'main_state';
const VALID_TABS = ['saldo', 'despesas', 'mes', 'meta', 'compras', 'negociacoes'];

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
    bannerDismissed: false,
    lastSavedAt: null,
    settings: {
      investmentGoal: 250,
      spendingLimitPct: 75,
      strategy: 'avalanche', // 'avalanche' | 'snowball'
      theme: 'light',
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
        status: 'Em andamento'
      }
    ],
    futurePurchases: [
      { id: 'pur-1', name: 'Máquina de Lavar 12kg', owner: 'Casal', priority: 'Alta', price: 2200, saved: 400, purchased: false, purchasedAt: null },
      { id: 'pur-2', name: 'Curso de Especialização', owner: 'Adria', priority: 'Alta', price: 1200, saved: 350, purchased: false, purchasedAt: null },
      { id: 'pur-3', name: 'Notebook para Trabalho', owner: 'Micael', priority: 'Média', price: 3500, saved: 300, purchased: false, purchasedAt: null },
      { id: 'pur-4', name: 'Viagem de Fim de Ano', owner: 'Casal', priority: 'Baixa', price: 3000, saved: 250, purchased: false, purchasedAt: null }
    ]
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

function normalizeState(parsed) {
  const def = getDefaultState();
  if (!parsed || typeof parsed !== 'object') return def;

  const cards = Array.isArray(parsed.cards) ? parsed.cards : getDefaultCards();
  const incomes = Array.isArray(parsed.incomes)
    ? parsed.incomes.map(i => ({
        category: 'Salário',
        ...i,
        category: (i && i.category) ? String(i.category) : 'Salário',
        months: sanitizeIncomeMonths(i && i.months)
      }))
    : def.incomes;
  const negotiations = Array.isArray(parsed.negotiations) ? parsed.negotiations : def.negotiations;
  const futurePurchases = Array.isArray(parsed.futurePurchases)
    ? parsed.futurePurchases.map(p => ({
        purchased: false,
        purchasedAt: null,
        ...p,
        purchased: Boolean(p && p.purchased),
        purchasedAt: (p && p.purchased && p.purchasedAt) ? String(p.purchasedAt) : null
      }))
    : def.futurePurchases;
  const expenses = Array.isArray(parsed.expenses)
    ? parsed.expenses.map(e => ({
        paymentMethod: 'Pix',
        cardId: '',
        startMonth: '2027-01',
        endMonth: '',
        excludedMonths: [],
        monthlyAmounts: {},
        ...e,
        startMonth: (e && /^\d{4}-\d{2}$/.test(String(e.startMonth || '')) && e.startMonth >= '2027-01' && e.startMonth <= '2027-12')
          ? e.startMonth
          : '2027-01',
        endMonth: (e && /^\d{4}-\d{2}$/.test(String(e.endMonth || '')) && e.endMonth >= '2027-01' && e.endMonth <= '2027-12')
          ? e.endMonth
          : '',
        excludedMonths: sanitizeExcludedMonths(e && e.excludedMonths),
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
    bannerDismissed: Boolean(parsed.bannerDismissed),
    lastSavedAt: parsed.lastSavedAt || null,
    cards,
    incomes,
    expenses,
    negotiations,
    futurePurchases,
    settings: {
      ...def.settings,
      ...(parsed.settings || {}),
      profilePhotos: {
        ...def.settings.profilePhotos,
        ...((parsed.settings && parsed.settings.profilePhotos) || {})
      }
    }
  };
}

/* --- Espelho em IndexedDB para evitar perda de dados --- */
function openStateDB() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new Error('No IndexedDB'));
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function saveStateToIndexedDB(appState) {
  try {
    openStateDB().then(db => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(JSON.stringify(appState), IDB_KEY);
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
  try {
    appState.lastSavedAt = new Date().toISOString();
    const serialized = JSON.stringify(appState);
    localStorage.setItem(STORAGE_KEY, serialized);
    saveStateToIndexedDB(appState);
    if (!options.skipCloud && typeof window.pushStateToCloud === 'function') {
      window.pushStateToCloud(appState);
    }
    return true;
  } catch (e) {
    saveStateToIndexedDB(appState);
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

function getFilteredData(appState) {
  return {
    incomes: appState.incomes.filter(i => matchesProfile(i.owner, appState.activeProfile)),
    expenses: appState.expenses.filter(e => matchesProfile(e.owner, appState.activeProfile)),
    negotiations: appState.negotiations.filter(n => matchesProfile(n.owner, appState.activeProfile)),
    futurePurchases: appState.futurePurchases.filter(p => matchesProfile(p.owner, appState.activeProfile)),
    cards: (appState.cards || []).filter(c => matchesProfile(c.owner, appState.activeProfile))
  };
}

function computeCardUsage(card, allExpenses, monthKey) {
  const activeKey = typeof clampMonthKey === 'function' ? clampMonthKey(monthKey || getDefaultMonthKey()) : '2027-01';
  const nextKey = shiftMonthKey(activeKey, 1);

  const linked = allExpenses.filter(e => e.paymentMethod === 'Cartão' && e.cardId === card.id);
  let monthlyCommitted = 0;
  let nextMonthCommitted = 0;
  let totalLimitUsed = 0;
  let activeCount = 0;

  linked.forEach(e => {
    const curVal = getExpenseAmountForMonth(e, activeKey);
    const nextVal = getExpenseAmountForMonth(e, nextKey);

    if (curVal > 0) activeCount += 1;

    if (e.isDebt) {
      const curActive = typeof isExpenseActiveInMonth === 'function' ? isExpenseActiveInMonth(e, activeKey) : (curVal > 0);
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

  return {
    activeKey,
    nextKey,
    linkedCount: activeCount,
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
