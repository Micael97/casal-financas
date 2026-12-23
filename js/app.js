/* ==========================================================================
   js/app.js — Inicialização, eventos, modal polido de despesas e exclusão por mês
   ========================================================================== */

let state = loadState();
let isInitialBootRender = true;

window.getAppState = () => state;
window.applyRemoteState = remoteState => {
  const localUi = {
    activeTab: state?.activeTab || 'saldo',
    activeProfile: state?.activeProfile || 'Casal',
    activeMonth: state?.activeMonth || getDefaultMonthKey(),
    expenseCategoryFilter: state?.expenseCategoryFilter || 'all',
    expensePaymentFilter: state?.expensePaymentFilter || 'all',
    expenseSearch: state?.expenseSearch || '',
    notifActorFilter: state?.notifActorFilter || 'all',
    notifCategoryFilter: state?.notifCategoryFilter || 'all',
    bannerDismissed: Boolean(state?.bannerDismissed),
    theme: state?.settings?.theme || 'light'
  };
  state = normalizeState(remoteState);
  state.activeTab = localUi.activeTab;
  state.activeProfile = localUi.activeProfile;
  state.activeMonth = localUi.activeMonth;
  state.expenseCategoryFilter = localUi.expenseCategoryFilter;
  state.expensePaymentFilter = localUi.expensePaymentFilter;
  state.expenseSearch = localUi.expenseSearch;
  state.notifActorFilter = localUi.notifActorFilter;
  state.notifCategoryFilter = localUi.notifCategoryFilter;
  state.bannerDismissed = localUi.bannerDismissed;
  state.settings.theme = localUi.theme;
  saveState(state, { skipCloud: true, skipTimestamp: true });
  renderAll();
};

function commitAndRender(toastMsg, options = {}) {
  // Salva ANTES de renderizar para nunca perder alterações
  saveState(state, options);
  renderAll();
  if (toastMsg) showToast(toastMsg);
}

function safeRun(label, fn) {
  try {
    fn();
  } catch (err) {
    console.error('[Finanças do Casal] Erro em ' + label + ':', err);
  }
}

function confirmAction(title, message, onConfirm, confirmLabel = 'Excluir') {
  openModal(
    title,
    `<p class="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">${message}</p>`,
    () => onConfirm(),
    { submitLabel: confirmLabel, danger: true }
  );
}


function getCurrentActor() {
  try {
    const authUser = (typeof fbUser !== 'undefined' && fbUser)
      || (typeof firebase !== 'undefined' && firebase.apps && firebase.apps.length && firebase.auth && firebase.auth().currentUser)
      || null;
    if (authUser) {
      const rawName = String(authUser.displayName || '').trim();
      const rawEmail = String(authUser.email || '').trim();
      const probe = (rawName + ' ' + rawEmail).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      if (probe.includes('adria')) return { name: 'Adria', email: rawEmail };
      if (probe.includes('micael')) return { name: 'Micael', email: rawEmail };
      return { name: rawName || rawEmail || state.activeProfile || 'Casal', email: rawEmail };
    }
  } catch (e) {
    // Ignora se Firebase não estiver ativo
  }
  return { name: state?.activeProfile || 'Casal', email: '' };
}

function logActivity({ category = 'sistema', action = 'update', title = '', details = '', owner = '' }) {
  if (!title) return;
  const actor = getCurrentActor();
  if (!Array.isArray(state.notifications)) state.notifications = [];
  state.notifications.unshift({
    id: 'ntf-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
    at: new Date().toISOString(),
    actor: actor.name,
    actorEmail: actor.email,
    category,
    action,
    title,
    details,
    owner: owner || state.activeProfile || 'Casal',
    read: state.activeTab === 'notificacoes'
  });
  if (state.notifications.length > 120) {
    state.notifications = state.notifications.slice(0, 120);
  }
}

function renderActiveTab(tab) {
  switch (tab) {
    case 'saldo':
      safeRun('renderSaldoTab', () => renderSaldoTab(state));
      break;
    case 'despesas':
      safeRun('renderDespesasTab', () => renderDespesasTab(state));
      break;
    case 'mes':
      safeRun('renderMesTab', () => renderMesTab(state));
      break;
    case 'meta':
      safeRun('renderMetaTab', () => renderMetaTab(state));
      break;
    case 'compras':
      safeRun('renderComprasTab', () => renderComprasTab(state));
      break;
    case 'negociacoes':
      safeRun('renderNegociacoesTab', () => renderNegociacoesTab(state));
      safeRun('renderSimulator', () => renderSimulator());
      break;
    case 'notificacoes':
      safeRun('renderNotificacoesTab', () => renderNotificacoesTab(state));
      break;
    default:
      safeRun('renderSaldoTab', () => renderSaldoTab(state));
  }
}

function renderAll() {
  safeRun('updateHeaderAndTabs', () => updateHeaderAndTabs(state));
  renderActiveTab(state.activeTab || 'saldo');
  safeRun('lucide', () => {
    if (isInitialBootRender) {
      isInitialBootRender = false;
      refreshIcons();
    } else {
      const activePanel = document.getElementById(`tab-${state.activeTab || 'saldo'}`);
      refreshIcons(activePanel || undefined);
    }
  });
}

const INPUT_CLS = 'w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm';
const LABEL_CLS = 'block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1';

function openIncomeModal(existing = null) {
  const activeKey = state.activeMonth || getDefaultMonthKey();
  const activeLabel = formatMonthLabel(activeKey, false);
  const allMonths = getAvailableMonthKeys();
  const selectedMonths = Array.isArray(existing?.months) ? existing.months : allMonths;
  const currentCategory = existing?.category || 'Salário';

  const categoryOptions = INCOME_CATEGORIES.map(opt =>
    `<option value="${escapeHtml(opt.value)}" ${opt.value === currentCategory ? 'selected' : ''}>${escapeHtml(opt.label)}</option>`
  ).join('');

  const monthCheckboxes = allMonths.map(mk => {
    const checked = selectedMonths.includes(mk);
    return `
      <label class="cursor-pointer select-none">
        <input type="checkbox" name="months" value="${mk}" ${checked ? 'checked' : ''} class="peer sr-only" />
        <span class="flex items-center justify-center px-2 py-2 rounded-xl border text-xs font-semibold transition
          border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300
          hover:border-emerald-400 dark:hover:border-emerald-500/60
          peer-checked:bg-emerald-600 peer-checked:dark:bg-emerald-500 peer-checked:text-white peer-checked:dark:text-slate-950 peer-checked:border-emerald-600 peer-checked:dark:border-emerald-500">
          ${formatMonthLabel(mk, false)}
        </span>
      </label>
    `;
  }).join('');

  openModal(
    existing ? 'Editar Receita' : 'Nova Receita',
    `
      <div>
        <label class="${LABEL_CLS}">Descrição</label>
        <input name="name" required value="${escapeHtml(existing?.name || '')}" placeholder="Ex: Salário, Caju, Freelance, 13º..." class="${INPUT_CLS}" />
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label class="${LABEL_CLS}">Tipo de Receita</label>
          <select name="category" class="${INPUT_CLS}">
            ${categoryOptions}
          </select>
        </div>
        ${ownerSelectHtml(existing?.owner, state.activeProfile)}
      </div>

      <div>
        <label class="${LABEL_CLS}">Valor (R$)</label>
        <input name="amount" type="text" inputmode="decimal" required value="${existing?.amount ?? ''}" placeholder="0,00" class="${INPUT_CLS}" />
      </div>

      <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-2.5">
        <div class="flex items-center justify-between gap-2 flex-wrap">
          <span class="text-xs font-bold text-slate-700 dark:text-slate-200">Meses em que entra (2027)</span>
          <div class="flex items-center gap-1.5 text-[11px] font-semibold">
            <button type="button" id="btnIncMonthsAll" class="px-2 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-emerald-700 dark:text-emerald-300 hover:border-emerald-400 transition cursor-pointer">Todos</button>
            <button type="button" id="btnIncMonthsOnlyActive" class="px-2 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-indigo-700 dark:text-indigo-300 hover:border-indigo-400 transition cursor-pointer">Só ${escapeHtml(activeLabel)}</button>
            <button type="button" id="btnIncMonthsClear" class="px-2 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:border-rose-400 hover:text-rose-600 transition cursor-pointer">Limpar</button>
          </div>
        </div>
        <div class="grid grid-cols-3 sm:grid-cols-4 gap-2">
          ${monthCheckboxes}
        </div>
      </div>
    `,
    fd => {
      const checkedMonths = fd.getAll('months').filter(mk => /^\d{4}-\d{2}$/.test(String(mk)));
      const usedFallback = checkedMonths.length === 0;
      const finalMonths = usedFallback ? [activeKey] : Array.from(new Set(checkedMonths)).sort();

      const item = {
        id: existing ? existing.id : 'inc-' + Date.now(),
        name: String(fd.get('name')).trim(),
        category: String(fd.get('category') || 'Salário'),
        owner: fd.get('owner'),
        amount: Math.max(0, parseMoney(fd.get('amount'))),
        months: finalMonths
      };
      if (existing) {
        state.incomes = state.incomes.map(i => i.id === existing.id ? item : i);
      } else {
        state.incomes.push(item);
      }
      const msg = usedFallback
        ? `Nenhum mês marcado — receita aplicada em ${activeLabel}.`
        : (existing ? 'Receita atualizada e salva!' : 'Receita adicionada e salva!');
      logActivity({
        category: 'receita',
        action: existing ? 'update' : 'create',
        title: `${existing ? 'Editou' : 'Adicionou'} receita: ${item.name}`,
        details: `${formatBRL(item.amount)} (${item.category} • ${item.owner})`,
        owner: item.owner
      });
      commitAndRender(msg);
    }
  );

  const setMonthsChecked = fn => {
    document.querySelectorAll('#modalForm input[name="months"]').forEach(cb => {
      cb.checked = fn(cb.value);
    });
  };
  document.getElementById('btnIncMonthsAll')?.addEventListener('click', () => setMonthsChecked(() => true));
  document.getElementById('btnIncMonthsOnlyActive')?.addEventListener('click', () => setMonthsChecked(v => v === activeKey));
  document.getElementById('btnIncMonthsClear')?.addEventListener('click', () => setMonthsChecked(() => false));
}

