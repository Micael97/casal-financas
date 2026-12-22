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

const INCOME_CATEGORIES = [
  { value: 'Salário', label: 'Salário' },
  { value: 'Benefício', label: 'Benefício (VA / VR / Caju)' },
  { value: 'Renda Extra', label: 'Renda Extra' },
  { value: 'Freelance', label: 'Freelance / Serviço' },
  { value: '13º / Férias', label: '13º Salário / Férias / Bônus' },
  { value: 'Comissão', label: 'Comissão / Hora Extra' },
  { value: 'Rendimentos', label: 'Rendimentos / Investimentos' },
  { value: 'Outros', label: 'Outros' }
];

function formatBRL(value) {
  const num = Number.isFinite(value) ? value : 0;
  return num.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function parseMoney(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  const cleaned = String(value ?? '')
    .trim()
    .replace(/R\$/gi, '')
    .replace(/[^\d.,-]/g, '');
  if (!cleaned) return 0;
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

function sanitizeImageSrc(src) {
  const s = String(src || '').trim();
  if (!s) return '';
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(s)) return s;
  if (/^[a-zA-Z0-9._/-]+\.(png|jpe?g|webp|gif|svg)$/i.test(s)) return s;
  return '';
}

function getDefaultMonthKey() {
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
  return clampMonthKey(shiftMonthKeyRaw(clampMonthKey(monthKey), offset));
}

function diffMonths(fromMonthKey, toMonthKey) {
  const f = /^\d{4}-\d{2}$/.test(String(fromMonthKey || '')) ? String(fromMonthKey) : MIN_MONTH_KEY;
  const t = /^\d{4}-\d{2}$/.test(String(toMonthKey || '')) ? String(toMonthKey) : MIN_MONTH_KEY;
  const [fy, fm] = f.split('-').map(n => parseInt(n, 10));
  const [ty, tm] = t.split('-').map(n => parseInt(n, 10));
  return (ty - fy) * 12 + (tm - fm);
}

function formatMonthLabel(monthKey, full = false) {
  const safe = /^\d{4}-\d{2}$/.test(String(monthKey || '')) ? String(monthKey) : MIN_MONTH_KEY;
  const [yStr, mStr] = safe.split('-');
  const mIdx = Math.max(0, Math.min(11, (parseInt(mStr, 10) || 1) - 1));
  if (full) return `${MONTH_FULL_NAMES[mIdx]}/${yStr}`;
  return `${MONTH_NAMES[mIdx]}/${String(yStr).slice(-2)}`;
}

function getAvailableMonthKeys() {
  const keys = [];
  for (let m = 1; m <= 12; m++) {
    keys.push(`2027-${String(m).padStart(2, '0')}`);
  }
  return keys;
}

function isIncomeActiveInMonth(inc, monthKey) {
  if (!inc) return false;
  const targetKey = /^\d{4}-\d{2}$/.test(String(monthKey || '')) ? String(monthKey) : MIN_MONTH_KEY;
  if (!Array.isArray(inc.months)) return true;
  if (inc.months.length === 0) return false;
  if (inc.months.length >= 12) return true;
  return inc.months.includes(targetKey);
}

function getIncomeAmountForMonth(inc, monthKey) {
  if (!inc || !isIncomeActiveInMonth(inc, monthKey)) return 0;
  return Math.max(0, Number(inc.amount) || 0);
}

function formatIncomeMonthsSummary(months) {
  if (!Array.isArray(months) || months.length >= 12) return 'Todos os meses';
  if (months.length === 0) return 'Nenhum mês';
  const sorted = [...months].sort();
  if (sorted.length <= 3) {
    return sorted.map(mk => formatMonthLabel(mk, false)).join(', ');
  }
  return `${sorted.length} meses (${formatMonthLabel(sorted[0], false)} – ${formatMonthLabel(sorted[sorted.length - 1], false)})`;
}

function getDebtStatusForMonth(exp, monthKey) {
  const startMonth = (exp && /^\d{4}-\d{2}$/.test(String(exp.startMonth || '')))
    ? String(exp.startMonth)
    : MIN_MONTH_KEY;
  const targetMonth = /^\d{4}-\d{2}$/.test(String(monthKey || '')) ? String(monthKey) : MIN_MONTH_KEY;
  const totalRem = Math.max(0, parseInt(exp?.remainingMonths, 10) || 0);

  if (!exp || !exp.isDebt) {
    return { isActive: true, isPaidOff: false, isBeforeStart: false, remainingAtMonth: 0, startMonth, endMonth: startMonth };
  }

  if (totalRem <= 0) {
    return { isActive: false, isPaidOff: true, isBeforeStart: false, remainingAtMonth: 0, startMonth, endMonth: startMonth };
  }

  const endMonth = shiftMonthKeyRaw(startMonth, totalRem - 1);
  const elapsed = diffMonths(startMonth, targetMonth);

  if (elapsed < 0) {
    return { isActive: false, isPaidOff: false, isBeforeStart: true, remainingAtMonth: totalRem, startMonth, endMonth };
  }
  if (elapsed >= totalRem) {
    return { isActive: false, isPaidOff: true, isBeforeStart: false, remainingAtMonth: 0, startMonth, endMonth };
  }

  return {
    isActive: true,
    isPaidOff: false,
    isBeforeStart: false,
    remainingAtMonth: totalRem - elapsed,
    installmentIndex: elapsed + 1,
    startMonth,
    endMonth
  };
}

function isExpenseActiveInMonth(exp, monthKey) {
  if (!exp) return false;
  const targetKey = /^\d{4}-\d{2}$/.test(String(monthKey || '')) ? String(monthKey) : MIN_MONTH_KEY;

  if (Array.isArray(exp.excludedMonths) && exp.excludedMonths.includes(targetKey)) {
    return false;
  }

  if (exp.isDebt) {
    const status = getDebtStatusForMonth(exp, targetKey);
    if (!status.isActive) return false;
  } else {
    const start = (exp.startMonth && /^\d{4}-\d{2}$/.test(String(exp.startMonth))) ? String(exp.startMonth) : MIN_MONTH_KEY;
    if (targetKey < start) return false;
    if (exp.endMonth && /^\d{4}-\d{2}$/.test(String(exp.endMonth)) && targetKey > String(exp.endMonth)) {
      return false;
    }
  }

  return true;
}

function getExpenseAmountForMonth(exp, monthKey) {
  if (!exp) return 0;
  const targetKey = /^\d{4}-\d{2}$/.test(String(monthKey || '')) ? String(monthKey) : MIN_MONTH_KEY;

  if (!isExpenseActiveInMonth(exp, targetKey)) return 0;

  if (exp.monthlyAmounts && Object.prototype.hasOwnProperty.call(exp.monthlyAmounts, targetKey)) {
    const v = Number(exp.monthlyAmounts[targetKey]);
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


function isValidIsoDate(str) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(str || '').trim());
}

function addMonthsToIsoDate(isoDate, monthsToAdd, preferredDay) {
  if (!isValidIsoDate(isoDate)) return '';
  const [yStr, mStr, dStr] = String(isoDate).split('-');
  const y = parseInt(yStr, 10) || 2027;
  const m = (parseInt(mStr, 10) || 1) - 1;
  const day = Math.min(31, Math.max(1, parseInt(preferredDay, 10) || parseInt(dStr, 10) || 10));
  const targetMonthDate = new Date(y, m + (parseInt(monthsToAdd, 10) || 0), 1);
  const targetYear = targetMonthDate.getFullYear();
  const targetMonth = targetMonthDate.getMonth();
  const lastDay = new Date(targetYear, targetMonth + 1, 0).getDate();
  const clampedDay = Math.min(day, lastDay);
  return `${targetYear}-${String(targetMonth + 1).padStart(2, '0')}-${String(clampedDay).padStart(2, '0')}`;
}

function formatIsoDateBR(isoDate) {
  if (!isValidIsoDate(isoDate)) return 'Sem data';
  const [y, m, d] = String(isoDate).split('-');
  return `${d}/${m}/${y}`;
}

function getNegotiationDueInfo(neg) {
  const remaining = Math.max(0, (parseInt(neg?.totalInstallments, 10) || 0) - (parseInt(neg?.paidInstallments, 10) || 0));
  const nextDueDate = isValidIsoDate(neg?.nextDueDate) ? String(neg.nextDueDate) : '';
  const dueDay = Math.min(31, Math.max(0, parseInt(neg?.dueDay, 10) || (nextDueDate ? parseInt(nextDueDate.split('-')[2], 10) : 0)));
  const lastDueDate = (nextDueDate && remaining > 0)
    ? addMonthsToIsoDate(nextDueDate, remaining - 1, dueDay)
    : nextDueDate;

  let daysUntil = null;
  let urgency = 'none'; // 'paid' | 'overdue' | 'soon' | 'ok' | 'none'
  if (remaining === 0) {
    urgency = 'paid';
  } else if (nextDueDate) {
    const today = new Date();
    const todayMid = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const [ny, nm, nd] = nextDueDate.split('-').map(n => parseInt(n, 10));
    const dueMid = new Date(ny, nm - 1, nd);
    daysUntil = Math.round((dueMid - todayMid) / 86400000);
    if (daysUntil < 0) urgency = 'overdue';
    else if (daysUntil <= 7) urgency = 'soon';
    else urgency = 'ok';
  }

  return {
    nextDueDate,
    nextDueBR: formatIsoDateBR(nextDueDate),
    lastDueDate,
    lastDueBR: formatIsoDateBR(lastDueDate),
    dueDay,
    daysUntil,
    urgency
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
    isPaidOff: remainingInstallments === 0,
    dueInfo: getNegotiationDueInfo(neg)
  };
}

function computeExpenseInterestIof(exp, monthKey) {
  if (!exp || !exp.isDebt) {
    return { monthlyInterestIof: 0, totalRemaining: 0, totalIof: 0, totalInterest: 0 };
  }
  if (!isExpenseActiveInMonth(exp, monthKey || MIN_MONTH_KEY)) {
    return { monthlyInterestIof: 0, totalRemaining: 0, totalIof: 0, totalInterest: 0 };
  }
  const status = getDebtStatusForMonth(exp, monthKey || MIN_MONTH_KEY);
  if (!status.isActive || status.remainingAtMonth <= 0) {
    return { monthlyInterestIof: 0, totalRemaining: 0, totalIof: 0, totalInterest: 0 };
  }
  const n = status.remainingAtMonth;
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

function isNegotiationActiveInMonth(neg, monthKey, fallbackStartMonth, precomputedMetrics) {
  const m = precomputedMetrics || computeNegotiationMetrics(neg);
  if (m.isPaidOff || m.remainingInstallments <= 0) return false;
  const targetKey = /^\d{4}-\d{2}$/.test(String(monthKey || '')) ? String(monthKey) : MIN_MONTH_KEY;
  const startKey = (neg && isValidIsoDate(neg.nextDueDate))
    ? String(neg.nextDueDate).slice(0, 7)
    : (/^\d{4}-\d{2}$/.test(String(fallbackStartMonth || '')) ? String(fallbackStartMonth) : MIN_MONTH_KEY);
  const elapsed = diffMonths(startKey, targetKey);
  return elapsed >= 0 && elapsed < m.remainingInstallments;
}

function computeSnapshot(appState, overrideMonthKey) {
  const rawOverride = String(overrideMonthKey || '').trim();
  const monthKey = /^\d{4}-\d{2}$/.test(rawOverride)
    ? rawOverride
    : clampMonthKey(appState.activeMonth || getDefaultMonthKey());
  const baseStartMonth = clampMonthKey(appState.activeMonth || getDefaultMonthKey());
  const { incomes, expenses, negotiations } = getFilteredData(appState);
  const totalIncome = incomes.reduce((acc, i) => acc + getIncomeAmountForMonth(i, monthKey), 0);

  let fixedTotal = 0;
  let variableTotal = 0;
  let debtMonthlyTotal = 0;
  let serasaMonthlyTotal = 0;
  let monthlyInterestIof = 0;
  let potentialCutsTotal = 0;
  const overLimitItems = [];

  expenses.forEach(exp => {
    if (!isExpenseActiveInMonth(exp, monthKey)) return;

    const monthVal = getExpenseAmountForMonth(exp, monthKey);
    if (exp.isDebt) {
      debtMonthlyTotal += monthVal;
      monthlyInterestIof += computeExpenseInterestIof(exp, monthKey).monthlyInterestIof;
      return;
    }

    if (exp.limit > 0 && monthVal > exp.limit) {
      const excess = monthVal - exp.limit;
      potentialCutsTotal += excess;
      overLimitItems.push({ ...exp, amount: monthVal, excess });
    }

    if (exp.category === 'Fixa') {
      fixedTotal += monthVal;
    } else {
      variableTotal += monthVal;
    }
  });

  negotiations.forEach(neg => {
    const m = computeNegotiationMetrics(neg);
    if (isNegotiationActiveInMonth(neg, monthKey, baseStartMonth, m)) {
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
  const goal = appState.activeProfile === 'Casal'
    ? appState.settings.investmentGoal
    : Math.round(appState.settings.investmentGoal / 2);

  const startKey = clampMonthKey(appState.activeMonth || getDefaultMonthKey());
  const precomputedNegs = negotiations.map(neg => ({
    neg,
    m: computeNegotiationMetrics(neg)
  })).filter(item => !item.m.isPaidOff);

  const rows = [];
  let accumulatedInvestment = 0;
  let firstGreenMonth = null;

  for (let m = 0; m < 12; m++) {
    const monthKey = shiftMonthKeyRaw(startKey, m);
    const label = formatMonthLabel(monthKey, false);
    const monthIncome = incomes.reduce((acc, i) => acc + getIncomeAmountForMonth(i, monthKey), 0);

    let outflow = 0;
    expenses.forEach(exp => {
      if (!isExpenseActiveInMonth(exp, monthKey)) return;
      outflow += getExpenseAmountForMonth(exp, monthKey);
    });

    precomputedNegs.forEach(({ neg, m: nm }) => {
      if (isNegotiationActiveInMonth(neg, monthKey, startKey, nm)) {
        outflow += nm.installment;
      }
    });

    const balance = monthIncome - outflow;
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
      income: monthIncome,
      outflow,
      balance,
      monthlyContribution,
      accumulatedInvestment,
      isGreen: balance >= goal
    });
  }

  return { rows, firstGreenMonth };
}
