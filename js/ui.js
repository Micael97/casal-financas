/* ==========================================================================
   js/ui.js — Renderização Modo Claro + Escuro das abas, Filtro de Mês, Faturas e Modais
   ========================================================================== */

let currentModalSubmit = null;
let toastTimer = null;
let lastScrolledTab = null;

function refreshIcons(rootEl) {
  if (!window.lucide || typeof window.lucide.createIcons !== 'function') return;
  try {
    if (rootEl && rootEl.nodeType === 1) {
      window.lucide.createIcons({ nodes: [rootEl] });
    } else {
      window.lucide.createIcons();
    }
  } catch (e) {
    window.lucide.createIcons();
  }
}

function setWrappedIcon(wrapId, iconName, cls = 'w-3.5 h-3.5') {
  const wrap = document.getElementById(wrapId);
  if (!wrap) return;
  const safeName = String(iconName || '').replace(/[^a-z0-9-]/gi, '');
  if (!safeName) return;
  wrap.innerHTML = `<i data-lucide="${safeName}" class="${cls}"></i>`;
  refreshIcons(wrap);
}

function syncBodyScrollLock() {
  const modalOpen = !document.getElementById('modalBackdrop')?.classList.contains('hidden');
  const lightboxOpen = !document.getElementById('photoLightbox')?.classList.contains('hidden');
  document.body.classList.toggle('overflow-hidden', Boolean(modalOpen || lightboxOpen));
}

function showToast(msg, durationMs = 2800) {
  const t = document.getElementById('toast');
  const txt = document.getElementById('toastText');
  if (!t || !txt) return;
  txt.textContent = msg;
  t.classList.remove('hidden');
  t.classList.add('flex');
  clearTimeout(toastTimer);
  clearTimeout(window.__pwaToastTimer);
  toastTimer = setTimeout(() => {
    t.classList.add('hidden');
    t.classList.remove('flex');
  }, durationMs);
}

window.showToast = showToast;
window.setWrappedIcon = setWrappedIcon;
window.refreshIcons = refreshIcons;

function applyTheme(theme) {
  const isDark = theme === 'dark';
  document.documentElement.classList.toggle('dark', isDark);
  const label = document.getElementById('themeToggleLabel');
  if (label) label.textContent = isDark ? 'Claro' : 'Escuro';
  setWrappedIcon('themeToggleIconWrap', isDark ? 'sun' : 'moon', 'w-3.5 h-3.5');
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  if (themeMeta) {
    themeMeta.setAttribute('content', isDark ? '#0d1321' : '#059669');
  }
  try {
    localStorage.setItem('financas_theme', isDark ? 'dark' : 'light');
  } catch (e) {}
}

function openModal(title, fieldsHtml, onSubmit, options = {}) {
  const titleEl = document.getElementById('modalTitle');
  const form = document.getElementById('modalForm');
  const backdrop = document.getElementById('modalBackdrop');
  if (!titleEl || !form || !backdrop) return;

  const submitLabel = escapeHtml(options.submitLabel || 'Salvar');
  const submitCls = options.danger
    ? 'px-4 py-2 rounded-xl bg-rose-600 dark:bg-rose-500 hover:bg-rose-700 dark:hover:bg-rose-400 text-white text-xs sm:text-sm font-bold shadow-sm transition cursor-pointer'
    : 'px-4 py-2 rounded-xl bg-slate-900 dark:bg-emerald-500 hover:bg-slate-800 dark:hover:bg-emerald-400 text-white dark:text-slate-950 text-xs sm:text-sm font-bold shadow-sm transition cursor-pointer';

  titleEl.textContent = title;
  form.innerHTML = fieldsHtml + `
    <div class="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
      <button type="button" id="btnCancelModal" class="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs sm:text-sm font-semibold transition cursor-pointer">Cancelar</button>
      <button type="submit" class="${submitCls}">${submitLabel}</button>
    </div>
  `;
  currentModalSubmit = onSubmit;
  backdrop.classList.remove('hidden');
  backdrop.classList.add('flex');
  syncBodyScrollLock();
  document.getElementById('btnCancelModal')?.addEventListener('click', closeModal);
  refreshIcons(form);
}

function closeModal() {
  const backdrop = document.getElementById('modalBackdrop');
  if (!backdrop) return;
  backdrop.classList.add('hidden');
  backdrop.classList.remove('flex');
  currentModalSubmit = null;
  syncBodyScrollLock();
}

function ownerSelectHtml(selected, activeProfile) {
  const def = selected || activeProfile;
  return `
    <div>
      <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Responsável / Perfil</label>
      <select name="owner" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100">
        <option value="Casal" ${def === 'Casal' ? 'selected' : ''}>Casal</option>
        <option value="Micael" ${def === 'Micael' ? 'selected' : ''}>Micael</option>
        <option value="Adria" ${def === 'Adria' ? 'selected' : ''}>Adria</option>
      </select>
    </div>
  `;
}

function openPhotoLightbox({ title, src, isCircle = true, isCrest = false, profile = null }) {
  const modal = document.getElementById('photoLightbox');
  const titleEl = document.getElementById('lightboxTitle');
  const wrapEl = document.getElementById('lightboxImageWrap');
  const actionsEl = document.getElementById('lightboxActions');
  if (!modal || !titleEl || !wrapEl || !actionsEl) return;

  const safeSrc = typeof sanitizeImageSrc === 'function' ? sanitizeImageSrc(src) : String(src || '');
  titleEl.textContent = title || 'Foto';

  if (isCrest && safeSrc) {
    wrapEl.innerHTML = `
      <div class="w-56 h-56 sm:w-60 sm:h-60 rounded-3xl bg-gradient-to-br from-emerald-500 to-teal-700 p-4 flex items-center justify-center shadow-xl">
        <img src="${escapeHtml(safeSrc)}" alt="${escapeHtml(title)}" class="w-full h-full object-contain drop-shadow" />
      </div>
    `;
    actionsEl.innerHTML = `
      <button type="button" data-lightbox-action="close" class="px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white text-xs sm:text-sm font-semibold transition cursor-pointer">
        Fechar
      </button>
    `;
  } else if (safeSrc) {
    wrapEl.innerHTML = `
      <div class="${isCircle ? 'w-56 h-56 sm:w-64 sm:h-64 rounded-full' : 'w-56 h-56 sm:w-64 sm:h-64 rounded-2xl'} overflow-hidden border-4 border-emerald-500/40 shadow-xl bg-slate-100 dark:bg-slate-900">
        <img src="${escapeHtml(safeSrc)}" alt="${escapeHtml(title)}" class="w-full h-full object-cover" />
      </div>
    `;
    actionsEl.innerHTML = `
      <button type="button" data-lightbox-action="upload" data-profile="${escapeHtml(profile || '')}" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 dark:bg-emerald-500 hover:bg-emerald-700 dark:hover:bg-emerald-400 text-white dark:text-slate-950 text-xs sm:text-sm font-bold transition cursor-pointer">
        <i data-lucide="camera" class="w-4 h-4"></i>
        <span>Alterar Foto</span>
      </button>
      <button type="button" data-lightbox-action="remove" data-profile="${escapeHtml(profile || '')}" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 dark:bg-rose-500/15 hover:bg-rose-100 dark:hover:bg-rose-500/25 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-500/30 text-xs sm:text-sm font-semibold transition cursor-pointer">
        <i data-lucide="trash-2" class="w-4 h-4"></i>
        <span>Remover</span>
      </button>
    `;
  } else {
    const iconName = profile === 'Casal' ? 'users' : 'user';
    wrapEl.innerHTML = `
      <div class="w-48 h-48 rounded-full bg-slate-100 dark:bg-slate-800/80 border-2 border-dashed border-slate-300 dark:border-slate-600 flex flex-col items-center justify-center gap-2 text-slate-400 dark:text-slate-500">
        <i data-lucide="${iconName}" class="w-12 h-12"></i>
        <span class="text-xs font-medium">Sem foto ainda</span>
      </div>
    `;
    actionsEl.innerHTML = `
      <button type="button" data-lightbox-action="upload" data-profile="${escapeHtml(profile || '')}" class="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 dark:bg-emerald-500 hover:bg-emerald-700 dark:hover:bg-emerald-400 text-white dark:text-slate-950 text-xs sm:text-sm font-bold transition cursor-pointer">
        <i data-lucide="camera" class="w-4 h-4"></i>
        <span>Adicionar Foto</span>
      </button>
    `;
  }

  modal.classList.remove('hidden');
  modal.classList.add('flex');
  syncBodyScrollLock();
  refreshIcons(modal);
}

function closePhotoLightbox() {
  const modal = document.getElementById('photoLightbox');
  if (!modal) return;
  modal.classList.add('hidden');
  modal.classList.remove('flex');
  syncBodyScrollLock();
}

function renderProfileAvatars(appState) {
  const photos = (appState.settings && appState.settings.profilePhotos) || {};
  document.querySelectorAll('[data-avatar-trigger]').forEach(slot => {
    const prof = slot.dataset.avatarTrigger;
    const rawSrc = photos[prof];
    const safeSrc = typeof sanitizeImageSrc === 'function' ? sanitizeImageSrc(rawSrc) : String(rawSrc || '');
    const currentKey = safeSrc || '__icon__';
    if (slot.dataset.renderedKey === currentKey) return;
    slot.dataset.renderedKey = currentKey;

    if (safeSrc) {
      slot.innerHTML = `<img src="${escapeHtml(safeSrc)}" alt="Foto ${escapeHtml(prof)}" class="w-full h-full object-cover rounded-full" />`;
      slot.title = `Clique para ampliar ou alterar a foto de ${prof}`;
    } else {
      const iconName = prof === 'Casal' ? 'users' : 'user';
      slot.innerHTML = `<i data-lucide="${iconName}" class="w-3.5 h-3.5"></i>`;
      slot.title = `Clique para adicionar foto de ${prof}`;
      refreshIcons(slot);
    }
  });
}

function updateHeaderAndTabs(appState) {
  applyTheme(appState.settings.theme || 'light');
  renderProfileAvatars(appState);

  const activeKey = clampMonthKey(appState.activeMonth || getDefaultMonthKey());
  const nextKey = shiftMonthKeyRaw(activeKey, 1);
  const activeLabel = formatMonthLabel(activeKey, false);
  const nextLabel = formatMonthLabel(nextKey, false);

  // Popular filtro de mês no topo apenas uma vez
  const monthSelect = document.getElementById('monthFilter');
  if (monthSelect) {
    if (monthSelect.options.length === 0) {
      const keys = getAvailableMonthKeys();
      monthSelect.innerHTML = keys.map(mk =>
        `<option value="${mk}" class="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">${formatMonthLabel(mk, false)}</option>`
      ).join('');
    }
    if (monthSelect.value !== activeKey) {
      monthSelect.value = activeKey;
    }
  }

  const prevMonthBtn = document.getElementById('btnPrevMonth');
  if (prevMonthBtn) {
    const atMin = activeKey <= MIN_MONTH_KEY;
    prevMonthBtn.disabled = atMin;
    prevMonthBtn.classList.toggle('opacity-35', atMin);
    prevMonthBtn.classList.toggle('cursor-not-allowed', atMin);
  }
  const nextMonthBtn = document.getElementById('btnNextMonth');
  if (nextMonthBtn) {
    const atMax = activeKey >= MAX_MONTH_KEY;
    nextMonthBtn.disabled = atMax;
    nextMonthBtn.classList.toggle('opacity-35', atMax);
    nextMonthBtn.classList.toggle('cursor-not-allowed', atMax);
  }

  document.querySelectorAll('.active-month-text').forEach(el => {
    el.textContent = activeLabel;
  });
  document.querySelectorAll('.next-month-text').forEach(el => {
    el.textContent = nextLabel;
  });

  const goalFormatted = formatBRL(Number(appState.settings?.investmentGoal) || 250);
  document.querySelectorAll('.investment-goal-text').forEach(el => {
    el.textContent = goalFormatted;
  });

  document.querySelectorAll('.profile-pill').forEach(btn => {
    const isActive = btn.dataset.profile === appState.activeProfile;
    btn.classList.toggle('active', isActive);
    btn.classList.toggle('text-slate-600', !isActive);
    btn.classList.toggle('dark:text-slate-300', !isActive);
    btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
  });

  let activeTabBtn = null;
  document.querySelectorAll('.tab-btn').forEach(btn => {
    const isActive = btn.dataset.tab === appState.activeTab;
    btn.classList.toggle('active', isActive);
    btn.classList.toggle('text-slate-600', !isActive);
    btn.classList.toggle('dark:text-slate-300', !isActive);
    btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
    if (isActive) activeTabBtn = btn;
  });

  if (activeTabBtn && lastScrolledTab !== appState.activeTab) {
    lastScrolledTab = appState.activeTab;
    if (typeof activeTabBtn.scrollIntoView === 'function') {
      activeTabBtn.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }
  }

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

  const unreadNotifs = (appState.notifications || []).filter(n => !n.read).length;
  const notifBadge = document.getElementById('badgeNotifCount');
  if (notifBadge) {
    notifBadge.textContent = unreadNotifs > 99 ? '99+' : unreadNotifs;
    notifBadge.classList.toggle('hidden', unreadNotifs === 0);
  }

  const banner = document.getElementById('demoBanner');
  if (banner) banner.classList.toggle('hidden', appState.bannerDismissed);

  const slider = document.getElementById('spendingLimitSlider');
  if (slider) slider.value = appState.settings.spendingLimitPct;

  const goalInput = document.getElementById('investmentGoalInput');
  if (goalInput && document.activeElement !== goalInput) {
    goalInput.value = appState.settings.investmentGoal;
  }
}