function openCardModal(existing = null) {
  const currentBank = existing?.bank || 'auto';
  const bankOptions = [
    `<option value="auto" ${currentBank === 'auto' ? 'selected' : ''}>Automático (pelo nome)</option>`,
    ...(typeof BANK_CARD_THEMES !== 'undefined'
      ? BANK_CARD_THEMES.map(t => `<option value="${t.id}" ${currentBank === t.id ? 'selected' : ''}>${escapeHtml(t.label)}</option>`)
      : [])
  ].join('');
  const initTheme = typeof resolveCardTheme === 'function'
    ? resolveCardTheme({ name: existing?.name || '', bank: currentBank })
    : { label: 'Cartão', mark: '', markClass: 'text-base font-extrabold', tier: 'crédito', gradient: 'linear-gradient(135deg, #334155 0%, #0f172a 100%)', isLight: false };

  openModal(
    existing ? 'Editar Cartão' : 'Novo Cartão',
    `
      <div id="modalCardPreview" class="bank-card ${initTheme.isLight ? 'bank-card-light text-slate-900' : 'text-white'} px-4 py-3.5 flex items-center justify-between gap-2" style="background: ${initTheme.gradient};">
        <div class="relative z-10 flex items-center gap-2.5 min-w-0">
          <div id="modalCardPreviewLogo">${typeof renderBankLogoSvg === 'function' ? renderBankLogoSvg(initTheme, existing?.name || 'Seu Cartão') : escapeHtml(initTheme.label)}</div>
          <div id="modalCardPreviewChipWrap" class="flex items-center gap-1.5">
            ${initTheme.hasChip ? '<div class="bank-card-chip" aria-hidden="true"></div>' : ''}
            ${initTheme.hasContactless && typeof renderContactlessSvg === 'function' ? renderContactlessSvg(initTheme.isLight) : ''}
          </div>
        </div>
        <div class="relative z-10 flex items-center gap-2 shrink-0">
          <span id="modalCardPreviewTier" class="text-[10px] font-semibold lowercase opacity-85">${escapeHtml(initTheme.tier || '')}</span>
          <div id="modalCardPreviewNet">${typeof renderCardNetworkBadge === 'function' ? renderCardNetworkBadge(initTheme.network, initTheme.isLight) : ''}</div>
        </div>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label class="${LABEL_CLS}">Nome do Cartão / Banco</label>
          <input name="name" id="modalCardNameInput" required value="${escapeHtml(existing?.name || '')}" placeholder="Ex: Nubank, Sicredi, Neon..." class="${INPUT_CLS}" />
        </div>
        <div>
          <label class="${LABEL_CLS}">Visual do Banco</label>
          <select name="bank" id="modalCardBankSelect" class="${INPUT_CLS}">
            ${bankOptions}
          </select>
        </div>
      </div>
      <div class="grid grid-cols-2 gap-3">
        ${ownerSelectHtml(existing?.owner, state.activeProfile)}
        <div>
          <label class="${LABEL_CLS}">Dia de Fechamento</label>
          <input name="closingDay" type="number" min="1" max="31" value="${existing?.closingDay ?? 10}" class="${INPUT_CLS}" />
        </div>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="${LABEL_CLS}">Limite do Banco (R$)</label>
          <input name="bankLimit" type="text" inputmode="decimal" required value="${existing?.bankLimit ?? ''}" class="${INPUT_CLS}" />
        </div>
        <div>
          <label class="${LABEL_CLS}">Teto Seguro Casal (R$/mês)</label>
          <input name="safeLimit" type="text" inputmode="decimal" value="${existing?.safeLimit ?? 0}" class="${INPUT_CLS}" />
        </div>
      </div>
    `,
    fd => {
      const item = {
        id: existing ? existing.id : 'card-' + Date.now(),
        name: String(fd.get('name')).trim(),
        bank: String(fd.get('bank') || 'auto'),
        owner: fd.get('owner'),
        closingDay: Math.min(31, Math.max(1, parseInt(fd.get('closingDay'), 10) || 10)),
        bankLimit: Math.max(0, parseMoney(fd.get('bankLimit'))),
        safeLimit: Math.max(0, parseMoney(fd.get('safeLimit')))
      };
      if (existing) {
        state.cards = state.cards.map(c => c.id === existing.id ? item : c);
      } else {
        state.cards.push(item);
      }
      logActivity({
        category: 'cartao',
        action: existing ? 'update' : 'create',
        title: `${existing ? 'Editou' : 'Adicionou'} cartão: ${item.name}`,
        details: `Limite ${formatBRL(item.bankLimit)} • Fecha dia ${item.closingDay} (${item.owner})`,
        owner: item.owner
      });
      commitAndRender(existing ? 'Cartão atualizado e salvo!' : 'Cartão adicionado e salvo!');
    }
  );

  const updatePreview = () => {
    if (typeof resolveCardTheme !== 'function') return;
    const nameVal = document.getElementById('modalCardNameInput')?.value || '';
    const bankVal = document.getElementById('modalCardBankSelect')?.value || 'auto';
    const t = resolveCardTheme({ name: nameVal, bank: bankVal });
    const box = document.getElementById('modalCardPreview');
    const logo = document.getElementById('modalCardPreviewLogo');
    const chipWrap = document.getElementById('modalCardPreviewChipWrap');
    const tier = document.getElementById('modalCardPreviewTier');
    const net = document.getElementById('modalCardPreviewNet');
    if (!box || !logo || !chipWrap || !tier || !net) return;
    box.style.background = t.gradient;
    box.className = `bank-card ${t.isLight ? 'bank-card-light text-slate-900' : 'text-white'} px-4 py-3.5 flex items-center justify-between gap-2`;
    logo.innerHTML = typeof renderBankLogoSvg === 'function' ? renderBankLogoSvg(t, nameVal.trim() || 'Seu Cartão') : escapeHtml(t.label);
    chipWrap.innerHTML = `${t.hasChip ? '<div class="bank-card-chip" aria-hidden="true"></div>' : ''}${t.hasContactless && typeof renderContactlessSvg === 'function' ? renderContactlessSvg(t.isLight) : ''}`;
    tier.textContent = t.tier || '';
    net.innerHTML = typeof renderCardNetworkBadge === 'function' ? renderCardNetworkBadge(t.network, t.isLight) : '';
  };
  document.getElementById('modalCardNameInput')?.addEventListener('input', updatePreview);
  document.getElementById('modalCardBankSelect')?.addEventListener('change', updatePreview);
}

function formatOwnerCardsGroupLabel(owner) {
  return owner === 'Casal' ? 'Cartões do Casal' : `Cartões de ${owner}`;
}

function buildCardSelectOptionsHtml(cards, preferredOwner, selectedCardId, config = {}) {
  const owner = preferredOwner || 'Casal';
  const sorted = typeof sortCardsByOwner === 'function' ? sortCardsByOwner(cards, owner) : [...(cards || [])];
  const emptyLabel = config.emptyLabel || 'Outro / Não vinculado';
  const activeKey = config.activeKey || clampMonthKey(state.activeMonth || getDefaultMonthKey());
  const showFreeLimit = Boolean(config.showFreeLimit);

  const renderOption = c => {
    const ownerTag = c.owner ? ` • ${c.owner}` : '';
    const detail = showFreeLimit
      ? `Livre: ${formatBRL(computeCardUsage(c, state.expenses, activeKey).remainingBankLimit)}`
      : `Limite ${formatBRL(c.bankLimit)}`;
    return `<option value="${escapeHtml(c.id)}" ${String(c.id) === String(selectedCardId) ? 'selected' : ''}>${escapeHtml(c.name)}${escapeHtml(ownerTag)} (${detail})</option>`;
  };

  const ownCards = sorted.filter(c => c.owner === owner);
  const otherCards = sorted.filter(c => c.owner !== owner);
  let html = '';

  if (ownCards.length > 0 && otherCards.length > 0) {
    html += `<optgroup label="${escapeHtml(formatOwnerCardsGroupLabel(owner))}">${ownCards.map(renderOption).join('')}</optgroup>`;
    html += `<optgroup label="Outros cartões">${otherCards.map(renderOption).join('')}</optgroup>`;
  } else if (ownCards.length > 0) {
    html += `<optgroup label="${escapeHtml(formatOwnerCardsGroupLabel(owner))}">${ownCards.map(renderOption).join('')}</optgroup>`;
  } else if (otherCards.length > 0) {
    html += otherCards.map(renderOption).join('');
  }

  html += `<option value="" ${!selectedCardId ? 'selected' : ''}>${escapeHtml(emptyLabel)}</option>`;
  return html;
}

function buildOwnerCardHintText(cards, owner) {
  const ownCards = (cards || []).filter(c => c.owner === owner);
  if (ownCards.length === 0) return '';
  const names = ownCards.map(c => c.name).join(', ');
  return `${owner} — ${names}`;
}

