/* ==========================================================================
   js/finance.js — Fórmulas financeiras (IOF Brasil 2026, Juros Price, Meses e Projeção)
   ========================================================================== */

const IOF_FIXED_RATE = 0.0038;          // 0,38% adicional fixo (PF crédito)
const IOF_DAILY_RATE = 0.000082;        // 0,0082% ao dia
const IOF_MAX_DAYS = 365;               // Limite legal de 365 dias
const ESTIMATED_MONTHLY_YIELD = 0.0085; // ~0,85% a.m. líquido estimado (CDI/Selic)

const MONTH_NAMES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
const MONTH_FULL_NAMES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
];

function formatBRL(value) {
  const num = Number.isFinite(value) ? value : 0;
  return num.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function parseMoney(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  const cleaned = String(value ?? '').trim().replace(/\s+/g, '');
  if (!cleaned) return 0;
  // Suporta "1.250,50" ou "1250.50" ou "150,50"
  const normalized = cleaned.includes(',') && cleaned.includes('.')
    ? cleaned.replace(/\./g, '').replace(',', '.')
    : cleaned.replace(',', '.');
  const num = parseFloat(normalized);
  return Number.isFinite(num) ? num : 0;
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getDefaultMonthKey() {
  const now = new Date();
  // Se estamos em dezembro, sugere janeiro do próximo ano como padrão; senão mês atual
  let year = now.getFullYear();
  let month = now.getMonth() + 1; // 1..12
  if (month === 12) {
    year += 1;
    month = 1;
  }
  return `${year}-${String(month).padStart(2, '0')}`;
}

function shiftMonthKey(monthKey, offset) {
  const [yStr, mStr] = String(monthKey || getDefaultMonthKey()).split('-');
  const y = parseInt(yStr, 10) || new Date().getFullYear();
  const m = (parseInt(mStr, 10) || 1) - 1;
  const d = new Date(y, m + offset, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function formatMonthLabel(monthKey, full = false) {
  const [yStr, mStr] = String(monthKey || getDefaultMonthKey()).split('-');
  const mIdx = Math.max(0, Math.min(11, (parseInt(mStr, 10) || 1) - 1));
  if (full) return `${MONTH_FULL_NAMES[mIdx]}/${yStr}`;
  return `${MONTH_NAMES[mIdx]}/${String(yStr).slice(-2)}`;
}

function getAvailableMonthKeys(baseMonthKey) {
  // Gera lista de 15 meses: 2 meses antes até 12 meses depois (ex: Nov/26 .. Jan/28)
  const keys = [];
  const anchor = baseMonthKey || getDefaultMonthKey();
  for (let i = -2; i <= 12; i++) {
    keys.push(shiftMonthKey(anchor, i));
  }
  return keys;
}

function getExpenseAmountForMonth(exp, monthKey) {
  if (!exp) return 0;
  if (monthKey && exp.monthlyAmounts && Object.prototype.hasOwnProperty.call(exp.monthlyAmounts, monthKey)) {
    const v = Number(exp.monthlyAmounts[monthKey]);
    if (Number.isFinite(v) && v >= 0) return v;
  }
  return Number(exp.amount) || 0;
}

function calcIOF(principal, months, hasIof) {
  if (!hasIof || principal <= 0) return 0;
  const days = Math.min(Math.max(1, Math.round(months * 30)), IOF_MAX_DAYS);
  return principal * (IOF_FIXED_RATE + IOF_DAILY_RATE * days);
}

function calcFinancing(principal, monthlyRatePct, months, hasIof) {
  const p = Math.max(0, Number(principal) || 0);
  const n = Math.max(1, Math.round(Number(months) || 1));
  const rate = Math.max(0, Number(monthlyRatePct) || 0) / 100;
  const iof = calcIOF(p, n, hasIof);
  const financedBase = p + iof;

  let installment = financedBase / n;
  if (rate > 0) {
    const factor = Math.pow(1 + rate, n);
    installment = financedBase * (rate * factor) / (factor - 1);
  }
  const totalPaid = installment * n;
  const totalInterest = Math.max(0, totalPaid - financedBase);

  return {
    principal: p,
    iof,
    financedBase,
    installment,
    totalPaid,
    totalInterest,
    totalExtraCost: iof + totalInterest,
    monthlyExtraAvg: (iof + totalInterest) / n
  };
}

function computeNegotiationMetrics(neg) {
  const fin = calcFinancing(neg.negotiatedAmount, neg.interestRate, neg.totalInstallments, neg.hasIof);
  const remainingInstallments = Math.max(0, neg.totalInstallments - neg.paidInstallments);
  const remainingBalance = fin.installment * remainingInstallments;
  const discountAmount = Math.max(0, neg.originalAmount - neg.negotiatedAmount);
  const discountPct = neg.originalAmount > 0 ? (discountAmount / neg.originalAmount) * 100 : 0;
  const progressPct = neg.totalInstallments > 0 ? (neg.paidInstallments / neg.totalInstallments) * 100 : 100;
  const isNearPayoff = remainingInstallments > 0 && (remainingInstallments <= 2 || progressPct >= 65);

  return {
    ...fin,
    remainingInstallments,
    remainingBalance,
    discountAmount,
    discountPct,
    progressPct,
    isNearPayoff,
    isPaidOff: remainingInstallments === 0
  };
}

function computeExpenseInterestIof(exp, monthKey) {
  if (!exp.isDebt || exp.remainingMonths <= 0) {
    return { monthlyInterestIof: 0, totalRemaining: 0, totalIof: 0, totalInterest: 0 };
  }
  const n = exp.remainingMonths;
  const rate = Math.max(0, exp.interestRate) / 100;
  const monthlyVal = getExpenseAmountForMonth(exp, monthKey);
  const totalRemaining = monthlyVal * n;
  let principalEst = totalRemaining;
  if (rate > 0) {
    principalEst = monthlyVal * (1 - Math.pow(1 + rate, -n)) / rate;
  }
  const totalIof = calcIOF(principalEst, n, exp.hasIof);
  const totalInterest = Math.max(0, totalRemaining - principalEst);
  const monthlyInterestIof = (totalInterest + totalIof) / n;

  return { monthlyInterestIof, totalRemaining, totalIof, totalInterest };
}

function computeSnapshot(appState, overrideMonthKey) {
  const monthKey = overrideMonthKey || appState.activeMonth || getDefaultMonthKey();
  const { incomes, expenses, negotiations } = getFilteredData(appState);
  const totalIncome = incomes.reduce((acc, i) => acc + i.amount, 0);

  let fixedTotal = 0;
  let variableTotal = 0;
  let debtMonthlyTotal = 0;
  let serasaMonthlyTotal = 0;
  let monthlyInterestIof = 0;
  let potentialCutsTotal = 0;
  const overLimitItems = [];

  expenses.forEach(exp => {
    const monthVal = getExpenseAmountForMonth(exp, monthKey);
    const effectiveAmount = (appState.simulateCuts && !exp.isDebt && exp.limit > 0 && monthVal > exp.limit)
      ? exp.limit
      : monthVal;

    if (!exp.isDebt && exp.limit > 0 && monthVal > exp.limit) {
      const excess = monthVal - exp.limit;
      potentialCutsTotal += excess;
      overLimitItems.push({ ...exp, amount: monthVal, excess });
    }

    if (exp.isDebt && exp.remainingMonths > 0) {
      debtMonthlyTotal += monthVal;
      monthlyInterestIof += computeExpenseInterestIof(exp, monthKey).monthlyInterestIof;
    } else if (exp.category === 'Fixa') {
      fixedTotal += effectiveAmount;
    } else {
      variableTotal += effectiveAmount;
    }
  });

  negotiations.forEach(neg => {
    const m = computeNegotiationMetrics(neg);
    if (!m.isPaidOff) {
      serasaMonthlyTotal += m.installment;
      monthlyInterestIof += m.monthlyExtraAvg;
    }
  });

  const totalOutflow = fixedTotal + variableTotal + debtMonthlyTotal + serasaMonthlyTotal;
  const netBalance = totalIncome - totalOutflow;
  const goal = appState.activeProfile === 'Casal'
    ? appState.settings.investmentGoal
    : Math.round(appState.settings.investmentGoal / 2);

  const spendingLimitValue = totalIncome * (appState.settings.spendingLimitPct / 100);

  return {
    monthKey,
    totalIncome,
    fixedTotal,
    variableTotal,
    debtMonthlyTotal,
    serasaMonthlyTotal,
    totalOutflow,
    netBalance,
    goal,
    monthlyInterestIof,
    potentialCutsTotal,
    overLimitItems,
    spendingLimitValue
  };
}

function compute12MonthProjection(appState) {
  const { incomes, expenses, negotiations } = getFilteredData(appState);
  const totalIncome = incomes.reduce((acc, i) => acc + i.amount, 0);
  const goal = appState.activeProfile === 'Casal'
    ? appState.settings.investmentGoal
    : Math.round(appState.settings.investmentGoal / 2);

  const startKey = appState.activeMonth || getDefaultMonthKey();
  const rows = [];
  let accumulatedInvestment = 0;
  let firstGreenMonth = null;

  for (let m = 0; m < 12; m++) {
    const monthKey = shiftMonthKey(startKey, m);
    const label = formatMonthLabel(monthKey, false);

    let outflow = 0;
    expenses.forEach(exp => {
      const monthVal = getExpenseAmountForMonth(exp, monthKey);
      if (exp.isDebt) {
        if (m < exp.remainingMonths) outflow += monthVal;
      } else {
        const val = (appState.simulateCuts && exp.limit > 0 && monthVal > exp.limit) ? exp.limit : monthVal;
        outflow += val;
      }
    });

    negotiations.forEach(neg => {
      const nm = computeNegotiationMetrics(neg);
      if (m < nm.remainingInstallments) {
        outflow += nm.installment;
      }
    });

    const balance = totalIncome - outflow;
    let monthlyContribution = 0;
    if (balance >= goal) {
      monthlyContribution = goal;
      if (!firstGreenMonth) firstGreenMonth = label;
    } else if (balance > 0) {
      monthlyContribution = Math.min(balance, goal);
    }

    accumulatedInvestment = accumulatedInvestment * (1 + ESTIMATED_MONTHLY_YIELD) + monthlyContribution;

    rows.push({
      monthKey,
      label,
      income: totalIncome,
      outflow,
      balance,
      monthlyContribution,
      accumulatedInvestment,
      isGreen: balance >= goal
    });
  }

  return { rows, firstGreenMonth };
}
