/* ==========================================================================
   js/app.js — Inicialização, eventos, filtro de mês, faturas variáveis e salvamento garantido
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

  openModal(
    existing ? `Editar Despesa (${activeLabel})` : `Nova Despesa ou Fatura (${activeLabel})`,
    `
      <div>
        <label class="${LABEL_CLS}">Descrição</label>
        <input name="name" required value="${escapeHtml(existing?.name || '')}" placeholder="Ex: Academia, Fatura Sicredi, Mercado..." class="${INPUT_CLS}" />
      </div>
      <div class="grid grid-cols-2 gap-3">
        ${ownerSelectHtml(existing?.owner, state.activeProfile)}
        <div>
          <label class="${LABEL_CLS}">Categoria</label>
          <select name="category" id="modalExpCategory" class="${INPUT_CLS}">
            <option value="Fixa" ${cat === 'Fixa' ? 'selected' : ''}>Fixa</option>
            <option value="Variável" ${cat === 'Variável' ? 'selected' : ''}>Variável</option>
            <option value="Dívida" ${cat === 'Dívida' ? 'selected' : ''}>Dívida Parcelada</option>
          </select>
        </div>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="${LABEL_CLS}">Forma de Pagamento</label>
          <select name="paymentMethod" id="modalPaymentMethod" class="${INPUT_CLS}">
            <option value="Pix" ${method === 'Pix' ? 'selected' : ''}>Pix</option>
            <option value="Cartão" ${method === 'Cartão' ? 'selected' : ''}>Cartão</option>
            <option value="Boleto" ${method === 'Boleto' ? 'selected' : ''}>Boleto</option>
          </select>
        </div>
        <div id="modalCardWrapper" class="${method === 'Cartão' ? '' : 'hidden'}">
          <label class="${LABEL_CLS}">Qual Cartão?</label>
          <select name="cardId" class="${INPUT_CLS}">
            <option value="">Outro / Não vinculado</option>
            ${cardOptions}
          </select>
        </div>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="${LABEL_CLS}">Valor em ${escapeHtml(activeLabel)} (R$)</label>
          <input name="amount" type="text" inputmode="decimal" required value="${currentMonthValue}" placeholder="Ex: 100,00" class="${INPUT_CLS}" />
        </div>
        <div>
          <label class="${LABEL_CLS}">Limite Ideal (R$, 0 = sem teto)</label>
          <input name="limit" type="text" inputmode="decimal" value="${existing?.limit ?? 0}" class="${INPUT_CLS}" />
        </div>
      </div>

      <label class="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
        <input name="applyAsDefault" type="checkbox" checked class="w-4 h-4 accent-emerald-500 rounded" />
        <span>Usar este valor como padrão nos outros meses sem valor específico</span>
      </label>

      <!-- Próxima Fatura / Valor Variável -->
      <div class="p-3 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/35 border border-indigo-200 dark:border-indigo-500/30 space-y-2.5">
        <p class="text-xs font-bold text-indigo-900 dark:text-indigo-200">Próxima Fatura / Valor Variável (opcional):</p>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-medium text-indigo-800 dark:text-indigo-300 mb-1">Mês da Próxima Fatura</label>
            <select name="nextInvoiceMonth" id="modalNextInvoiceMonth" class="${INPUT_CLS}">
              ${monthOptions}
            </select>
          </div>
          <div>
            <label class="block text-xs font-medium text-indigo-800 dark:text-indigo-300 mb-1">Valor nesse mês (R$)</label>
            <input name="nextInvoiceAmount" id="modalNextInvoiceAmount" type="text" inputmode="decimal" value="${existingNextOverride}" placeholder="Ex: 300,00" class="${INPUT_CLS}" />
          </div>
        </div>
        <p class="text-[11px] text-indigo-700/90 dark:text-indigo-300/80">
          Ex.: se em ${escapeHtml(activeLabel)} é R$ 100 e em ${escapeHtml(formatMonthLabel(nextKey, false))} é R$ 300, informe 300 aqui.
        </p>
      </div>

      <!-- Dívida Parcelada -->
      <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 space-y-3">
        <p class="text-xs font-bold text-slate-700 dark:text-slate-300">Se for Dívida / Compra Parcelada (encerra automaticamente):</p>
        <div class="grid grid-cols-3 gap-2">
          <div>
            <label class="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Mês de Início</label>
            <select name="startMonth" class="${INPUT_CLS}">
              ${startMonthOptions}
            </select>
          </div>
          <div>
            <label class="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Parcelas Rest.</label>
            <input name="remainingMonths" id="modalRemainingMonths" type="number" min="0" max="120" value="${existing?.remainingMonths ?? 0}" class="${INPUT_CLS}" />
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
    `,
    fd => {
      const category = String(fd.get('category') || 'Variável');
      const paymentMethod = String(fd.get('paymentMethod') || 'Pix');
      const cardId = paymentMethod === 'Cartão' ? String(fd.get('cardId') || '') : '';
      const rem = Math.max(0, parseInt(fd.get('remainingMonths'), 10) || 0);

      // Respeita a categoria escolhida pelo usuário (evita voltar para Dívida ao trocar para Fixa/Variável)
      const isDebt = category === 'Dívida';
      const currentVal = Math.max(0, parseMoney(fd.get('amount')));
      const applyAsDefault = fd.get('applyAsDefault') === 'on';

      const monthlyAmounts = { ...(existing?.monthlyAmounts || {}) };
      monthlyAmounts[activeKey] = currentVal;

      const nextMonthChosen = String(fd.get('nextInvoiceMonth') || '');
      const nextAmountRaw = String(fd.get('nextInvoiceAmount') ?? '').trim();
      if (nextMonthChosen && nextAmountRaw !== '') {
        monthlyAmounts[nextMonthChosen] = Math.max(0, parseMoney(nextAmountRaw));
      }

      const baseAmount = (!existing || applyAsDefault) ? currentVal : (existing.amount ?? currentVal);

      const item = {
        id: existing ? existing.id : 'exp-' + Date.now(),
        name: String(fd.get('name')).trim(),
        owner: fd.get('owner'),
        category,
        paymentMethod,
        cardId,
        amount: baseAmount,
        monthlyAmounts,
        limit: Math.max(0, parseMoney(fd.get('limit'))),
        isDebt,
        startMonth: isDebt ? clampMonthKey(fd.get('startMonth') || activeKey) : (existing?.startMonth || activeKey),
        remainingMonths: isDebt ? Math.max(1, rem) : 0,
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

  // Zerar parcelas restantes se o usuário trocar de Dívida para Fixa/Variável
  const catSel = document.getElementById('modalExpCategory');
  const remInput = document.getElementById('modalRemainingMonths');
  if (catSel && remInput) {
    catSel.addEventListener('change', () => {
      if (catSel.value !== 'Dívida') remInput.value = 0;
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

function openQuickMonthInvoiceModal(expense) {
  const activeKey = state.activeMonth || getDefaultMonthKey();
  const nextKey = shiftMonthKey(activeKey, 1);
  const existingNextVal = (expense.monthlyAmounts && Object.prototype.hasOwnProperty.call(expense.monthlyAmounts, nextKey))
    ? expense.monthlyAmounts[nextKey]
    : getExpenseAmountForMonth(expense, nextKey);

  const monthOptions = getAvailableMonthKeys(activeKey).map(mk =>
    `<option value="${mk}" ${mk === nextKey ? 'selected' : ''}>${formatMonthLabel(mk, true)}</option>`
  ).join('');

  openModal(
    `Valor por Mês — ${expense.name}`,
    `
      <p class="text-xs text-slate-600 dark:text-slate-300">
        Defina um valor específico para qualquer mês (ex.: janeiro R$ 100 e fevereiro R$ 300). O restante dos meses continua usando o valor padrão (${formatBRL(expense.amount)}).
      </p>
      <div class="grid grid-cols-2 gap-3">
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
      const mk = String(fd.get('targetMonth') || nextKey);
      const val = Math.max(0, parseMoney(fd.get('targetAmount')));
      state.expenses = state.expenses.map(e => {
        if (e.id !== expense.id) return e;
        const monthlyAmounts = { ...(e.monthlyAmounts || {}), [mk]: val };
        return { ...e, monthlyAmounts };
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
    `,
    fd => {
      const item = {
        id: existing ? existing.id : 'pur-' + Date.now(),
        name: String(fd.get('name')).trim(),
        owner: fd.get('owner'),
        priority: fd.get('priority'),
        price: Math.max(1, parseMoney(fd.get('price')) || 1),
        saved: Math.max(0, parseMoney(fd.get('saved')))
      };
      if (existing) {
        state.futurePurchases = state.futurePurchases.map(p => p.id === existing.id ? item : p);
      } else {
        state.futurePurchases.push(item);
      }
      commitAndRender(existing ? 'Compra futura atualizada!' : 'Compra futura adicionada!');
    }
  );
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
      <label class="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer bg-slate-50 dark:bg-slate-950/70 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800">
        <input name="hasIof" type="checkbox" ${existing ? (existing.hasIof ? 'checked' : '') : 'checked'} class="w-4 h-4 accent-emerald-500 rounded" />
        <span>Incide IOF (0,38% fixo + 0,0082% ao dia até 365 dias)</span>
      </label>
    `,
    fd => {
      const totalInst = Math.max(1, parseInt(fd.get('totalInstallments'), 10) || 1);
      const paidInst = Math.min(totalInst, Math.max(0, parseInt(fd.get('paidInstallments'), 10) || 0));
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
        status: paidInst >= totalInst ? 'Quitada' : 'Em andamento'
      };
      if (existing) {
        state.negotiations = state.negotiations.map(n => n.id === existing.id ? item : n);
      } else {
        state.negotiations.push(item);
      }
      commitAndRender(existing ? 'Negociação atualizada!' : 'Negociação cadastrada!');
    }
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
          saveState(state);
          renderAll();
        }
      });
    }
  } catch (e) {
    // Ignora
  }

  // Salva ao sair ou trocar de aba do navegador
  window.addEventListener('beforeunload', () => saveState(state));
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') saveState(state);
  });

  // Alternar Modo Claro / Modo Escuro
  document.getElementById('btnToggleTheme')?.addEventListener('click', () => {
    state.settings.theme = state.settings.theme === 'dark' ? 'light' : 'dark';
    commitAndRender(state.settings.theme === 'dark' ? 'Modo escuro ativado.' : 'Modo claro ativado.');
  });

  // Filtro de Mês no topo
  document.getElementById('monthFilter')?.addEventListener('change', e => {
    state.activeMonth = e.target.value;
    commitAndRender();
  });

  document.getElementById('btnPrevMonth')?.addEventListener('click', () => {
    state.activeMonth = shiftMonthKey(state.activeMonth, -1);
    commitAndRender();
  });

  document.getElementById('btnNextMonth')?.addEventListener('click', () => {
    state.activeMonth = shiftMonthKey(state.activeMonth, 1);
    commitAndRender();
  });

  document.querySelectorAll('.profile-pill').forEach(btn => {
    btn.addEventListener('click', () => {
      state.activeProfile = btn.dataset.profile;
      commitAndRender();
    });
  });

  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.activeTab = btn.dataset.tab;
      commitAndRender();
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
    openModal(
      'Zerar Todas as Informações?',
      `<p class="text-sm text-slate-600 dark:text-slate-300">Isso vai apagar todas as receitas, despesas, cartões, compras futuras e negociações para você começar tudo do zero. Deseja continuar?</p>`,
      () => {
        const currentTheme = state.settings.theme || 'light';
        state = {
          ...getDefaultState(),
          activeMonth: getDefaultMonthKey(),
          simulateCuts: false,
          expenseCategoryFilter: 'all',
          expensePaymentFilter: 'all',
          cards: [],
          incomes: [],
          expenses: [],
          negotiations: [],
          futurePurchases: [],
          settings: {
            ...getDefaultState().settings,
            theme: currentTheme
          }
        };
        commitAndRender('Todas as informações foram zeradas!');
      }
    );
  };
  document.getElementById('btnResetDemo')?.addEventListener('click', handleReset);
  document.getElementById('btnResetDemoMobile')?.addEventListener('click', handleReset);

  document.getElementById('btnCloseBanner')?.addEventListener('click', () => {
    state.bannerDismissed = true;
    commitAndRender();
  });

  document.getElementById('toggleSimulateCuts')?.addEventListener('change', e => {
    state.simulateCuts = e.target.checked;
    commitAndRender(state.simulateCuts ? 'Simulando cortes recomendados!' : 'Exibindo gastos atuais.');
  });

  document.getElementById('spendingLimitSlider')?.addEventListener('input', e => {
    state.settings.spendingLimitPct = parseInt(e.target.value, 10) || 75;
    saveState(state);
    renderSaldoTab(state);
  });

  document.getElementById('investmentGoalInput')?.addEventListener('input', e => {
    const val = parseMoney(e.target.value);
    if (Number.isFinite(val) && val >= 25) {
      state.settings.investmentGoal = val;
      saveState(state);
      renderSaldoTab(state);
      renderComprasTab(state);
    }
  });

  document.getElementById('expenseCategoryFilter')?.addEventListener('change', e => {
    state.expenseCategoryFilter = e.target.value;
    saveState(state);
    renderDespesasTab(state);
    if (window.lucide) lucide.createIcons();
  });

  document.getElementById('expensePaymentFilter')?.addEventListener('change', e => {
    state.expensePaymentFilter = e.target.value;
    saveState(state);
    renderDespesasTab(state);
    if (window.lucide) lucide.createIcons();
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

  document.body.addEventListener('click', e => {
    const monthBtn = e.target.closest('[data-select-month]');
    if (monthBtn) {
      state.activeMonth = monthBtn.dataset.selectMonth;
      commitAndRender();
      return;
    }

    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const action = btn.dataset.action;
    const id = btn.dataset.id;

    if (action === 'edit-income') {
      const item = state.incomes.find(i => i.id === id);
      if (item) openIncomeModal(item);
    } else if (action === 'delete-income') {
      state.incomes = state.incomes.filter(i => i.id !== id);
      commitAndRender('Receita removida.');
    } else if (action === 'edit-card') {
      const item = state.cards.find(c => c.id === id);
      if (item) openCardModal(item);
    } else if (action === 'delete-card') {
      state.cards = state.cards.filter(c => c.id !== id);
      state.expenses = state.expenses.map(x => x.cardId === id ? { ...x, cardId: '' } : x);
      commitAndRender('Cartão removido.');
    } else if (action === 'edit-expense') {
      const item = state.expenses.find(x => x.id === id);
      if (item) openExpenseModal(item);
    } else if (action === 'edit-next-invoice') {
      const item = state.expenses.find(x => x.id === id);
      if (item) openQuickMonthInvoiceModal(item);
    } else if (action === 'delete-expense') {
      state.expenses = state.expenses.filter(x => x.id !== id);
      commitAndRender('Despesa removida.');
    } else if (action === 'pay-expense-debt') {
      state.expenses = state.expenses.map(x =>
        (x.id === id && x.remainingMonths > 0) ? { ...x, remainingMonths: x.remainingMonths - 1 } : x
      );
      commitAndRender('Parcela registrada! Projeção atualizada.');
    } else if (action === 'edit-purchase') {
      const item = state.futurePurchases.find(x => x.id === id);
      if (item) openPurchaseModal(item);
    } else if (action === 'delete-purchase') {
      state.futurePurchases = state.futurePurchases.filter(x => x.id !== id);
      commitAndRender('Compra futura removida.');
    } else if (action === 'deposit-purchase') {
      state.futurePurchases = state.futurePurchases.map(x =>
        x.id === id ? { ...x, saved: Math.min(x.price, x.saved + 100) } : x
      );
      commitAndRender('+ R$ 100,00 guardado na meta!');
    } else if (action === 'edit-negotiation') {
      const item = state.negotiations.find(x => x.id === id);
      if (item) openNegotiationModal(item);
    } else if (action === 'delete-negotiation') {
      state.negotiations = state.negotiations.filter(x => x.id !== id);
      commitAndRender('Negociação removida.');
    } else if (action === 'pay-negotiation') {
      state.negotiations = state.negotiations.map(x => {
        if (x.id === id && x.paidInstallments < x.totalInstallments) {
          const next = x.paidInstallments + 1;
          return { ...x, paidInstallments: next, status: next >= x.totalInstallments ? 'Quitada' : 'Em andamento' };
        }
        return x;
      });
      commitAndRender('Parcela do Serasa registrada como paga!');
    } else if (action === 'settle-negotiation') {
      state.negotiations = state.negotiations.map(x =>
        x.id === id ? { ...x, paidInstallments: x.totalInstallments, status: 'Quitada' } : x
      );
      commitAndRender('Dívida quitada! Fluxo mensal liberado.');
    }
  });

  renderAll();
});