function renderSaldoTab(appState) {
  const activeKey = appState.activeMonth || getDefaultMonthKey();
  const activeMonthLabel = formatMonthLabel(activeKey, false);
  const snap = computeSnapshot(appState, activeKey);
  const proj = compute12MonthProjection(appState);
  const { incomes, expenses, negotiations } = getFilteredData(appState);

  const isPositive = snap.netBalance >= 0;
  const meetsGoal = snap.netBalance >= snap.goal;
  const goalProgress = snap.goal > 0 ? Math.min(100, Math.max(0, (snap.netBalance / snap.goal) * 100)) : 0;

  document.getElementById('saldoKpiGrid').innerHTML = `
    <div class="card-surface p-3 sm:p-4">
      <div class="flex items-center justify-between gap-1 mb-1.5">
        <span class="text-[11px] sm:text-xs font-semibold text-slate-500 dark:text-slate-400 truncate">Receita Mensal</span>
        <span class="p-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 shrink-0"><i data-lucide="arrow-down-left" class="w-3.5 h-3.5 sm:w-4 sm:h-4"></i></span>
      </div>
      <p class="text-[15px] sm:text-xl lg:text-2xl font-extrabold text-slate-900 dark:text-slate-100 tabular-nums leading-tight whitespace-nowrap">${formatBRL(snap.totalIncome)}</p>
      <p class="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-1 truncate">Entradas de ${escapeHtml(appState.activeProfile)}</p>
    </div>

    <div class="card-surface p-3 sm:p-4">
      <div class="flex items-center justify-between gap-1 mb-1.5">
        <span class="text-[11px] sm:text-xs font-semibold text-slate-500 dark:text-slate-400 truncate">Saídas (${escapeHtml(activeMonthLabel)})</span>
        <span class="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 shrink-0"><i data-lucide="arrow-up-right" class="w-3.5 h-3.5 sm:w-4 sm:h-4"></i></span>
      </div>
      <p class="text-[15px] sm:text-xl lg:text-2xl font-extrabold text-slate-900 dark:text-slate-100 tabular-nums leading-tight whitespace-nowrap">${formatBRL(snap.totalOutflow)}</p>
      <p class="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-1 truncate">${snap.totalIncome > 0 ? Math.round((snap.totalOutflow / snap.totalIncome) * 100) : 0}% da receita mensal</p>
    </div>

    <div class="card-surface p-3 sm:p-4 ${isPositive ? 'border-emerald-200 dark:border-emerald-500/40 bg-emerald-50/40 dark:bg-emerald-950/35' : 'border-rose-200 dark:border-rose-500/40 bg-rose-50/50 dark:bg-rose-950/35'}">
      <div class="flex items-center justify-between gap-1 mb-1.5">
        <span class="text-[11px] sm:text-xs font-semibold truncate ${isPositive ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-700 dark:text-rose-300'}">Saldo (${escapeHtml(activeMonthLabel)})</span>
        <span class="p-1.5 rounded-lg shrink-0 ${isPositive ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300' : 'bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300'}">
          <i data-lucide="${isPositive ? 'trending-up' : 'alert-triangle'}" class="w-3.5 h-3.5 sm:w-4 sm:h-4"></i>
        </span>
      </div>
      <p class="text-[15px] sm:text-xl lg:text-2xl font-extrabold tabular-nums leading-tight whitespace-nowrap ${isPositive ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'}">${formatBRL(snap.netBalance)}</p>
      <p class="text-[11px] sm:text-xs ${isPositive ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-700 dark:text-rose-300'} mt-1 font-medium truncate">
        ${meetsGoal ? 'No Verde! Sobra p/ investir.' : isPositive ? `Faltam ${formatBRL(snap.goal - snap.netBalance)} p/ meta.` : 'No Vermelho — atenção.'}
      </p>
    </div>

    <div class="card-surface p-3 sm:p-4 border-teal-200 dark:border-teal-500/35 bg-gradient-to-br from-white to-teal-50/50 dark:from-slate-900 dark:to-teal-950/40">
      <div class="flex items-center justify-between gap-1 mb-1.5">
        <span class="text-[11px] sm:text-xs font-semibold text-teal-800 dark:text-teal-300 truncate">Meta Conjunta</span>
        <span class="p-1.5 rounded-lg bg-teal-100 dark:bg-teal-500/20 text-teal-700 dark:text-teal-300 shrink-0"><i data-lucide="piggy-bank" class="w-3.5 h-3.5 sm:w-4 sm:h-4"></i></span>
      </div>
      <p class="text-[15px] sm:text-xl lg:text-2xl font-extrabold text-teal-800 dark:text-teal-300 tabular-nums leading-tight whitespace-nowrap">${formatBRL(snap.goal)}<span class="text-[10px] sm:text-[11px] font-medium text-teal-600 dark:text-teal-400">/mês</span></p>
      <div class="w-full bg-teal-100 dark:bg-slate-800 h-2 rounded-full mt-2 overflow-hidden">
        <div class="bg-teal-600 dark:bg-teal-400 h-2 rounded-full transition-all duration-300" style="width: ${goalProgress.toFixed(0)}%"></div>
      </div>
      <p class="text-[10px] sm:text-[11px] text-teal-700 dark:text-teal-300 mt-1 font-medium truncate">${goalProgress.toFixed(0)}% da meta coberta</p>
    </div>
  `;

  // Maior Prejuízo Financeiro
  const lossCandidates = [];
  expenses.forEach(exp => {
    if (!isExpenseActiveInMonth(exp, activeKey)) return;
    const val = getExpenseAmountForMonth(exp, activeKey);
    const debtStatus = exp.isDebt ? getDebtStatusForMonth(exp, activeKey) : null;
    if (exp.isDebt && debtStatus.isActive) {
      const d = computeExpenseInterestIof(exp, activeKey);
      lossCandidates.push({
        title: exp.name,
        owner: exp.owner,
        monthlyHit: val,
        reason: `Dívida com juros de ${exp.interestRate}% a.m. ${exp.hasIof ? '+ IOF' : ''}. Você paga ~${formatBRL(d.monthlyInterestIof)}/mês só em encargos.`,
        type: 'Dívida Cara'
      });
    } else if (exp.limit > 0 && val > exp.limit) {
      const excess = val - exp.limit;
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
          <span class="text-xs font-bold px-2 py-0.5 rounded bg-rose-600 dark:bg-rose-500 text-white">${escapeHtml(topLoss.type)}</span>
          <span class="text-xs font-medium text-slate-500 dark:text-slate-400">${escapeHtml(topLoss.owner)}</span>
        </div>
        <h4 class="text-lg font-extrabold text-slate-900 dark:text-slate-100 mt-1.5">${escapeHtml(topLoss.title)}</h4>
        <p class="text-2xl font-extrabold text-rose-600 dark:text-rose-400 mt-0.5">${formatBRL(topLoss.monthlyHit)}<span class="text-xs font-medium text-slate-500 dark:text-slate-400">/mês de impacto</span></p>
        <p class="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">${escapeHtml(topLoss.reason)}</p>
      </div>
      ${secondLoss ? `
        <div class="p-3 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-rose-200/80 dark:border-rose-500/25 text-xs text-slate-700 dark:text-slate-300">
          <span class="font-bold text-slate-900 dark:text-slate-100">2º maior vazamento:</span> ${escapeHtml(secondLoss.title)} (${escapeHtml(secondLoss.owner)}) &mdash; <strong class="text-rose-600 dark:text-rose-400">${formatBRL(secondLoss.monthlyHit)}/mês</strong>.
        </div>
      ` : ''}
    `;
  } else {
    lossShareBadge.textContent = 'Sob controle';
    lossContainer.innerHTML = `
      <div class="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-500/30 text-emerald-900 dark:text-emerald-200 text-sm">
        <strong>Excelente!</strong> Não há dívidas ativas ou gastos estourando o limite neste perfil. Mantenha o aporte de ${formatBRL(snap.goal)}/mês na conta conjunta.
      </div>
    `;
  }

  // Receitas (ao lado de Maior Prejuízo Financeiro)
  const totalIncEl = document.getElementById('saldoTotalIncome');
  if (totalIncEl) totalIncEl.textContent = formatBRL(snap.totalIncome);
  const incContainer = document.getElementById('incomeList');
  if (incContainer) {
    if (incomes.length === 0) {
      incContainer.innerHTML = `<p class="text-sm text-slate-500 dark:text-slate-400 sm:col-span-2">Nenhuma receita cadastrada para ${escapeHtml(appState.activeProfile)}.</p>`;
    } else {
      incContainer.innerHTML = incomes.map(inc => {
        const isActive = isIncomeActiveInMonth(inc, snap.monthKey);
        const monthsLabel = formatIncomeMonthsSummary(inc.months);
        const categoryLabel = inc.category || 'Salário';
        const cardCls = isActive
          ? 'border-emerald-200 dark:border-emerald-500/30 bg-emerald-50/40 dark:bg-emerald-950/25'
          : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 opacity-65';
        return `
          <div class="p-3.5 rounded-xl border ${cardCls} flex items-center justify-between gap-2">
            <div class="min-w-0">
              <div class="flex items-center gap-1.5 flex-wrap">
                <span class="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">${escapeHtml(inc.name)}</span>
                <span class="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300">${escapeHtml(inc.owner)}</span>
                <span class="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-500/15 border border-indigo-200 dark:border-indigo-500/30 text-indigo-700 dark:text-indigo-300">${escapeHtml(categoryLabel)}</span>
                ${!isActive ? `<span class="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-200/80 dark:bg-slate-800 text-slate-600 dark:text-slate-400">Fora de ${escapeHtml(activeMonthLabel)}</span>` : ''}
              </div>
              <div class="flex items-baseline gap-2 flex-wrap mt-1">
                <p class="text-base font-extrabold ${isActive ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'}">${formatBRL(inc.amount)}</p>
                <span class="text-[11px] text-slate-500 dark:text-slate-400 inline-flex items-center gap-1">
                  <i data-lucide="calendar" class="w-3 h-3"></i>
                  ${escapeHtml(monthsLabel)}
                </span>
              </div>
            </div>
            <div class="flex items-center gap-1 shrink-0">
              <button type="button" data-action="edit-income" data-id="${inc.id}" class="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-white dark:hover:bg-slate-800" title="Editar">
                <i data-lucide="pencil" class="w-4 h-4"></i>
              </button>
              <button type="button" data-action="delete-income" data-id="${inc.id}" class="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-white dark:hover:bg-slate-800" title="Excluir">
                <i data-lucide="trash-2" class="w-4 h-4"></i>
              </button>
            </div>
          </div>
        `;
      }).join('');
    }
  }

  // Plano de Ação Vermelho -> Verde
  const statusBadge = document.getElementById('redToGreenStatusBadge');
  if (meetsGoal) {
    statusBadge.textContent = 'NO VERDE';
    statusBadge.className = 'text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30';
  } else if (isPositive) {
    statusBadge.textContent = 'EM TRANSIÇÃO';
    statusBadge.className = 'text-xs font-bold px-2.5 py-1 rounded-full bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30';
  } else {
    statusBadge.textContent = 'NO VERMELHO';
    statusBadge.className = 'text-xs font-bold px-2.5 py-1 rounded-full bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-500/30';
  }

  const steps = [];
  if (snap.potentialCutsTotal > 0) {
    const names = snap.overLimitItems.slice(0, 3).map(i => i.name).join(', ');
    steps.push({
      color: 'amber',
      title: `Cortar ${formatBRL(snap.potentialCutsTotal)}/mês nos gastos acima do teto`,
      desc: `Ajuste ${names} para o limite recomendado na aba Despesas Casal para liberar folga no orçamento.`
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
    .filter(e => e.isDebt && isExpenseActiveInMonth(e, activeKey))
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
    amber: 'bg-amber-50 dark:bg-amber-950/35 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-500/30',
    emerald: 'bg-emerald-50 dark:bg-emerald-950/35 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30',
    rose: 'bg-rose-50 dark:bg-rose-950/35 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-500/30',
    teal: 'bg-teal-50 dark:bg-teal-950/35 text-teal-800 dark:text-teal-300 border-teal-200 dark:border-teal-500/30'
  };

  document.getElementById('actionPlanList').innerHTML = steps.map((s, idx) => `
    <div class="flex items-start gap-3 p-3 rounded-xl border ${colorMap[s.color]}">
      <div class="w-7 h-7 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0 font-bold text-xs">
        ${idx + 1}
      </div>
      <div class="text-xs sm:text-sm">
        <p class="font-bold text-slate-900 dark:text-slate-100">${escapeHtml(s.title)}</p>
        <p class="text-slate-600 dark:text-slate-300 mt-0.5 leading-snug">${escapeHtml(s.desc)}</p>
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
    if (exp.isDebt && isExpenseActiveInMonth(exp, activeKey)) {
      const st = getDebtStatusForMonth(exp, activeKey);
      if (st.isActive) {
        const val = getExpenseAmountForMonth(exp, activeKey);
        allActiveDebts.push({
          name: exp.name,
          owner: exp.owner,
          remainingInstallments: st.remainingAtMonth,
          remainingBalance: val * st.remainingAtMonth,
          installment: val,
          rate: exp.interestRate,
          isNear: st.remainingAtMonth <= 2
        });
      }
    }
  });

  allActiveDebts.sort((a, b) => {
    if (a.isNear !== b.isNear) return a.isNear ? -1 : 1;
    return b.rate - a.rate;
  });

  const payoffContainer = document.getElementById('payoffRecsList');
  if (allActiveDebts.length === 0) {
    payoffContainer.innerHTML = `
      <div class="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-500/30 text-sm text-emerald-800 dark:text-emerald-200">
        Parabéns! Nenhuma dívida pendente encontrada para <strong>${escapeHtml(appState.activeProfile)}</strong>.
      </div>
    `;
  } else {
    payoffContainer.innerHTML = allActiveDebts.slice(0, 4).map(d => `
      <div class="p-3.5 rounded-xl border ${d.isNear ? 'border-amber-300 dark:border-amber-500/40 bg-amber-50/60 dark:bg-amber-950/25' : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60'}">
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-2 flex-wrap">
            <span class="text-xs font-bold text-slate-900 dark:text-slate-100">${escapeHtml(d.name)}</span>
            <span class="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300">${escapeHtml(d.owner)}</span>
            ${d.isNear ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500 text-white dark:text-slate-950">PERTO DE QUITAR</span>` : ''}
          </div>
          <span class="text-xs font-bold text-slate-800 dark:text-slate-200">${d.remainingInstallments}x rest.</span>
        </div>
        <p class="text-xs text-slate-600 dark:text-slate-300 mt-1.5">
          ${d.isNear
            ? `<strong>Recomendação:</strong> Restam só <strong class="text-amber-800 dark:text-amber-300">${formatBRL(d.remainingBalance)}</strong>. Antecipe a quitação para pedir desconto nos juros e liberar <strong class="text-emerald-700 dark:text-emerald-300">${formatBRL(d.installment)}/mês</strong> no caixa.`
            : `<strong>Juros ${d.rate}% a.m.:</strong> Evite atrasar. Assim que quitar as menores, direcione a sobra para abater o saldo restante de <strong class="text-slate-900 dark:text-slate-100">${formatBRL(d.remainingBalance)}</strong>.`
          }
        </p>
      </div>
    `).join('');
  }

  // Resumo de Valores da Projeção (Próximos 12 Meses)
  const summaryStrip = document.getElementById('projectionSummaryStrip');
  if (summaryStrip && proj.rows.length > 0) {
    const totalOutflow12 = proj.rows.reduce((a, r) => a + r.outflow, 0);
    const avgBalance12 = proj.rows.reduce((a, r) => a + r.balance, 0) / proj.rows.length;
    const bestRow = proj.rows.reduce((best, r) => (r.balance > best.balance ? r : best), proj.rows[0]);
    const finalAcc = proj.rows[proj.rows.length - 1].accumulatedInvestment;
    summaryStrip.innerHTML = `
      <div class="p-2.5 rounded-xl bg-rose-50/60 dark:bg-rose-950/30 border border-rose-200/70 dark:border-rose-500/25">
        <span class="block text-[10px] font-semibold uppercase text-rose-700 dark:text-rose-300">Despesas (12m)</span>
        <strong class="text-xs sm:text-sm font-extrabold text-rose-700 dark:text-rose-400">${formatBRL(totalOutflow12)}</strong>
      </div>
      <div class="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800">
        <span class="block text-[10px] font-semibold uppercase text-slate-500 dark:text-slate-400">Saldo Médio/Mês</span>
        <strong class="text-xs sm:text-sm font-extrabold ${avgBalance12 >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}">${formatBRL(avgBalance12)}</strong>
      </div>
      <div class="p-2.5 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-500/25">
        <span class="block text-[10px] font-semibold uppercase text-emerald-700 dark:text-emerald-300">Melhor Mês (${escapeHtml(bestRow.label)})</span>
        <strong class="text-xs sm:text-sm font-extrabold ${bestRow.balance >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}">${formatBRL(bestRow.balance)}</strong>
      </div>
      <div class="p-2.5 rounded-xl bg-teal-50/60 dark:bg-teal-950/30 border border-teal-200/70 dark:border-teal-500/25">
        <span class="block text-[10px] font-semibold uppercase text-teal-700 dark:text-teal-300">Conta Conjunta (12m)</span>
        <strong class="text-xs sm:text-sm font-extrabold text-teal-800 dark:text-teal-300">${formatBRL(finalAcc)}</strong>
      </div>
    `;
  }

  // Projeção Mensal
  const greenPill = document.getElementById('greenMonthPill');
  if (proj.firstGreenMonth) {
    greenPill.textContent = `Meta R$ ${snap.goal}/mês atingida em: ${proj.firstGreenMonth}`;
    greenPill.className = 'text-xs font-semibold px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30 self-start sm:self-auto';
  } else {
    greenPill.textContent = 'Ative cortes ou negocie juros para virar verde';
    greenPill.className = 'text-xs font-semibold px-3 py-1 rounded-full bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-500/30 self-start sm:self-auto';
  }

  document.getElementById('projectionTableBody').innerHTML = proj.rows.map(r => `
    <tr class="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition">
      <td class="py-2.5 px-3 font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap">${escapeHtml(r.label)}</td>
      <td class="py-2.5 px-3 text-right text-slate-600 dark:text-slate-400 tabular-nums whitespace-nowrap">${formatBRL(r.income)}</td>
      <td class="py-2.5 px-3 text-right text-slate-700 dark:text-slate-300 font-medium tabular-nums whitespace-nowrap">${formatBRL(r.outflow)}</td>
      <td class="py-2.5 px-3 text-right font-bold tabular-nums whitespace-nowrap ${r.balance >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}">${formatBRL(r.balance)}</td>
      <td class="py-2.5 px-3 text-right font-semibold text-teal-700 dark:text-teal-400 tabular-nums whitespace-nowrap">${formatBRL(r.monthlyContribution)}</td>
      <td class="py-2.5 px-3 text-right font-bold text-slate-900 dark:text-slate-100 tabular-nums whitespace-nowrap">${formatBRL(r.accumulatedInvestment)}</td>
      <td class="py-2.5 px-3 text-center whitespace-nowrap">
        <span class="px-2 py-0.5 rounded-full text-[11px] font-bold ${r.isGreen ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300' : r.balance >= 0 ? 'bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300' : 'bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300'}">
          ${r.isGreen ? 'Verde' : r.balance >= 0 ? 'Positivo' : 'Vermelho'}
        </span>
      </td>
    </tr>
  `).join('');

  renderCharts(snap, proj.rows);
}

function renderMetaTab(appState) {
  const activeKey = clampMonthKey(appState.activeMonth || getDefaultMonthKey());
  const activeLabel = formatMonthLabel(activeKey, false);
  const snap = computeSnapshot(appState, activeKey);
  const proj = compute12MonthProjection(appState);
  const finalAcc = proj.rows.length > 0 ? proj.rows[proj.rows.length - 1].accumulatedInvestment : 0;

  const depositsMap = (appState.settings && appState.settings.jointDeposits && typeof appState.settings.jointDeposits === 'object')
    ? appState.settings.jointDeposits
    : {};
  const depositedThisMonth = Number(depositsMap[activeKey]) || 0;
  const depositEntries = Object.entries(depositsMap).filter(([, v]) => Number(v) > 0);
  const totalInvested = depositEntries.reduce((sum, [, v]) => sum + (Number(v) || 0), 0);
  const monthsWithDeposit = depositEntries.length;

  const monthGoalPct = snap.goal > 0 ? Math.min(100, Math.max(0, (depositedThisMonth / snap.goal) * 100)) : 0;
  const annualGoal = snap.goal * 12;
  const annualPct = annualGoal > 0 ? Math.min(100, Math.max(0, (totalInvested / annualGoal) * 100)) : 0;

  const summaryEl = document.getElementById('metaSummaryGrid');
  if (summaryEl) {
    summaryEl.innerHTML = `
      <div class="card-surface p-4 border-teal-200 dark:border-teal-500/35 bg-gradient-to-br from-white to-teal-50/50 dark:from-slate-900 dark:to-teal-950/40 flex flex-col justify-between gap-2">
        <div>
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs font-semibold text-teal-800 dark:text-teal-300">Meta Mensal (${escapeHtml(appState.activeProfile)})</span>
            <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-100 dark:bg-teal-500/20 text-teal-800 dark:text-teal-200">${escapeHtml(activeLabel)}</span>
          </div>
          <p class="text-2xl font-extrabold text-teal-800 dark:text-teal-300 mt-1 tabular-nums">${formatBRL(snap.goal)}<span class="text-xs font-medium text-teal-600 dark:text-teal-400">/mês</span></p>
          <p class="text-xs text-slate-600 dark:text-slate-300 mt-1">
            Depositado em ${escapeHtml(activeLabel)}: <strong class="text-teal-700 dark:text-teal-300 tabular-nums">${formatBRL(depositedThisMonth)}</strong>
          </p>
          <div class="w-full bg-teal-100 dark:bg-slate-800 h-2 rounded-full mt-2 overflow-hidden">
            <div class="bg-teal-600 dark:bg-teal-400 h-2 rounded-full transition-all duration-300" style="width: ${monthGoalPct.toFixed(0)}%"></div>
          </div>
          <p class="text-[11px] text-teal-700 dark:text-teal-300 mt-1 font-medium">${monthGoalPct.toFixed(0)}% da meta depositada em ${escapeHtml(activeLabel)}</p>
        </div>
        <div class="flex items-center gap-1.5 pt-1">
          <button type="button" data-action="add-joint-deposit" class="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-teal-600 dark:bg-teal-500 hover:bg-teal-700 dark:hover:bg-teal-400 text-white dark:text-slate-950 text-xs font-bold shadow-sm transition cursor-pointer">
            <i data-lucide="plus" class="w-3.5 h-3.5 pointer-events-none"></i>
            <span class="pointer-events-none">Depositar</span>
          </button>
          ${depositedThisMonth > 0 ? `
            <button type="button" data-action="edit-joint-deposit" class="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-semibold transition cursor-pointer" title="Ajustar valor depositado em ${escapeHtml(activeLabel)}">
              Ajustar
            </button>
          ` : ''}
        </div>
      </div>

      <div class="card-surface p-4 border-emerald-200 dark:border-emerald-500/35 bg-gradient-to-br from-white to-emerald-50/50 dark:from-slate-900 dark:to-emerald-950/35 flex flex-col justify-between">
        <div>
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs font-semibold text-emerald-800 dark:text-emerald-300">Total Investido até o Momento</span>
            <span class="p-1.5 rounded-lg bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300"><i data-lucide="piggy-bank" class="w-3.5 h-3.5"></i></span>
          </div>
          <p class="text-2xl font-extrabold text-emerald-700 dark:text-emerald-300 mt-1">${formatBRL(totalInvested)}</p>
          <div class="w-full bg-emerald-100 dark:bg-slate-800 h-2 rounded-full mt-2 overflow-hidden">
            <div class="bg-emerald-600 dark:bg-emerald-400 h-2 rounded-full transition-all duration-300" style="width: ${annualPct.toFixed(0)}%"></div>
          </div>
          <p class="text-[11px] text-emerald-700 dark:text-emerald-300 mt-1 font-medium">
            ${monthsWithDeposit > 0
              ? `${monthsWithDeposit} ${monthsWithDeposit === 1 ? 'mês' : 'meses'} com depósito &bull; ${annualPct.toFixed(0)}% da meta anual`
              : 'Nenhum depósito registrado ainda'}
          </p>
        </div>
        <p class="text-[11px] text-slate-500 dark:text-slate-400 mt-2">Meta anual: <strong class="text-slate-700 dark:text-slate-200">${formatBRL(annualGoal)}</strong></p>
      </div>

      <div class="card-surface p-4 flex flex-col justify-between">
        <div>
          <span class="text-xs font-semibold text-slate-500 dark:text-slate-400">Teto de Gastos (${appState.settings.spendingLimitPct}% da receita)</span>
          <p class="text-2xl font-extrabold text-indigo-700 dark:text-indigo-300 mt-1">${formatBRL(snap.spendingLimitValue)}</p>
          <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">Gasto atual: <strong class="text-slate-800 dark:text-slate-200">${formatBRL(snap.totalOutflow)}</strong></p>
        </div>
        <p class="text-[11px] text-slate-400 dark:text-slate-500 mt-2">Receita em ${escapeHtml(activeLabel)}: ${formatBRL(snap.totalIncome)}</p>
      </div>

      <div class="card-surface p-4 flex flex-col justify-between">
        <div>
          <span class="text-xs font-semibold text-slate-500 dark:text-slate-400">Acumulado Estimado (12 Meses)</span>
          <p class="text-2xl font-extrabold text-emerald-700 dark:text-emerald-400 mt-1">${formatBRL(finalAcc)}</p>
          <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">${proj.firstGreenMonth ? `Meta atingida a partir de ${proj.firstGreenMonth}` : 'Ajuste gastos para começar a acumular'}</p>
        </div>
        <p class="text-[11px] text-slate-400 dark:text-slate-500 mt-2">Projeção automática com base no saldo</p>
      </div>
    `;
  }

  const limitPct = Number(appState.settings.spendingLimitPct) || 75;
  const sliderEl = document.getElementById('spendingLimitSlider');
  if (sliderEl && String(sliderEl.value) !== String(limitPct)) {
    sliderEl.value = String(limitPct);
  }

  document.querySelectorAll('[data-action="set-spending-limit"]').forEach(btn => {
    const btnPct = parseInt(btn.dataset.pct, 10);
    if (!Number.isFinite(btnPct)) return;
    const isActive = btnPct === limitPct;
    btn.classList.toggle('text-indigo-700', isActive);
    btn.classList.toggle('dark:text-indigo-300', isActive);
    btn.classList.toggle('font-bold', isActive);
  });

  const pctEl = document.getElementById('limitPctDisplay');
  const valEl = document.getElementById('limitValueDisplay');
  const barEl = document.getElementById('limitComparisonBar');
  if (pctEl) pctEl.textContent = `${limitPct}% da receita`;
  if (valEl) valEl.textContent = formatBRL(snap.spendingLimitValue);

  if (barEl) {
    const usedPctOfLimit = snap.spendingLimitValue > 0 ? Math.min(130, (snap.totalOutflow / snap.spendingLimitValue) * 100) : 0;
    const overLimit = snap.totalIncome > 0 && snap.totalOutflow > snap.spendingLimitValue;
    const statusText = snap.totalIncome <= 0
      ? 'Cadastre uma receita para calcular o teto em R$'
      : overLimit
        ? `Excedeu ${formatBRL(snap.totalOutflow - snap.spendingLimitValue)}`
        : `Dentro do teto (folga ${formatBRL(snap.spendingLimitValue - snap.totalOutflow)})`;

    barEl.innerHTML = `
      <div class="flex justify-between gap-2 text-xs mb-1 flex-wrap">
        <span class="text-slate-600 dark:text-slate-400">Gasto (${escapeHtml(activeLabel)}): <strong class="text-slate-900 dark:text-slate-100">${formatBRL(snap.totalOutflow)}</strong></span>
        <span class="font-bold ${snap.totalIncome <= 0 ? 'text-slate-500 dark:text-slate-400' : overLimit ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}">
          ${statusText}
        </span>
      </div>
      <div class="w-full h-2.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
        <div class="h-2.5 rounded-full transition-all duration-300 ${overLimit ? 'bg-rose-500' : 'bg-emerald-500'}" style="width: ${Math.min(100, usedPctOfLimit)}%"></div>
      </div>
    `;
  }
}

function renderBankLogoSvg(theme, fallbackName) {
  const id = theme && theme.id;
  if (id === 'nubank') {
    return `
      <svg viewBox="0 0 64 30" class="h-6 w-auto text-white shrink-0" fill="none" aria-label="Nubank">
        <path d="M5 26V13.5C5 8.5 8.6 5 13.5 5C18.4 5 22 8.5 22 13.5V26" stroke="currentColor" stroke-width="5.2" stroke-linecap="round"/>
        <path d="M34 5V17.5C34 22.5 37.6 26 42.5 26C47.4 26 51 22.5 51 17.5V5" stroke="currentColor" stroke-width="5.2" stroke-linecap="round"/>
      </svg>
    `;
  }
  if (id === 'neon') {
    return `
      <svg viewBox="0 0 118 28" class="h-5 w-auto text-white shrink-0" fill="none" aria-label="Neon">
        <path d="M5 23V14.5C5 9.2 9.1 5.5 14.2 5.5C19.3 5.5 23.4 9.2 23.4 14.5V23" stroke="currentColor" stroke-width="4.6" stroke-linecap="round"/>
        <path d="M47 18.8C45.3 21.4 42.4 23 39 23C33.7 23 29.8 19.2 29.8 14.2C29.8 9.2 33.7 5.5 38.9 5.5C44.1 5.5 47.6 9 47.6 13.8H35.5" stroke="currentColor" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="64.5" cy="14.2" r="8.8" stroke="currentColor" stroke-width="4.6"/>
        <path d="M81 23V14.5C81 9.2 85.1 5.5 90.2 5.5C95.3 5.5 99.4 9.2 99.4 14.5V23" stroke="currentColor" stroke-width="4.6" stroke-linecap="round"/>
      </svg>
    `;
  }
  if (id === 'sicredi') {
    return `
      <span class="inline-flex items-center gap-1.5 text-white shrink-0">
        <svg viewBox="0 0 28 28" class="w-5 h-5 shrink-0" fill="currentColor" aria-hidden="true">
          <path d="M14 2.5C16.2 2.5 18 4.4 17.2 7.2L15.4 12.2L13.1 11.4L14 2.5Z"/>
          <path d="M22.2 6C23.8 7.6 23.6 10.2 21.1 11.5L16.3 13.8L15.2 11.7L22.2 6Z"/>
          <path d="M25.5 14C25.5 16.2 23.6 18 20.8 17.2L15.8 15.4L16.6 13.1L25.5 14Z"/>
          <path d="M22 22.2C20.4 23.8 17.8 23.6 16.5 21.1L14.2 16.3L16.3 15.2L22 22.2Z"/>
          <path d="M14 25.5C11.8 25.5 10 23.6 10.8 20.8L12.6 15.8L14.9 16.6L14 25.5Z"/>
          <path d="M5.8 22C4.2 20.4 4.4 17.8 6.9 16.5L11.7 14.2L12.8 16.3L5.8 22Z"/>
          <path d="M2.5 14C2.5 11.8 4.4 10 7.2 10.8L12.2 12.6L11.4 14.9L2.5 14Z"/>
          <path d="M6 5.8C7.6 4.2 10.2 4.4 11.5 6.9L13.8 11.7L11.7 12.8L6 5.8Z"/>
        </svg>
        <span class="text-lg font-extrabold tracking-tight leading-none">Sicredi</span>
      </span>
    `;
  }
  if (id === 'mercadopago') {
    return `
      <span class="inline-flex flex-col leading-[0.95] text-slate-200 font-extrabold tracking-tight text-sm shrink-0">
        <span>mercado</span>
        <span>pago</span>
      </span>
    `;
  }
  const label = (theme && theme.mark) || fallbackName || 'Cartão';
  const cls = (theme && theme.markClass) || 'text-base font-extrabold leading-none';
  return `<span class="${cls}">${escapeHtml(label)}</span>`;
}

function renderCardNetworkBadge(network, isLight) {
  if (network === 'visa') {
    return `<span class="text-sm font-black italic tracking-wider leading-none ${isLight ? 'text-slate-900' : 'text-white/95'}">VISA</span>`;
  }
  return `
    <span class="inline-flex items-center -space-x-2 shrink-0" aria-hidden="true">
      <span class="w-5 h-5 rounded-full bg-[#EB001B]"></span>
      <span class="w-5 h-5 rounded-full bg-[#F79E1B]/95"></span>
    </span>
  `;
}

function renderContactlessSvg(isLight) {
  return `
    <svg viewBox="0 0 24 24" class="w-4 h-4 ${isLight ? 'text-slate-900/75' : 'text-white/85'} shrink-0" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" aria-hidden="true">
      <path d="M8.5 9.5a4 4 0 0 1 0 5"/>
      <path d="M12 7a7.5 7.5 0 0 1 0 10"/>
      <path d="M15.5 4.5a11 11 0 0 1 0 15"/>
    </svg>
  `;
}

function renderCardWatermark(theme) {
  if (!theme) return '';
  if (theme.id === 'mercadopago') {
    return `
      <div class="bank-card-watermark flex items-center justify-center">
        <svg viewBox="0 0 140 90" class="w-40 h-auto opacity-[0.09] text-white" fill="none" stroke="currentColor" stroke-width="3.5" aria-hidden="true">
          <ellipse cx="70" cy="45" rx="58" ry="34"/>
          <path d="M26 48c12-10 26-14 44-4 14 8 28 4 44-8" stroke-linecap="round"/>
          <path d="M46 56c10 7 24 9 38 1" stroke-linecap="round"/>
        </svg>
      </div>
    `;
  }
  if (theme.id === 'sicredi') {
    return `
      <div class="bank-card-watermark flex items-center justify-center">
        <svg viewBox="0 0 100 100" class="w-44 h-44 -ml-10 opacity-[0.08] text-black" fill="currentColor" aria-hidden="true">
          <circle cx="50" cy="22" r="14"/>
          <circle cx="76" cy="40" r="14"/>
          <circle cx="66" cy="72" r="14"/>
          <circle cx="34" cy="72" r="14"/>
          <circle cx="24" cy="40" r="14"/>
        </svg>
      </div>
    `;
  }
  return '';
}

function renderBankCardHtml(card, appState, activeKey, options = {}) {
  const safeActiveKey = clampMonthKey(activeKey || appState.activeMonth || getDefaultMonthKey());
  const nextKey = shiftMonthKeyRaw(safeActiveKey, 1);
  const activeLabel = formatMonthLabel(safeActiveKey, false);
  const nextLabel = formatMonthLabel(nextKey, false);
  const showMonthDiff = Boolean(options.showMonthDiff);

  const u = options.usage || computeCardUsage(card, appState.expenses, safeActiveKey);
  const diff = u.nextMonthCommitted - u.monthlyCommitted;
  const theme = typeof resolveCardTheme === 'function' ? resolveCardTheme(card) : {
    id: 'padrao', label: 'Cartão', mark: '', markClass: 'text-base font-extrabold', tier: 'crédito',
    network: 'mastercard', hasChip: true, hasContactless: true,
    dotColor: '#475569', gradient: 'linear-gradient(135deg, #334155 0%, #1e293b 58%, #0f172a 100%)', isLight: false
  };
  const isLight = Boolean(theme.isLight);
  const textMain = isLight ? 'text-slate-900' : 'text-white';
  const textSub = isLight ? 'text-slate-800/80' : 'text-white/80';
  const pillCls = isLight
    ? 'bg-slate-900/10 border-slate-900/15 text-slate-900'
    : 'bg-white/15 border-white/25 text-white';
  const tileCls = isLight
    ? 'bg-white/60 border-slate-900/10'
    : 'bg-black/25 border-white/15';
  const actionBtnCls = isLight
    ? 'text-slate-800/80 hover:text-slate-950 hover:bg-slate-900/10'
    : 'text-white/85 hover:text-white hover:bg-white/15';
  const trackCls = isLight ? 'bg-slate-900/15' : 'bg-black/30';
  const barCls = u.isOverBank
    ? 'bg-rose-400'
    : u.isOverSafe
    ? 'bg-amber-300'
    : (isLight ? 'bg-slate-900' : 'bg-white');
  const freeValCls = u.isOverBank
    ? (isLight ? 'text-rose-700' : 'text-rose-200')
    : (isLight ? 'text-emerald-800' : 'text-emerald-200');
  const borderAlertCls = u.isOverBank
    ? 'ring-2 ring-rose-500 ring-offset-2 ring-offset-white dark:ring-offset-slate-950'
    : u.isInvoicePaid
    ? 'ring-2 ring-emerald-400 ring-offset-2 ring-offset-white dark:ring-offset-slate-950'
    : u.isOverSafe
    ? 'ring-2 ring-amber-400 ring-offset-2 ring-offset-white dark:ring-offset-slate-950'
    : 'border border-black/10 dark:border-white/10';
  const showCardNameSeparately = theme.mark
    && card.name.trim().toLowerCase() !== theme.mark.trim().toLowerCase()
    && card.name.trim().toLowerCase() !== theme.label.trim().toLowerCase();

  const cardActionTitle = u.activeLinkedCount === 0
    ? `Nenhuma despesa ativa no cartão ${card.name} em ${activeLabel}`
    : u.isInvoicePaid
    ? `Fatura de ${activeLabel} paga — clique para desmarcar as ${u.activeLinkedCount} despesa${u.activeLinkedCount === 1 ? '' : 's'} deste cartão`
    : `Clique no cartão para marcar todas as ${u.activeLinkedCount} despesa${u.activeLinkedCount === 1 ? '' : 's'} como pagas em ${activeLabel}`;

  const paymentStatusRowHtml = u.activeLinkedCount === 0
    ? `
      <div class="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-[11px] pt-0.5">
        <span class="${textSub} inline-flex items-center gap-1.5">
          <i data-lucide="minus-circle" class="w-3.5 h-3.5 shrink-0 opacity-75 pointer-events-none"></i>
          <span>Sem lançamentos em ${escapeHtml(activeLabel)}</span>
        </span>
      </div>
    `
    : u.isInvoicePaid
    ? `
      <div class="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-[11px] pt-0.5">
        <span class="inline-flex items-center gap-1.5 font-extrabold px-2.5 py-0.5 rounded-full bg-emerald-500 text-white shadow-sm shrink-0 whitespace-nowrap">
          <i data-lucide="check-circle-2" class="w-3.5 h-3.5 shrink-0 pointer-events-none"></i>
          <span>FATURA PAGA (${u.paidCount}/${u.activeLinkedCount})</span>
        </span>
        <span class="${textSub} text-[10px] font-medium whitespace-nowrap">Toque p/ desmarcar</span>
      </div>
    `
    : `
      <div class="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-[11px] pt-0.5">
        <span class="inline-flex items-center gap-1.5 font-bold px-2.5 py-0.5 rounded-full border backdrop-blur-sm shrink-0 whitespace-nowrap ${pillCls}">
          <i data-lucide="check-circle-2" class="w-3.5 h-3.5 shrink-0 pointer-events-none"></i>
          <span>${u.paidCount > 0 ? `${u.paidCount}/${u.activeLinkedCount} pagas` : `Pagar fatura (${u.activeLinkedCount})`}</span>
        </span>
        <span class="${textSub} text-[10px] font-medium whitespace-nowrap">Toque p/ pagar</span>
      </div>
    `;

  const diffPillHtml = showMonthDiff ? `
    <span class="font-bold px-2 py-0.5 rounded-full shrink-0 tabular-nums whitespace-nowrap ${
      diff > 0
        ? 'bg-rose-500/90 text-white'
        : diff < 0
        ? 'bg-emerald-500/90 text-slate-950'
        : (isLight ? 'bg-slate-900/10 text-slate-900' : 'bg-white/20 text-white')
    }">
      ${diff > 0 ? `+${formatBRL(diff)}` : diff < 0 ? formatBRL(diff) : 'Igual'}
    </span>
  ` : '';

  const footerHtml = showMonthDiff
    ? `
      <span class="${textSub} whitespace-nowrap">${escapeHtml(activeLabel)} &rarr; ${escapeHtml(nextLabel)}</span>
      ${diffPillHtml}
    `
    : (card.safeLimit > 0 ? `
      <span class="${textSub} whitespace-nowrap">Teto seguro: <strong class="${textMain} tabular-nums">${formatBRL(card.safeLimit)}/mês</strong></span>
      <span class="font-bold px-2 py-0.5 rounded-full shrink-0 tabular-nums whitespace-nowrap ${u.isOverSafe ? 'bg-amber-400 text-slate-950' : (isLight ? 'bg-slate-900/10 text-slate-900' : 'bg-white/20 text-white')}">
        ${u.isOverSafe ? `Passou ${formatBRL(Math.abs(u.remainingSafeLimit))}` : `Folga ${formatBRL(u.remainingSafeLimit)}`}
      </span>
    ` : `
      <span class="${textSub}">${u.linkedCount} lançamento${u.linkedCount === 1 ? '' : 's'} em ${escapeHtml(activeLabel)}</span>
      <span class="font-semibold ${textSub}">${escapeHtml(theme.label)}</span>
    `);

  return `
    <div data-action="toggle-card-paid" data-id="${escapeHtml(card.id)}" role="button" tabindex="0" aria-pressed="${u.isInvoicePaid ? 'true' : 'false'}" aria-label="${escapeHtml(cardActionTitle)}" title="${escapeHtml(cardActionTitle)}" class="bank-card ${isLight ? 'bank-card-light' : ''} ${borderAlertCls} ${textMain} p-3.5 sm:p-5 flex flex-col justify-between gap-3 cursor-pointer select-none active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:ring-offset-2" style="background: ${theme.gradient};">
      ${renderCardWatermark(theme)}
      <div class="relative z-10 space-y-3">
        <!-- Topo do Cartão: Logo do Banco + Perfil + Ações -->
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-2 min-w-0">
            ${renderBankLogoSvg(theme, card.name)}
            <span class="text-[10px] font-bold px-2 py-0.5 rounded-full border backdrop-blur-sm shrink-0 ${pillCls}">${escapeHtml(card.owner)}</span>
          </div>
          <div class="flex items-center gap-1 shrink-0">
            <button type="button" data-action="edit-card" data-id="${escapeHtml(card.id)}" class="w-7 h-7 inline-flex items-center justify-center rounded-lg transition-colors cursor-pointer ${actionBtnCls}" title="Editar cartão">
              <i data-lucide="pencil" class="w-3.5 h-3.5 pointer-events-none"></i>
            </button>
            <button type="button" data-action="delete-card" data-id="${escapeHtml(card.id)}" class="w-7 h-7 inline-flex items-center justify-center rounded-lg transition-colors cursor-pointer ${actionBtnCls}" title="Excluir cartão">
              <i data-lucide="trash-2" class="w-3.5 h-3.5 pointer-events-none"></i>
            </button>
          </div>
        </div>

        <!-- Chip / Aproximação + Categoria / Bandeira -->
        <div class="flex items-center justify-between gap-2 min-h-[24px]">
          <div class="flex items-center gap-2 min-w-0">
            ${theme.hasChip ? `<div class="bank-card-chip" aria-hidden="true"></div>` : ''}
            ${theme.hasContactless ? renderContactlessSvg(isLight) : ''}
            ${showCardNameSeparately ? `<span class="text-xs font-bold truncate ${textMain}">${escapeHtml(card.name)}</span>` : ''}
          </div>
          <div class="flex items-center gap-2 shrink-0">
            ${theme.tier ? `<span class="text-[11px] font-semibold tracking-wide lowercase ${textSub}">${escapeHtml(theme.tier)}</span>` : ''}
            ${renderCardNetworkBadge(theme.network, isLight)}
          </div>
        </div>

        <!-- Métricas proporcionais (2+1 no celular para nunca cortar valores, 3 colunas no PC) -->
        <div class="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
          <div class="rounded-xl px-2.5 py-2 border backdrop-blur-sm min-w-0 ${tileCls}">
            <span class="${textSub} block text-[10px] leading-tight">Fatura ${escapeHtml(activeLabel)}</span>
            <strong class="${u.isInvoicePaid ? `${isLight ? 'text-emerald-800' : 'text-emerald-300'} line-through opacity-85` : textMain} text-sm sm:text-xs font-extrabold tabular-nums block whitespace-nowrap mt-0.5">${formatBRL(u.monthlyCommitted)}</strong>
          </div>
          <div class="rounded-xl px-2.5 py-2 border backdrop-blur-sm min-w-0 ${tileCls}">
            <span class="${textSub} block text-[10px] leading-tight">Próx. ${escapeHtml(nextLabel)}</span>
            <strong class="${textMain} text-sm sm:text-xs font-extrabold tabular-nums block whitespace-nowrap mt-0.5">${formatBRL(u.nextMonthCommitted)}</strong>
          </div>
          <div class="col-span-2 sm:col-span-1 rounded-xl px-2.5 py-2 border backdrop-blur-sm min-w-0 flex items-center justify-between gap-2 sm:block ${tileCls}">
            <span class="${textSub} text-[11px] sm:text-[10px] leading-tight sm:block">Limite livre</span>
            <strong class="${freeValCls} text-sm sm:text-xs font-extrabold tabular-nums whitespace-nowrap sm:block sm:mt-0.5">${formatBRL(u.remainingBankLimit)}</strong>
          </div>
        </div>

        <!-- Barra de Uso do Limite -->
        <div>
          <div class="flex items-center justify-between gap-2 text-[11px] mb-1">
            <span class="${textSub} min-w-0">Limite <strong class="${textMain} tabular-nums whitespace-nowrap">${formatBRL(card.bankLimit)}</strong>${card.closingDay ? ` &bull; Fecha dia ${card.closingDay}` : ''}</span>
            <span class="${u.isOverBank ? (isLight ? 'text-rose-700 font-extrabold' : 'text-rose-200 font-extrabold') : `${textMain} font-bold`} shrink-0 tabular-nums">${u.bankLimitPct.toFixed(0)}%</span>
          </div>
          <div class="w-full h-1.5 ${trackCls} rounded-full overflow-hidden">
            <div class="h-1.5 rounded-full transition-all duration-300 ${barCls}" style="width: ${u.bankLimitPct}%"></div>
          </div>
        </div>

        <!-- Status de Pagamento Rápido da Fatura -->
        ${paymentStatusRowHtml}
      </div>

      <div class="relative z-10 pt-2.5 border-t ${isLight ? 'border-slate-900/15' : 'border-white/20'} flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5 text-[11px]">
        ${footerHtml}
      </div>
    </div>
  `;
}

function renderExpenseListOnly(appState) {
  const activeKey = clampMonthKey(appState.activeMonth || getDefaultMonthKey());
  const nextKey = shiftMonthKeyRaw(activeKey, 1);
  const activeLabel = formatMonthLabel(activeKey, false);
  const nextLabel = formatMonthLabel(nextKey, false);
  const { expenses } = getFilteredData(appState);

  const catFilter = appState.expenseCategoryFilter || 'all';
  const payFilter = appState.expensePaymentFilter || 'all';
  const rawSearch = (appState.expenseSearch || '').trim();
  const normSearch = rawSearch.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

  const searchInput = document.getElementById('expenseSearchInput');
  if (searchInput && document.activeElement !== searchInput) {
    searchInput.value = rawSearch;
  }
  const clearSearchBtn = document.getElementById('btnClearExpenseSearch');
  if (clearSearchBtn) {
    clearSearchBtn.classList.toggle('hidden', rawSearch.length === 0);
  }
  const catSel = document.getElementById('expenseCategoryFilter');
  if (catSel && catSel.value !== catFilter) catSel.value = catFilter;
  const paySel = document.getElementById('expensePaymentFilter');
  if (paySel && paySel.value !== payFilter) paySel.value = payFilter;

  const cardsById = new Map((appState.cards || []).map(c => [c.id, c]));

  const filteredExp = expenses.filter(e => {
    if (Array.isArray(e.excludedMonths) && e.excludedMonths.includes(activeKey)) return false;
    if (!e.isDebt && !isExpenseActiveInMonth(e, activeKey)) return false;
    const okCat = catFilter === 'all' || e.category === catFilter;
    const okPay = payFilter === 'all' || (e.paymentMethod || 'Pix') === payFilter;
    if (!okCat || !okPay) return false;
    if (normSearch) {
      const cardObj = e.paymentMethod === 'Cartão' && e.cardId ? cardsById.get(e.cardId) : null;
      const haystack = [e.name, e.owner, e.category, e.paymentMethod, cardObj?.name || '']
        .join(' ')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
      if (!haystack.includes(normSearch)) return false;
    }
    return true;
  });

  const expContainer = document.getElementById('expenseList');
  if (!expContainer) return;

  if (filteredExp.length === 0) {
    expContainer.innerHTML = `<p class="text-sm text-slate-500 dark:text-slate-400 py-4 text-center">Nenhuma despesa encontrada com esses filtros para ${escapeHtml(appState.activeProfile)}.</p>`;
    return;
  }

  const payBadgeStyle = {
    'Cartão': 'bg-purple-100 dark:bg-purple-500/20 text-purple-800 dark:text-purple-300 border border-purple-200 dark:border-purple-500/30',
    'Pix': 'bg-teal-100 dark:bg-teal-500/20 text-teal-800 dark:text-teal-300 border border-teal-200 dark:border-teal-500/30',
    'Boleto': 'bg-sky-100 dark:bg-sky-500/20 text-sky-800 dark:text-sky-300 border border-sky-200 dark:border-sky-500/30'
  };

  expContainer.innerHTML = filteredExp.map(exp => {
    const safeId = escapeHtml(exp.id);
    const debtStatus = exp.isDebt ? getDebtStatusForMonth(exp, activeKey) : null;
    const isDebtEnded = Boolean(exp.isDebt && debtStatus.isPaidOff);
    const isDebtFuture = Boolean(exp.isDebt && debtStatus.isBeforeStart);
    const isPaidThisMonth = Array.isArray(exp.paidMonths) && exp.paidMonths.includes(activeKey);
    const curVal = getExpenseAmountForMonth(exp, activeKey);
    const nextVal = getExpenseAmountForMonth(exp, nextKey);
    const isSingleMonth = !exp.isDebt && exp.startMonth && exp.endMonth && exp.startMonth === exp.endMonth;
    const hasDiffNext = !isDebtEnded && !isSingleMonth && Math.abs(nextVal - curVal) >= 0.01;
    const isOver = !exp.isDebt && exp.limit > 0 && curVal > exp.limit;
    const pct = (!exp.isDebt && exp.limit > 0) ? Math.min(100, (curVal / exp.limit) * 100) : 0;
    const debtInfo = exp.isDebt ? computeExpenseInterestIof(exp, activeKey) : null;
    const method = exp.paymentMethod || 'Pix';
    const cardObj = method === 'Cartão' && exp.cardId ? cardsById.get(exp.cardId) : null;
    const methodLabel = cardObj ? `Cartão • ${cardObj.name}` : method;

    const cardStyle = isPaidThisMonth || isDebtEnded
      ? 'border-emerald-300 dark:border-emerald-500/40 bg-emerald-50/45 dark:bg-emerald-950/20'
      : isDebtFuture
      ? 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/40 opacity-75'
      : isOver
      ? 'border-rose-300 dark:border-rose-500/45 bg-rose-50/40 dark:bg-rose-950/25'
      : exp.isDebt
      ? 'border-amber-200 dark:border-amber-500/35 bg-amber-50/30 dark:bg-amber-950/15'
      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60';

    return `
      <div class="p-3.5 sm:p-4 rounded-xl border ${cardStyle} flex flex-col lg:flex-row lg:items-center justify-between gap-3 transition-colors">
        <div class="flex-1 min-w-0 space-y-1.5">
          <div class="flex items-center gap-1.5 flex-wrap">
            <span class="text-sm font-bold ${(isPaidThisMonth || isDebtEnded) ? 'line-through text-slate-500 dark:text-slate-400' : 'text-slate-900 dark:text-slate-100'}">${escapeHtml(exp.name)}</span>
            ${isPaidThisMonth ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-600 dark:bg-emerald-500 text-white dark:text-slate-950">PAGO ✓</span>` : ''}
            <span class="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">${escapeHtml(exp.owner)}</span>
            <span class="text-[10px] font-semibold px-2 py-0.5 rounded-full ${exp.category === 'Dívida' ? 'bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300' : exp.category === 'Fixa' ? 'bg-blue-100 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300' : 'bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300'}">${escapeHtml(exp.category)}</span>
            <span class="inline-flex items-center gap-1.5 text-[10px] font-semibold px-2 py-0.5 rounded-full ${payBadgeStyle[method] || payBadgeStyle['Pix']}">${cardObj && typeof resolveCardTheme === 'function' ? `<span class="w-2 h-2 rounded-full shrink-0" style="background:${resolveCardTheme(cardObj).dotColor};"></span>` : ''}${escapeHtml(methodLabel)}</span>
            ${isDebtEnded ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-600 dark:bg-emerald-500 text-white dark:text-slate-950">ENCERRADA EM ${escapeHtml(formatMonthLabel(debtStatus.endMonth, false))}</span>` : ''}
            ${isSingleMonth ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-100 dark:bg-sky-500/20 text-sky-800 dark:text-sky-300 border border-sky-200 dark:border-sky-500/30">Somente ${escapeHtml(activeLabel)}</span>` : ''}
            ${isDebtFuture ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200">INICIA EM ${escapeHtml(formatMonthLabel(debtStatus.startMonth, false))}</span>` : ''}
            ${hasDiffNext ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-500/25 text-indigo-800 dark:text-indigo-200 border border-indigo-200 dark:border-indigo-500/35">Próx. ${escapeHtml(nextLabel)}: ${formatBRL(nextVal)}</span>` : ''}
            ${isOver && !isPaidThisMonth ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-600 dark:bg-rose-500 text-white">ACIMA DO LIMITE (+${formatBRL(curVal - exp.limit)})</span>` : ''}
            ${exp.isDebt && debtStatus.isActive && debtStatus.remainingAtMonth <= 2 ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-600 dark:bg-emerald-500 text-white dark:text-slate-950">PERTO DE QUITAR</span>` : ''}
          </div>

          ${exp.isDebt ? (isDebtEnded ? `
            <div class="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
              Dívida quitada após ${exp.remainingMonths}x (${escapeHtml(formatMonthLabel(debtStatus.startMonth, false))} a ${escapeHtml(formatMonthLabel(debtStatus.endMonth, false))}). Não soma mais em ${escapeHtml(activeLabel)}.
            </div>
          ` : isDebtFuture ? `
            <div class="text-xs text-slate-500 dark:text-slate-400">
              Programada para iniciar em <strong class="text-slate-700 dark:text-slate-200">${escapeHtml(formatMonthLabel(debtStatus.startMonth, false))}</strong> (${exp.remainingMonths}x). Não soma em ${escapeHtml(activeLabel)}.
            </div>
          ` : `
            <div class="text-xs text-slate-600 dark:text-slate-400 flex flex-wrap items-center gap-x-3 gap-y-1">
              <span>Restam em ${escapeHtml(activeLabel)}: <strong class="text-slate-900 dark:text-slate-200">${debtStatus.remainingAtMonth}x</strong> (encerra ${escapeHtml(formatMonthLabel(debtStatus.endMonth, false))})</span>
              <span>Juros: <strong class="text-slate-900 dark:text-slate-200">${exp.interestRate}% a.m.</strong></span>
              <span>IOF: <strong class="text-slate-900 dark:text-slate-200">${exp.hasIof ? formatBRL(debtInfo.totalIof) : 'Isento'}</strong></span>
              <span>Encargos est.: <strong class="text-rose-700 dark:text-rose-400">${formatBRL(debtInfo.totalInterest + debtInfo.totalIof)}</strong></span>
            </div>
          `) : exp.limit > 0 ? `
            <div class="max-w-md space-y-1">
              <div class="flex justify-between text-[11px] text-slate-500 dark:text-slate-400">
                <span>Teto recomendado: <strong class="text-slate-800 dark:text-slate-200 tabular-nums">${formatBRL(exp.limit)}</strong></span>
                <span class="${isOver ? 'text-rose-600 dark:text-rose-400 font-bold' : 'text-emerald-600 dark:text-emerald-400 font-semibold'}">${Math.round((curVal / exp.limit) * 100)}% do limite</span>
              </div>
              <div class="w-full h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                <div class="h-1.5 rounded-full ${isOver ? 'bg-rose-500' : 'bg-emerald-500'}" style="width: ${pct}%"></div>
              </div>
            </div>
          ` : ''}
        </div>

        <div class="flex flex-wrap lg:flex-nowrap items-center justify-between lg:justify-end gap-x-2 gap-y-2.5 lg:gap-3 shrink-0 pt-2.5 lg:pt-0 border-t lg:border-t-0 border-slate-100 dark:border-slate-800/80">
          <div class="order-1 text-left lg:text-right">
            <p class="text-base font-extrabold tabular-nums whitespace-nowrap ${(isPaidThisMonth || isDebtEnded) ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-900 dark:text-slate-100'}">${formatBRL(curVal)}<span class="text-[11px] font-normal text-slate-500 dark:text-slate-400">/${escapeHtml(activeLabel)}</span></p>
          </div>
          <div class="order-2 lg:order-3 flex items-center gap-1 shrink-0">
            <button type="button" data-action="edit-expense" data-id="${safeId}" class="w-8 h-8 inline-flex items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/70 dark:border-slate-800 lg:border-transparent lg:hover:border-slate-200 dark:lg:hover:border-slate-700 transition cursor-pointer" title="Editar">
              <i data-lucide="pencil" class="w-3.5 h-3.5 pointer-events-none"></i>
            </button>
            <button type="button" data-action="delete-expense" data-id="${safeId}" class="w-8 h-8 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/70 dark:border-slate-800 lg:border-transparent lg:hover:border-slate-200 dark:lg:hover:border-slate-700 transition cursor-pointer" title="Excluir">
              <i data-lucide="trash-2" class="w-3.5 h-3.5 pointer-events-none"></i>
            </button>
          </div>
          <div class="order-3 lg:order-2 w-full lg:w-auto flex items-center gap-1.5 flex-wrap lg:flex-nowrap">
            <button type="button" data-action="toggle-expense-paid" data-id="${safeId}" class="flex-1 lg:flex-initial h-9 lg:h-8 px-2.5 inline-flex items-center justify-center gap-1 rounded-lg text-xs lg:text-[11px] font-bold border transition whitespace-nowrap cursor-pointer select-none ${
              isPaidThisMonth
                ? 'bg-emerald-600 dark:bg-emerald-500 text-white dark:text-slate-950 border-emerald-600 dark:border-emerald-500 shadow-sm'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-emerald-500 hover:text-emerald-700 dark:hover:text-emerald-300'
            }" title="${isPaidThisMonth ? `Desmarcar pago em ${escapeHtml(activeLabel)}` : `Marcar como pago em ${escapeHtml(activeLabel)}`}">
              <i data-lucide="check" class="w-3.5 h-3.5 pointer-events-none"></i>
              <span class="pointer-events-none">${isPaidThisMonth ? 'Pago' : 'Pagar'}</span>
            </button>
            <button type="button" data-action="edit-next-invoice" data-id="${safeId}" class="flex-1 lg:flex-initial h-9 lg:h-8 px-2.5 inline-flex items-center justify-center rounded-lg bg-indigo-50 dark:bg-indigo-500/15 hover:bg-indigo-100 dark:hover:bg-indigo-500/25 text-indigo-700 dark:text-indigo-300 text-xs lg:text-[11px] font-semibold border border-indigo-200 dark:border-indigo-500/30 transition whitespace-nowrap cursor-pointer" title="Definir valor de outro mês / próxima fatura">
              Próx. Fatura
            </button>
            ${exp.isDebt && debtStatus.isActive ? `
              <button type="button" data-action="pay-expense-debt" data-id="${safeId}" class="flex-1 lg:flex-initial h-9 lg:h-8 px-2.5 inline-flex items-center justify-center rounded-lg bg-emerald-50 dark:bg-emerald-500/15 hover:bg-emerald-100 dark:hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 text-xs lg:text-[11px] font-semibold border border-emerald-200 dark:border-emerald-500/30 transition whitespace-nowrap cursor-pointer" title="Registrar 1 parcela paga">
                -1 Parc.
              </button>
            ` : ''}
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function renderDespesasTab(appState) {
  const activeKey = clampMonthKey(appState.activeMonth || getDefaultMonthKey());
  const { cards } = getFilteredData(appState);

  // 1. Cartões do Casal (com Fatura do Mês + Próxima Fatura)
  const cardsContainer = document.getElementById('cardsGrid');
  const totalBankLimit = cards.reduce((a, c) => a + c.bankLimit, 0);
  const totalCardsBadge = document.getElementById('cardsTotalLimitBadge');
  if (totalCardsBadge) totalCardsBadge.textContent = `Limite total: ${formatBRL(totalBankLimit)}`;

  if (cardsContainer) {
    if (cards.length === 0) {
      cardsContainer.innerHTML = `<p class="text-sm text-slate-500 dark:text-slate-400 md:col-span-3">Nenhum cartão cadastrado para ${escapeHtml(appState.activeProfile)}.</p>`;
    } else {
      cardsContainer.innerHTML = cards.map(card => renderBankCardHtml(card, appState, activeKey)).join('');
    }
  }

  // 2. Despesas & Dívidas Mensais
  renderExpenseListOnly(appState);
}

function renderMesTab(appState) {
  const activeKey = clampMonthKey(appState.activeMonth || getDefaultMonthKey());
  const nextKey = shiftMonthKeyRaw(activeKey, 1);
  const activeLabel = formatMonthLabel(activeKey, false);
  const nextLabel = formatMonthLabel(nextKey, false);

  const titleEl = document.getElementById('mesFullTitle');
  if (titleEl) titleEl.textContent = formatMonthLabel(activeKey, true);

  // Pílulas rápidas de meses
  const pillsEl = document.getElementById('mesQuickPills');
  if (pillsEl) {
    const keys = getAvailableMonthKeys();
    pillsEl.innerHTML = keys.map(mk => {
      const isCur = mk === activeKey;
      return `
        <button type="button" data-select-month="${mk}" class="px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition border shrink-0 cursor-pointer ${
          isCur
            ? 'bg-indigo-600 dark:bg-indigo-500 text-white border-indigo-600 dark:border-indigo-500 shadow-sm'
            : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-indigo-400'
        }">
          ${formatMonthLabel(mk, false)}
        </button>
      `;
    }).join('');
  }

  const snapCur = computeSnapshot(appState, activeKey);
  const snapNext = computeSnapshot(appState, nextKey);
  const { expenses, cards } = getFilteredData(appState);

  const cardUsages = cards.map(c => ({ card: c, usage: computeCardUsage(c, appState.expenses, activeKey) }));
  const curCardsTotal = cardUsages.reduce((sum, item) => sum + item.usage.monthlyCommitted, 0);
  const nextCardsTotal = cardUsages.reduce((sum, item) => sum + item.usage.nextMonthCommitted, 0);
  const diffTotal = snapNext.totalOutflow - snapCur.totalOutflow;

  const kpiEl = document.getElementById('mesKpiGrid');
  if (kpiEl) {
    kpiEl.innerHTML = `
      <div class="card-surface p-3 sm:p-4">
        <span class="text-[11px] sm:text-xs font-semibold text-slate-500 dark:text-slate-400 block truncate">Saídas em ${escapeHtml(activeLabel)}</span>
        <p class="text-[15px] sm:text-xl font-extrabold text-slate-900 dark:text-slate-100 mt-1 tabular-nums leading-tight whitespace-nowrap">${formatBRL(snapCur.totalOutflow)}</p>
        <p class="text-[11px] sm:text-xs ${snapCur.netBalance >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'} mt-0.5 font-semibold tabular-nums truncate">
          Saldo: ${formatBRL(snapCur.netBalance)}
        </p>
      </div>
      <div class="card-surface p-3 sm:p-4 border-indigo-200 dark:border-indigo-500/35 bg-indigo-50/40 dark:bg-indigo-950/25">
        <span class="text-[11px] sm:text-xs font-semibold text-indigo-700 dark:text-indigo-300 block truncate">Próx. Mês (${escapeHtml(nextLabel)})</span>
        <p class="text-[15px] sm:text-xl font-extrabold text-indigo-900 dark:text-indigo-200 mt-1 tabular-nums leading-tight whitespace-nowrap">${formatBRL(snapNext.totalOutflow)}</p>
        <p class="text-[11px] sm:text-xs ${diffTotal > 0 ? 'text-rose-600 dark:text-rose-400' : diffTotal < 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'} mt-0.5 font-semibold tabular-nums truncate">
          ${diffTotal > 0 ? `+${formatBRL(diffTotal)} vs. ${escapeHtml(activeLabel)}` : diffTotal < 0 ? `${formatBRL(diffTotal)} vs. ${escapeHtml(activeLabel)}` : 'Mesmo valor'}
        </p>
      </div>
      <div class="card-surface p-3 sm:p-4">
        <span class="text-[11px] sm:text-xs font-semibold text-purple-700 dark:text-purple-300 block truncate">Faturas Cartões (${escapeHtml(activeLabel)})</span>
        <p class="text-[15px] sm:text-xl font-extrabold text-slate-900 dark:text-slate-100 mt-1 tabular-nums leading-tight whitespace-nowrap">${formatBRL(curCardsTotal)}</p>
        <p class="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">Próx. ${escapeHtml(nextLabel)}: <strong class="text-indigo-700 dark:text-indigo-300 tabular-nums">${formatBRL(nextCardsTotal)}</strong></p>
      </div>
      <div class="card-surface p-3 sm:p-4">
        <span class="text-[11px] sm:text-xs font-semibold text-slate-500 dark:text-slate-400 block truncate">Saldo Previsto (${escapeHtml(nextLabel)})</span>
        <p class="text-[15px] sm:text-xl font-extrabold tabular-nums leading-tight whitespace-nowrap ${snapNext.netBalance >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'} mt-1">${formatBRL(snapNext.netBalance)}</p>
        <p class="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums truncate">Receita: ${formatBRL(snapNext.totalIncome)}</p>
      </div>
    `;
  }

  // Comparativo Cartões (mesmo visual de cartão bancário da aba Despesas Casal)
  const cardsCompEl = document.getElementById('mesCardsComparison');
  if (cardsCompEl) {
    if (cardUsages.length === 0) {
      cardsCompEl.innerHTML = `<p class="text-sm text-slate-500 dark:text-slate-400 md:col-span-3">Nenhum cartão cadastrado neste perfil.</p>`;
    } else {
      cardsCompEl.innerHTML = cardUsages.map(({ card, usage }) =>
        renderBankCardHtml(card, appState, activeKey, { showMonthDiff: true, usage })
      ).join('');
    }
  }

  // Gráficos em linha com os valores de cada mês
  if (typeof renderMesCharts === 'function') {
    renderMesCharts(appState);
  }

  // Tabela de despesas/faturas por mês
  const tableEl = document.getElementById('mesExpensesTable');
  if (tableEl) {
    const cardsById = new Map((appState.cards || []).map(c => [c.id, c]));
    const visibleMesExpenses = expenses.filter(exp =>
      isExpenseActiveInMonth(exp, activeKey) || isExpenseActiveInMonth(exp, nextKey)
    );
    if (visibleMesExpenses.length === 0) {
      tableEl.innerHTML = `<tr><td colspan="6" class="py-6 text-center text-sm text-slate-500 dark:text-slate-400">Nenhuma despesa ativa neste mês ou no próximo.</td></tr>`;
    } else {
      tableEl.innerHTML = visibleMesExpenses.map(exp => {
        const safeId = escapeHtml(exp.id);
        const debtStatus = exp.isDebt ? getDebtStatusForMonth(exp, activeKey) : null;
        const curVal = getExpenseAmountForMonth(exp, activeKey);
        const nextVal = getExpenseAmountForMonth(exp, nextKey);
        const diff = nextVal - curVal;
        const method = exp.paymentMethod || 'Pix';
        const cardObj = method === 'Cartão' && exp.cardId ? cardsById.get(exp.cardId) : null;
        const payLabel = cardObj ? `Cartão • ${cardObj.name}` : method;

        return `
          <tr class="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition">
            <td class="py-2.5 px-3">
              <div class="font-bold text-slate-900 dark:text-slate-100">${escapeHtml(exp.name)}</div>
              <div class="text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
                ${escapeHtml(exp.owner)} &bull; ${escapeHtml(exp.category)}${
                  exp.isDebt
                    ? (debtStatus.isPaidOff
                        ? ` &bull; <span class="text-emerald-600 dark:text-emerald-400 font-semibold">Encerrada em ${escapeHtml(formatMonthLabel(debtStatus.endMonth, false))}</span>`
                        : debtStatus.isBeforeStart
                        ? ` &bull; Inicia ${escapeHtml(formatMonthLabel(debtStatus.startMonth, false))}`
                        : ` &bull; Restam ${debtStatus.remainingAtMonth}x (até ${escapeHtml(formatMonthLabel(debtStatus.endMonth, false))})`)
                    : ''
                }
              </div>
            </td>
            <td class="py-2.5 px-3 text-slate-600 dark:text-slate-300 whitespace-nowrap">${escapeHtml(payLabel)}</td>
            <td class="py-2.5 px-3 text-right font-bold text-slate-900 dark:text-slate-100 tabular-nums whitespace-nowrap">${formatBRL(curVal)}</td>
            <td class="py-2.5 px-3 text-right font-bold text-indigo-700 dark:text-indigo-300 tabular-nums whitespace-nowrap">${formatBRL(nextVal)}</td>
            <td class="py-2.5 px-3 text-right font-semibold tabular-nums whitespace-nowrap ${diff > 0 ? 'text-rose-600 dark:text-rose-400' : diff < 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'}">
              ${diff > 0 ? `+${formatBRL(diff)}` : diff < 0 ? formatBRL(diff) : '—'}
            </td>
            <td class="py-2.5 px-3 text-right whitespace-nowrap">
              <button type="button" data-action="edit-next-invoice" data-id="${safeId}" class="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-500/20 hover:bg-indigo-100 dark:hover:bg-indigo-500/30 text-indigo-700 dark:text-indigo-300 text-xs font-bold border border-indigo-200 dark:border-indigo-500/30 transition cursor-pointer">
                Próx. Fatura
              </button>
              <button type="button" data-action="edit-expense" data-id="${safeId}" class="ml-1 p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex align-middle cursor-pointer" title="Editar despesa">
                <i data-lucide="pencil" class="w-3.5 h-3.5"></i>
              </button>
              <button type="button" data-action="delete-expense" data-id="${safeId}" class="ml-0.5 p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex align-middle cursor-pointer" title="Excluir despesa">
                <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
              </button>
            </td>
          </tr>
        `;
      }).join('');
    }
  }
}

function renderComprasTab(appState) {
  const activeKey = appState.activeMonth || getDefaultMonthKey();
  const snap = computeSnapshot(appState);
  const { futurePurchases, expenses, negotiations } = getFilteredData(appState);
  const hasHighDebt = expenses.some(e => e.isDebt && getDebtStatusForMonth(e, activeKey).isActive && e.interestRate >= 3)
    || negotiations.some(n => n.paidInstallments < n.totalInstallments);

  const alertBox = document.getElementById('comprasAdvisorAlert');
  if (snap.netBalance < snap.goal || hasHighDebt) {
    alertBox.className = 'rounded-2xl p-4 border border-amber-300 dark:border-amber-500/35 bg-amber-50 dark:bg-amber-950/30 flex items-start gap-3 text-xs sm:text-sm text-amber-950 dark:text-amber-100';
    alertBox.innerHTML = `
      <i data-lucide="shield-alert" class="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5"></i>
      <div>
        <p class="font-bold text-amber-900 dark:text-amber-200">Conselho Financeiro: segure parcelamentos novos por enquanto</p>
        <p class="mt-0.5 text-amber-900/90 dark:text-amber-100/85">
          Vocês ainda têm dívidas ativas ou não alcançaram a sobra de <strong>${formatBRL(snap.goal)}/mês</strong>. Mantenha estas compras na lista de desejos e só compre à vista com o que sobrar <em>depois</em> de eliminar os juros altos e garantir o aporte da conta conjunta.
        </p>
      </div>
    `;
  } else {
    alertBox.className = 'rounded-2xl p-4 border border-emerald-300 dark:border-emerald-500/35 bg-emerald-50 dark:bg-emerald-950/30 flex items-start gap-3 text-xs sm:text-sm text-emerald-950 dark:text-emerald-100';
    alertBox.innerHTML = `
      <i data-lucide="check-circle-2" class="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5"></i>
      <div>
        <p class="font-bold text-emerald-900 dark:text-emerald-200">Sinal Verde para planejar Compras Futuras!</p>
        <p class="mt-0.5 text-emerald-900/90 dark:text-emerald-100/85">
          O saldo está positivo e a meta da conta conjunta (${formatBRL(snap.goal)}/mês) está garantida. Use a sobra extra de <strong>${formatBRL(Math.max(0, snap.netBalance - snap.goal))}/mês</strong> para juntar e comprar à vista com desconto.
        </p>
      </div>
    `;
  }

  const pendingPurchases = futurePurchases.filter(p => !p.purchased);
  const donePurchases = futurePurchases.filter(p => p.purchased);
  const totalPricePending = pendingPurchases.reduce((a, p) => a + p.price, 0);
  const totalSavedPending = pendingPurchases.reduce((a, p) => a + p.saved, 0);
  const totalMissing = pendingPurchases.reduce((a, p) => a + Math.max(0, p.price - p.saved), 0);
  const totalDoneValue = donePurchases.reduce((a, p) => a + p.price, 0);

  document.getElementById('comprasSummaryGrid').innerHTML = `
    <div class="card-surface p-4">
      <span class="text-xs font-semibold text-slate-500 dark:text-slate-400">Compras Pendentes (${pendingPurchases.length})</span>
      <p class="text-xl font-extrabold text-slate-900 dark:text-slate-100 mt-1">${formatBRL(totalPricePending)}</p>
      ${donePurchases.length > 0 ? `<p class="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium mt-0.5">${donePurchases.length} realizada${donePurchases.length > 1 ? 's' : ''} (${formatBRL(totalDoneValue)})</p>` : ''}
    </div>
    <div class="card-surface p-4">
      <span class="text-xs font-semibold text-emerald-700 dark:text-emerald-400">Já Guardado (Pendentes)</span>
      <p class="text-xl font-extrabold text-emerald-700 dark:text-emerald-400 mt-1">${formatBRL(totalSavedPending)}</p>
    </div>
    <div class="card-surface p-4">
      <span class="text-xs font-semibold text-slate-500 dark:text-slate-400">Falta Juntar (À Vista)</span>
      <p class="text-xl font-extrabold text-indigo-700 dark:text-indigo-400 mt-1">${formatBRL(totalMissing)}</p>
    </div>
  `;

  const extraCapacity = Math.max(100, snap.netBalance - snap.goal);
  const grid = document.getElementById('purchasesGrid');
  if (futurePurchases.length === 0) {
    grid.innerHTML = `<div class="card-surface p-6 text-center text-sm text-slate-500 dark:text-slate-400 md:col-span-2">Nenhuma compra futura cadastrada para ${escapeHtml(appState.activeProfile)}.</div>`;
  } else {
    const prioBadge = {
      'Alta': 'bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300',
      'Média': 'bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300',
      'Baixa': 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
    };
    const orderedPurchases = [...pendingPurchases, ...donePurchases];
    grid.innerHTML = orderedPurchases.map(p => {
      const isDone = Boolean(p.purchased);
      const isCardMode = p.purchaseMode === 'card';
      const missing = isDone ? 0 : Math.max(0, p.price - p.saved);
      const pct = isDone ? 100 : (p.price > 0 ? Math.min(100, (p.saved / p.price) * 100) : 100);
      const estMonths = missing > 0 ? Math.ceil(missing / extraCapacity) : 0;
      const linkedCard = p.purchaseCardId
        ? (appState.cards || []).find(c => c.id === p.purchaseCardId)
        : null;
      const cardDisplayName = linkedCard ? linkedCard.name : (p.purchaseCardName || 'Cartão');
      const cardDot = linkedCard && typeof resolveCardTheme === 'function'
        ? `<span class="w-2 h-2 rounded-full shrink-0" style="background:${resolveCardTheme(linkedCard).dotColor};"></span>`
        : '';
      const downPayment = Math.max(0, Number(p.purchaseDownPayment) || 0);
      const hasLinkedCardExp = Boolean(p.linkedExpenseId && (appState.expenses || []).some(e => e.id === p.linkedExpenseId));
      const hasLinkedDownExp = Boolean(p.linkedDownPaymentExpenseId && (appState.expenses || []).some(e => e.id === p.linkedDownPaymentExpenseId));
      const hasLinkedExpense = hasLinkedCardExp || hasLinkedDownExp;
      const instCount = Math.max(0, Number(p.purchaseInstallments) || 0);
      const instVal = Number(p.purchaseInstallmentAmount) || (instCount > 0 ? Math.max(0, p.price - downPayment) / instCount : 0);
      const startLabel = p.purchaseStartMonth ? formatMonthLabel(p.purchaseStartMonth, false) : '';

      return `
        <div class="card-surface p-4 flex flex-col justify-between gap-3 ${isDone ? 'border-emerald-300 dark:border-emerald-500/40 bg-emerald-50/40 dark:bg-emerald-950/20' : ''}">
          <div>
            <div class="flex items-start justify-between gap-2">
              <div>
                <div class="flex items-center gap-1.5 flex-wrap">
                  <h3 class="text-sm sm:text-base font-bold ${isDone ? 'line-through text-slate-500 dark:text-slate-400' : 'text-slate-900 dark:text-slate-100'}">${escapeHtml(p.name)}</h3>
                  <span class="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">${escapeHtml(p.owner)}</span>
                  ${isDone ? `
                    <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-600 dark:bg-emerald-500 text-white dark:text-slate-950">COMPRADA ✓${p.purchasedAt ? ` • ${escapeHtml(p.purchasedAt)}` : ''}</span>
                    ${isCardMode
                      ? `${downPayment > 0 ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-100 dark:bg-teal-500/20 text-teal-800 dark:text-teal-200 border border-teal-200 dark:border-teal-500/35">Entrada Pix: ${formatBRL(downPayment)}</span>` : ''}${instCount > 0 && instVal > 0 ? `<span class="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-100 dark:bg-purple-500/20 text-purple-800 dark:text-purple-200 border border-purple-200 dark:border-purple-500/35">${cardDot}Cartão • ${escapeHtml(cardDisplayName)} (${instCount}x)</span>` : ''}`
                      : `<span class="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-teal-100 dark:bg-teal-500/20 text-teal-800 dark:text-teal-200">À Vista / Guardado</span>`
                    }
                  ` : `
                    <span class="text-[10px] font-bold px-2 py-0.5 rounded-full ${prioBadge[p.priority] || prioBadge['Média']}">Prioridade ${escapeHtml(p.priority)}</span>
                    <span class="text-[10px] font-semibold px-2 py-0.5 rounded-full ${isCardMode ? 'bg-purple-100 dark:bg-purple-500/20 text-purple-800 dark:text-purple-200 border border-purple-200 dark:border-purple-500/30' : 'bg-teal-50 dark:bg-teal-500/15 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-500/30'}">${isCardMode ? 'Modo: Cartão' : 'Modo: Guardar'}</span>
                  `}
                </div>
                <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  ${isDone
                    ? (isCardMode
                        ? (downPayment > 0 && instCount > 0 && instVal > 0
                            ? `Total: <strong class="text-purple-700 dark:text-purple-300">${formatBRL(p.price)}</strong> &bull; Pix: <strong class="text-teal-700 dark:text-teal-300">${formatBRL(downPayment)}</strong> &bull; Cartão: <strong class="text-slate-800 dark:text-slate-200">${instCount}x de ${formatBRL(instVal)}</strong>${startLabel ? ` (${escapeHtml(startLabel)})` : ''}`
                            : downPayment > 0
                              ? `Total: <strong class="text-teal-700 dark:text-teal-300">${formatBRL(p.price)}</strong> &bull; Entrada 100% Pix${startLabel ? ` (${escapeHtml(startLabel)})` : ''}`
                              : `Total: <strong class="text-purple-700 dark:text-purple-300">${formatBRL(p.price)}</strong> &bull; <strong class="text-slate-800 dark:text-slate-200">${instCount}x de ${formatBRL(instVal)}</strong>${startLabel ? ` (início ${escapeHtml(startLabel)})` : ''}`)
                        : `Valor: <strong class="text-emerald-700 dark:text-emerald-400">${formatBRL(p.price)}</strong> &bull; Meta conquistada!`)
                    : `Meta: <strong class="text-slate-800 dark:text-slate-200">${formatBRL(p.price)}</strong> &bull; Guardado: <strong class="text-emerald-700 dark:text-emerald-400">${formatBRL(p.saved)}</strong>`
                  }
                </p>
              </div>
              <div class="flex items-center gap-1 shrink-0">
                <button type="button" data-action="edit-purchase" data-id="${p.id}" class="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800" title="Editar">
                  <i data-lucide="pencil" class="w-4 h-4"></i>
                </button>
                <button type="button" data-action="delete-purchase" data-id="${p.id}" class="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800" title="Excluir">
                  <i data-lucide="trash-2" class="w-4 h-4"></i>
                </button>
              </div>
            </div>

            <div class="mt-3">
              <div class="flex justify-between text-xs mb-1">
                <span class="font-semibold ${isDone ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-700 dark:text-slate-300'}">${isDone ? (isCardMode && hasLinkedExpense ? (hasLinkedDownExp && hasLinkedCardExp ? 'Lançada nas Despesas (Pix + Cartão)!' : hasLinkedDownExp ? 'Entrada Pix lançada nas Despesas!' : 'Lançada nas Despesas do Cartão!') : 'Compra realizada!') : `${pct.toFixed(0)}% concluído`}</span>
                <span class="text-slate-500 dark:text-slate-400">${isDone ? 'Concluído' : missing === 0 ? 'Pronto para comprar à vista!' : `Faltam ${formatBRL(missing)}`}</span>
              </div>
              <div class="w-full h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <div class="h-2.5 rounded-full ${isDone ? (isCardMode ? 'bg-purple-500' : 'bg-emerald-500') : missing === 0 ? 'bg-emerald-500' : 'bg-indigo-600 dark:bg-indigo-500'}" style="width: ${pct}%"></div>
              </div>
            </div>
          </div>

          <div class="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 flex-wrap">
            <span class="text-xs text-slate-500 dark:text-slate-400">
              ${isDone
                ? (isCardMode && hasLinkedExpense ? 'Parcelas ativas na aba Despesas Casal' : 'Parabéns pela conquista!')
                : missing === 0
                  ? 'Meta batida!'
                  : `Juntando ${formatBRL(extraCapacity)}/mês: ~${estMonths} ${estMonths === 1 ? 'mês' : 'meses'}`}
            </span>
            <div class="flex items-center gap-1.5 flex-wrap">
              ${isDone ? `
                <button type="button" data-action="toggle-purchase-done" data-id="${escapeHtml(p.id)}" class="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold border border-slate-200 dark:border-slate-700 transition cursor-pointer" title="${hasLinkedExpense ? 'Volta para pendentes e remove o lançamento das despesas' : 'Voltar para pendentes'}">
                  Desmarcar
                </button>
              ` : `
                ${missing > 0 ? `
                  <button type="button" data-action="deposit-purchase" data-id="${escapeHtml(p.id)}" class="px-2.5 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-500/20 hover:bg-indigo-100 dark:hover:bg-indigo-500/30 text-indigo-700 dark:text-indigo-300 text-xs font-bold border border-indigo-200 dark:border-indigo-500/30 transition cursor-pointer">
                    + R$ 100
                  </button>
                ` : ''}
                <button type="button" data-action="buy-purchase-card" data-id="${escapeHtml(p.id)}" class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-purple-600 dark:bg-purple-500 hover:bg-purple-700 dark:hover:bg-purple-400 text-white text-xs font-bold shadow-sm transition cursor-pointer" title="Comprar no cartão e lançar parcelas automaticamente nas Despesas">
                  <i data-lucide="credit-card" class="w-3.5 h-3.5 pointer-events-none"></i>
                  <span class="pointer-events-none">Cartão</span>
                </button>
                <button type="button" data-action="toggle-purchase-done" data-id="${escapeHtml(p.id)}" class="px-3 py-1.5 rounded-lg bg-emerald-600 dark:bg-emerald-500 hover:bg-emerald-700 dark:hover:bg-emerald-400 text-white dark:text-slate-950 text-xs font-bold shadow-sm transition cursor-pointer" title="Marcar como comprada à vista">
                  ✓ Comprada
                </button>
              `}
            </div>
          </div>
        </div>
      `;
    }).join('');
  }
}

function renderNegociacoesTab(appState) {
  const { negotiations } = getFilteredData(appState);
  const goalVal = appState.activeProfile === 'Casal'
    ? (Number(appState.settings?.investmentGoal) || 250)
    : Math.round((Number(appState.settings?.investmentGoal) || 250) / 2);

  document.querySelectorAll('.strategy-btn').forEach(btn => {
    const active = btn.dataset.strategy === appState.settings.strategy;
    btn.className = active
      ? 'strategy-btn px-2.5 py-1.5 rounded-lg font-semibold bg-slate-900 dark:bg-emerald-500 text-white dark:text-slate-950 cursor-pointer'
      : 'strategy-btn px-2.5 py-1.5 rounded-lg font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer';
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
  const activeEnriched = enriched.filter(x => !x.m.isPaidOff);
  const activeMonthlySum = activeEnriched.reduce((a, x) => a + x.m.installment, 0);

  document.getElementById('serasaKpiGrid').innerHTML = `
    <div class="card-surface p-3 sm:p-4">
      <span class="text-[11px] sm:text-xs font-semibold text-slate-500 dark:text-slate-400 block truncate">Dívida Original</span>
      <p class="text-[15px] sm:text-xl font-extrabold text-slate-900 dark:text-slate-100 mt-1 tabular-nums leading-tight whitespace-nowrap">${formatBRL(totalOriginal)}</p>
      <p class="text-[11px] sm:text-xs text-emerald-700 dark:text-emerald-400 font-medium mt-0.5 truncate">Desconto: ${formatBRL(totalDiscount)}</p>
    </div>
    <div class="card-surface p-3 sm:p-4">
      <span class="text-[11px] sm:text-xs font-semibold text-slate-500 dark:text-slate-400 block truncate">Saldo Restante</span>
      <p class="text-[15px] sm:text-xl font-extrabold text-rose-700 dark:text-rose-400 mt-1 tabular-nums leading-tight whitespace-nowrap">${formatBRL(totalRemaining)}</p>
      <p class="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">Incluindo juros e IOF</p>
    </div>
    <div class="card-surface p-3 sm:p-4">
      <span class="text-[11px] sm:text-xs font-semibold text-slate-500 dark:text-slate-400 block truncate">Juros + IOF</span>
      <p class="text-[15px] sm:text-xl font-extrabold text-amber-700 dark:text-amber-400 mt-1 tabular-nums leading-tight whitespace-nowrap">${formatBRL(totalIofAndInterest)}</p>
      <p class="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">Custo do parcelamento</p>
    </div>
    <div class="card-surface p-3 sm:p-4">
      <span class="text-[11px] sm:text-xs font-semibold text-slate-500 dark:text-slate-400 block truncate">Parcela Mensal</span>
      <p class="text-[15px] sm:text-xl font-extrabold text-slate-900 dark:text-slate-100 mt-1 tabular-nums leading-tight whitespace-nowrap">${formatBRL(activeMonthlySum)}</p>
      <p class="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">${activeEnriched.length} acordo${activeEnriched.length === 1 ? '' : 's'} ativo${activeEnriched.length === 1 ? '' : 's'}</p>
    </div>
  `;

  const list = document.getElementById('negotiationsList');
  if (enriched.length === 0) {
    list.innerHTML = `<div class="card-surface p-6 text-center text-sm text-slate-500 dark:text-slate-400">Nenhuma negociação do Serasa cadastrada para ${escapeHtml(appState.activeProfile)}.</div>`;
  } else {
    list.innerHTML = enriched.map(({ neg, m }, idx) => {
      const safeId = escapeHtml(neg.id);
      return `
      <div class="card-surface p-4 sm:p-5 ${m.isPaidOff ? 'bg-emerald-50/40 dark:bg-emerald-950/25 border-emerald-200 dark:border-emerald-500/35' : m.isNearPayoff ? 'border-amber-300 dark:border-amber-500/45 bg-amber-50/40 dark:bg-amber-950/20' : ''}">
        <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div class="space-y-2.5 flex-1 min-w-0">
            <div class="flex items-center gap-1.5 sm:gap-2 flex-wrap">
              ${!m.isPaidOff ? `<span class="text-[11px] font-extrabold px-2 py-0.5 rounded bg-slate-900 dark:bg-slate-800 border border-slate-700 text-white">#${idx + 1} Prioridade</span>` : ''}
              <h3 class="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">${escapeHtml(neg.creditor)}</h3>
              <span class="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">${escapeHtml(neg.owner)}</span>
              ${m.isPaidOff ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-600 dark:bg-emerald-500 text-white dark:text-slate-950">QUITADA!</span>` : ''}
              ${m.isNearPayoff ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500 text-white dark:text-slate-950">PERTO DE QUITAR — ANTECIPE!</span>` : ''}
              ${!m.isPaidOff && m.dueInfo && m.dueInfo.nextDueDate ? `
                <span class="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  m.dueInfo.urgency === 'overdue'
                    ? 'bg-rose-600 text-white'
                    : m.dueInfo.urgency === 'soon'
                    ? 'bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-200 border border-amber-300 dark:border-amber-500/40'
                    : 'bg-indigo-100 dark:bg-indigo-500/20 text-indigo-800 dark:text-indigo-200 border border-indigo-200 dark:border-indigo-500/35'
                }">
                  <i data-lucide="calendar-clock" class="w-3 h-3"></i>
                  <span>Vence ${escapeHtml(m.dueInfo.nextDueBR)}</span>
                </span>
              ` : (!m.isPaidOff ? `<span class="text-[10px] font-medium px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">Sem vencimento</span>` : '')}
            </div>

            <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] sm:text-xs">
              <div class="bg-white/90 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-lg p-2 min-w-0">
                <span class="text-slate-500 dark:text-slate-400 block truncate">Original &rarr; Acordo</span>
                <strong class="text-slate-900 dark:text-slate-100 tabular-nums break-words">${formatBRL(neg.originalAmount)} &rarr; ${formatBRL(neg.negotiatedAmount)}</strong>
                <span class="block text-[10px] sm:text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold">-${m.discountPct.toFixed(0)}% desconto</span>
              </div>
              <div class="bg-white/90 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-lg p-2 min-w-0">
                <span class="text-slate-500 dark:text-slate-400 block truncate">Parcela Mensal</span>
                <strong class="text-slate-900 dark:text-slate-100 tabular-nums">${formatBRL(m.installment)}</strong>
                <span class="block text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400">${neg.paidInstallments}/${neg.totalInstallments} pagas${!m.isPaidOff && m.dueInfo && m.dueInfo.dueDay ? ` &bull; dia ${m.dueInfo.dueDay}` : ''}</span>
              </div>
              <div class="bg-white/90 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-lg p-2 min-w-0">
                <span class="text-slate-500 dark:text-slate-400 block truncate">Juros (${neg.interestRate}%) + IOF</span>
                <strong class="text-rose-700 dark:text-rose-400 tabular-nums break-words">${formatBRL(m.totalInterest)} + ${formatBRL(m.iof)}</strong>
                <span class="block text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400">${neg.hasIof ? 'Com IOF 0,38%+diário' : 'Sem IOF'}</span>
              </div>
              <div class="bg-white/90 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-lg p-2 min-w-0">
                <span class="text-slate-500 dark:text-slate-400 block truncate">Saldo Restante</span>
                <strong class="tabular-nums ${m.isPaidOff ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'}">${formatBRL(m.remainingBalance)}</strong>
                <span class="block text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400">${m.remainingInstallments}x rest.${!m.isPaidOff && m.dueInfo && m.dueInfo.lastDueDate ? ` &bull; até ${escapeHtml(m.dueInfo.lastDueBR)}` : ''}</span>
              </div>
            </div>

            <div>
              <div class="w-full h-2 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                <div class="h-2 rounded-full transition-all duration-300 ${m.isPaidOff ? 'bg-emerald-500' : m.isNearPayoff ? 'bg-amber-500' : 'bg-rose-500'}" style="width: ${m.progressPct.toFixed(0)}%"></div>
              </div>
            </div>

            ${m.isNearPayoff ? `
              <p class="text-xs text-amber-900 dark:text-amber-200 bg-amber-100/80 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-500/30 rounded-lg px-3 py-2">
                <strong>Dica:</strong> Falta muito pouco (${m.remainingInstallments}x de ${formatBRL(m.installment)}). Tente quitar à vista no portal do Serasa para pedir abatimento dos juros proporcionais e liberar <strong class="text-emerald-800 dark:text-emerald-300">${formatBRL(m.installment)}/mês</strong> imediatamente para a próxima dívida ou para os ${formatBRL(goalVal)} da conta conjunta!
              </p>
            ` : ''}
          </div>

          <div class="flex flex-row flex-wrap lg:flex-col items-center lg:items-end justify-end gap-2 shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-100 dark:border-slate-800/80">
            ${!m.isPaidOff ? `
              <button type="button" data-action="pay-negotiation" data-id="${safeId}" class="px-3 py-2 rounded-xl bg-emerald-600 dark:bg-emerald-500 hover:bg-emerald-700 dark:hover:bg-emerald-400 text-white dark:text-slate-950 text-xs font-bold shadow-sm transition cursor-pointer">
                Pagar 1 Parcela
              </button>
              <button type="button" data-action="settle-negotiation" data-id="${safeId}" class="px-3 py-2 rounded-xl bg-amber-500 dark:bg-amber-400 hover:bg-amber-600 dark:hover:bg-amber-300 text-white dark:text-slate-950 text-xs font-bold shadow-sm transition cursor-pointer">
                Quitar Tudo
              </button>
            ` : ''}
            <div class="flex items-center gap-1">
              <button type="button" data-action="edit-negotiation" data-id="${safeId}" class="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer" title="Editar">
                <i data-lucide="pencil" class="w-4 h-4"></i>
              </button>
              <button type="button" data-action="delete-negotiation" data-id="${safeId}" class="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer" title="Excluir">
                <i data-lucide="trash-2" class="w-4 h-4"></i>
              </button>
            </div>
          </div>
        </div>
      </div>
      `;
    }).join('');
  }
}

function renderSimulator() {
  const principal = Math.max(0, parseMoney(document.getElementById('simPrincipal')?.value));
  const down = Math.min(principal, Math.max(0, parseMoney(document.getElementById('simDownPayment')?.value)));
  const months = Math.max(1, parseInt(document.getElementById('simInstallments')?.value, 10) || 1);
  const rate = Math.max(0, parseMoney(document.getElementById('simRate')?.value));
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
    <div class="flex items-center justify-between border-b border-slate-700 pb-2.5">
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
      <div class="flex justify-between pt-1.5 border-t border-slate-700 text-sm">
        <span class="text-slate-200 font-semibold">Total Final Pago (c/ entrada):</span>
        <strong class="text-white">${formatBRL(grandTotal)}</strong>
      </div>
    </div>
    <div class="p-2.5 rounded-lg text-[11px] leading-snug ${pctExtra > 25 ? 'bg-rose-500/20 text-rose-200 border border-rose-500/30' : 'bg-emerald-500/15 text-emerald-200 border border-emerald-500/30'}">
      <strong>Análise:</strong> ${verdict}
    </div>
  `;
}

function formatNotifTimestamp(isoStr) {
  if (!isoStr) return '';
  try {
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) return '';
    const datePart = d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
    const timePart = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    return `${datePart} às ${timePart}`;
  } catch (e) {
    return '';
  }
}

function renderNotificacoesTab(appState) {
  const activeKey = clampMonthKey(appState.activeMonth || getDefaultMonthKey());
  const activeLabel = formatMonthLabel(activeKey, false);
  const { expenses, negotiations } = getFilteredData(appState);

  // Atualiza indicador de quem está editando agora
  const actorEl = document.getElementById('notifCurrentActorBadge');
  if (actorEl && typeof getCurrentActor === 'function') {
    const cur = getCurrentActor();
    actorEl.textContent = cur.email ? `${cur.name} (${cur.email})` : cur.name;
  }

  // 1. Consolidar todas as parcelas ativas (Negociações Serasa + Despesas Parceladas)
  const installmentItems = [];

  negotiations.forEach(neg => {
    const m = computeNegotiationMetrics(neg);
    if (m.isPaidOff) return;
    const due = m.dueInfo || { nextDueDate: '', nextDueBR: 'Sem data', lastDueBR: 'Sem data', dueDay: 0, urgency: 'none', daysUntil: null };
    installmentItems.push({
      kind: 'serasa',
      id: neg.id,
      title: neg.creditor,
      owner: neg.owner,
      monthlyAmount: m.installment,
      remainingBalance: m.remainingBalance,
      paidCount: neg.paidInstallments,
      totalCount: neg.totalInstallments,
      remainingCount: m.remainingInstallments,
      progressPct: m.progressPct,
      isNearPayoff: m.isNearPayoff,
      dueDateIso: due.nextDueDate,
      dueDateLabel: due.nextDueDate ? due.nextDueBR : 'Sem data definida',
      endLabel: due.lastDueDate ? due.lastDueBR : '—',
      dueDay: due.dueDay,
      urgency: due.urgency,
      daysUntil: due.daysUntil,
      subtitle: `Serasa • ${neg.interestRate}% a.m.${neg.hasIof ? ' + IOF' : ''}`,
      targetTab: 'negociacoes'
    });
  });

  expenses.forEach(exp => {
    if (!exp.isDebt) return;
    const st = getDebtStatusForMonth(exp, activeKey);
    if (st.isPaidOff) return;
    const curVal = st.isBeforeStart ? (Number(exp.amount) || 0) : getExpenseAmountForMonth(exp, activeKey);
    const totalCount = Math.max(1, parseInt(exp.remainingMonths, 10) || 1);
    const remainingCount = st.isBeforeStart ? totalCount : st.remainingAtMonth;
    const paidOrCurrent = st.isBeforeStart ? 0 : Math.max(0, totalCount - remainingCount);
    const progressPct = totalCount > 0 ? Math.min(100, (paidOrCurrent / totalCount) * 100) : 0;
    const cardObj = exp.paymentMethod === 'Cartão' && exp.cardId
      ? (appState.cards || []).find(c => c.id === exp.cardId)
      : null;
    const payLabel = cardObj ? `Cartão • ${cardObj.name}` : (exp.paymentMethod || 'Pix');
    const isPaidThisMonth = Array.isArray(exp.paidMonths) && exp.paidMonths.includes(activeKey);

    installmentItems.push({
      kind: 'despesa',
      id: exp.id,
      title: exp.name,
      owner: exp.owner,
      monthlyAmount: curVal,
      remainingBalance: curVal * remainingCount,
      paidCount: paidOrCurrent,
      totalCount,
      remainingCount,
      progressPct,
      isNearPayoff: remainingCount <= 2,
      dueDateIso: `${st.startMonth}-01`,
      dueDateLabel: st.isBeforeStart
        ? `Inicia em ${formatMonthLabel(st.startMonth, false)}`
        : `${isPaidThisMonth ? 'Paga' : 'Ativa'} em ${activeLabel}`,
      endLabel: formatMonthLabel(st.endMonth, false),
      dueDay: cardObj?.closingDay || 0,
      urgency: isPaidThisMonth ? 'paid' : (remainingCount <= 2 ? 'soon' : 'ok'),
      daysUntil: null,
      subtitle: `${payLabel}${cardObj?.closingDay ? ` • Fecha dia ${cardObj.closingDay}` : ''}${exp.interestRate > 0 ? ` • ${exp.interestRate}% a.m.` : ''}`,
      targetTab: 'despesas'
    });
  });

  installmentItems.sort((a, b) => {
    const rank = { overdue: 0, soon: 1, ok: 2, none: 3, paid: 4 };
    const ra = rank[a.urgency] ?? 3;
    const rb = rank[b.urgency] ?? 3;
    if (ra !== rb) return ra - rb;
    return a.remainingCount - b.remainingCount;
  });

  const allLogs = Array.isArray(appState.notifications) ? appState.notifications : [];
  const unreadCount = allLogs.filter(n => !n.read).length;
  const totalMonthlyInstallments = installmentItems.reduce((sum, i) => sum + i.monthlyAmount, 0);
  const nearPayoffCount = installmentItems.filter(i => i.isNearPayoff).length;
  const serasaWithDate = installmentItems
    .filter(i => i.kind === 'serasa' && i.dueDateIso)
    .sort((a, b) => a.dueDateIso.localeCompare(b.dueDateIso));
  const nextSerasaDue = serasaWithDate[0] || null;
  const lastLog = allLogs[0] || null;

  // KPIs da aba Notificações
  const kpiEl = document.getElementById('notifKpiGrid');
  if (kpiEl) {
    kpiEl.innerHTML = `
      <div class="card-surface p-3.5 sm:p-4">
        <span class="text-[11px] sm:text-xs font-semibold text-slate-500 dark:text-slate-400 block truncate">Parcelas Ativas</span>
        <p class="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-slate-100 mt-1 tabular-nums">${installmentItems.length}</p>
        <p class="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums truncate">${formatBRL(totalMonthlyInstallments)}/mês</p>
      </div>
      <div class="card-surface p-3.5 sm:p-4 border-indigo-200 dark:border-indigo-500/35 bg-indigo-50/40 dark:bg-indigo-950/25">
        <span class="text-[11px] sm:text-xs font-semibold text-indigo-700 dark:text-indigo-300 block truncate">Próx. Venc. (Serasa)</span>
        <p class="text-lg sm:text-xl font-extrabold text-indigo-900 dark:text-indigo-200 mt-1 tabular-nums truncate">${nextSerasaDue ? escapeHtml(nextSerasaDue.dueDateLabel) : 'Sem data'}</p>
        <p class="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">${nextSerasaDue ? escapeHtml(nextSerasaDue.title) : 'Nenhuma com data'}</p>
      </div>
      <div class="card-surface p-3.5 sm:p-4">
        <span class="text-[11px] sm:text-xs font-semibold text-amber-700 dark:text-amber-300 block truncate">Perto de Quitar (&le; 2x)</span>
        <p class="text-lg sm:text-xl font-extrabold text-amber-700 dark:text-amber-300 mt-1 tabular-nums">${nearPayoffCount}</p>
        <p class="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">Foco p/ liberar caixa</p>
      </div>
      <div class="card-surface p-3.5 sm:p-4">
        <span class="text-[11px] sm:text-xs font-semibold text-emerald-700 dark:text-emerald-300 block truncate">Alterações</span>
        <p class="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-slate-100 mt-1 tabular-nums">${allLogs.length}${unreadCount > 0 ? ` <span class="text-[11px] font-bold text-rose-600 dark:text-rose-400">(${unreadCount} novas)</span>` : ''}</p>
        <p class="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">${lastLog ? `Última por ${escapeHtml(lastLog.actor)}` : 'Nenhuma ainda'}</p>
      </div>
    `;
  }

  // 2. Renderizar bloco de Informações das Parcelas
  const instEl = document.getElementById('notifInstallmentsList');
  if (instEl) {
    if (installmentItems.length === 0) {
      instEl.innerHTML = `
        <div class="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-500/30 text-sm text-emerald-800 dark:text-emerald-200">
          Nenhuma parcela pendente para <strong>${escapeHtml(appState.activeProfile)}</strong>!
        </div>
      `;
    } else {
      instEl.innerHTML = installmentItems.map(item => {
        const badgeCls = item.urgency === 'overdue'
          ? 'bg-rose-600 text-white'
          : item.urgency === 'soon'
          ? 'bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-200 border border-amber-300 dark:border-amber-500/40'
          : item.urgency === 'paid'
          ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-500/35'
          : 'bg-indigo-100 dark:bg-indigo-500/20 text-indigo-800 dark:text-indigo-200 border border-indigo-200 dark:border-indigo-500/35';

        return `
          <div class="p-3.5 rounded-xl border ${item.urgency === 'overdue' ? 'border-rose-300 dark:border-rose-500/45 bg-rose-50/40 dark:bg-rose-950/20' : item.isNearPayoff ? 'border-amber-300 dark:border-amber-500/40 bg-amber-50/35 dark:bg-amber-950/20' : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/60'} flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div class="flex-1 min-w-0 space-y-1.5">
              <div class="flex items-center gap-1.5 flex-wrap">
                <span class="text-[10px] font-bold px-2 py-0.5 rounded-full ${item.kind === 'serasa' ? 'bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300' : 'bg-purple-100 dark:bg-purple-500/20 text-purple-700 dark:text-purple-300'}">${item.kind === 'serasa' ? 'Serasa' : 'Parcelada'}</span>
                <span class="text-sm font-bold text-slate-900 dark:text-slate-100">${escapeHtml(item.title)}</span>
                <span class="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300">${escapeHtml(item.owner)}</span>
                <span class="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full ${badgeCls}">
                  <i data-lucide="calendar-clock" class="w-3 h-3"></i>
                  <span>${item.kind === 'serasa' ? `Vence ${escapeHtml(item.dueDateLabel)}` : escapeHtml(item.dueDateLabel)}</span>
                </span>
                ${item.isNearPayoff ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500 text-white dark:text-slate-950">PERTO DE QUITAR</span>` : ''}
              </div>
              <p class="text-xs text-slate-500 dark:text-slate-400">
                ${escapeHtml(item.subtitle)} &bull; Restam <strong class="text-slate-800 dark:text-slate-200">${item.remainingCount}x</strong> de <strong class="text-slate-900 dark:text-slate-100">${formatBRL(item.monthlyAmount)}</strong> (saldo ${formatBRL(item.remainingBalance)} &bull; encerra ${escapeHtml(item.endLabel)})
              </p>
              <div class="max-w-md w-full h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                <div class="h-1.5 rounded-full ${item.kind === 'serasa' ? 'bg-rose-500' : 'bg-purple-500'}" style="width: ${item.progressPct.toFixed(0)}%"></div>
              </div>
            </div>
            <div class="flex items-center gap-2 shrink-0">
              <button type="button" data-action="go-to-tab" data-tab="${item.targetTab}" class="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-semibold transition cursor-pointer">
                Abrir aba
              </button>
            </div>
          </div>
        `;
      }).join('');
    }
  }

  // 3. Renderizar Histórico de Alterações (Quem mexeu e o que mudou)
  const actorFilter = appState.notifActorFilter || 'all';
  const catFilter = appState.notifCategoryFilter || 'all';
  const actorSel = document.getElementById('notifActorFilter');
  if (actorSel && actorSel.value !== actorFilter) actorSel.value = actorFilter;
  const catSel = document.getElementById('notifCategoryFilter');
  if (catSel && catSel.value !== catFilter) catSel.value = catFilter;

  const filteredLogs = allLogs.filter(log => {
    const okActor = actorFilter === 'all' || String(log.actor || '').toLowerCase().includes(actorFilter.toLowerCase());
    const okCat = catFilter === 'all' || log.category === catFilter;
    return okActor && okCat;
  });

  const catMeta = {
    despesa: { label: 'Despesa', icon: 'receipt', cls: 'bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300' },
    receita: { label: 'Receita', icon: 'wallet', cls: 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300' },
    cartao: { label: 'Cartão', icon: 'credit-card', cls: 'bg-purple-100 dark:bg-purple-500/20 text-purple-700 dark:text-purple-300' },
    negociacao: { label: 'Serasa', icon: 'handshake', cls: 'bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-200' },
    compra: { label: 'Compra Futura', icon: 'shopping-bag', cls: 'bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300' },
    meta: { label: 'Meta', icon: 'piggy-bank', cls: 'bg-teal-100 dark:bg-teal-500/20 text-teal-700 dark:text-teal-300' },
    sistema: { label: 'Painel', icon: 'settings', cls: 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300' }
  };

  const actorBadgeCls = actor => {
    const a = String(actor || '').toLowerCase();
    if (a.includes('micael')) return 'bg-sky-100 dark:bg-sky-500/20 text-sky-800 dark:text-sky-200 border border-sky-200 dark:border-sky-500/35';
    if (a.includes('adria')) return 'bg-pink-100 dark:bg-pink-500/20 text-pink-800 dark:text-pink-200 border border-pink-200 dark:border-pink-500/35';
    return 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-500/35';
  };

  const actEl = document.getElementById('notifActivityList');
  if (actEl) {
    if (filteredLogs.length === 0) {
      actEl.innerHTML = `
        <div class="p-6 text-center text-sm text-slate-500 dark:text-slate-400">
          Nenhuma alteração registrada com esses filtros ainda. Tudo o que Micael ou Adria alterarem aparecerá aqui automaticamente.
        </div>
      `;
    } else {
      actEl.innerHTML = filteredLogs.map(log => {
        const meta = catMeta[log.category] || catMeta.sistema;
        const when = formatNotifTimestamp(log.at);
        return `
          <div class="p-3.5 rounded-xl border ${!log.read ? 'border-indigo-300 dark:border-indigo-500/45 bg-indigo-50/35 dark:bg-indigo-950/20' : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60'} flex items-start gap-3 transition">
            <div class="w-8 h-8 rounded-lg ${meta.cls} flex items-center justify-center shrink-0 mt-0.5">
              <i data-lucide="${meta.icon}" class="w-4 h-4"></i>
            </div>
            <div class="flex-1 min-w-0">
              <div class="flex items-center justify-between gap-2 flex-wrap">
                <div class="flex items-center gap-1.5 flex-wrap">
                  ${!log.read ? `<span class="w-2 h-2 rounded-full bg-indigo-600 dark:bg-indigo-400 shrink-0" title="Nova notificação"></span>` : ''}
                  <span class="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100">${escapeHtml(log.title)}</span>
                  <span class="text-[10px] font-bold px-2 py-0.5 rounded-full ${actorBadgeCls(log.actor)}">Por: ${escapeHtml(log.actor)}</span>
                  <span class="text-[10px] font-semibold px-2 py-0.5 rounded-full ${meta.cls}">${escapeHtml(meta.label)}</span>
                </div>
                <span class="text-[11px] text-slate-400 dark:text-slate-500 whitespace-nowrap">${escapeHtml(when)}</span>
              </div>
              ${log.details ? `<p class="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">${escapeHtml(log.details)}</p>` : ''}
            </div>
          </div>
        `;
      }).join('');
    }
  }
}