function openExpenseModal(existing = null) {
  const activeKey = clampMonthKey(state.activeMonth || getDefaultMonthKey());
  const nextKey = shiftMonthKey(activeKey, 1);
  const activeLabel = formatMonthLabel(activeKey, false);
  const cat = existing?.category || 'Variável';
  const method = existing?.paymentMethod || 'Pix';
  const initialOwner = existing?.owner || state.activeProfile || 'Casal';
  const sortedInitialCards = typeof sortCardsByOwner === 'function'
    ? sortCardsByOwner(state.cards || [], initialOwner)
    : (state.cards || []);
  const selectedCardId = existing
    ? (existing.cardId || '')
    : (sortedInitialCards[0]?.id || '');

  const isExistingSingleMonth = Boolean(
    existing && !existing.isDebt && existing.startMonth && existing.endMonth && existing.startMonth === existing.endMonth
  );
  // Para nova despesa Variável, o padrão é "Somente neste mês" (evita repetir sem querer nos meses seguintes)
  const defaultRecurrence = existing
    ? (isExistingSingleMonth ? 'once' : 'monthly')
    : (cat === 'Fixa' ? 'monthly' : 'once');

  const currentMonthValue = existing ? getExpenseAmountForMonth(existing, activeKey) : '';
  const existingNextOverride = (nextKey !== activeKey && existing?.monthlyAmounts && Object.prototype.hasOwnProperty.call(existing.monthlyAmounts, nextKey))
    ? existing.monthlyAmounts[nextKey]
    : '';

  const cardOptions = buildCardSelectOptionsHtml(state.cards || [], initialOwner, selectedCardId, {
    emptyLabel: 'Outro / Não vinculado',
    activeKey
  });
  const initialOwnerCardHint = buildOwnerCardHintText(state.cards || [], initialOwner);

  const monthOptions = getAvailableMonthKeys().map(mk =>
    `<option value="${mk}" ${mk === nextKey ? 'selected' : ''}>${formatMonthLabel(mk, true)}</option>`
  ).join('');

  const debtStartMonth = existing?.startMonth || activeKey;
  const startMonthOptions = getAvailableMonthKeys().map(mk =>
    `<option value="${mk}" ${mk === debtStartMonth ? 'selected' : ''}>${formatMonthLabel(mk, true)}</option>`
  ).join('');

  const hasAdvancedValues = Boolean((existing?.limit || 0) > 0 || existingNextOverride !== '');

  openModal(
    existing ? `Editar Despesa (${activeLabel})` : `Nova Despesa (${activeLabel})`,
    `
      <div>
        <label class="${LABEL_CLS}">Descrição</label>
        <input name="name" required value="${escapeHtml(existing?.name || '')}" placeholder="Ex: Academia, Fatura Sicredi, Mercado..." class="${INPUT_CLS}" />
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label class="${LABEL_CLS}">Valor em ${escapeHtml(activeLabel)} (R$)</label>
          <input name="amount" type="text" inputmode="decimal" required value="${currentMonthValue}" placeholder="Ex: 150,00" class="${INPUT_CLS}" />
        </div>
        ${ownerSelectHtml(existing?.owner, state.activeProfile)}
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label class="${LABEL_CLS}">Tipo / Categoria</label>
          <select name="category" id="modalExpCategory" class="${INPUT_CLS}">
            <option value="Variável" ${cat === 'Variável' ? 'selected' : ''}>Variável / Avulsa</option>
            <option value="Fixa" ${cat === 'Fixa' ? 'selected' : ''}>Fixa (Todo mês)</option>
            <option value="Dívida" ${cat === 'Dívida' ? 'selected' : ''}>Dívida Parcelada</option>
          </select>
        </div>
        <div>
          <label class="${LABEL_CLS}">Forma de Pagamento</label>
          <select name="paymentMethod" id="modalPaymentMethod" class="${INPUT_CLS}">
            <option value="Pix" ${method === 'Pix' ? 'selected' : ''}>Pix</option>
            <option value="Cartão" ${method === 'Cartão' ? 'selected' : ''}>Cartão</option>
            <option value="Boleto" ${method === 'Boleto' ? 'selected' : ''}>Boleto</option>
          </select>
        </div>
      </div>

      <div id="modalCardWrapper" class="${method === 'Cartão' ? '' : 'hidden'}">
        <div class="flex items-center justify-between gap-2 mb-1 flex-wrap">
          <label for="modalCardSelect" class="block text-xs font-semibold text-slate-700 dark:text-slate-300">Qual Cartão?</label>
          <span id="modalCardOwnerHint" class="text-[11px] font-medium text-purple-700 dark:text-purple-300 ${initialOwnerCardHint ? '' : 'hidden'}">${escapeHtml(initialOwnerCardHint)}</span>
        </div>
        <select id="modalCardSelect" name="cardId" class="${INPUT_CLS}">
          ${cardOptions}
        </select>
      </div>

      <!-- Recorrência (só aparece para Fixa ou Variável) -->
      <div id="modalRecurrenceBox" class="${cat === 'Dívida' ? 'hidden' : ''} p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-2">
        <p class="text-xs font-bold text-slate-700 dark:text-slate-300">Repetição nos meses de 2027:</p>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <label class="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 cursor-pointer text-xs font-semibold text-slate-700 dark:text-slate-200">
            <input type="radio" name="recurrence" value="once" ${defaultRecurrence === 'once' ? 'checked' : ''} class="accent-emerald-500" />
            <span>Somente ${escapeHtml(activeLabel)}</span>
          </label>
          <label class="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 cursor-pointer text-xs font-semibold text-slate-700 dark:text-slate-200">
            <input type="radio" name="recurrence" value="monthly" ${defaultRecurrence === 'monthly' ? 'checked' : ''} class="accent-emerald-500" />
            <span>Todo mês (${escapeHtml(activeLabel)}+)</span>
          </label>
        </div>
      </div>

      <!-- Dívida Parcelada (só aparece quando escolher Dívida Parcelada) -->
      <div id="modalDebtBox" class="${cat === 'Dívida' ? '' : 'hidden'} p-3 rounded-xl bg-amber-50/60 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-500/30 space-y-3">
        <p class="text-xs font-bold text-amber-900 dark:text-amber-200">Detalhes da Dívida Parcelada (encerra automaticamente):</p>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div>
            <label class="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Mês de Início</label>
            <select name="startMonth" class="${INPUT_CLS}">
              ${startMonthOptions}
            </select>
          </div>
          <div>
            <label class="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Parcelas</label>
            <input name="remainingMonths" id="modalRemainingMonths" type="number" min="1" max="120" value="${existing?.isDebt ? (existing.remainingMonths || 1) : 1}" class="${INPUT_CLS}" />
          </div>
          <div>
            <label class="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Juros (% a.m.)</label>
            <input name="interestRate" type="text" inputmode="decimal" value="${existing?.interestRate ?? 0}" class="${INPUT_CLS}" />
          </div>
        </div>
        <label class="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
          <input name="hasIof" type="checkbox" ${existing?.hasIof ? 'checked' : ''} class="w-4 h-4 accent-emerald-500 rounded" />
          <span>Incide IOF (0,38% + 0,0082% ao dia)</span>
        </label>
      </div>

      <!-- Opções Avançadas (recolhido para manter a tela limpa) -->
      <details ${hasAdvancedValues ? 'open' : ''} class="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 px-3 py-2.5">
        <summary class="text-xs font-bold text-indigo-700 dark:text-indigo-300 cursor-pointer select-none">
          Opções avançadas (Limite ideal / Valor diferente em outro mês)
        </summary>
        <div class="mt-3 space-y-3">
          <div>
            <label class="${LABEL_CLS}">Limite Ideal / Teto Mensal (R$, 0 = sem teto)</label>
            <input name="limit" type="text" inputmode="decimal" value="${existing?.limit ?? 0}" class="${INPUT_CLS}" />
          </div>

          <div class="p-2.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/35 border border-indigo-200 dark:border-indigo-500/30 space-y-2">
            <p class="text-[11px] font-bold text-indigo-900 dark:text-indigo-200">Definir valor diferente em outro mês (opcional):</p>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label class="block text-[11px] font-medium text-indigo-800 dark:text-indigo-300 mb-1">Mês</label>
                <select name="nextInvoiceMonth" id="modalNextInvoiceMonth" class="${INPUT_CLS}">
                  ${monthOptions}
                </select>
              </div>
              <div>
                <label class="block text-[11px] font-medium text-indigo-800 dark:text-indigo-300 mb-1">Valor (R$)</label>
                <input name="nextInvoiceAmount" id="modalNextInvoiceAmount" type="text" inputmode="decimal" value="${existingNextOverride}" placeholder="Ex: 300,00" class="${INPUT_CLS}" />
              </div>
            </div>
          </div>

          ${existing ? `
            <label class="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
              <input name="applyAsDefault" type="checkbox" checked class="w-4 h-4 accent-emerald-500 rounded" />
              <span>Usar este valor como padrão nos outros meses</span>
            </label>
          ` : ''}
        </div>
      </details>
    `,
    fd => {
      const category = String(fd.get('category') || 'Variável');
      const paymentMethod = String(fd.get('paymentMethod') || 'Pix');
      const cardId = paymentMethod === 'Cartão' ? String(fd.get('cardId') || '') : '';
      const isDebt = category === 'Dívida';
      const recurrence = String(fd.get('recurrence') || (category === 'Fixa' ? 'monthly' : 'once'));
      const rem = Math.max(1, parseInt(fd.get('remainingMonths'), 10) || 1);

      const currentVal = Math.max(0, parseMoney(fd.get('amount')));
      const applyAsDefault = !existing || fd.get('applyAsDefault') === 'on';

      const monthlyAmounts = { ...(existing?.monthlyAmounts || {}) };
      if (applyAsDefault) {
        delete monthlyAmounts[activeKey];
      } else {
        monthlyAmounts[activeKey] = currentVal;
      }

      const nextMonthChosen = String(fd.get('nextInvoiceMonth') || '');
      const nextAmountRaw = String(fd.get('nextInvoiceAmount') ?? '').trim();
      let hasExplicitNextMonth = false;
      if (nextMonthChosen && nextMonthChosen !== activeKey && nextAmountRaw !== '') {
        monthlyAmounts[nextMonthChosen] = Math.max(0, parseMoney(nextAmountRaw));
        hasExplicitNextMonth = true;
      }

      const baseAmount = applyAsDefault ? currentVal : (existing?.amount ?? currentVal);

      // Define início e fim conforme a escolha do usuário
      let startMonth = existing?.startMonth || activeKey;
      let endMonth = existing?.endMonth || '';
      let excludedMonths = (existing?.excludedMonths || []).filter(m => m !== activeKey && (!hasExplicitNextMonth || m !== nextMonthChosen));

      if (isDebt) {
        startMonth = clampMonthKey(fd.get('startMonth') || activeKey);
        endMonth = '';
      } else if (recurrence === 'once') {
        if (hasExplicitNextMonth) {
          startMonth = nextMonthChosen < activeKey ? nextMonthChosen : activeKey;
          endMonth = nextMonthChosen > activeKey ? nextMonthChosen : activeKey;
          // Exclui meses intermediários entre os 2 meses escolhidos para não ativar meses indesejados
          const span = diffMonths(startMonth, endMonth);
          for (let k = 1; k < span; k++) {
            const mid = shiftMonthKeyRaw(startMonth, k);
            if (!excludedMonths.includes(mid)) excludedMonths.push(mid);
          }
        } else {
          startMonth = activeKey;
          endMonth = activeKey;
        }
      } else {
        // Todo mês a partir do mês atual (ou mantém o startMonth original se já existia)
        startMonth = existing ? (existing.startMonth || '2027-01') : activeKey;
        if (hasExplicitNextMonth && nextMonthChosen < startMonth) startMonth = nextMonthChosen;
        // Se estava marcada como única antes e mudou para "Todo mês", limpa o endMonth
        if (isExistingSingleMonth) endMonth = '';
      }

      const paidMonths = Array.isArray(existing?.paidMonths) ? existing.paidMonths : [];

      const item = {
        id: existing ? existing.id : 'exp-' + Date.now(),
        name: String(fd.get('name')).trim(),
        owner: fd.get('owner'),
        category,
        paymentMethod,
        cardId,
        amount: baseAmount,
        monthlyAmounts,
        excludedMonths,
        paidMonths,
        limit: Math.max(0, parseMoney(fd.get('limit'))),
        isDebt,
        startMonth,
        endMonth,
        remainingMonths: isDebt ? rem : 0,
        interestRate: isDebt ? Math.max(0, parseMoney(fd.get('interestRate'))) : 0,
        hasIof: isDebt ? fd.get('hasIof') === 'on' : false
      };

      if (existing) {
        state.expenses = state.expenses.map(e => e.id === existing.id ? item : e);
      } else {
        state.expenses.push(item);
      }
      logActivity({
        category: 'despesa',
        action: existing ? 'update' : 'create',
        title: `${existing ? 'Editou' : 'Adicionou'} despesa: ${item.name}`,
        details: `${formatBRL(currentVal)} (${item.category} • ${item.paymentMethod}${item.isDebt ? ` • ${item.remainingMonths}x` : ''})`,
        owner: item.owner
      });
      commitAndRender(existing ? 'Despesa atualizada e salva!' : 'Despesa adicionada e salva!');
    }
  );

  // Mostrar/ocultar seletor de cartão
  const pmSel = document.getElementById('modalPaymentMethod');
  const cardWrap = document.getElementById('modalCardWrapper');
  const cardSel = document.getElementById('modalCardSelect');
  const cardOwnerHint = document.getElementById('modalCardOwnerHint');
  const ownerSel = document.querySelector('#modalForm select[name="owner"]');

  const syncExpenseCardsForOwner = (preferOwnSelection) => {
    if (!cardSel || !ownerSel) return;
    const chosenOwner = ownerSel.value || 'Casal';
    const allCards = state.cards || [];
    const currentId = cardSel.value;
    const currentCard = allCards.find(c => String(c.id) === String(currentId));
    const ownCards = allCards.filter(c => c.owner === chosenOwner);

    let nextSelectedId = currentId;
    if (preferOwnSelection && ownCards.length > 0 && (!currentCard || currentCard.owner !== chosenOwner)) {
      nextSelectedId = ownCards[0].id;
    }

    cardSel.innerHTML = buildCardSelectOptionsHtml(allCards, chosenOwner, nextSelectedId, {
      emptyLabel: 'Outro / Não vinculado',
      activeKey
    });

    if (cardOwnerHint) {
      const hintText = buildOwnerCardHintText(allCards, chosenOwner);
      cardOwnerHint.textContent = hintText;
      cardOwnerHint.classList.toggle('hidden', !hintText);
    }
  };

  if (pmSel && cardWrap) {
    pmSel.addEventListener('change', () => {
      cardWrap.classList.toggle('hidden', pmSel.value !== 'Cartão');
    });
  }
  if (ownerSel && cardSel) {
    ownerSel.addEventListener('change', () => syncExpenseCardsForOwner(true));
  }

  // Alternar blocos visíveis conforme Categoria (Fixa / Variável / Dívida)
  const catSel = document.getElementById('modalExpCategory');
  const debtBox = document.getElementById('modalDebtBox');
  const recBox = document.getElementById('modalRecurrenceBox');
  if (catSel && debtBox && recBox) {
    catSel.addEventListener('change', () => {
      const isDebtCat = catSel.value === 'Dívida';
      debtBox.classList.toggle('hidden', !isDebtCat);
      recBox.classList.toggle('hidden', isDebtCat);
      if (!existing && !isDebtCat) {
        const targetVal = catSel.value === 'Fixa' ? 'monthly' : 'once';
        const radio = document.querySelector(`input[name="recurrence"][value="${targetVal}"]`);
        if (radio) radio.checked = true;
      }
    });
  }

  // Ao trocar o mês da próxima fatura no modal, carregar valor já salvo daquele mês
  const nextMonthSel = document.getElementById('modalNextInvoiceMonth');
  const nextAmtInput = document.getElementById('modalNextInvoiceAmount');
  if (nextMonthSel && nextAmtInput && existing) {
    nextMonthSel.addEventListener('change', () => {
      const mk = nextMonthSel.value;
      if (existing.monthlyAmounts && Object.prototype.hasOwnProperty.call(existing.monthlyAmounts, mk)) {
        nextAmtInput.value = existing.monthlyAmounts[mk];
      } else {
        nextAmtInput.value = '';
      }
    });
  }
}

function openDeleteExpenseModal(expense) {
  const activeKey = state.activeMonth || getDefaultMonthKey();
  const activeLabel = formatMonthLabel(activeKey, false);
  const fullLabel = formatMonthLabel(activeKey, true);

  openModal(
    `Excluir "${expense.name}"`,
    `
      <div class="space-y-3 text-sm text-slate-700 dark:text-slate-300">
        <p class="text-xs text-slate-500 dark:text-slate-400">
          Escolha como deseja excluir esta despesa a partir de <strong class="text-slate-900 dark:text-slate-100">${escapeHtml(fullLabel)}</strong>:
        </p>

        <div class="flex flex-col gap-2">
          <button type="button" id="btnDelExpOnlyThis" class="w-full text-left p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 hover:border-indigo-400 dark:hover:border-indigo-400 transition">
            <span class="block text-xs font-bold text-slate-900 dark:text-slate-100">Somente este mês (${escapeHtml(activeLabel)})</span>
            <span class="block text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Remove apenas de ${escapeHtml(activeLabel)}. Os outros meses continuam intactos.</span>
          </button>

          <button type="button" id="btnDelExpFromHere" class="w-full text-left p-3 rounded-xl border border-amber-200 dark:border-amber-500/35 bg-amber-50/70 dark:bg-amber-950/25 hover:border-amber-400 transition">
            <span class="block text-xs font-bold text-amber-900 dark:text-amber-200">Deste mês (${escapeHtml(activeLabel)}) até o último (Dez/27)</span>
            <span class="block text-[11px] text-amber-700 dark:text-amber-300/80 mt-0.5">Mantém os meses anteriores e apaga de ${escapeHtml(activeLabel)} em diante.</span>
          </button>

          <button type="button" id="btnDelExpAll" class="w-full text-left p-3 rounded-xl border border-rose-200 dark:border-rose-500/40 bg-rose-50/70 dark:bg-rose-950/30 hover:border-rose-500 transition">
            <span class="block text-xs font-bold text-rose-700 dark:text-rose-300">Todas (apagar de todos os meses)</span>
            <span class="block text-[11px] text-rose-600/90 dark:text-rose-300/80 mt-0.5">Exclui definitivamente esta despesa de todo o planejamento.</span>
          </button>
        </div>
      </div>
    `,
    () => {}
  );

  // Esconde o botão padrão "Salvar", pois a ação acontece ao clicar na opção desejada
  const submitBtn = document.querySelector('#modalForm button[type="submit"]');
  if (submitBtn) submitBtn.classList.add('hidden');

  // 1. Somente este mês
  document.getElementById('btnDelExpOnlyThis')?.addEventListener('click', () => {
    const isSingleThisMonth = !expense.isDebt && expense.startMonth === activeKey && expense.endMonth === activeKey;
    if (isSingleThisMonth) {
      state.expenses = state.expenses.filter(x => x.id !== expense.id);
    } else {
      state.expenses = state.expenses.map(x => {
        if (x.id !== expense.id) return x;
        const excluded = Array.from(new Set([...(x.excludedMonths || []), activeKey]));
        const monthlyAmounts = { ...(x.monthlyAmounts || {}) };
        delete monthlyAmounts[activeKey];
        return { ...x, excludedMonths: excluded, monthlyAmounts };
      });
    }
    closeModal();
    logActivity({
      category: 'despesa',
      action: 'delete',
      title: `Removeu despesa (${activeLabel}): ${expense.name}`,
      details: `Excluída apenas do mês ${activeLabel}.`,
      owner: expense.owner
    });
    commitAndRender(`"${expense.name}" removida somente de ${activeLabel}.`);
  });

  // 2. Deste mês até o último
  document.getElementById('btnDelExpFromHere')?.addEventListener('click', () => {
    const start = expense.startMonth || '2027-01';
    if (activeKey <= start) {
      state.expenses = state.expenses.filter(x => x.id !== expense.id);
    } else {
      const prevMonth = shiftMonthKeyRaw(activeKey, -1);
      state.expenses = state.expenses.map(x => {
        if (x.id !== expense.id) return x;
        const monthlyAmounts = {};
        Object.keys(x.monthlyAmounts || {}).forEach(mk => {
          if (mk < activeKey) monthlyAmounts[mk] = x.monthlyAmounts[mk];
        });
        if (x.isDebt) {
          const newRem = Math.max(0, diffMonths(start, activeKey));
          return { ...x, remainingMonths: newRem, monthlyAmounts };
        }
        return { ...x, endMonth: prevMonth, monthlyAmounts };
      });
    }
    closeModal();
    logActivity({
      category: 'despesa',
      action: 'delete',
      title: `Removeu despesa (${activeLabel}+): ${expense.name}`,
      details: `Excluída de ${activeLabel} até Dez/27.`,
      owner: expense.owner
    });
    commitAndRender(`"${expense.name}" removida de ${activeLabel} até Dez/27.`);
  });

  // 3. Todas
  document.getElementById('btnDelExpAll')?.addEventListener('click', () => {
    state.expenses = state.expenses.filter(x => x.id !== expense.id);
    closeModal();
    logActivity({
      category: 'despesa',
      action: 'delete',
      title: `Excluiu despesa: ${expense.name}`,
      details: 'Removida definitivamente de todos os meses.',
      owner: expense.owner
    });
    commitAndRender(`"${expense.name}" removida de todos os meses.`);
  });
}

