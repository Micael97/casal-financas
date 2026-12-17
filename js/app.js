/* ==========================================================================
   js/app.js — Inicialização, eventos, modal polido de despesas e exclusão por mês
   ========================================================================== */

let state = loadState();

window.getAppState = () => state;
window.applyRemoteState = remoteState => {
  const currentTheme = state?.settings?.theme || 'light';
  state = normalizeState(remoteState);
  if (!remoteState?.settings?.theme) state.settings.theme = currentTheme;
  saveState(state, { skipCloud: true });
  renderAll();
};

function commitAndRender(toastMsg) {
  // Salva ANTES de renderizar para nunca perder alterações
  saveState(state);
  renderAll();
  if (toastMsg) showToast(toastMsg);
}

function renderAll() {
  updateHeaderAndTabs(state);
  renderSaldoTab(state);
  renderDespesasTab(state);
  renderMesTab(state);
  renderComprasTab(state);
  renderNegociacoesTab(state);
  renderSimulator();
  if (window.lucide) lucide.createIcons();
}

const INPUT_CLS = 'w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm';
const LABEL_CLS = 'block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1';

function openIncomeModal(existing = null) {
  openModal(
    existing ? 'Editar Receita' : 'Nova Receita',
    `
      <div>
        <label class="${LABEL_CLS}">Descrição</label>
        <input name="name" required value="${escapeHtml(existing?.name || '')}" placeholder="Ex: Salário, Freelance..." class="${INPUT_CLS}" />
      </div>
      <div class="grid grid-cols-2 gap-3">
        ${ownerSelectHtml(existing?.owner, state.activeProfile)}
        <div>
          <label class="${LABEL_CLS}">Valor Mensal (R$)</label>
          <input name="amount" type="text" inputmode="decimal" required value="${existing?.amount ?? ''}" placeholder="0,00" class="${INPUT_CLS}" />
        </div>
      </div>
    `,
    fd => {
      const item = {
        id: existing ? existing.id : 'inc-' + Date.now(),
        name: String(fd.get('name')).trim(),
        owner: fd.get('owner'),
        amount: Math.max(0, parseMoney(fd.get('amount')))
      };
      if (existing) {
        state.incomes = state.incomes.map(i => i.id === existing.id ? item : i);
      } else {
        state.incomes.push(item);
      }
      commitAndRender(existing ? 'Receita atualizada e salva!' : 'Receita adicionada e salva!');
    }
  );
}

