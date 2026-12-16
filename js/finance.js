/* ==========================================================================
   js/finance.js — Fórmulas financeiras (IOF Brasil 2026, Juros Price, Projeção)
   Edite aqui se quiser alterar alíquotas de IOF ou rendimento estimado.
   ========================================================================== */

const IOF_FIXED_RATE = 0.0038;          // 0,38% adicional fixo (PF crédito)
const IOF_DAILY_RATE = 0.000082;        // 0,0082% ao dia
const IOF_MAX_DAYS = 365;               // Limite legal de 365 dias
const ESTIMATED_MONTHLY_YIELD = 0.0085; // ~0,85% a.m. líquido estimado (CDI/Selic)

const MONTH_NAMES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

function formatBRL(value) {
  const num = Number.isFinite(value) ? value : 0;
  return num.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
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

function computeExpenseInterestIof(exp) {
  if (!exp.isDebt || exp.remainingMonths <= 0) {
    return { monthlyInterestIof: 0, totalRemaining: 0, totalIof: 0, totalInterest: 0 };
  }
  const n = exp.remainingMonths;
  const rate = Math.max(0, exp.interestRate) / 100;
  const totalRemaining = exp.amount * n;
  let principalEst = totalRemaining;
  if (rate > 0) {
    principalEst = exp.amount * (1 - Math.pow(1 + rate, -n)) / rate;
  }
  const totalIof = calcIOF(principalEst, n, exp.hasIof);
  const totalInterest = Math.max(0, totalRemaining - principalEst);
  const monthlyInterestIof = (totalInterest + totalIof) / n;

  return { monthlyInterestIof, totalRemaining, totalIof, totalInterest };
}

function computeSnapshot(appState) {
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
    const effectiveAmount = (appState.simulateCuts && !exp.isDebt && exp.limit > 0 && exp.amount > exp.limit)
      ? exp.limit
      : exp.amount;

    if (!exp.isDebt && exp.limit > 0 && exp.amount > exp.limit) {
      const excess = exp.amount - exp.limit;
      potentialCutsTotal += excess;
      overLimitItems.push({ ...exp, excess });
    }

    if (exp.isDebt && exp.remainingMonths > 0) {
      debtMonthlyTotal += exp.amount;
      monthlyInterestIof += computeExpenseInterestIof(exp).monthlyInterestIof;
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

  const now = new Date();
  const startMonthIndex = (now.getMonth() + 1) % 12;
  const startYear = now.getMonth() === 11 ? now.getFullYear() + 1 : now.getFullYear();

  const rows = [];
  let accumulatedInvestment = 0;
  let firstGreenMonth = null;

  for (let m = 0; m < 12; m++) {
    const monthIdx = (startMonthIndex + m) % 12;
    const year = startYear + Math.floor((startMonthIndex + m) / 12);
    const label = `${MONTH_NAMES[monthIdx]}/${String(year).slice(-2)}`;

    let outflow = 0;
    expenses.forEach(exp => {
      if (exp.isDebt) {
        if (m < exp.remainingMonths) outflow += exp.amount;
      } else {
        const val = (appState.simulateCuts && exp.limit > 0 && exp.amount > exp.limit) ? exp.limit : exp.amount;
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