function openQuickMonthInvoiceModal(expense) {
  const activeKey = clampMonthKey(state.activeMonth || getDefaultMonthKey());
  const nextKey = shiftMonthKey(activeKey, 1);
  const existingNextVal = (expense.monthlyAmounts && Object.prototype.hasOwnProperty.call(expense.monthlyAmounts, nextKey))
    ? expense.monthlyAmounts[nextKey]
    : getExpenseAmountForMonth(expense, nextKey);

  const monthOptions = getAvailableMonthKeys().map(mk =>
    `<option value="${mk}" ${mk === nextKey ? 'selected' : ''}>${formatMonthLabel(mk, true)}</option>`
  ).join('');

  openModal(
    `Valor por Mês — ${expense.name}`,
    `
      <p class="text-xs text-slate-600 dark:text-slate-300">
        Defina um valor específico para qualquer mês (ex.: janeiro R$ 100 e fevereiro R$ 300). O restante dos meses continua usando o valor padrão (${formatBRL(expense.amount)}).
      </p>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label class="${LABEL_CLS}">Mês da Fatura</label>
          <select name="targetMonth" id="quickTargetMonth" class="${INPUT_CLS}">
            ${monthOptions}
          </select>
        </div>
        <div>
          <label class="${LABEL_CLS}">Valor nesse Mês (R$)</label>
          <input name="targetAmount" id="quickTargetAmount" type="text" inputmode="decimal" required value="${existingNextVal}" class="${INPUT_CLS}" />
        </div>
      </div>
    `,
    fd => {
      const mk = clampMonthKey(fd.get('targetMonth') || nextKey);
      const val = Math.max(0, parseMoney(fd.get('targetAmount')));
      state.expenses = state.expenses.map(e => {
        if (e.id !== expense.id) return e;
        const monthlyAmounts = { ...(e.monthlyAmounts || {}), [mk]: val };
        const excludedMonths = (e.excludedMonths || []).filter(m => m !== mk);
        let startMonth = e.startMonth || '2027-01';
        let endMonth = e.endMonth || '';
        if (!e.isDebt) {
          if (mk < startMonth) startMonth = mk;
          if (endMonth && mk > endMonth) endMonth = mk;
        }
        return { ...e, monthlyAmounts, excludedMonths, startMonth, endMonth };
      });
      logActivity({
        category: 'despesa',
        action: 'update',
        title: `Ajustou fatura (${formatMonthLabel(mk, false)}): ${expense.name}`,
        details: `Novo valor em ${formatMonthLabel(mk, false)}: ${formatBRL(val)}.`,
        owner: expense.owner
      });
      commitAndRender(`Fatura de ${formatMonthLabel(mk, false)} salva (${formatBRL(val)})!`);
    }
  );

  const sel = document.getElementById('quickTargetMonth');
  const inp = document.getElementById('quickTargetAmount');
  if (sel && inp) {
    sel.addEventListener('change', () => {
      inp.value = getExpenseAmountForMonth(expense, sel.value);
    });
  }
}

function openPurchaseModal(existing = null) {
  const prio = existing?.priority || 'Média';
  const mode = existing?.purchaseMode === 'card' ? 'card' : 'save';
  openModal(
    existing ? 'Editar Compra Futura' : 'Nova Compra Futura',
    `
      <div>
        <label class="${LABEL_CLS}">O que desejam comprar?</label>
        <input name="name" required value="${escapeHtml(existing?.name || '')}" placeholder="Ex: Geladeira, Viagem, Notebook..." class="${INPUT_CLS}" />
      </div>
      <div class="grid grid-cols-2 gap-3">
        ${ownerSelectHtml(existing?.owner, state.activeProfile)}
        <div>
          <label class="${LABEL_CLS}">Prioridade</label>
          <select name="priority" class="${INPUT_CLS}">
            <option value="Alta" ${prio === 'Alta' ? 'selected' : ''}>Alta</option>
            <option value="Média" ${prio === 'Média' ? 'selected' : ''}>Média</option>
            <option value="Baixa" ${prio === 'Baixa' ? 'selected' : ''}>Baixa</option>
          </select>
        </div>
      </div>
      <div>
        <label class="${LABEL_CLS}">Modo de Compra Planejado</label>
        <select name="purchaseMode" class="${INPUT_CLS}">
          <option value="save" ${mode === 'save' ? 'selected' : ''}>Guardar dinheiro (Comprar à vista)</option>
          <option value="card" ${mode === 'card' ? 'selected' : ''}>Comprar no Cartão (Parcelado / 1x)</option>
        </select>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="${LABEL_CLS}">Valor Estimado (R$)</label>
          <input name="price" type="text" inputmode="decimal" required value="${existing?.price ?? ''}" class="${INPUT_CLS}" />
        </div>
        <div>
          <label class="${LABEL_CLS}">Valor Já Guardado (R$)</label>
          <input name="saved" type="text" inputmode="decimal" value="${existing?.saved ?? 0}" class="${INPUT_CLS}" />
        </div>
      </div>
      ${existing ? `
        <label class="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer bg-slate-50 dark:bg-slate-950/70 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800">
          <input name="purchased" type="checkbox" ${existing.purchased ? 'checked' : ''} class="w-4 h-4 accent-emerald-500 rounded" />
          <span>Compra já realizada</span>
        </label>
      ` : ''}
    `,
    fd => {
      const isPurchased = existing ? fd.get('purchased') === 'on' : false;
      const chosenMode = fd.get('purchaseMode') === 'card' ? 'card' : 'save';
      const item = {
        id: existing ? existing.id : 'pur-' + Date.now(),
        name: String(fd.get('name')).trim(),
        owner: fd.get('owner'),
        priority: fd.get('priority'),
        price: Math.max(1, parseMoney(fd.get('price')) || 1),
        saved: Math.max(0, parseMoney(fd.get('saved'))),
        purchased: isPurchased,
        purchasedAt: isPurchased ? (existing?.purchasedAt || new Date().toLocaleDateString('pt-BR')) : null,
        purchaseMode: chosenMode,
        purchaseCardId: existing?.purchaseCardId || '',
        purchaseCardName: existing?.purchaseCardName || '',
        purchaseInstallments: existing?.purchaseInstallments || 0,
        purchaseInstallmentAmount: existing?.purchaseInstallmentAmount || 0,
        purchaseStartMonth: existing?.purchaseStartMonth || '',
        purchaseDownPayment: existing?.purchaseDownPayment || 0,
        linkedExpenseId: existing?.linkedExpenseId || '',
        linkedDownPaymentExpenseId: existing?.linkedDownPaymentExpenseId || ''
      };
      if (existing) {
        state.futurePurchases = state.futurePurchases.map(p => p.id === existing.id ? item : p);
      } else {
        state.futurePurchases.push(item);
      }
      logActivity({
        category: 'compra',
        action: existing ? 'update' : 'create',
        title: `${existing ? 'Editou' : 'Adicionou'} compra futura: ${item.name}`,
        details: `Valor ${formatBRL(item.price)} • Guardado ${formatBRL(item.saved)} (${item.owner})`,
        owner: item.owner
      });
      commitAndRender(existing ? 'Compra futura atualizada!' : 'Compra futura adicionada!');
    }
  );
}