function openCardModal(existing = null) {
  openModal(
    existing ? 'Editar Cartão' : 'Novo Cartão',
    `
      <div>
        <label class="${LABEL_CLS}">Nome do Cartão / Banco</label>
        <input name="name" required value="${escapeHtml(existing?.name || '')}" placeholder="Ex: Sicredi, Neon, Mercado Pago..." class="${INPUT_CLS}" />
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
      commitAndRender(existing ? 'Cartão atualizado e salvo!' : 'Cartão adicionado e salvo!');
    }
  );
}

function openExpenseModal(existing = null) {
  const activeKey = state.activeMonth || getDefaultMonthKey();
  const nextKey = shiftMonthKey(activeKey, 1);
  const activeLabel = formatMonthLabel(activeKey, false);
  const cat = existing?.category || 'Variável';
  const method = existing?.paymentMethod || 'Pix';
  const selectedCardId = existing?.cardId || (state.cards[0]?.id || '');

  const isExistingSingleMonth = Boolean(
    existing && !existing.isDebt && existing.startMonth && existing.endMonth && existing.startMonth === existing.endMonth
  );
  // Para nova despesa Variável, o padrão é "Somente neste mês" (evita repetir sem querer nos meses seguintes)
  const defaultRecurrence = existing
    ? (isExistingSingleMonth ? 'once' : 'monthly')
    : (cat === 'Fixa' ? 'monthly' : 'once');

  const currentMonthValue = existing ? getExpenseAmountForMonth(existing, activeKey) : '';
  const existingNextOverride = (existing?.monthlyAmounts && Object.prototype.hasOwnProperty.call(existing.monthlyAmounts, nextKey))
    ? existing.monthlyAmounts[nextKey]
    : '';

  const cardOptions = (state.cards || []).map(c =>
    `<option value="${c.id}" ${c.id === selectedCardId ? 'selected' : ''}>${escapeHtml(c.name)} (Limite ${formatBRL(c.bankLimit)})</option>`
  ).join('');

  const monthOptions = getAvailableMonthKeys(activeKey).map(mk =>
    `<option value="${mk}" ${mk === nextKey ? 'selected' : ''}>${formatMonthLabel(mk, true)}</option>`
  ).join('');

  const debtStartMonth = existing?.startMonth || activeKey;
  const startMonthOptions = getAvailableMonthKeys(activeKey).map(mk =>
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

      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="${LABEL_CLS}">Valor em ${escapeHtml(activeLabel)} (R$)</label>
          <input name="amount" type="text" inputmode="decimal" required value="${currentMonthValue}" placeholder="Ex: 150,00" class="${INPUT_CLS}" />
        </div>
        ${ownerSelectHtml(existing?.owner, state.activeProfile)}
      </div>

      <div class="grid grid-cols-2 gap-3">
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
        <label class="${LABEL_CLS}">Qual Cartão?</label>
        <select name="cardId" class="${INPUT_CLS}">
          <option value="">Outro / Não vinculado</option>
          ${cardOptions}
        </select>
      </div>

      <!-- Recorrência (só aparece para Fixa ou Variável) -->
      <div id="modalRecurrenceBox" class="${cat === 'Dívida' ? 'hidden' : ''} p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-2">
        <p class="text-xs font-bold text-slate-700 dark:text-slate-300">Repetição nos meses de 2027:</p>
        <div class="grid grid-cols-2 gap-2">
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
        <div class="grid grid-cols-3 gap-2">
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
            <div class="grid grid-cols-2 gap-2.5">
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
      monthlyAmounts[activeKey] = currentVal;

      const nextMonthChosen = String(fd.get('nextInvoiceMonth') || '');
      const nextAmountRaw = String(fd.get('nextInvoiceAmount') ?? '').trim();
      let hasExplicitNextMonth = false;
      if (nextMonthChosen && nextAmountRaw !== '') {
        monthlyAmounts[nextMonthChosen] = Math.max(0, parseMoney(nextAmountRaw));
        hasExplicitNextMonth = true;
      }

      const baseAmount = applyAsDefault ? currentVal : (existing?.amount ?? currentVal);

      // Define início e fim conforme a escolha do usuário
      let startMonth = existing?.startMonth || activeKey;
      let endMonth = existing?.endMonth || '';

      if (isDebt) {
        startMonth = clampMonthKey(fd.get('startMonth') || activeKey);
        endMonth = '';
      } else if (recurrence === 'once') {
        startMonth = activeKey;
        endMonth = hasExplicitNextMonth && nextMonthChosen > activeKey ? nextMonthChosen : activeKey;
      } else {
        // Todo mês a partir do mês atual (ou mantém o startMonth original se já existia)
        startMonth = existing ? (existing.startMonth || '2027-01') : activeKey;
        // Se estava marcada como única antes e mudou para "Todo mês", limpa o endMonth
        if (isExistingSingleMonth) endMonth = '';
      }

      // Garante que o mês atual não fique preso em excludedMonths ao salvar/editar
      const excludedMonths = (existing?.excludedMonths || []).filter(m => m !== activeKey);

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
      commitAndRender(existing ? 'Despesa atualizada e salva!' : 'Despesa adicionada e salva!');
    }
  );

  // Mostrar/ocultar seletor de cartão
  const pmSel = document.getElementById('modalPaymentMethod');
  const cardWrap = document.getElementById('modalCardWrapper');
  if (pmSel && cardWrap) {
    pmSel.addEventListener('change', () => {
      cardWrap.classList.toggle('hidden', pmSel.value !== 'Cartão');
    });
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
