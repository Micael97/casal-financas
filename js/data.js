/* ==========================================================================
   js/data.js — Dados iniciais, cartões, persistência (localStorage) e Backup JSON
   Edite getDefaultState() se quiser mudar os valores padrão de exemplo.
   ========================================================================== */

const STORAGE_KEY = 'conselheiro_micael_adria_v2';

function getDefaultCards() {
  return [
    { id: 'card-sicredi', name: 'Sicredi', owner: 'Casal', bankLimit: 1500, safeLimit: 800, closingDay: 10 },
    { id: 'card-neon', name: 'Neon', owner: 'Micael', bankLimit: 3000, safeLimit: 1200, closingDay: 15 },
    { id: 'card-mp', name: 'Mercado Pago', owner: 'Adria', bankLimit: 700, safeLimit: 400, closingDay: 8 }
  ];
}

function getDefaultState() {
  return {
    activeTab: 'saldo',
    activeProfile: 'Casal', // 'Casal' | 'Micael' | 'Adria'
    simulateCuts: false,
    expenseCategoryFilter: 'all',
    expensePaymentFilter: 'all',
    bannerDismissed: false,
    settings: {
      investmentGoal: 250,
      spendingLimitPct: 75,
      strategy: 'avalanche' // 'avalanche' | 'snowball'
    },
    cards: getDefaultCards(),
    incomes: [
      { id: 'inc-1', name: 'Salário Micael', owner: 'Micael', amount: 3400 },
      { id: 'inc-2', name: 'Salário Adria', owner: 'Adria', amount: 2800 },
      { id: 'inc-3', name: 'Renda Extra Casal', owner: 'Casal', amount: 450 }
    ],
    expenses: [
      { id: 'exp-1', name: 'Aluguel e Condomínio', owner: 'Casal', category: 'Fixa', paymentMethod: 'Pix', cardId: '', amount: 1550, limit: 1600, isDebt: false, remainingMonths: 0, interestRate: 0, hasIof: false },
      { id: 'exp-2', name: 'Mercado e Feira', owner: 'Casal', category: 'Variável', paymentMethod: 'Cartão', cardId: 'card-sicredi', amount: 1180, limit: 980, isDebt: false, remainingMonths: 0, interestRate: 0, hasIof: false },
      { id: 'exp-3', name: 'Cartão Rotativo / Fatura Parcelada', owner: 'Micael', category: 'Dívida', paymentMethod: 'Cartão', cardId: 'card-neon', amount: 920, limit: 0, isDebt: true, remainingMonths: 7, interestRate: 9.8, hasIof: true },
      { id: 'exp-4', name: 'Delivery e Lazer Fim de Semana', owner: 'Casal', category: 'Variável', paymentMethod: 'Cartão', cardId: 'card-mp', amount: 640, limit: 300, isDebt: false, remainingMonths: 0, interestRate: 0, hasIof: false },
      { id: 'exp-5', name: 'Empréstimo Pessoal Banco', owner: 'Adria', category: 'Dívida', paymentMethod: 'Boleto', cardId: '', amount: 580, limit: 0, isDebt: true, remainingMonths: 4, interestRate: 4.2, hasIof: true },
      { id: 'exp-6', name: 'Transporte e Combustível', owner: 'Micael', category: 'Variável', paymentMethod: 'Pix', cardId: '', amount: 480, limit: 450, isDebt: false, remainingMonths: 0, interestRate: 0, hasIof: false },
      { id: 'exp-7', name: 'Luz, Água e Internet', owner: 'Casal', category: 'Fixa', paymentMethod: 'Boleto', cardId: '', amount: 460, limit: 480, isDebt: false, remainingMonths: 0, interestRate: 0, hasIof: false },
      { id: 'exp-8', name: 'Assinaturas e Apps', owner: 'Adria', category: 'Variável', paymentMethod: 'Cartão', cardId: 'card-mp', amount: 220, limit: 100, isDebt: false, remainingMonths: 0, interestRate: 0, hasIof: false },
      { id: 'exp-9', name: 'Saúde e Farmácia', owner: 'Adria', category: 'Variável', paymentMethod: 'Pix', cardId: '', amount: 190, limit: 220, isDebt: false, remainingMonths: 0, interestRate: 0, hasIof: false }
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
      { id: 'pur-1', name: 'Máquina de Lavar 12kg', owner: 'Casal', priority: 'Alta', price: 2200, saved: 400 },
      { id: 'pur-2', name: 'Curso de Especialização', owner: 'Adria', priority: 'Alta', price: 1200, saved: 350 },
      { id: 'pur-3', name: 'Notebook para Trabalho', owner: 'Micael', priority: 'Média', price: 3500, saved: 300 },
      { id: 'pur-4', name: 'Viagem de Fim de Ano', owner: 'Casal', priority: 'Baixa', price: 3000, saved: 250 }
    ]
  };
}

function normalizeState(parsed) {
  const def = getDefaultState();
  const cards = Array.isArray(parsed.cards) && parsed.cards.length > 0 ? parsed.cards : getDefaultCards();
  const expenses = Array.isArray(parsed.expenses)
    ? parsed.expenses.map(e => ({
        paymentMethod: 'Pix',
        cardId: '',
        ...e
      }))
    : def.expenses;

  return {
    ...def,
    ...parsed,
    cards,
    expenses,
    settings: { ...def.settings, ...(parsed.settings || {}) }
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('conselheiro_micael_adria_v1');
    if (!raw) return getDefaultState();
    return normalizeState(JSON.parse(raw));
  } catch (e) {
    return getDefaultState();
  }
}

function saveState(appState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
  } catch (e) {
    // Ignora bloqueio de storage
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

function computeCardUsage(card, allExpenses) {
  const linked = allExpenses.filter(e => e.paymentMethod === 'Cartão' && e.cardId === card.id);
  let monthlyCommitted = 0;
  let totalLimitUsed = 0;

  linked.forEach(e => {
    if (e.isDebt) {
      if (e.remainingMonths > 0) {
        monthlyCommitted += e.amount;
        totalLimitUsed += e.amount * e.remainingMonths;
      }
    } else {
      monthlyCommitted += e.amount;
      totalLimitUsed += e.amount;
    }
  });

  const remainingBankLimit = Math.max(0, card.bankLimit - totalLimitUsed);
  const bankLimitPct = card.bankLimit > 0 ? Math.min(100, (totalLimitUsed / card.bankLimit) * 100) : 0;
  const remainingSafeLimit = card.safeLimit > 0 ? card.safeLimit - monthlyCommitted : null;

  return {
    linkedCount: linked.length,
    monthlyCommitted,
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