function openBuyPurchaseCardModal(purchase) {
  const activeKey = clampMonthKey(state.activeMonth || getDefaultMonthKey());
  const cards = state.cards || [];
  const initialOwner = purchase.owner || state.activeProfile || 'Casal';
  const sortedCards = typeof sortCardsByOwner === 'function' ? sortCardsByOwner(cards, initialOwner) : cards;
  const defaultCardId = purchase.purchaseCardId && cards.some(c => c.id === purchase.purchaseCardId)
    ? purchase.purchaseCardId
    : (sortedCards[0]?.id || '');

  const cardOptions = buildCardSelectOptionsHtml(cards, initialOwner, defaultCardId, {
    emptyLabel: 'Outro / Cartão não cadastrado',
    activeKey,
    showFreeLimit: true
  });
  const initialOwnerCardHint = buildOwnerCardHintText(cards, initialOwner);

  const monthOptions = getAvailableMonthKeys(activeKey).map(mk =>
    `<option value="${mk}" ${mk === activeKey ? 'selected' : ''}>${formatMonthLabel(mk, true)}</option>`
  ).join('');

  openModal(
    `Comprar no Cartão — ${purchase.name}`,
    `
      <div class="p-3 rounded-xl bg-purple-50/70 dark:bg-purple-950/35 border border-purple-200 dark:border-purple-500/30 text-xs text-purple-900 dark:text-purple-200">
        Ao confirmar, a compra será marcada como <strong>Comprada no Cartão</strong> e lançada automaticamente nas <strong>Despesas Casal</strong> (entrada no Pix, se houver, + parcelas do cartão).
      </div>

      <div>
        <div class="flex items-center justify-between gap-2 mb-1 flex-wrap">
          <label for="buyCardSelect" class="block text-xs font-semibold text-slate-700 dark:text-slate-300">Qual Cartão?</label>
          <span id="buyCardOwnerHint" class="text-[11px] font-medium text-purple-700 dark:text-purple-300 ${initialOwnerCardHint ? '' : 'hidden'}">${escapeHtml(initialOwnerCardHint)}</span>
        </div>
        <select id="buyCardSelect" name="cardId" class="${INPUT_CLS}">
          ${cardOptions}
        </select>
      </div>

      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="${LABEL_CLS}">Valor Total da Compra (R$)</label>
          <input id="buyCardPrice" name="price" type="text" inputmode="decimal" required value="${purchase.price ?? ''}" class="${INPUT_CLS}" />
        </div>
        <div>
          <label class="${LABEL_CLS}">Parcelas no Cartão</label>
          <input id="buyCardInstallments" name="installments" type="number" min="1" max="60" required value="${purchase.purchaseInstallments || 1}" class="${INPUT_CLS}" />
        </div>
      </div>

      <div class="flex items-center gap-1.5 flex-wrap">
        <span class="text-[11px] text-slate-500 dark:text-slate-400 mr-1">Parcelas rápidas:</span>
        ${[1, 3, 6, 10, 12].map(n => `
          <button type="button" data-card-inst-quick="${n}" class="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-purple-100 dark:hover:bg-purple-500/20 text-slate-700 dark:text-slate-200 text-xs font-semibold transition cursor-pointer">${n}x</button>
        `).join('')}
      </div>

      <!-- Entrada no Pix (Opcional) + Botão Sem Entrada -->
      <div class="p-3 rounded-xl bg-teal-50/70 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-500/30 space-y-2">
        <div class="flex items-center justify-between gap-2 flex-wrap">
          <label for="buyCardDownPayment" class="text-xs font-bold text-teal-900 dark:text-teal-200 flex items-center gap-1.5">
            <i data-lucide="qr-code" class="w-3.5 h-3.5 text-teal-600 dark:text-teal-400"></i>
            <span>Entrada no Pix (R$)</span>
          </label>
          <div class="flex items-center gap-1.5 flex-wrap">
            ${purchase.saved > 0 ? `
              <button type="button" id="btnBuyCardUseSaved" class="px-2 py-1 rounded-lg bg-white dark:bg-slate-800 hover:bg-teal-100 dark:hover:bg-teal-500/20 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-500/35 text-[11px] font-semibold transition cursor-pointer">
                Usar guardado (${formatBRL(purchase.saved)})
              </button>
            ` : ''}
            <button type="button" id="btnBuyCardNoDown" aria-pressed="false" class="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-600 text-[11px] font-bold transition cursor-pointer">
              Sem entrada
            </button>
          </div>
        </div>
        <input type="hidden" id="buyCardNoDownFlag" name="noDownPayment" value="0" />
        <input id="buyCardDownPayment" name="downPayment" type="text" inputmode="decimal" value="${purchase.purchaseDownPayment > 0 ? purchase.purchaseDownPayment : ''}" placeholder="Ex: 400,00 (ou clique em Sem entrada)" class="${INPUT_CLS}" />
        <p id="buyCardDownHint" class="text-[11px] text-teal-800/85 dark:text-teal-200/80">
          Se deu entrada no Pix, ela será lançada como <strong>Pix</strong> no mês da 1ª parcela e descontada do valor no cartão.
        </p>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <div>
          <label class="${LABEL_CLS}">1ª Parcela</label>
          <select id="buyCardStartMonth" name="startMonth" class="${INPUT_CLS}">
            ${monthOptions}
          </select>
        </div>
        ${ownerSelectHtml(purchase.owner, state.activeProfile)}
        <div>
          <label class="${LABEL_CLS}">Juros (% a.m.)</label>
          <input id="buyCardRate" name="interestRate" type="text" inputmode="decimal" value="0" class="${INPUT_CLS}" />
        </div>
      </div>

      <div id="buyCardPreview" class="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 text-xs space-y-1"></div>
    `,
    fd => {
      const cardId = String(fd.get('cardId') || '');
      const cardObj = (state.cards || []).find(c => c.id === cardId) || null;
      const totalVal = Math.max(0.01, parseMoney(fd.get('price')) || purchase.price || 1);
      const installments = Math.min(60, Math.max(1, parseInt(fd.get('installments'), 10) || 1));
      const startMonth = clampMonthKey(fd.get('startMonth') || activeKey);
      const owner = String(fd.get('owner') || purchase.owner || state.activeProfile);
      const rate = Math.max(0, parseMoney(fd.get('interestRate')));
      const isNoDown = String(fd.get('noDownPayment') || '0') === '1';
      const rawDown = isNoDown ? 0 : Math.max(0, parseMoney(fd.get('downPayment')));
      const downPayment = Number(Math.min(totalVal, rawDown).toFixed(2));
      const cardBase = Number(Math.max(0, totalVal - downPayment).toFixed(2));

      const installmentVal = cardBase > 0
        ? (installments > 1 && rate > 0
            ? Number(calcFinancing(cardBase, rate, installments, false).installment.toFixed(2))
            : Number((cardBase / installments).toFixed(2)))
        : 0;
      const cardTotal = cardBase > 0 ? Number((installmentVal * installments).toFixed(2)) : 0;
      const finalTotal = Number((downPayment + cardTotal).toFixed(2));

      const now = Date.now();
      let downExpenseId = '';
      if (downPayment > 0) {
        downExpenseId = 'exp-pix-' + now;
        state.expenses.push({
          id: downExpenseId,
          name: `${purchase.name} (Entrada Pix)`,
          owner,
          category: 'Variável',
          paymentMethod: 'Pix',
          cardId: '',
          amount: downPayment,
          monthlyAmounts: { [startMonth]: downPayment },
          excludedMonths: [],
          paidMonths: [],
          limit: 0,
          isDebt: false,
          startMonth,
          endMonth: startMonth,
          remainingMonths: 0,
          interestRate: 0,
          hasIof: false
        });
      }

      let cardExpenseId = '';
      if (cardBase > 0) {
        cardExpenseId = 'exp-' + (now + 1);
        const newCardExpense = installments === 1
          ? {
              id: cardExpenseId,
              name: purchase.name,
              owner,
              category: 'Variável',
              paymentMethod: 'Cartão',
              cardId,
              amount: cardBase,
              monthlyAmounts: { [startMonth]: cardBase },
              excludedMonths: [],
              paidMonths: [],
              limit: 0,
              isDebt: false,
              startMonth,
              endMonth: startMonth,
              remainingMonths: 0,
              interestRate: 0,
              hasIof: false
            }
          : {
              id: cardExpenseId,
              name: purchase.name,
              owner,
              category: 'Dívida',
              paymentMethod: 'Cartão',
              cardId,
              amount: installmentVal,
              monthlyAmounts: {},
              excludedMonths: [],
              paidMonths: [],
              limit: 0,
              isDebt: true,
              startMonth,
              endMonth: '',
              remainingMonths: installments,
              interestRate: rate,
              hasIof: false
            };
        state.expenses.push(newCardExpense);
      }

      state.futurePurchases = state.futurePurchases.map(p => {
        if (p.id !== purchase.id) return p;
        return {
          ...p,
          owner,
          price: finalTotal,
          purchased: true,
          purchasedAt: new Date().toLocaleDateString('pt-BR'),
          purchaseMode: 'card',
          purchaseCardId: cardBase > 0 ? cardId : '',
          purchaseCardName: cardBase > 0 ? (cardObj ? cardObj.name : 'Cartão') : '',
          purchaseInstallments: cardBase > 0 ? installments : 0,
          purchaseInstallmentAmount: installmentVal,
          purchaseStartMonth: startMonth,
          purchaseDownPayment: downPayment,
          linkedExpenseId: cardExpenseId,
          linkedDownPaymentExpenseId: downExpenseId
        };
      });

      const cardLabel = cardObj ? cardObj.name : 'Cartão';
      const toastMsg = downPayment > 0 && cardBase > 0
        ? `"${purchase.name}" lançada: Pix ${formatBRL(downPayment)} + ${cardLabel} (${installments}x de ${formatBRL(installmentVal)})!`
        : downPayment > 0
          ? `"${purchase.name}" lançada 100% no Pix (${formatBRL(downPayment)}) nas Despesas!`
          : `"${purchase.name}" lançada no ${cardLabel} (${installments}x de ${formatBRL(installmentVal)}) nas Despesas!`;
      logActivity({
        category: 'compra',
        action: 'payment',
        title: `Comprou no cartão: ${purchase.name}`,
        details: downPayment > 0 && cardBase > 0
          ? `Entrada Pix ${formatBRL(downPayment)} + ${cardLabel} (${installments}x de ${formatBRL(installmentVal)}, início ${formatMonthLabel(startMonth, false)})`
          : downPayment > 0
            ? `Entrada 100% Pix (${formatBRL(downPayment)}) em ${formatMonthLabel(startMonth, false)}`
            : `${cardLabel} • ${installments}x de ${formatBRL(installmentVal)} (início ${formatMonthLabel(startMonth, false)})`,
        owner
      });
      commitAndRender(toastMsg);
    }
  );

  const downInput = document.getElementById('buyCardDownPayment');
  const noDownFlag = document.getElementById('buyCardNoDownFlag');
  const btnNoDown = document.getElementById('btnBuyCardNoDown');
  const btnUseSaved = document.getElementById('btnBuyCardUseSaved');
  const downHint = document.getElementById('buyCardDownHint');

  const setNoDownState = isNoDown => {
    if (!noDownFlag || !downInput || !btnNoDown) return;
    noDownFlag.value = isNoDown ? '1' : '0';
    btnNoDown.setAttribute('aria-pressed', isNoDown ? 'true' : 'false');
    if (isNoDown) {
      downInput.value = '';
      downInput.disabled = true;
      downInput.classList.add('opacity-50', 'cursor-not-allowed');
      btnNoDown.textContent = '✓ Sem entrada';
      btnNoDown.className = 'px-2.5 py-1 rounded-lg bg-slate-900 dark:bg-emerald-500 text-white dark:text-slate-950 border border-slate-900 dark:border-emerald-500 text-[11px] font-bold transition cursor-pointer';
      if (downHint) downHint.innerHTML = 'Marcado como <strong>sem entrada</strong> &mdash; 100% do valor será lançado no cartão.';
    } else {
      downInput.disabled = false;
      downInput.classList.remove('opacity-50', 'cursor-not-allowed');
      btnNoDown.textContent = 'Sem entrada';
      btnNoDown.className = 'px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-600 text-[11px] font-bold transition cursor-pointer';
      if (downHint) downHint.innerHTML = 'Se deu entrada no Pix, ela será lançada como <strong>Pix</strong> no mês da 1ª parcela e descontada do valor no cartão.';
    }
  };

  const updateBuyCardPreview = () => {
    const preview = document.getElementById('buyCardPreview');
    if (!preview) return;
    const price = Math.max(0, parseMoney(document.getElementById('buyCardPrice')?.value));
    const inst = Math.min(60, Math.max(1, parseInt(document.getElementById('buyCardInstallments')?.value, 10) || 1));
    const rate = Math.max(0, parseMoney(document.getElementById('buyCardRate')?.value));
    const startMk = clampMonthKey(document.getElementById('buyCardStartMonth')?.value || activeKey);
    const cardId = document.getElementById('buyCardSelect')?.value || '';
    const cardObj = (state.cards || []).find(c => c.id === cardId) || null;
    const isNoDown = noDownFlag?.value === '1';
    const rawDown = isNoDown ? 0 : Math.max(0, parseMoney(downInput?.value));
    const down = Number(Math.min(price, rawDown).toFixed(2));
    const cardBase = Number(Math.max(0, price - down).toFixed(2));

    const instVal = cardBase > 0
      ? (inst > 1 && rate > 0
          ? Number(calcFinancing(cardBase, rate, inst, false).installment.toFixed(2))
          : Number((cardBase / inst).toFixed(2)))
      : 0;
    const totalCardWithRate = cardBase > 0 ? Number((instVal * inst).toFixed(2)) : 0;
    const endMk = shiftMonthKeyRaw(startMk, inst - 1);
    const periodText = cardBase <= 0
      ? `Pagamento integral no Pix em ${formatMonthLabel(startMk, false)}`
      : inst === 1
        ? `Cobrança única no cartão em ${formatMonthLabel(startMk, false)}`
        : `${formatMonthLabel(startMk, false)} até ${formatMonthLabel(endMk, false)} (encerra automaticamente)`;

    let limitLine = '';
    if (cardObj && cardBase > 0) {
      const usage = computeCardUsage(cardObj, state.expenses, startMk);
      const fits = totalCardWithRate <= usage.remainingBankLimit;
      limitLine = `<div class="${fits ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'} font-semibold">${fits ? `Cabe no limite livre do ${escapeHtml(cardObj.name)} (${formatBRL(usage.remainingBankLimit)})` : `Atenção: ultrapassa o limite livre do ${escapeHtml(cardObj.name)} (${formatBRL(usage.remainingBankLimit)})`}</div>`;
    }

    const pixLine = down > 0
      ? `<div class="flex items-center justify-between gap-2 text-teal-700 dark:text-teal-300 font-semibold">
           <span>Entrada no Pix (${formatMonthLabel(startMk, false)}):</span>
           <strong>${formatBRL(down)}</strong>
         </div>`
      : `<div class="flex items-center justify-between gap-2 text-slate-500 dark:text-slate-400">
           <span>Entrada no Pix:</span>
           <span class="font-semibold">Sem entrada</span>
         </div>`;

    const cardLine = cardBase > 0
      ? `<div class="flex items-center justify-between gap-2">
           <span class="text-slate-600 dark:text-slate-400">${down > 0 ? 'Restante no Cartão:' : 'Parcela no Cartão:'}</span>
           <strong class="text-sm font-extrabold text-purple-700 dark:text-purple-300">${inst}x de ${formatBRL(instVal)}</strong>
         </div>`
      : '';

    preview.innerHTML = `
      ${pixLine}
      ${cardLine}
      <div class="text-slate-500 dark:text-slate-400">${escapeHtml(periodText)}${rate > 0 && inst > 1 && cardBase > 0 ? ` &bull; Total cartão c/ juros: <strong class="text-slate-800 dark:text-slate-200">${formatBRL(totalCardWithRate)}</strong>` : ''}</div>
      ${limitLine}
    `;
  };

  btnNoDown?.addEventListener('click', () => {
    const currentlyNoDown = noDownFlag?.value === '1';
    setNoDownState(!currentlyNoDown);
    if (currentlyNoDown) downInput?.focus();
    updateBuyCardPreview();
  });

  btnUseSaved?.addEventListener('click', () => {
    setNoDownState(false);
    const price = Math.max(0, parseMoney(document.getElementById('buyCardPrice')?.value));
    const useVal = price > 0 ? Math.min(price, purchase.saved) : purchase.saved;
    if (downInput) downInput.value = useVal;
    updateBuyCardPreview();
  });

  const buyOwnerSel = document.querySelector('#modalForm select[name="owner"]');
  const buyCardSel = document.getElementById('buyCardSelect');
  const buyCardOwnerHint = document.getElementById('buyCardOwnerHint');
  if (buyOwnerSel && buyCardSel) {
    buyOwnerSel.addEventListener('change', () => {
      const chosenOwner = buyOwnerSel.value || 'Casal';
      const allCards = state.cards || [];
      const currentId = buyCardSel.value;
      const currentCard = allCards.find(c => String(c.id) === String(currentId));
      const ownCards = allCards.filter(c => c.owner === chosenOwner);
      const nextSelectedId = (ownCards.length > 0 && (!currentCard || currentCard.owner !== chosenOwner))
        ? ownCards[0].id
        : currentId;
      buyCardSel.innerHTML = buildCardSelectOptionsHtml(allCards, chosenOwner, nextSelectedId, {
        emptyLabel: 'Outro / Cartão não cadastrado',
        activeKey,
        showFreeLimit: true
      });
      if (buyCardOwnerHint) {
        const hintText = buildOwnerCardHintText(allCards, chosenOwner);
        buyCardOwnerHint.textContent = hintText;
        buyCardOwnerHint.classList.toggle('hidden', !hintText);
      }
      updateBuyCardPreview();
    });
  }

  ['buyCardSelect', 'buyCardPrice', 'buyCardInstallments', 'buyCardStartMonth', 'buyCardRate', 'buyCardDownPayment'].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('input', updateBuyCardPreview);
      el.addEventListener('change', updateBuyCardPreview);
    }
  });
  document.querySelectorAll('[data-card-inst-quick]').forEach(btn => {
    btn.addEventListener('click', () => {
      const inp = document.getElementById('buyCardInstallments');
      if (inp) {
        inp.value = btn.dataset.cardInstQuick;
        updateBuyCardPreview();
      }
    });
  });
  updateBuyCardPreview();
}
function openNegotiationModal(existing = null) {
  openModal(
    existing ? 'Editar Negociação Serasa' : 'Nova Negociação no Serasa',
    `
      <div>
        <label class="${LABEL_CLS}">Credor / Instituição (Serasa)</label>
        <input name="creditor" required value="${escapeHtml(existing?.creditor || '')}" placeholder="Ex: Banco X, Loja Y..." class="${INPUT_CLS}" />
      </div>
      <div class="grid grid-cols-2 gap-3">
        ${ownerSelectHtml(existing?.owner, state.activeProfile)}
        <div>
          <label class="${LABEL_CLS}">Valor Original (R$)</label>
          <input name="originalAmount" type="text" inputmode="decimal" required value="${existing?.originalAmount ?? ''}" class="${INPUT_CLS}" />
        </div>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="${LABEL_CLS}">Valor Negociado (R$)</label>
          <input name="negotiatedAmount" type="text" inputmode="decimal" required value="${existing?.negotiatedAmount ?? ''}" class="${INPUT_CLS}" />
        </div>
        <div>
          <label class="${LABEL_CLS}">Juros do Acordo (% a.m.)</label>
          <input name="interestRate" type="text" inputmode="decimal" value="${existing?.interestRate ?? 2.5}" class="${INPUT_CLS}" />
        </div>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="${LABEL_CLS}">Total de Parcelas</label>
          <input name="totalInstallments" type="number" min="1" max="60" required value="${existing?.totalInstallments ?? 6}" class="${INPUT_CLS}" />
        </div>
        <div>
          <label class="${LABEL_CLS}">Parcelas Já Pagas</label>
          <input name="paidInstallments" type="number" min="0" max="60" value="${existing?.paidInstallments ?? 0}" class="${INPUT_CLS}" />
        </div>
      </div>
      <div>
        <label class="${LABEL_CLS}">Data de Vencimento da Próxima Parcela</label>
        <input name="nextDueDate" type="date" value="${escapeHtml(existing?.nextDueDate || `${clampMonthKey(state.activeMonth || getDefaultMonthKey())}-10`)}" class="${INPUT_CLS}" />
        <p class="text-[11px] text-slate-500 dark:text-slate-400 mt-1">Ao clicar em <strong>Pagar 1 Parcela</strong>, o vencimento avança automaticamente para o mês seguinte no mesmo dia.</p>
      </div>
      <label class="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer bg-slate-50 dark:bg-slate-950/70 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800">
        <input name="hasIof" type="checkbox" ${existing ? (existing.hasIof ? 'checked' : '') : 'checked'} class="w-4 h-4 accent-emerald-500 rounded" />
        <span>Incide IOF (0,38% fixo + 0,0082% ao dia até 365 dias)</span>
      </label>
    `,
    fd => {
      const totalInst = Math.max(1, parseInt(fd.get('totalInstallments'), 10) || 1);
      const paidInst = Math.min(totalInst, Math.max(0, parseInt(fd.get('paidInstallments'), 10) || 0));
      const rawDueDate = String(fd.get('nextDueDate') || '').trim();
      const nextDueDate = isValidIsoDate(rawDueDate) ? rawDueDate : '';
      const dueDay = nextDueDate ? parseInt(nextDueDate.split('-')[2], 10) : 0;
      const item = {
        id: existing ? existing.id : 'neg-' + Date.now(),
        creditor: String(fd.get('creditor')).trim(),
        owner: fd.get('owner'),
        originalAmount: Math.max(0, parseMoney(fd.get('originalAmount'))),
        negotiatedAmount: Math.max(1, parseMoney(fd.get('negotiatedAmount')) || 1),
        totalInstallments: totalInst,
        paidInstallments: paidInst,
        interestRate: Math.max(0, parseMoney(fd.get('interestRate'))),
        hasIof: fd.get('hasIof') === 'on',
        dueDay,
        nextDueDate,
        status: paidInst >= totalInst ? 'Quitada' : 'Em andamento'
      };
      if (existing) {
        state.negotiations = state.negotiations.map(n => n.id === existing.id ? item : n);
      } else {
        state.negotiations.push(item);
      }
      logActivity({
        category: 'negociacao',
        action: existing ? 'update' : 'create',
        title: `${existing ? 'Editou' : 'Cadastrou'} negociação: ${item.creditor}`,
        details: `${formatBRL(item.negotiatedAmount)} em ${item.totalInstallments}x (${item.paidInstallments} pagas)${item.nextDueDate ? ` • Próx. venc.: ${formatIsoDateBR(item.nextDueDate)}` : ''}`,
        owner: item.owner
      });
      commitAndRender(existing ? 'Negociação atualizada!' : 'Negociação cadastrada!');
    }
  );
}

