/* ==========================================================================
   js/finance.js — Fórmulas financeiras (IOF Brasil 2026, Juros Price, Meses 2027 e Projeção)
   ========================================================================== */

const IOF_FIXED_RATE = 0.0038;          // 0,38% adicional fixo (PF crédito)
const IOF_DAILY_RATE = 0.000082;        // 0,0082% ao dia
const IOF_MAX_DAYS = 365;               // Limite legal de 365 dias
const ESTIMATED_MONTHLY_YIELD = 0.0085; // ~0,85% a.m. líquido estimado (CDI/Selic)

const MIN_MONTH_KEY = '2027-01';        // Início oficial do planejamento: Janeiro/2027
const MAX_MONTH_KEY = '2027-12';        // Fim do ano do planejamento: Dezembro/2027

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
  // Sempre inicia em Janeiro/2027 (ignora relógio antigo ou meses de 2026 para trás)
  return MIN_MONTH_KEY;
}

function clampMonthKey(monthKey) {
  const str = String(monthKey || MIN_MONTH_KEY).trim();
  if (!/^\d{4}-\d{2}$/.test(str)) return MIN_MONTH_KEY;
  if (str < MIN_MONTH_KEY) return MIN_MONTH_KEY;
  if (str > MAX_MONTH_KEY) return MAX_MONTH_KEY;
  return str;
}

function shiftMonthKeyRaw(monthKey, offset) {
  const safe = /^\d{4}-\d{2}$/.test(String(monthKey || '')) ? String(monthKey) : MIN_MONTH_KEY;
  const [yStr, mStr] = safe.split('-');
  const y = parseInt(yStr, 10) || 2027;
  const m = (parseInt(mStr, 10) || 1) - 1;
  const d = new Date(y, m + offset, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function shiftMonthKey(monthKey, offset) {
  // Navegação travada estritamente entre Jan/2027 e Dez/2027
  return clampMonthKey(shiftMonthKeyRaw(clampMonthKey(monthKey), offset));
}

function formatMonthLabel(monthKey, full = false) {
  const safe = /^\d{4}-\d{2}$/.test(String(monthKey || '')) ? String(monthKey) : MIN_MONTH_KEY;
  const [yStr, mStr] = safe.split('-');
  const mIdx = Math.max(0, Math.min(11, (parseInt(mStr, 10) || 1) - 1));
  if (full) return `${MONTH_FULL_NAMES[mIdx]}/${yStr}`;
  return `${MONTH_NAMES[mIdx]}/${String(yStr).slice(-2)}`;
}

function getAvailableMonthKeys() {
  // Lista fixa e exclusiva de Janeiro/2027 a Dezembro/2027 (nunca mostra 2026 para trás)
  const keys = [];
  for (let m = 1; m <= 12; m++) {
    keys.push(`2027-${String(m).padStart(2, '0')}`);
  }
  return keys;
}

function getExpenseAmountForMonth(exp, monthKey) {
  if (!exp) return 0;
  const safeKey = monthKey ? clampMonthKey(monthKey) : MIN_MONTH_KEY;
  if (exp.monthlyAmounts && Object.prototype.hasOwnProperty.call(exp.monthlyAmounts, safeKey)) {
    const v = Number(exp.monthlyAmounts[safeKey]);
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
  const monthKey = clampMonthKey(overrideMonthKey || appState.activeMonth || getDefaultMonthKey());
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

  const startKey = clampMonthKey(appState.activeMonth || getDefaultMonthKey());
  const rows = [];
  let accumulatedInvestment = 0;
  let firstGreenMonth = null;

  for (let m = 0; m < 12; m++) {
    const monthKey = shiftMonthKeyRaw(startKey, m);
    const label = formatMonthLabel(monthKey, false);

    let outflow = 0;
    expenses.forEach(exp => {
      const hasOverride = exp.monthlyAmounts && Object.prototype.hasOwnProperty.call(exp.monthlyAmounts, monthKey);
      const monthVal = hasOverride ? (Number(exp.monthlyAmounts[monthKey]) || 0) : (Number(exp.amount) || 0);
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
