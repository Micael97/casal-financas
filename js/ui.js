/* ==========================================================================
   js/ui.js — Renderização das 4 abas, modais, simulador e notificações
   ========================================================================== */

let currentModalSubmit = null;
let toastTimer = null;

function showToast(msg) {
  const t = document.getElementById('toast');
  const txt = document.getElementById('toastText');
  if (!t || !txt) return;
  txt.textContent = msg;
  t.classList.remove('hidden');
  t.classList.add('flex');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    t.classList.add('hidden');
    t.classList.remove('flex');
  }, 2600);
}

function openModal(title, fieldsHtml, onSubmit) {
  document.getElementById('modalTitle').textContent = title;
  const form = document.getElementById('modalForm');
  form.innerHTML = fieldsHtml + `
    <div class="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
      <button type="button" id="btnCancelModal" class="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 text-xs sm:text-sm font-semibold">Cancelar</button>
      <button type="submit" class="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-semibold shadow-sm">Salvar</button>
    </div>
  `;
  currentModalSubmit = onSubmit;
  const backdrop = document.getElementById('modalBackdrop');
  backdrop.classList.remove('hidden');
  backdrop.classList.add('flex');
  document.getElementById('btnCancelModal').addEventListener('click', closeModal);
  if (window.lucide) lucide.createIcons();
}

function closeModal() {
  const backdrop = document.getElementById('modalBackdrop');
  backdrop.classList.add('hidden');
  backdrop.classList.remove('flex');
  currentModalSubmit = null;
}

function ownerSelectHtml(selected, activeProfile) {
  const def = selected || activeProfile;
  return `
    <div>
      <label class="block text-xs font-semibold text-slate-700 mb-1">Responsável / Perfil</label>
      <select name="owner" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white">
        <option value="Casal" ${def === 'Casal' ? 'selected' : ''}>Casal</option>
        <option value="Micael" ${def === 'Micael' ? 'selected' : ''}>Micael</option>
        <option value="Adria" ${def === 'Adria' ? 'selected' : ''}>Adria</option>
      </select>
    </div>
  `;
}

function updateHeaderAndTabs(appState) {
  document.querySelectorAll('.profile-pill').forEach(btn => {
    const isActive = btn.dataset.profile === appState.activeProfile;
    btn.classList.toggle('active', isActive);
    btn.classList.toggle('text-slate-600', !isActive);
  });

  document.querySelectorAll('.tab-btn').forEach(btn => {
    const isActive = btn.dataset.tab === appState.activeTab;
    btn.classList.toggle('active', isActive);
    btn.classList.toggle('text-slate-600', !isActive);
  });

  document.querySelectorAll('.tab-panel').forEach(panel => {
    panel.classList.toggle('hidden', panel.id !== `tab-${appState.activeTab}`);
  });

  const profileLabel = document.getElementById('saldoProfileLabel');
  if (profileLabel) profileLabel.textContent = appState.activeProfile;
  document.querySelectorAll('.active-profile-text').forEach(el => {
    el.textContent = appState.activeProfile;
  });

  const activeNegs = appState.negotiations.filter(
    n => matchesProfile(n.owner, appState.activeProfile) && n.paidInstallments < n.totalInstallments
  ).length;
  const badge = document.getElementById('badgeSerasaCount');
  if (badge) {
    badge.textContent = activeNegs;
    badge.classList.toggle('hidden', activeNegs === 0);
  }

  const banner = document.getElementById('demoBanner');
  if (banner) banner.classList.toggle('hidden', appState.bannerDismissed);

  const simCuts = document.getElementById('toggleSimulateCuts');
  if (simCuts) simCuts.checked = appState.simulateCuts;

  const slider = document.getElementById('spendingLimitSlider');
  if (slider) slider.value = appState.settings.spendingLimitPct;

  const goalInput = document.getElementById('investmentGoalInput');
  if (goalInput && document.activeElement !== goalInput) {
    goalInput.value = appState.settings.investmentGoal;
  }
}