let pendingPhotoProfile = null;

function compressImageToDataUrl(file, maxSize = 360, quality = 0.8) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Falha ao ler imagem.'));
    reader.onload = ev => {
      const img = new Image();
      img.onerror = () => reject(new Error('Imagem inválida.'));
      img.onload = () => {
        const side = Math.min(img.width, img.height);
        const sx = Math.floor((img.width - side) / 2);
        const sy = Math.floor((img.height - side) / 2);
        const canvas = document.createElement('canvas');
        canvas.width = maxSize;
        canvas.height = maxSize;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, sx, sy, side, side, 0, 0, maxSize, maxSize);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(ev.target?.result || '');
    };
    reader.readAsDataURL(file);
  });
}

function openJointDepositModal(mode = 'add') {
  const activeKey = clampMonthKey(state.activeMonth || getDefaultMonthKey());
  const activeLabel = formatMonthLabel(activeKey, true);
  const shortLabel = formatMonthLabel(activeKey, false);
  const depositsMap = (state.settings && state.settings.jointDeposits) || {};
  const currentVal = Number(depositsMap[activeKey]) || 0;
  const goalVal = Number(state.settings?.investmentGoal) || 250;
  const isEdit = mode === 'edit';

  openModal(
    isEdit ? `Ajustar Depósito (${shortLabel})` : `Registrar Depósito (${shortLabel})`,
    `
      <div class="p-3 rounded-xl bg-teal-50/70 dark:bg-teal-950/35 border border-teal-200 dark:border-teal-500/30 text-xs text-teal-900 dark:text-teal-200 space-y-1">
        <div>Mês selecionado: <strong>${escapeHtml(activeLabel)}</strong></div>
        <div>Já depositado neste mês: <strong>${formatBRL(currentVal)}</strong> (Meta: ${formatBRL(goalVal)})</div>
      </div>

      <div>
        <label class="${LABEL_CLS}">${isEdit ? `Valor total depositado em ${escapeHtml(shortLabel)} (R$)` : 'Valor depositado agora (R$)'}</label>
        <input id="modalJointDepositAmount" name="amount" type="text" inputmode="decimal" required value="${isEdit ? currentVal : goalVal}" placeholder="Ex: 250,00" class="${INPUT_CLS}" />
      </div>

      ${!isEdit ? `
        <div class="flex items-center gap-1.5 flex-wrap">
          <span class="text-[11px] text-slate-500 dark:text-slate-400 mr-1">Atalhos:</span>
          <button type="button" data-deposit-quick="50" class="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-teal-100 dark:hover:bg-teal-500/20 text-slate-700 dark:text-slate-200 text-xs font-semibold transition">+ R$ 50</button>
          <button type="button" data-deposit-quick="100" class="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-teal-100 dark:hover:bg-teal-500/20 text-slate-700 dark:text-slate-200 text-xs font-semibold transition">+ R$ 100</button>
          <button type="button" data-deposit-quick="${goalVal}" class="px-2.5 py-1 rounded-lg bg-teal-50 dark:bg-teal-500/20 hover:bg-teal-100 dark:hover:bg-teal-500/30 text-teal-700 dark:text-teal-200 border border-teal-200 dark:border-teal-500/30 text-xs font-bold transition">Meta (${formatBRL(goalVal)})</button>
        </div>
      ` : `
        <p class="text-[11px] text-slate-500 dark:text-slate-400">Informe <strong>0</strong> caso queira zerar o depósito de ${escapeHtml(shortLabel)}.</p>
      `}
    `,
    fd => {
      const val = Math.max(0, parseMoney(fd.get('amount')));
      if (!state.settings.jointDeposits || typeof state.settings.jointDeposits !== 'object') {
        state.settings.jointDeposits = {};
      }
      const nextVal = isEdit ? val : Number((currentVal + val).toFixed(2));
      if (nextVal > 0) {
        state.settings.jointDeposits[activeKey] = nextVal;
      } else {
        delete state.settings.jointDeposits[activeKey];
      }
      logActivity({
        category: 'meta',
        action: 'payment',
        title: isEdit ? `Ajustou depósito da Conta Conjunta (${shortLabel})` : `Depositou na Conta Conjunta (${shortLabel})`,
        details: isEdit ? `Total em ${shortLabel}: ${formatBRL(nextVal)}` : `+ ${formatBRL(val)} (total em ${shortLabel}: ${formatBRL(nextVal)})`,
        owner: 'Casal'
      });
      commitAndRender(
        isEdit
          ? `Depósito de ${shortLabel} atualizado para ${formatBRL(nextVal)}!`
          : `Depósito de ${formatBRL(val)} registrado em ${shortLabel}!`
      );
    }
  );

  document.querySelectorAll('[data-deposit-quick]').forEach(btn => {
    btn.addEventListener('click', () => {
      const inp = document.getElementById('modalJointDepositAmount');
      if (inp) inp.value = btn.dataset.depositQuick;
    });
  });
}

function toggleCardExpensesPaid(cardId) {
  const card = (state.cards || []).find(c => String(c.id) === String(cardId));
  if (!card) return;

  const activeKey = clampMonthKey(state.activeMonth || getDefaultMonthKey());
  const activeLabel = formatMonthLabel(activeKey, false);

  const activeLinked = (state.expenses || []).filter(e =>
    e.paymentMethod === 'Cartão'
    && String(e.cardId || '') === String(card.id)
    && isExpenseActiveInMonth(e, activeKey)
  );

  if (activeLinked.length === 0) {
    showToast(`Nenhuma despesa ativa no cartão "${card.name}" em ${activeLabel}.`);
    return;
  }

  const allPaid = activeLinked.every(e => Array.isArray(e.paidMonths) && e.paidMonths.includes(activeKey));
  const markAsPaid = !allPaid;
  const targetIds = new Set(activeLinked.map(e => String(e.id)));
  const totalAmount = activeLinked.reduce((sum, e) => sum + getExpenseAmountForMonth(e, activeKey), 0);

  state.expenses = state.expenses.map(x => {
    if (!targetIds.has(String(x.id))) return x;
    const paid = Array.isArray(x.paidMonths) ? [...x.paidMonths] : [];
    if (markAsPaid) {
      return { ...x, paidMonths: Array.from(new Set([...paid, activeKey])) };
    }
    return { ...x, paidMonths: paid.filter(m => m !== activeKey) };
  });

  const count = activeLinked.length;
  const expLabel = count === 1 ? '1 despesa' : `${count} despesas`;

  logActivity({
    category: 'cartao',
    action: 'payment',
    title: markAsPaid
      ? `Pagou fatura do cartão (${activeLabel}): ${card.name}`
      : `Desmarcou fatura do cartão (${activeLabel}): ${card.name}`,
    details: `${expLabel} • Total ${formatBRL(totalAmount)}`,
    owner: card.owner || state.activeProfile
  });

  commitAndRender(
    markAsPaid
      ? `Cartão "${card.name}" pago em ${activeLabel}! (${expLabel} marcada${count === 1 ? '' : 's'} como paga${count === 1 ? '' : 's'})`
      : `Pagamento do cartão "${card.name}" desmarcado em ${activeLabel}.`
  );
}