function renderSaldoTab(appState) {
  const snap = computeSnapshot(appState);
  const proj = compute12MonthProjection(appState);
  const { expenses, negotiations } = getFilteredData(appState);

  const isPositive = snap.netBalance >= 0;
  const meetsGoal = snap.netBalance >= snap.goal;
  const goalProgress = snap.goal > 0 ? Math.min(100, Math.max(0, (snap.netBalance / snap.goal) * 100)) : 0;

  document.getElementById('saldoKpiGrid').innerHTML = `
    <div class="card-surface p-4">
      <div class="flex items-center justify-between mb-1.5">
        <span class="text-xs font-semibold text-slate-500">Receita Mensal</span>
        <span class="p-1.5 rounded-lg bg-emerald-50 text-emerald-600"><i data-lucide="arrow-down-left" class="w-4 h-4"></i></span>
      </div>
      <p class="text-xl sm:text-2xl font-extrabold text-slate-900">${formatBRL(snap.totalIncome)}</p>
      <p class="text-xs text-slate-500 mt-1">Entradas de ${escapeHtml(appState.activeProfile)}</p>
    </div>

    <div class="card-surface p-4">
      <div class="flex items-center justify-between mb-1.5">
        <span class="text-xs font-semibold text-slate-500">Total Comprometido</span>
        <span class="p-1.5 rounded-lg bg-rose-50 text-rose-600"><i data-lucide="arrow-up-right" class="w-4 h-4"></i></span>
      </div>
      <p class="text-xl sm:text-2xl font-extrabold text-slate-900">${formatBRL(snap.totalOutflow)}</p>
      <p class="text-xs text-slate-500 mt-1">${snap.totalIncome > 0 ? Math.round((snap.totalOutflow / snap.totalIncome) * 100) : 0}% da receita mensal</p>
    </div>

    <div class="card-surface p-4 ${isPositive ? 'border-emerald-200 bg-emerald-50/30' : 'border-rose-200 bg-rose-50/40'}">
      <div class="flex items-center justify-between mb-1.5">
        <span class="text-xs font-semibold ${isPositive ? 'text-emerald-700' : 'text-rose-700'}">Saldo Líquido Atual</span>
        <span class="p-1.5 rounded-lg ${isPositive ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}">
          <i data-lucide="${isPositive ? 'trending-up' : 'alert-triangle'}" class="w-4 h-4"></i>
        </span>
      </div>
      <p class="text-xl sm:text-2xl font-extrabold ${isPositive ? 'text-emerald-700' : 'text-rose-700'}">${formatBRL(snap.netBalance)}</p>
      <p class="text-xs ${isPositive ? 'text-emerald-700' : 'text-rose-700'} mt-1 font-medium">
        ${meetsGoal ? 'No Verde! Sobra para investir.' : isPositive ? `Faltam ${formatBRL(snap.goal - snap.netBalance)} p/ meta.` : 'No Vermelho — ação imediata.'}
      </p>
    </div>

    <div class="card-surface p-4 border-teal-200 bg-gradient-to-br from-white to-teal-50/40">
      <div class="flex items-center justify-between mb-1.5">
        <span class="text-xs font-semibold text-teal-800">Meta Conta Conjunta</span>
        <span class="p-1.5 rounded-lg bg-teal-100 text-teal-700"><i data-lucide="piggy-bank" class="w-4 h-4"></i></span>
      </div>
      <p class="text-xl sm:text-2xl font-extrabold text-teal-800">${formatBRL(snap.goal)}<span class="text-xs font-medium text-teal-600">/mês</span></p>
      <div class="w-full bg-teal-100 h-2 rounded-full mt-2 overflow-hidden">
        <div class="bg-teal-600 h-2 rounded-full transition-all duration-300" style="width: ${goalProgress.toFixed(0)}%"></div>
      </div>
      <p class="text-[11px] text-teal-700 mt-1 font-medium">${goalProgress.toFixed(0)}% da meta coberta hoje</p>
    </div>
  `;

  // Maior Prejuízo Financeiro
  const lossCandidates = [];
  expenses.forEach(exp => {
    if (exp.isDebt && exp.remainingMonths > 0) {
      const d = computeExpenseInterestIof(exp);
      lossCandidates.push({
        title: exp.name,
        owner: exp.owner,
        monthlyHit: exp.amount,
        reason: `Dívida com juros de ${exp.interestRate}% a.m. ${exp.hasIof ? '+ IOF' : ''}. Você paga ~${formatBRL(d.monthlyInterestIof)}/mês só em encargos.`,
        type: 'Dívida Cara'
      });
    } else if (exp.limit > 0 && exp.amount > exp.limit) {
      const excess = exp.amount - exp.limit;
      lossCandidates.push({
        title: exp.name,
        owner: exp.owner,
        monthlyHit: excess,
        reason: `Estourando o limite ideal (${formatBRL(exp.limit)}) em ${formatBRL(excess)}/mês (${formatBRL(excess * 12)}/ano).`,
        type: 'Excesso de Gasto'
      });
    }
  });

  negotiations.forEach(neg => {
    const m = computeNegotiationMetrics(neg);
    if (!m.isPaidOff) {
      lossCandidates.push({
        title: neg.creditor,
        owner: neg.owner,
        monthlyHit: m.installment,
        reason: `Acordo Serasa consumindo ${formatBRL(m.installment)}/mês (${m.remainingInstallments}x restantes) com ${formatBRL(m.totalExtraCost)} em juros/IOF.`,
        type: 'Serasa'
      });
    }
  });

  lossCandidates.sort((a, b) => b.monthlyHit - a.monthlyHit);
  const topLoss = lossCandidates[0];
  const secondLoss = lossCandidates[1];

  const lossContainer = document.getElementById('biggestLossContent');
  const lossShareBadge = document.getElementById('lossShareBadge');
  document.getElementById('monthlyInterestIofTotal').textContent = formatBRL(snap.monthlyInterestIof);

  if (topLoss) {
    const share = snap.totalIncome > 0 ? Math.round((topLoss.monthlyHit / snap.totalIncome) * 100) : 0;
    lossShareBadge.textContent = `${share}% da receita`;
    lossContainer.innerHTML = `
      <div>
        <div class="flex items-center gap-2">
          <span class="text-xs font-bold px-2 py-0.5 rounded bg-rose-600 text-white">${escapeHtml(topLoss.type)}</span>
          <span class="text-xs font-medium text-slate-500">${escapeHtml(topLoss.owner)}</span>
        </div>
        <h4 class="text-lg font-extrabold text-slate-900 mt-1.5">${escapeHtml(topLoss.title)}</h4>
        <p class="text-2xl font-extrabold text-rose-600 mt-0.5">${formatBRL(topLoss.monthlyHit)}<span class="text-xs font-medium text-slate-500">/mês de impacto</span></p>
        <p class="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed">${escapeHtml(topLoss.reason)}</p>
      </div>
      ${secondLoss ? `
        <div class="p-3 rounded-xl bg-white/80 border border-rose-100 text-xs">
          <span class="font-bold text-slate-800">2º maior vazamento:</span> ${escapeHtml(secondLoss.title)} (${escapeHtml(secondLoss.owner)}) &mdash; <strong class="text-rose-600">${formatBRL(secondLoss.monthlyHit)}/mês</strong>.
        </div>
      ` : ''}
    `;
  } else {
    lossShareBadge.textContent = 'Sob controle';
    lossContainer.innerHTML = `
      <div class="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm">
        <strong>Excelente!</strong> Não há dívidas ativas ou gastos estourando o limite neste perfil. Mantenha o aporte de ${formatBRL(snap.goal)}/mês na conta conjunta.
      </div>
    `;
  }

  // Plano de Ação Vermelho -> Verde
  const statusBadge = document.getElementById('redToGreenStatusBadge');
  if (meetsGoal) {
    statusBadge.textContent = 'NO VERDE';
    statusBadge.className = 'text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700';
  } else if (isPositive) {
    statusBadge.textContent = 'EM TRANSIÇÃO';
    statusBadge.className = 'text-xs font-bold px-2.5 py-1 rounded-full bg-amber-100 text-amber-800';
  } else {
    statusBadge.textContent = 'NO VERMELHO';
    statusBadge.className = 'text-xs font-bold px-2.5 py-1 rounded-full bg-rose-100 text-rose-700';
  }

  const steps = [];
  if (snap.potentialCutsTotal > 0) {
    const names = snap.overLimitItems.slice(0, 3).map(i => i.name).join(', ');
    steps.push({
      color: 'amber',
      title: `Cortar ${formatBRL(snap.potentialCutsTotal)}/mês nos gastos acima do teto`,
      desc: `Ajuste ${names} para o limite recomendado. Ative o botão "Simular cortes recomendados" acima para ver o saldo virar verde.`
    });
  }
  const nearNegs = negotiations
    .map(n => ({ n, m: computeNegotiationMetrics(n) }))
    .filter(x => x.m.isNearPayoff)
    .sort((a, b) => a.m.remainingBalance - b.m.remainingBalance);

  if (nearNegs.length > 0) {
    const first = nearNegs[0];
    steps.push({
      color: 'emerald',
      title: `Liquidar "${first.n.creditor}" (faltam só ${first.m.remainingInstallments}x)`,
      desc: `Restam apenas ${formatBRL(first.m.remainingBalance)}. Ao quitar, você libera imediatamente ${formatBRL(first.m.installment)}/mês no orçamento.`
    });
  }

  const highInterestDebt = expenses
    .filter(e => e.isDebt && e.remainingMonths > 0)
    .sort((a, b) => b.interestRate - a.interestRate)[0];
  if (highInterestDebt) {
    steps.push({
      color: 'rose',
      title: `Atacar os juros altos de "${highInterestDebt.name}" (${highInterestDebt.interestRate}% a.m.)`,
      desc: `Use a sobra liberada das dívidas menores para amortizar parcelas futuras ou negociar desconto à vista, fugindo de juros compostos e IOF.`
    });
  }

  steps.push({
    color: 'teal',
    title: `Automatizar ${formatBRL(snap.goal)}/mês na Conta Conjunta`,
    desc: `Assim que o saldo virar positivo, transfira ${formatBRL(snap.goal)} no dia em que o salário cair (antes de gastar) para um CDB liquidez diária ou Tesouro Selic.`
  });

  const colorMap = {
    amber: 'bg-amber-50 text-amber-700 border-amber-200',
    emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    rose: 'bg-rose-50 text-rose-700 border-rose-200',
    teal: 'bg-teal-50 text-teal-700 border-teal-200'
  };

  document.getElementById('actionPlanList').innerHTML = steps.map((s, idx) => `
    <div class="flex items-start gap-3 p-3 rounded-xl border ${colorMap[s.color]}">
      <div class="w-7 h-7 rounded-lg bg-white/80 flex items-center justify-center shrink-0 font-bold text-xs shadow-xs">
        ${idx + 1}
      </div>
      <div class="text-xs sm:text-sm">
        <p class="font-bold text-slate-900">${escapeHtml(s.title)}</p>
        <p class="text-slate-600 mt-0.5 leading-snug">${escapeHtml(s.desc)}</p>
      </div>
    </div>
  `).join('');

  // Recomendações de Quitação
  const allActiveDebts = [];
  negotiations.forEach(neg => {
    const m = computeNegotiationMetrics(neg);
    if (!m.isPaidOff) {
      allActiveDebts.push({
        name: neg.creditor,
        owner: neg.owner,
        remainingInstallments: m.remainingInstallments,
        remainingBalance: m.remainingBalance,
        installment: m.installment,
        rate: neg.interestRate,
        isNear: m.isNearPayoff
      });
    }
  });
  expenses.forEach(exp => {
    if (exp.isDebt && exp.remainingMonths > 0) {
      allActiveDebts.push({
        name: exp.name,
        owner: exp.owner,
        remainingInstallments: exp.remainingMonths,
        remainingBalance: exp.amount * exp.remainingMonths,
        installment: exp.amount,
        rate: exp.interestRate,
        isNear: exp.remainingMonths <= 2
      });
    }
  });

  allActiveDebts.sort((a, b) => {
    if (a.isNear !== b.isNear) return a.isNear ? -1 : 1;
    return b.rate - a.rate;
  });

  const payoffContainer = document.getElementById('payoffRecsList');
  if (allActiveDebts.length === 0) {
    payoffContainer.innerHTML = `
      <div class="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">
        Parabéns! Nenhuma dívida pendente encontrada para <strong>${escapeHtml(appState.activeProfile)}</strong>.
      </div>
    `;
  } else {
    payoffContainer.innerHTML = allActiveDebts.slice(0, 4).map(d => `
      <div class="p-3.5 rounded-xl border ${d.isNear ? 'border-amber-300 bg-amber-50/50' : 'border-slate-200 bg-slate-50/60'}">
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-2 flex-wrap">
            <span class="text-xs font-bold text-slate-900">${escapeHtml(d.name)}</span>
            <span class="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-200 text-slate-700">${escapeHtml(d.owner)}</span>
            ${d.isNear ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500 text-white">PERTO DE QUITAR</span>` : ''}
          </div>
          <span class="text-xs font-bold text-slate-800">${d.remainingInstallments}x rest.</span>
        </div>
        <p class="text-xs text-slate-600 mt-1.5">
          ${d.isNear
            ? `<strong>Recomendação:</strong> Restam só <strong>${formatBRL(d.remainingBalance)}</strong>. Antecipe a quitação para pedir desconto nos juros e liberar <strong>${formatBRL(d.installment)}/mês</strong> no caixa.`
            : `<strong>Juros ${d.rate}% a.m.:</strong> Evite atrasar. Assim que quitar as menores, direcione a sobra para abater o saldo restante de <strong>${formatBRL(d.remainingBalance)}</strong>.`
          }
        </p>
      </div>
    `).join('');
  }

  // Limite de Gasto
  document.getElementById('limitPctDisplay').textContent = `${appState.settings.spendingLimitPct}% da receita`;
  document.getElementById('limitValueDisplay').textContent = formatBRL(snap.spendingLimitValue);
  const usedPctOfLimit = snap.spendingLimitValue > 0 ? Math.min(130, (snap.totalOutflow / snap.spendingLimitValue) * 100) : 0;
  const overLimit = snap.totalOutflow > snap.spendingLimitValue;
  document.getElementById('limitComparisonBar').innerHTML = `
    <div class="flex justify-between text-xs mb-1">
      <span class="text-slate-600">Gasto atual: <strong>${formatBRL(snap.totalOutflow)}</strong></span>
      <span class="font-bold ${overLimit ? 'text-rose-600' : 'text-emerald-600'}">
        ${overLimit ? `Excedeu ${formatBRL(snap.totalOutflow - snap.spendingLimitValue)}` : `Dentro do teto (folga ${formatBRL(snap.spendingLimitValue - snap.totalOutflow)})`}
      </span>
    </div>
    <div class="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
      <div class="h-2.5 rounded-full transition-all duration-300 ${overLimit ? 'bg-rose-500' : 'bg-emerald-500'}" style="width: ${Math.min(100, usedPctOfLimit)}%"></div>
    </div>
  `;

  // Projeção Mensal
  const greenPill = document.getElementById('greenMonthPill');
  if (proj.firstGreenMonth) {
    greenPill.textContent = `Meta R$ ${snap.goal}/mês atingida em: ${proj.firstGreenMonth}`;
    greenPill.className = 'text-xs font-semibold px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 self-start sm:self-auto';
  } else {
    greenPill.textContent = 'Ative cortes ou negocie juros para virar verde';
    greenPill.className = 'text-xs font-semibold px-3 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200 self-start sm:self-auto';
  }

  document.getElementById('projectionTableBody').innerHTML = proj.rows.map(r => `
    <tr class="hover:bg-slate-50/80 transition">
      <td class="py-2.5 px-3 font-semibold text-slate-800">${r.label}</td>
      <td class="py-2.5 px-3 text-right text-slate-600">${formatBRL(r.income)}</td>
      <td class="py-2.5 px-3 text-right text-slate-700 font-medium">${formatBRL(r.outflow)}</td>
      <td class="py-2.5 px-3 text-right font-bold ${r.balance >= 0 ? 'text-emerald-700' : 'text-rose-600'}">${formatBRL(r.balance)}</td>
      <td class="py-2.5 px-3 text-right font-semibold text-teal-700">${formatBRL(r.monthlyContribution)}</td>
      <td class="py-2.5 px-3 text-right font-bold text-slate-900">${formatBRL(r.accumulatedInvestment)}</td>
      <td class="py-2.5 px-3 text-center">
        <span class="px-2 py-0.5 rounded-full text-[11px] font-bold ${r.isGreen ? 'bg-emerald-100 text-emerald-700' : r.balance >= 0 ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-700'}">
          ${r.isGreen ? 'Verde' : r.balance >= 0 ? 'Positivo' : 'Vermelho'}
        </span>
      </td>
    </tr>
  `).join('');

  renderCharts(snap, proj.rows);
}

function renderDespesasTab(appState) {
  const { incomes, expenses } = getFilteredData(appState);
  const totalIncome = incomes.reduce((a, b) => a + b.amount, 0);
  document.getElementById('despesasTotalIncome').textContent = formatBRL(totalIncome);

  const incContainer = document.getElementById('incomeList');
  if (incomes.length === 0) {
    incContainer.innerHTML = `<p class="text-sm text-slate-500 col-span-3">Nenhuma receita cadastrada para ${escapeHtml(appState.activeProfile)}.</p>`;
  } else {
    incContainer.innerHTML = incomes.map(inc => `
      <div class="p-3.5 rounded-xl border border-emerald-200/80 bg-emerald-50/30 flex items-center justify-between gap-2">
        <div>
          <div class="flex items-center gap-1.5">
            <span class="text-sm font-bold text-slate-900">${escapeHtml(inc.name)}</span>
            <span class="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white border border-emerald-200 text-emerald-700">${escapeHtml(inc.owner)}</span>
          </div>
          <p class="text-base font-extrabold text-emerald-700 mt-1">${formatBRL(inc.amount)}</p>
        </div>
        <div class="flex items-center gap-1">
          <button type="button" data-action="edit-income" data-id="${inc.id}" class="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-white" title="Editar">
            <i data-lucide="pencil" class="w-4 h-4"></i>
          </button>
          <button type="button" data-action="delete-income" data-id="${inc.id}" class="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-white" title="Excluir">
            <i data-lucide="trash-2" class="w-4 h-4"></i>
          </button>
        </div>
      </div>
    `).join('');
  }

  const filter = appState.expenseCategoryFilter;
  const filteredExp = filter === 'all' ? expenses : expenses.filter(e => e.category === filter);
  const expContainer = document.getElementById('expenseList');

  if (filteredExp.length === 0) {
    expContainer.innerHTML = `<p class="text-sm text-slate-500 py-4 text-center">Nenhuma despesa nesta categoria para ${escapeHtml(appState.activeProfile)}.</p>`;
  } else {
    expContainer.innerHTML = filteredExp.map(exp => {
      const isOver = !exp.isDebt && exp.limit > 0 && exp.amount > exp.limit;
      const pct = (!exp.isDebt && exp.limit > 0) ? Math.min(100, (exp.amount / exp.limit) * 100) : 0;
      const debtInfo = exp.isDebt ? computeExpenseInterestIof(exp) : null;

      return `
        <div class="p-4 rounded-xl border ${isOver ? 'border-rose-300 bg-rose-50/30' : exp.isDebt ? 'border-amber-200 bg-amber-50/20' : 'border-slate-200 bg-white'} flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div class="flex-1 space-y-1.5">
            <div class="flex items-center gap-2 flex-wrap">
              <span class="text-sm font-bold text-slate-900">${escapeHtml(exp.name)}</span>
              <span class="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">${escapeHtml(exp.owner)}</span>
              <span class="text-[10px] font-semibold px-2 py-0.5 rounded-full ${exp.category === 'Dívida' ? 'bg-rose-100 text-rose-700' : exp.category === 'Fixa' ? 'bg-blue-100 text-blue-700' : 'bg-amber-100 text-amber-800'}">${escapeHtml(exp.category)}</span>
              ${isOver ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-600 text-white">ACIMA DO LIMITE (+${formatBRL(exp.amount - exp.limit)})</span>` : ''}
              ${exp.isDebt && exp.remainingMonths <= 2 && exp.remainingMonths > 0 ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-600 text-white">PERTO DE QUITAR</span>` : ''}
            </div>

            ${exp.isDebt ? `
              <div class="text-xs text-slate-600 flex flex-wrap items-center gap-x-3 gap-y-1">
                <span>Parcelas restantes: <strong>${exp.remainingMonths}x</strong></span>
                <span>Juros: <strong>${exp.interestRate}% a.m.</strong></span>
                <span>IOF: <strong>${exp.hasIof ? formatBRL(debtInfo.totalIof) : 'Isento'}</strong></span>
                <span>Encargos totais est.: <strong class="text-rose-700">${formatBRL(debtInfo.totalInterest + debtInfo.totalIof)}</strong></span>
              </div>
            ` : exp.limit > 0 ? `
              <div class="max-w-md space-y-1">
                <div class="flex justify-between text-[11px] text-slate-500">
                  <span>Teto recomendado: <strong>${formatBRL(exp.limit)}</strong></span>
                  <span class="${isOver ? 'text-rose-600 font-bold' : 'text-emerald-600 font-semibold'}">${Math.round((exp.amount / exp.limit) * 100)}% do limite</span>
                </div>
                <div class="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                  <div class="h-1.5 rounded-full ${isOver ? 'bg-rose-500' : 'bg-emerald-500'}" style="width: ${pct}%"></div>
                </div>
              </div>
            ` : ''}
          </div>

          <div class="flex items-center justify-between sm:justify-end gap-3 shrink-0">
            <div class="text-left sm:text-right">
              <p class="text-base font-extrabold text-slate-900">${formatBRL(exp.amount)}<span class="text-[11px] font-normal text-slate-500">/mês</span></p>
            </div>
            <div class="flex items-center gap-1">
              ${exp.isDebt && exp.remainingMonths > 0 ? `
                <button type="button" data-action="pay-expense-debt" data-id="${exp.id}" class="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold border border-emerald-200 transition" title="Registrar 1 parcela paga">
                  -1 Parc.
                </button>
              ` : ''}
              <button type="button" data-action="edit-expense" data-id="${exp.id}" class="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100" title="Editar">
                <i data-lucide="pencil" class="w-4 h-4"></i>
              </button>
              <button type="button" data-action="delete-expense" data-id="${exp.id}" class="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-slate-100" title="Excluir">
                <i data-lucide="trash-2" class="w-4 h-4"></i>
              </button>
            </div>
          </div>
        </div>
      `;
    }).join('');
  }
}

function renderComprasTab(appState) {
  const snap = computeSnapshot(appState);
  const { futurePurchases, expenses, negotiations } = getFilteredData(appState);
  const hasHighDebt = expenses.some(e => e.isDebt && e.remainingMonths > 0 && e.interestRate >= 3)
    || negotiations.some(n => n.paidInstallments < n.totalInstallments);

  const alertBox = document.getElementById('comprasAdvisorAlert');
  if (snap.netBalance < snap.goal || hasHighDebt) {
    alertBox.className = 'rounded-2xl p-4 border border-amber-300 bg-amber-50 flex items-start gap-3 text-xs sm:text-sm text-amber-950';
    alertBox.innerHTML = `
      <i data-lucide="shield-alert" class="w-5 h-5 text-amber-600 shrink-0 mt-0.5"></i>
      <div>
        <p class="font-bold">Conselho Financeiro: segure parcelamentos novos por enquanto</p>
        <p class="mt-0.5 text-amber-900/90">
          Vocês ainda têm dívidas ativas ou não alcançaram a sobra de <strong>${formatBRL(snap.goal)}/mês</strong>. Mantenha estas compras na lista de desejos e só compre à vista com o que sobrar <em>depois</em> de eliminar os juros altos e garantir o aporte da conta conjunta.
        </p>
      </div>
    `;
  } else {
    alertBox.className = 'rounded-2xl p-4 border border-emerald-300 bg-emerald-50 flex items-start gap-3 text-xs sm:text-sm text-emerald-950';
    alertBox.innerHTML = `
      <i data-lucide="check-circle-2" class="w-5 h-5 text-emerald-600 shrink-0 mt-0.5"></i>
      <div>
        <p class="font-bold">Sinal Verde para planejar Compras Futuras!</p>
        <p class="mt-0.5 text-emerald-900/90">
          O saldo está positivo e a meta da conta conjunta (${formatBRL(snap.goal)}/mês) está garantida. Use a sobra extra de <strong>${formatBRL(Math.max(0, snap.netBalance - snap.goal))}/mês</strong> para juntar e comprar à vista com desconto.
        </p>
      </div>
    `;
  }

  const totalPrice = futurePurchases.reduce((a, p) => a + p.price, 0);
  const totalSaved = futurePurchases.reduce((a, p) => a + p.saved, 0);
  const totalMissing = Math.max(0, totalPrice - totalSaved);

  document.getElementById('comprasSummaryGrid').innerHTML = `
    <div class="card-surface p-4">
      <span class="text-xs font-semibold text-slate-500">Total das Compras Planejadas</span>
      <p class="text-xl font-extrabold text-slate-900 mt-1">${formatBRL(totalPrice)}</p>
    </div>
    <div class="card-surface p-4">
      <span class="text-xs font-semibold text-emerald-700">Já Guardado</span>
      <p class="text-xl font-extrabold text-emerald-700 mt-1">${formatBRL(totalSaved)}</p>
    </div>
    <div class="card-surface p-4">
      <span class="text-xs font-semibold text-slate-500">Falta Juntar (À Vista)</span>
      <p class="text-xl font-extrabold text-indigo-700 mt-1">${formatBRL(totalMissing)}</p>
    </div>
  `;

  const extraCapacity = Math.max(100, snap.netBalance - snap.goal);
  const grid = document.getElementById('purchasesGrid');
  if (futurePurchases.length === 0) {
    grid.innerHTML = `<div class="card-surface p-6 text-center text-sm text-slate-500 md:col-span-2">Nenhuma compra futura cadastrada para ${escapeHtml(appState.activeProfile)}.</div>`;
  } else {
    const prioBadge = {
      'Alta': 'bg-rose-100 text-rose-700',
      'Média': 'bg-amber-100 text-amber-800',
      'Baixa': 'bg-slate-100 text-slate-600'
    };
    grid.innerHTML = futurePurchases.map(p => {
      const missing = Math.max(0, p.price - p.saved);
      const pct = p.price > 0 ? Math.min(100, (p.saved / p.price) * 100) : 100;
      const estMonths = missing > 0 ? Math.ceil(missing / extraCapacity) : 0;

      return `
        <div class="card-surface p-4 flex flex-col justify-between gap-3">
          <div>
            <div class="flex items-start justify-between gap-2">
              <div>
                <div class="flex items-center gap-2 flex-wrap">
                  <h3 class="text-sm sm:text-base font-bold text-slate-900">${escapeHtml(p.name)}</h3>
                  <span class="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">${escapeHtml(p.owner)}</span>
                  <span class="text-[10px] font-bold px-2 py-0.5 rounded-full ${prioBadge[p.priority] || prioBadge['Média']}">Prioridade ${escapeHtml(p.priority)}</span>
                </div>
                <p class="text-xs text-slate-500 mt-1">
                  Meta: <strong>${formatBRL(p.price)}</strong> &bull; Guardado: <strong class="text-emerald-700">${formatBRL(p.saved)}</strong>
                </p>
              </div>
              <div class="flex items-center gap-1">
                <button type="button" data-action="edit-purchase" data-id="${p.id}" class="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100" title="Editar">
                  <i data-lucide="pencil" class="w-4 h-4"></i>
                </button>
                <button type="button" data-action="delete-purchase" data-id="${p.id}" class="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-slate-100" title="Excluir">
                  <i data-lucide="trash-2" class="w-4 h-4"></i>
                </button>
              </div>
            </div>

            <div class="mt-3">
              <div class="flex justify-between text-xs mb-1">
                <span class="font-semibold text-slate-700">${pct.toFixed(0)}% concluído</span>
                <span class="text-slate-500">${missing === 0 ? 'Pronto para comprar à vista!' : `Faltam ${formatBRL(missing)}`}</span>
              </div>
              <div class="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div class="h-2.5 rounded-full ${missing === 0 ? 'bg-emerald-500' : 'bg-indigo-600'}" style="width: ${pct}%"></div>
              </div>
            </div>
          </div>

          <div class="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
            <span class="text-xs text-slate-500">
              ${missing === 0 ? 'Meta batida!' : `Juntando ${formatBRL(extraCapacity)}/mês: ~${estMonths} ${estMonths === 1 ? 'mês' : 'meses'}`}
            </span>
            ${missing > 0 ? `
              <button type="button" data-action="deposit-purchase" data-id="${p.id}" class="px-3 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold border border-indigo-200 transition">
                + Guardar R$ 100
              </button>
            ` : `
              <span class="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg">Liberado!</span>
            `}
          </div>
        </div>
      `;
    }).join('');
  }
}

function renderNegociacoesTab(appState) {
  const { negotiations } = getFilteredData(appState);

  document.querySelectorAll('.strategy-btn').forEach(btn => {
    const active = btn.dataset.strategy === appState.settings.strategy;
    btn.className = active
      ? 'strategy-btn px-2.5 py-1.5 rounded-lg font-semibold bg-slate-900 text-white'
      : 'strategy-btn px-2.5 py-1.5 rounded-lg font-semibold text-slate-600 hover:text-slate-900';
  });

  const enriched = negotiations.map(n => ({ neg: n, m: computeNegotiationMetrics(n) }));
  enriched.sort((a, b) => {
    if (a.m.isPaidOff !== b.m.isPaidOff) return a.m.isPaidOff ? 1 : -1;
    if (appState.settings.strategy === 'avalanche') {
      return b.neg.interestRate - a.neg.interestRate;
    }
    return a.m.remainingBalance - b.m.remainingBalance;
  });

  const totalOriginal = enriched.reduce((a, x) => a + x.neg.originalAmount, 0);
  const totalNegotiated = enriched.reduce((a, x) => a + x.neg.negotiatedAmount, 0);
  const totalRemaining = enriched.reduce((a, x) => a + x.m.remainingBalance, 0);
  const totalIofAndInterest = enriched.reduce((a, x) => a + x.m.totalExtraCost, 0);
  const totalDiscount = Math.max(0, totalOriginal - totalNegotiated);

  document.getElementById('serasaKpiGrid').innerHTML = `
    <div class="card-surface p-4">
      <span class="text-xs font-semibold text-slate-500">Dívida Original Serasa</span>
      <p class="text-xl font-extrabold text-slate-900 mt-1">${formatBRL(totalOriginal)}</p>
      <p class="text-xs text-emerald-700 font-medium mt-0.5">Desconto obtido: ${formatBRL(totalDiscount)}</p>
    </div>
    <div class="card-surface p-4">
      <span class="text-xs font-semibold text-slate-500">Saldo Restante a Pagar</span>
      <p class="text-xl font-extrabold text-rose-700 mt-1">${formatBRL(totalRemaining)}</p>
      <p class="text-xs text-slate-500 mt-0.5">Incluindo juros e IOF</p>
    </div>
    <div class="card-surface p-4">
      <span class="text-xs font-semibold text-slate-500">Total de Juros + IOF</span>
      <p class="text-xl font-extrabold text-amber-700 mt-1">${formatBRL(totalIofAndInterest)}</p>
      <p class="text-xs text-slate-500 mt-0.5">Custo do parcelamento</p>
    </div>
    <div class="card-surface p-4">
      <span class="text-xs font-semibold text-slate-500">Parcela Mensal Serasa</span>
      <p class="text-xl font-extrabold text-slate-900 mt-1">${formatBRL(enriched.filter(x => !x.m.isPaidOff).reduce((a, x) => a + x.m.installment, 0))}</p>
      <p class="text-xs text-slate-500 mt-0.5">${enriched.filter(x => !x.m.isPaidOff).length} acordos ativos</p>
    </div>
  `;

  const list = document.getElementById('negotiationsList');
  if (enriched.length === 0) {
    list.innerHTML = `<div class="card-surface p-6 text-center text-sm text-slate-500">Nenhuma negociação do Serasa cadastrada para ${escapeHtml(appState.activeProfile)}.</div>`;
  } else {
    list.innerHTML = enriched.map(({ neg, m }, idx) => `
      <div class="card-surface p-5 ${m.isPaidOff ? 'bg-emerald-50/40 border-emerald-200' : m.isNearPayoff ? 'border-amber-300 bg-amber-50/30' : ''}">
        <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div class="space-y-2 flex-1">
            <div class="flex items-center gap-2 flex-wrap">
              ${!m.isPaidOff ? `<span class="text-[11px] font-extrabold px-2 py-0.5 rounded bg-slate-900 text-white">#${idx + 1} Prioridade</span>` : ''}
              <h3 class="text-base font-bold text-slate-900">${escapeHtml(neg.creditor)}</h3>
              <span class="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">${escapeHtml(neg.owner)}</span>
              ${m.isPaidOff ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-600 text-white">QUITADA!</span>` : ''}
              ${m.isNearPayoff ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500 text-white">PERTO DE QUITAR — ANTECIPE!</span>` : ''}
            </div>

            <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <div class="bg-white/80 border border-slate-200/80 rounded-lg p-2">
                <span class="text-slate-500 block">Original &rarr; Acordo</span>
                <strong class="text-slate-900">${formatBRL(neg.originalAmount)} &rarr; ${formatBRL(neg.negotiatedAmount)}</strong>
                <span class="block text-[11px] text-emerald-700 font-semibold">-${m.discountPct.toFixed(0)}% desconto</span>
              </div>
              <div class="bg-white/80 border border-slate-200/80 rounded-lg p-2">
                <span class="text-slate-500 block">Parcela Mensal</span>
                <strong class="text-slate-900">${formatBRL(m.installment)}</strong>
                <span class="block text-[11px] text-slate-500">${neg.paidInstallments}/${neg.totalInstallments} pagas</span>
              </div>
              <div class="bg-white/80 border border-slate-200/80 rounded-lg p-2">
                <span class="text-slate-500 block">Juros (${neg.interestRate}% a.m.) + IOF</span>
                <strong class="text-rose-700">${formatBRL(m.totalInterest)} + ${formatBRL(m.iof)}</strong>
                <span class="block text-[11px] text-slate-500">${neg.hasIof ? 'Com IOF 0,38%+diário' : 'Sem IOF'}</span>
              </div>
              <div class="bg-white/80 border border-slate-200/80 rounded-lg p-2">
                <span class="text-slate-500 block">Saldo Restante</span>
                <strong class="${m.isPaidOff ? 'text-emerald-700' : 'text-rose-700'}">${formatBRL(m.remainingBalance)}</strong>
                <span class="block text-[11px] text-slate-500">${m.remainingInstallments}x restantes</span>
              </div>
            </div>

            <div>
              <div class="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                <div class="h-2 rounded-full transition-all duration-300 ${m.isPaidOff ? 'bg-emerald-500' : m.isNearPayoff ? 'bg-amber-500' : 'bg-rose-500'}" style="width: ${m.progressPct.toFixed(0)}%"></div>
              </div>
            </div>

            ${m.isNearPayoff ? `
              <p class="text-xs text-amber-900 bg-amber-100/70 border border-amber-200 rounded-lg px-3 py-2">
                <strong>Dica do Conselheiro:</strong> Falta muito pouco (${m.remainingInstallments}x de ${formatBRL(m.installment)}). Tente quitar à vista no portal do Serasa para pedir abatimento dos juros proporcionais e liberar <strong>${formatBRL(m.installment)}/mês</strong> imediatamente para a próxima dívida ou para os R$ 250 da conta conjunta!
              </p>
            ` : ''}
          </div>

          <div class="flex flex-row lg:flex-col items-center lg:items-end justify-end gap-2 shrink-0">
            ${!m.isPaidOff ? `
              <button type="button" data-action="pay-negotiation" data-id="${neg.id}" class="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition">
                Pagar 1 Parcela
              </button>
              <button type="button" data-action="settle-negotiation" data-id="${neg.id}" class="px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold shadow-xs transition">
                Quitar Tudo
              </button>
            ` : ''}
            <div class="flex items-center gap-1">
              <button type="button" data-action="edit-negotiation" data-id="${neg.id}" class="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100" title="Editar">
                <i data-lucide="pencil" class="w-4 h-4"></i>
              </button>
              <button type="button" data-action="delete-negotiation" data-id="${neg.id}" class="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-slate-100" title="Excluir">
                <i data-lucide="trash-2" class="w-4 h-4"></i>
              </button>
            </div>
          </div>
        </div>
      </div>
    `).join('');
  }
}

function renderSimulator() {
  const principal = Math.max(0, parseFloat(document.getElementById('simPrincipal')?.value) || 0);
  const down = Math.min(principal, Math.max(0, parseFloat(document.getElementById('simDownPayment')?.value) || 0));
  const months = Math.max(1, parseInt(document.getElementById('simInstallments')?.value, 10) || 1);
  const rate = Math.max(0, parseFloat(document.getElementById('simRate')?.value) || 0);
  const hasIof = Boolean(document.getElementById('simHasIof')?.checked);

  const financed = Math.max(0, principal - down);
  const res = calcFinancing(financed, rate, months, hasIof);
  const grandTotal = down + res.totalPaid;
  const pctExtra = financed > 0 ? (res.totalExtraCost / financed) * 100 : 0;

  const verdict = pctExtra > 25
    ? 'Alerta: custo muito alto! Tente aumentar a entrada, reduzir parcelas ou negociar taxa menor.'
    : pctExtra > 10
    ? 'Atenção: encargos moderados. Só feche se a parcela couber com folga no limite mensal.'
    : 'Acordo equilibrado: juros e IOF sob controle para limpar o nome.';

  const box = document.getElementById('simResultBox');
  if (!box) return;
  box.innerHTML = `
    <div class="flex items-center justify-between border-b border-slate-800 pb-2.5">
      <span class="text-xs text-slate-400">Parcela Mensal (${months}x)</span>
      <strong class="text-xl font-extrabold text-emerald-400">${formatBRL(res.installment)}</strong>
    </div>
    <div class="space-y-1.5 text-xs">
      <div class="flex justify-between">
        <span class="text-slate-400">Valor financiado (após entrada):</span>
        <span class="font-semibold text-white">${formatBRL(financed)}</span>
      </div>
      <div class="flex justify-between">
        <span class="text-slate-400">IOF calculado:</span>
        <span class="font-semibold text-amber-300">${formatBRL(res.iof)}</span>
      </div>
      <div class="flex justify-between">
        <span class="text-slate-400">Total de Juros Compostos:</span>
        <span class="font-semibold text-rose-300">${formatBRL(res.totalInterest)}</span>
      </div>
      <div class="flex justify-between pt-1.5 border-t border-slate-800 text-sm">
        <span class="text-slate-200 font-semibold">Total Final Pago (c/ entrada):</span>
        <strong class="text-white">${formatBRL(grandTotal)}</strong>
      </div>
    </div>
    <div class="p-2.5 rounded-lg text-[11px] leading-snug ${pctExtra > 25 ? 'bg-rose-500/20 text-rose-200 border border-rose-500/30' : 'bg-emerald-500/15 text-emerald-200 border border-emerald-500/30'}">
      <strong>Conselheiro:</strong> ${verdict}
    </div>
  `;
}