document.addEventListener('DOMContentLoaded', () => {
  // Recuperação automática do IndexedDB caso localStorage tenha sido limpo pelo navegador
  try {
    const hasLocal = Boolean(localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY));
    if (!hasLocal) {
      loadStateFromIndexedDB(recovered => {
        if (recovered) {
          state = recovered;
          saveState(state, { skipCloud: true, skipTimestamp: true });
          renderAll();
        }
      });
    }
  } catch (e) {
    // Ignora
  }

  // Salva apenas localmente ao sair ou ocultar a aba (evita disparos desnecessários no Firebase)
  window.addEventListener('beforeunload', () => saveState(state, { skipCloud: true, skipTimestamp: true, skipIdb: true }));
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      saveState(state, { skipCloud: true, skipTimestamp: true });
    }
  });

  // Ajusta gráficos ao rotacionar celular ou redimensionar janela no PC
  let resizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (typeof resizeVisibleCharts === 'function') {
        resizeVisibleCharts();
      }
    }, 150);
  });

  // Alternar Modo Claro / Modo Escuro (preferência local do aparelho)
  document.getElementById('btnToggleTheme')?.addEventListener('click', () => {
    state.settings.theme = state.settings.theme === 'dark' ? 'light' : 'dark';
    commitAndRender(
      state.settings.theme === 'dark' ? 'Modo escuro ativado.' : 'Modo claro ativado.',
      { skipCloud: true, skipTimestamp: true }
    );
  });

  // Filtro de Mês no topo
  document.getElementById('monthFilter')?.addEventListener('change', e => {
    state.activeMonth = clampMonthKey(e.target.value);
    commitAndRender(undefined, { skipCloud: true, skipTimestamp: true });
  });

  document.getElementById('btnPrevMonth')?.addEventListener('click', () => {
    const next = shiftMonthKey(state.activeMonth, -1);
    if (next === state.activeMonth) return;
    state.activeMonth = next;
    commitAndRender(undefined, { skipCloud: true, skipTimestamp: true });
  });

  document.getElementById('btnNextMonth')?.addEventListener('click', () => {
    const next = shiftMonthKey(state.activeMonth, 1);
    if (next === state.activeMonth) return;
    state.activeMonth = next;
    commitAndRender(undefined, { skipCloud: true, skipTimestamp: true });
  });

  document.querySelectorAll('.profile-pill').forEach(btn => {
    btn.addEventListener('click', () => {
      if (state.activeProfile === btn.dataset.profile) return;
      state.activeProfile = btn.dataset.profile;
      commitAndRender(undefined, { skipCloud: true, skipTimestamp: true });
    });
  });

  // Clique no brasão para ampliar
  document.getElementById('btnBrandCrest')?.addEventListener('click', () => {
    openPhotoLightbox({
      title: 'Brasão Lima & Sousa',
      src: 'brasao-casal.png',
      isCrest: true
    });
  });

  // Clique na foto circular de Casal / Micael / Adria para expandir ou adicionar foto
  document.querySelectorAll('[data-avatar-trigger]').forEach(slot => {
    const openAvatar = e => {
      e.stopPropagation();
      const prof = slot.dataset.avatarTrigger;
      const src = (state.settings.profilePhotos && state.settings.profilePhotos[prof]) || '';
      openPhotoLightbox({
        title: prof === 'Casal' ? 'Foto do Casal' : `Foto de ${prof}`,
        src,
        isCircle: true,
        profile: prof
      });
    };
    slot.addEventListener('click', openAvatar);
    slot.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openAvatar(e);
      }
    });
  });

  // Upload e compressão automática da foto do perfil (sincroniza no Firebase)
  const inputProfilePhoto = document.getElementById('inputProfilePhoto');
  if (inputProfilePhoto) {
    inputProfilePhoto.addEventListener('change', async e => {
      const file = e.target.files?.[0];
      const prof = pendingPhotoProfile;
      inputProfilePhoto.value = '';
      if (!file || !prof) return;
      try {
        const dataUrl = await compressImageToDataUrl(file, 360, 0.8);
        if (!state.settings.profilePhotos) {
          state.settings.profilePhotos = { Casal: '', Micael: '', Adria: '' };
        }
        state.settings.profilePhotos[prof] = dataUrl;
        commitAndRender(`Foto de ${prof} atualizada e salva!`);
        openPhotoLightbox({
          title: prof === 'Casal' ? 'Foto do Casal' : `Foto de ${prof}`,
          src: dataUrl,
          isCircle: true,
          profile: prof
        });
      } catch (err) {
        showToast('Não foi possível carregar essa imagem.');
      }
    });
  }

  // Controles do modal Lightbox (ampliar / alterar / remover foto)
  document.getElementById('btnCloseLightbox')?.addEventListener('click', closePhotoLightbox);
  document.getElementById('photoLightbox')?.addEventListener('click', e => {
    if (e.target.id === 'photoLightbox') {
      closePhotoLightbox();
      return;
    }
    const actBtn = e.target.closest('[data-lightbox-action]');
    if (!actBtn) return;
    const act = actBtn.dataset.lightboxAction;
    const prof = actBtn.dataset.profile;
    if (act === 'close') {
      closePhotoLightbox();
    } else if (act === 'upload' && prof) {
      pendingPhotoProfile = prof;
      document.getElementById('inputProfilePhoto')?.click();
    } else if (act === 'remove' && prof) {
      if (state.settings.profilePhotos) state.settings.profilePhotos[prof] = '';
      commitAndRender(`Foto de ${prof} removida.`);
      closePhotoLightbox();
    }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      closeModal();
      closePhotoLightbox();
    }
  });

  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const nextTab = btn.dataset.tab;
      if (!VALID_TABS.includes(nextTab)) return;
      state.activeTab = nextTab;
      let hadUnread = false;
      if (state.activeTab === 'notificacoes' && Array.isArray(state.notifications)) {
        hadUnread = state.notifications.some(n => !n.read);
        if (hadUnread) {
          state.notifications = state.notifications.map(n => n.read ? n : { ...n, read: true });
        }
      }
      commitAndRender(undefined, { skipCloud: !hadUnread, skipTimestamp: !hadUnread });
    });
  });

  document.querySelectorAll('.strategy-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.settings.strategy = btn.dataset.strategy;
      commitAndRender();
    });
  });

  document.getElementById('btnExportBackup')?.addEventListener('click', () => {
    exportBackupJson(state);
    showToast('Backup JSON baixado! Envie para o outro celular.');
  });

  const inputImport = document.getElementById('inputImportBackup');
  const btnImport = document.getElementById('btnImportBackup');
  if (btnImport && inputImport) {
    btnImport.addEventListener('click', () => inputImport.click());
    inputImport.addEventListener('change', e => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = ev => {
        try {
          state = parseBackupJson(String(ev.target?.result || ''));
          commitAndRender('Dados importados e salvos com sucesso!');
        } catch (err) {
          showToast('Arquivo de backup inválido.');
        } finally {
          inputImport.value = '';
        }
      };
      reader.readAsText(file);
    });
  }

  const handleReset = () => {
    confirmAction(
      'Formatar Todas as Informações?',
      'Isso vai apagar todas as receitas, despesas, cartões, compras futuras e negociações para você começar tudo do zero. Deseja continuar?',
      () => {
        const currentTheme = state.settings.theme || 'light';
        const currentPhotos = { ...(state.settings.profilePhotos || { Casal: '', Micael: '', Adria: '' }) };
        state = {
          ...getDefaultState(),
          activeMonth: getDefaultMonthKey(),
          expenseCategoryFilter: 'all',
          expensePaymentFilter: 'all',
          cards: [],
          incomes: [],
          expenses: [],
          negotiations: [],
          futurePurchases: [],
          settings: {
            ...getDefaultState().settings,
            theme: currentTheme,
            profilePhotos: currentPhotos
          }
        };
        commitAndRender('Painel formatado! Todas as informações foram zeradas.');
      },
      'Sim, Formatar Tudo'
    );
  };
  document.getElementById('btnResetDemo')?.addEventListener('click', handleReset);

  document.getElementById('btnCloseBanner')?.addEventListener('click', () => {
    state.bannerDismissed = true;
    commitAndRender(undefined, { skipCloud: true, skipTimestamp: true });
  });

  const applySpendingLimitPct = (rawPct, syncCloud = true) => {
    const parsedPct = parseInt(rawPct, 10);
    if (!Number.isFinite(parsedPct)) return;
    const clampedPct = Math.min(90, Math.max(50, parsedPct));
    state.settings.spendingLimitPct = clampedPct;
    const sliderEl = document.getElementById('spendingLimitSlider');
    if (sliderEl) sliderEl.value = String(clampedPct);
    saveState(state, { skipCloud: !syncCloud, skipIdb: !syncCloud });
    safeRun('renderMetaTab', () => renderMetaTab(state));
    const metaPanel = document.getElementById('tab-meta');
    if (metaPanel) refreshIcons(metaPanel);
  };

  const spendingSliderEl = document.getElementById('spendingLimitSlider');
  if (spendingSliderEl) {
    spendingSliderEl.addEventListener('input', e => applySpendingLimitPct(e.target.value, false));
    spendingSliderEl.addEventListener('change', e => applySpendingLimitPct(e.target.value, true));
  }

  let goalSaveTimer = null;
  document.getElementById('investmentGoalInput')?.addEventListener('input', e => {
    const val = parseMoney(e.target.value);
    if (Number.isFinite(val) && val >= 25) {
      state.settings.investmentGoal = val;
      const formatted = formatBRL(val);
      document.querySelectorAll('.investment-goal-text').forEach(el => { el.textContent = formatted; });
      safeRun('renderMetaTab', () => renderMetaTab(state));
      const metaPanel = document.getElementById('tab-meta');
      if (metaPanel) refreshIcons(metaPanel);
      clearTimeout(goalSaveTimer);
      goalSaveTimer = setTimeout(() => {
        saveState(state);
      }, 350);
    }
  });

  let searchDebounceTimer = null;
  const runExpenseSearchRender = () => {
    safeRun('renderExpenseListOnly', () => renderExpenseListOnly(state));
    const expEl = document.getElementById('expenseList');
    if (expEl) refreshIcons(expEl);
  };

  document.getElementById('expenseSearchInput')?.addEventListener('input', e => {
    state.expenseSearch = e.target.value;
    const clearBtn = document.getElementById('btnClearExpenseSearch');
    if (clearBtn) clearBtn.classList.toggle('hidden', state.expenseSearch.trim().length === 0);
    clearTimeout(searchDebounceTimer);
    searchDebounceTimer = setTimeout(runExpenseSearchRender, 120);
  });

  document.getElementById('btnClearExpenseSearch')?.addEventListener('click', () => {
    state.expenseSearch = '';
    const inp = document.getElementById('expenseSearchInput');
    if (inp) {
      inp.value = '';
      inp.focus();
    }
    clearTimeout(searchDebounceTimer);
    runExpenseSearchRender();
  });

  document.getElementById('expenseCategoryFilter')?.addEventListener('change', e => {
    state.expenseCategoryFilter = e.target.value;
    saveState(state, { skipCloud: true, skipTimestamp: true });
    runExpenseSearchRender();
  });

  document.getElementById('expensePaymentFilter')?.addEventListener('change', e => {
    state.expensePaymentFilter = e.target.value;
    saveState(state, { skipCloud: true, skipTimestamp: true });
    runExpenseSearchRender();
  });

  document.getElementById('notifActorFilter')?.addEventListener('change', e => {
    state.notifActorFilter = e.target.value;
    safeRun('renderNotificacoesTab', () => renderNotificacoesTab(state));
    const notifPanel = document.getElementById('tab-notificacoes');
    if (notifPanel) refreshIcons(notifPanel);
  });

  document.getElementById('notifCategoryFilter')?.addEventListener('change', e => {
    state.notifCategoryFilter = e.target.value;
    safeRun('renderNotificacoesTab', () => renderNotificacoesTab(state));
    const notifPanel = document.getElementById('tab-notificacoes');
    if (notifPanel) refreshIcons(notifPanel);
  });

  document.getElementById('btnMarkNotifsRead')?.addEventListener('click', () => {
    state.notifications = (state.notifications || []).map(n => ({ ...n, read: true }));
    commitAndRender('Todas as notificações marcadas como lidas.');
  });

  document.getElementById('btnClearNotifs')?.addEventListener('click', () => {
    confirmAction(
      'Limpar Histórico de Alterações?',
      'Isso apaga apenas a lista de alterações registradas. Suas parcelas, despesas e negociações continuam intactas.',
      () => {
        state.notifications = [];
        commitAndRender('Histórico de alterações limpo.');
      },
      'Limpar Histórico'
    );
  });

  document.getElementById('btnAddIncome')?.addEventListener('click', () => openIncomeModal());
  document.getElementById('btnAddCard')?.addEventListener('click', () => openCardModal());
  document.getElementById('btnAddExpense')?.addEventListener('click', () => openExpenseModal());
  document.getElementById('btnAddExpenseFromMes')?.addEventListener('click', () => openExpenseModal());
  document.getElementById('btnAddPurchase')?.addEventListener('click', () => openPurchaseModal());
  document.getElementById('btnAddNegotiation')?.addEventListener('click', () => openNegotiationModal());

  ['simPrincipal', 'simDownPayment', 'simInstallments', 'simRate', 'simHasIof'].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('input', renderSimulator);
      el.addEventListener('change', renderSimulator);
    }
  });

  document.getElementById('btnCloseModal')?.addEventListener('click', closeModal);
  document.getElementById('modalBackdrop')?.addEventListener('click', e => {
    if (e.target.id === 'modalBackdrop') closeModal();
  });
  document.getElementById('modalForm')?.addEventListener('submit', e => {
    e.preventDefault();
    if (currentModalSubmit) {
      const fd = new FormData(e.target);
      const fn = currentModalSubmit;
      closeModal();
      fn(fd);
    }
  });

  document.addEventListener('click', e => {
    const targetEl = e.target && typeof e.target.closest === 'function' ? e.target : e.target?.parentElement;
    if (!targetEl) return;

    const monthBtn = targetEl.closest('[data-select-month]');
    if (monthBtn) {
      state.activeMonth = clampMonthKey(monthBtn.dataset.selectMonth);
      commitAndRender(undefined, { skipCloud: true, skipTimestamp: true });
      return;
    }

    const btn = targetEl.closest('[data-action]');
    if (!btn) return;
    const action = btn.dataset.action;
    const id = btn.dataset.id;

    if (action === 'go-to-tab') {
      const targetTab = btn.dataset.tab;
      if (VALID_TABS.includes(targetTab)) {
        state.activeTab = targetTab;
        commitAndRender(undefined, { skipCloud: true, skipTimestamp: true });
      }
    } else if (action === 'add-joint-deposit') {
      openJointDepositModal('add');
    } else if (action === 'edit-joint-deposit') {
      openJointDepositModal('edit');
    } else if (action === 'set-spending-limit') {
      const targetPct = btn.dataset.pct
        ? parseInt(btn.dataset.pct, 10)
        : (Number(state.settings.spendingLimitPct) || 75) + (parseInt(btn.dataset.delta, 10) || 0);
      applySpendingLimitPct(targetPct, true);
    } else if (action === 'edit-income') {
      const item = state.incomes.find(i => i.id === id);
      if (item) openIncomeModal(item);
    } else if (action === 'delete-income') {
      const removed = state.incomes.find(i => i.id === id);
      if (!removed) return;
      confirmAction(
        'Excluir Receita?',
        `Deseja excluir a receita <strong>${escapeHtml(removed.name)}</strong> (${formatBRL(removed.amount)})?`,
        () => {
          state.incomes = state.incomes.filter(i => i.id !== id);
          logActivity({ category: 'receita', action: 'delete', title: `Excluiu receita: ${removed.name}`, details: formatBRL(removed.amount), owner: removed.owner });
          commitAndRender('Receita removida.');
        }
      );
    } else if (action === 'edit-card') {
      const item = state.cards.find(c => c.id === id);
      if (item) openCardModal(item);
    } else if (action === 'delete-card') {
      const removed = state.cards.find(c => c.id === id);
      if (!removed) return;
      confirmAction(
        'Excluir Cartão?',
        `Deseja excluir o cartão <strong>${escapeHtml(removed.name)}</strong>? As despesas vinculadas a ele não serão apagadas, apenas desvinculadas.`,
        () => {
          state.cards = state.cards.filter(c => c.id !== id);
          state.expenses = state.expenses.map(x => x.cardId === id ? { ...x, cardId: '' } : x);
          logActivity({ category: 'cartao', action: 'delete', title: `Excluiu cartão: ${removed.name}`, details: `Limite ${formatBRL(removed.bankLimit)}`, owner: removed.owner });
          commitAndRender('Cartão removido.');
        }
      );
    } else if (action === 'toggle-card-paid') {
      toggleCardExpensesPaid(id);
    } else if (action === 'edit-expense') {
      const item = state.expenses.find(x => x.id === id);
      if (item) openExpenseModal(item);
    } else if (action === 'edit-next-invoice') {
      const item = state.expenses.find(x => x.id === id);
      if (item) openQuickMonthInvoiceModal(item);
    } else if (action === 'delete-expense') {
      const item = state.expenses.find(x => x.id === id);
      if (item) openDeleteExpenseModal(item);
    } else if (action === 'toggle-expense-paid') {
      const activeKey = clampMonthKey(state.activeMonth || getDefaultMonthKey());
      const activeLabel = formatMonthLabel(activeKey, false);
      let markedPaid = false;
      let expName = '';
      let expOwner = state.activeProfile;
      let matched = false;
      state.expenses = state.expenses.map(x => {
        if (String(x.id) !== String(id)) return x;
        matched = true;
        expName = x.name;
        expOwner = x.owner || state.activeProfile;
        const paid = Array.isArray(x.paidMonths) ? [...x.paidMonths] : [];
        if (paid.includes(activeKey)) {
          markedPaid = false;
          return { ...x, paidMonths: paid.filter(m => m !== activeKey) };
        }
        markedPaid = true;
        return { ...x, paidMonths: Array.from(new Set([...paid, activeKey])) };
      });
      if (matched) {
        logActivity({
          category: 'despesa',
          action: 'payment',
          title: markedPaid ? `Marcou como paga (${activeLabel}): ${expName}` : `Desmarcou paga (${activeLabel}): ${expName}`,
          details: `Status alterado no mês ${activeLabel}.`,
          owner: expOwner
        });
        commitAndRender(markedPaid ? `"${expName}" marcada como paga em ${activeLabel}!` : `Marcação de pago removida em ${activeLabel}.`);
      }
    } else if (action === 'pay-expense-debt') {
      const target = state.expenses.find(x => x.id === id);
      if (!target || target.remainingMonths <= 0) return;
      state.expenses = state.expenses.map(x =>
        (x.id === id && x.remainingMonths > 0) ? { ...x, remainingMonths: x.remainingMonths - 1 } : x
      );
      logActivity({
        category: 'despesa',
        action: 'payment',
        title: `Pagou 1 parcela: ${target.name}`,
        details: `Restam ${target.remainingMonths - 1}x de ${formatBRL(target.amount)}.`,
        owner: target.owner
      });
      commitAndRender('Parcela registrada! Projeção atualizada.');
    } else if (action === 'edit-purchase') {
      const item = state.futurePurchases.find(x => x.id === id);
      if (item) openPurchaseModal(item);
    } else if (action === 'delete-purchase') {
      const removed = state.futurePurchases.find(x => x.id === id);
      if (!removed) return;
      confirmAction(
        'Excluir Compra Futura?',
        `Deseja remover <strong>${escapeHtml(removed.name)}</strong> (${formatBRL(removed.price)}) da lista de compras futuras?`,
        () => {
          state.futurePurchases = state.futurePurchases.filter(x => x.id !== id);
          logActivity({ category: 'compra', action: 'delete', title: `Excluiu compra futura: ${removed.name}`, details: formatBRL(removed.price), owner: removed.owner });
          commitAndRender('Compra futura removida.');
        }
      );
    } else if (action === 'buy-purchase-card') {
      const item = state.futurePurchases.find(x => x.id === id);
      if (item) openBuyPurchaseCardModal(item);
    } else if (action === 'deposit-purchase') {
      const target = state.futurePurchases.find(x => x.id === id);
      if (!target) return;
      state.futurePurchases = state.futurePurchases.map(x =>
        x.id === id ? { ...x, saved: Math.min(x.price, x.saved + 100) } : x
      );
      const nextSaved = Math.min(target.price, target.saved + 100);
      logActivity({ category: 'compra', action: 'payment', title: `Guardou +R$ 100: ${target.name}`, details: `Guardado: ${formatBRL(nextSaved)} de ${formatBRL(target.price)}`, owner: target.owner });
      commitAndRender('+ R$ 100,00 guardado na meta!');
    } else if (action === 'toggle-purchase-done') {
      let markedDone = false;
      let removedExpense = false;
      state.futurePurchases = state.futurePurchases.map(x => {
        if (x.id !== id) return x;
        markedDone = !x.purchased;
        if (!markedDone && (x.linkedExpenseId || x.linkedDownPaymentExpenseId)) {
          const beforeLen = state.expenses.length;
          const idsToRemove = new Set([x.linkedExpenseId, x.linkedDownPaymentExpenseId].filter(Boolean));
          state.expenses = state.expenses.filter(exp => !idsToRemove.has(exp.id));
          removedExpense = state.expenses.length < beforeLen;
        }
        return {
          ...x,
          purchased: markedDone,
          purchasedAt: markedDone ? new Date().toLocaleDateString('pt-BR') : null,
          purchaseMode: markedDone ? 'save' : (x.purchaseMode === 'card' && !removedExpense ? 'card' : 'save'),
          purchaseCardId: '',
          purchaseCardName: '',
          purchaseInstallments: 0,
          purchaseInstallmentAmount: 0,
          purchaseStartMonth: '',
          purchaseDownPayment: 0,
          linkedExpenseId: '',
          linkedDownPaymentExpenseId: ''
        };
      });
      const purObj = state.futurePurchases.find(x => x.id === id);
      if (purObj) {
        logActivity({
          category: 'compra',
          action: markedDone ? 'payment' : 'update',
          title: markedDone ? `Concluiu compra: ${purObj.name}` : `Desmarcou compra: ${purObj.name}`,
          details: removedExpense ? 'Voltou para pendentes e removeu lançamento das Despesas.' : formatBRL(purObj.price),
          owner: purObj.owner
        });
      }
      commitAndRender(
        markedDone
          ? 'Compra marcada como realizada! Parabéns!'
          : removedExpense
            ? 'Compra desmarcada e parcela removida das Despesas.'
            : 'Compra movida de volta para pendentes.'
      );
    } else if (action === 'edit-negotiation') {
      const item = state.negotiations.find(x => x.id === id);
      if (item) openNegotiationModal(item);
    } else if (action === 'delete-negotiation') {
      const removed = state.negotiations.find(x => x.id === id);
      if (!removed) return;
      confirmAction(
        'Excluir Negociação Serasa?',
        `Deseja excluir permanentemente a negociação <strong>${escapeHtml(removed.creditor)}</strong> (${formatBRL(removed.negotiatedAmount)})?`,
        () => {
          state.negotiations = state.negotiations.filter(x => x.id !== id);
          logActivity({ category: 'negociacao', action: 'delete', title: `Excluiu negociação: ${removed.creditor}`, details: formatBRL(removed.negotiatedAmount), owner: removed.owner });
          commitAndRender('Negociação removida.');
        }
      );
    } else if (action === 'pay-negotiation') {
      let paidNeg = null;
      state.negotiations = state.negotiations.map(x => {
        if (x.id === id && x.paidInstallments < x.totalInstallments) {
          const next = x.paidInstallments + 1;
          const nextDue = (next < x.totalInstallments && isValidIsoDate(x.nextDueDate))
            ? addMonthsToIsoDate(x.nextDueDate, 1, x.dueDay)
            : x.nextDueDate;
          paidNeg = { ...x, paidInstallments: next, nextDueDate: nextDue, status: next >= x.totalInstallments ? 'Quitada' : 'Em andamento' };
          return paidNeg;
        }
        return x;
      });
      if (!paidNeg) return;
      logActivity({
        category: 'negociacao',
        action: 'payment',
        title: `Pagou parcela (${paidNeg.paidInstallments}/${paidNeg.totalInstallments}): ${paidNeg.creditor}`,
        details: paidNeg.status === 'Quitada' ? 'Acordo quitado!' : (paidNeg.nextDueDate ? `Próximo vencimento: ${formatIsoDateBR(paidNeg.nextDueDate)}` : 'Parcela registrada.'),
        owner: paidNeg.owner
      });
      commitAndRender('Parcela do Serasa registrada como paga!');
    } else if (action === 'settle-negotiation') {
      const target = state.negotiations.find(x => x.id === id);
      if (!target) return;
      state.negotiations = state.negotiations.map(x =>
        x.id === id ? { ...x, paidInstallments: x.totalInstallments, status: 'Quitada' } : x
      );
      logActivity({
        category: 'negociacao',
        action: 'payment',
        title: `Quitou acordo Serasa: ${target.creditor}`,
        details: `Todas as ${target.totalInstallments} parcelas marcadas como pagas.`,
        owner: target.owner
      });
      commitAndRender('Dívida quitada! Fluxo mensal liberado.');
    }
  });

  document.addEventListener('keydown', e => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const targetEl = e.target && typeof e.target.closest === 'function' ? e.target : null;
    if (!targetEl) return;
    if (targetEl.closest('button, a, input, select, textarea')) return;
    const cardEl = targetEl.closest('[data-action="toggle-card-paid"]');
    if (!cardEl) return;
    e.preventDefault();
    toggleCardExpensesPaid(cardEl.dataset.id);
  });

  renderAll();
});
