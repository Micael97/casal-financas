/* ==========================================================================
   js/app.js — Inicialização, eventos, formulários CRUD (incl. Cartões e Pagamento)
   ========================================================================== */

let state = loadState();

function renderAll() {
  updateHeaderAndTabs(state);
  renderSaldoTab(state);
  renderDespesasTab(state);
  renderComprasTab(state);
  renderNegociacoesTab(state);
  renderSimulator();
  if (window.lucide) lucide.createIcons();
  saveState(state);
}

function openIncomeModal(existing = null) {
  openModal(
    existing ? 'Editar Receita' : 'Nova Receita',
    `
      <div>
        <label class="block text-xs font-semibold text-slate-300 mb-1">Descrição</label>
        <input name="name" required value="${escapeHtml(existing?.name || '')}" placeholder="Ex: Salário, Freelance..." class="w-full px-3 py-2 rounded-xl border border-slate-700 bg-slate-800 text-slate-100 text-sm" />
      </div>
      <div class="grid grid-cols-2 gap-3">
        ${ownerSelectHtml(existing?.owner, state.activeProfile)}
        <div>
          <label class="block text-xs font-semibold text-slate-300 mb-1">Valor Mensal (R$)</label>
          <input name="amount" type="number" min="0" step="0.01" required value="${existing?.amount ?? ''}" placeholder="0,00" class="w-full px-3 py-2 rounded-xl border border-slate-700 bg-slate-800 text-slate-100 text-sm" />
        </div>
      </div>
    `,
    fd => {
      const item = {
        id: existing ? existing.id : 'inc-' + Date.now(),
        name: String(fd.get('name')).trim(),
        owner: fd.get('owner'),
        amount: Math.max(0, parseFloat(fd.get('amount')) || 0)
      };
      if (existing) {
        state.incomes = state.incomes.map(i => i.id === existing.id ? item : i);
      } else {
        state.incomes.push(item);
      }
      renderAll();
      showToast(existing ? 'Receita atualizada!' : 'Receita adicionada!');
    }
  );
}

function openCardModal(existing = null) {
  openModal(
    existing ? 'Editar Cartão' : 'Novo Cartão',
    `
      <div>
        <label class="block text-xs font-semibold text-slate-300 mb-1">Nome do Cartão / Banco</label>
        <input name="name" required value="${escapeHtml(existing?.name || '')}" placeholder="Ex: Sicredi, Neon, Mercado Pago..." class="w-full px-3 py-2 rounded-xl border border-slate-700 bg-slate-800 text-slate-100 text-sm" />
      </div>
      <div class="grid grid-cols-2 gap-3">
        ${ownerSelectHtml(existing?.owner, state.activeProfile)}
        <div>
          <label class="block text-xs font-semibold text-slate-300 mb-1">Dia de Fechamento</label>
          <input name="closingDay" type="number" min="1" max="31" value="${existing?.closingDay ?? 10}" class="w-full px-3 py-2 rounded-xl border border-slate-700 bg-slate-800 text-slate-100 text-sm" />
        </div>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="block text-xs font-semibold text-slate-300 mb-1">Limite do Banco (R$)</label>
          <input name="bankLimit" type="number" min="0" step="50" required value="${existing?.bankLimit ?? ''}" class="w-full px-3 py-2 rounded-xl border border-slate-700 bg-slate-800 text-slate-100 text-sm" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-300 mb-1">Teto Seguro Casal (R$/mês)</label>
          <input name="safeLimit" type="number" min="0" step="50" value="${existing?.safeLimit ?? 0}" class="w-full px-3 py-2 rounded-xl border border-slate-700 bg-slate-800 text-slate-100 text-sm" />
        </div>
      </div>
    `,
    fd => {
      const item = {
        id: existing ? existing.id : 'card-' + Date.now(),
        name: String(fd.get('name')).trim(),
        owner: fd.get('owner'),
        closingDay: Math.min(31, Math.max(1, parseInt(fd.get('closingDay'), 10) || 10)),
        bankLimit: Math.max(0, parseFloat(fd.get('bankLimit')) || 0),
        safeLimit: Math.max(0, parseFloat(fd.get('safeLimit')) || 0)
      };
      if (existing) {
        state.cards = state.cards.map(c => c.id === existing.id ? item : c);
      } else {
        state.cards.push(item);
      }
      renderAll();
      showToast(existing ? 'Cartão atualizado!' : 'Cartão adicionado!');
    }
  );
}

function openExpenseModal(existing = null) {
  const cat = existing?.category || 'Variável';
  const method = existing?.paymentMethod || 'Pix';
  const selectedCardId = existing?.cardId || (state.cards[0]?.id || '');

  const cardOptions = (state.cards || []).map(c =>
    `<option value="${c.id}" ${c.id === selectedCardId ? 'selected' : ''}>${escapeHtml(c.name)} (Limite ${formatBRL(c.bankLimit)})</option>`
  ).join('');

  openModal(
    existing ? 'Editar Despesa / Dívida' : 'Nova Despesa ou Dívida',
    `
      <div>
        <label class="block text-xs font-semibold text-slate-300 mb-1">Descrição</label>
        <input name="name" required value="${escapeHtml(existing?.name || '')}" placeholder="Ex: Academia, Mercado, Empréstimo..." class="w-full px-3 py-2 rounded-xl border border-slate-700 bg-slate-800 text-slate-100 text-sm" />
      </div>
      <div class="grid grid-cols-2 gap-3">
        ${ownerSelectHtml(existing?.owner, state.activeProfile)}
        <div>
          <label class="block text-xs font-semibold text-slate-300 mb-1">Categoria</label>
          <select name="category" id="modalExpCategory" class="w-full px-3 py-2 rounded-xl border border-slate-700 text-sm bg-slate-800 text-slate-100">
            <option value="Fixa" ${cat === 'Fixa' ? 'selected' : ''}>Fixa</option>
            <option value="Variável" ${cat === 'Variável' ? 'selected' : ''}>Variável</option>
            <option value="Dívida" ${cat === 'Dívida' ? 'selected' : ''}>Dívida Parcelada</option>
          </select>
        </div>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="block text-xs font-semibold text-slate-300 mb-1">Forma de Pagamento</label>
          <select name="paymentMethod" id="modalPaymentMethod" class="w-full px-3 py-2 rounded-xl border border-slate-700 text-sm bg-slate-800 text-slate-100">
            <option value="Pix" ${method === 'Pix' ? 'selected' : ''}>Pix</option>
            <option value="Cartão" ${method === 'Cartão' ? 'selected' : ''}>Cartão</option>
            <option value="Boleto" ${method === 'Boleto' ? 'selected' : ''}>Boleto</option>
          </select>
        </div>
        <div id="modalCardWrapper" class="${method === 'Cartão' ? '' : 'hidden'}">
          <label class="block text-xs font-semibold text-slate-300 mb-1">Qual Cartão?</label>
          <select name="cardId" class="w-full px-3 py-2 rounded-xl border border-slate-700 text-sm bg-slate-800 text-slate-100">
            <option value="">Outro / Não vinculado</option>
            ${cardOptions}
          </select>
        </div>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="block text-xs font-semibold text-slate-300 mb-1">Valor Mensal / Parcela (R$)</label>
          <input name="amount" type="number" min="0" step="0.01" required value="${existing?.amount ?? ''}" class="w-full px-3 py-2 rounded-xl border border-slate-700 bg-slate-800 text-slate-100 text-sm" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-300 mb-1">Limite Ideal (R$, 0 = sem teto)</label>
          <input name="limit" type="number" min="0" step="10" value="${existing?.limit ?? 0}" class="w-full px-3 py-2 rounded-xl border border-slate-700 bg-slate-800 text-slate-100 text-sm" />
        </div>
      </div>
      <div class="p-3 rounded-xl bg-slate-950/70 border border-slate-800 space-y-3">
        <p class="text-xs font-bold text-slate-300">Se for Dívida / Compra Parcelada (Juros + IOF):</p>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-medium text-slate-400 mb-1">Parcelas Restantes</label>
            <input name="remainingMonths" type="number" min="0" max="120" value="${existing?.remainingMonths ?? 0}" class="w-full px-3 py-1.5 rounded-lg border border-slate-700 text-sm bg-slate-800 text-slate-100" />
          </div>
          <div>
            <label class="block text-xs font-medium text-slate-400 mb-1">Juros (% a.m.)</label>
            <input name="interestRate" type="number" min="0" max="30" step="0.1" value="${existing?.interestRate ?? 0}" class="w-full px-3 py-1.5 rounded-lg border border-slate-700 text-sm bg-slate-800 text-slate-100" />
          </div>
        </div>
        <label class="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
          <input name="hasIof" type="checkbox" ${existing?.hasIof ? 'checked' : ''} class="w-4 h-4 accent-emerald-500 rounded" />
          <span>Incide IOF (0,38% + 0,0082% ao dia)</span>
        </label>
      </div>
    `,
    fd => {
      const category = fd.get('category');
      const paymentMethod = fd.get('paymentMethod') || 'Pix';
      const cardId = paymentMethod === 'Cartão' ? String(fd.get('cardId') || '') : '';
      const rem = Math.max(0, parseInt(fd.get('remainingMonths'), 10) || 0);
      const isDebt = category === 'Dívida' || rem > 0;
      const item = {
        id: existing ? existing.id : 'exp-' + Date.now(),
        name: String(fd.get('name')).trim(),
        owner: fd.get('owner'),
        category: isDebt ? 'Dívida' : category,
        paymentMethod,
        cardId,
        amount: Math.max(0, parseFloat(fd.get('amount')) || 0),
        limit: Math.max(0, parseFloat(fd.get('limit')) || 0),
        isDebt,
        remainingMonths: isDebt ? Math.max(1, rem) : 0,
        interestRate: isDebt ? Math.max(0, parseFloat(fd.get('interestRate')) || 0) : 0,
        hasIof: isDebt ? fd.get('hasIof') === 'on' : false
      };
      if (existing) {
        state.expenses = state.expenses.map(e => e.id === existing.id ? item : e);
      } else {
        state.expenses.push(item);
      }
      renderAll();
      showToast(existing ? 'Despesa atualizada!' : 'Despesa adicionada!');
    }
  );

  const pmSel = document.getElementById('modalPaymentMethod');
  const cardWrap = document.getElementById('modalCardWrapper');
  if (pmSel && cardWrap) {
    pmSel.addEventListener('change', () => {
      cardWrap.classList.toggle('hidden', pmSel.value !== 'Cartão');
    });
  }
}

function openPurchaseModal(existing = null) {
  const prio = existing?.priority || 'Média';
  openModal(
    existing ? 'Editar Compra Futura' : 'Nova Compra Futura',
    `
      <div>
        <label class="block text-xs font-semibold text-slate-300 mb-1">O que desejam comprar?</label>
        <input name="name" required value="${escapeHtml(existing?.name || '')}" placeholder="Ex: Geladeira, Viagem, Notebook..." class="w-full px-3 py-2 rounded-xl border border-slate-700 bg-slate-800 text-slate-100 text-sm" />
      </div>
      <div class="grid grid-cols-2 gap-3">
        ${ownerSelectHtml(existing?.owner, state.activeProfile)}
        <div>
          <label class="block text-xs font-semibold text-slate-300 mb-1">Prioridade</label>
          <select name="priority" class="w-full px-3 py-2 rounded-xl border border-slate-700 text-sm bg-slate-800 text-slate-100">
            <option value="Alta" ${prio === 'Alta' ? 'selected' : ''}>Alta</option>
            <option value="Média" ${prio === 'Média' ? 'selected' : ''}>Média</option>
            <option value="Baixa" ${prio === 'Baixa' ? 'selected' : ''}>Baixa</option>
          </select>
        </div>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="block text-xs font-semibold text-slate-300 mb-1">Valor Estimado (R$)</label>
          <input name="price" type="number" min="1" step="10" required value="${existing?.price ?? ''}" class="w-full px-3 py-2 rounded-xl border border-slate-700 bg-slate-800 text-slate-100 text-sm" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-300 mb-1">Valor Já Guardado (R$)</label>
          <input name="saved" type="number" min="0" step="10" value="${existing?.saved ?? 0}" class="w-full px-3 py-2 rounded-xl border border-slate-700 bg-slate-800 text-slate-100 text-sm" />
        </div>
      </div>
    `,
    fd => {
      const item = {
        id: existing ? existing.id : 'pur-' + Date.now(),
        name: String(fd.get('name')).trim(),
        owner: fd.get('owner'),
        priority: fd.get('priority'),
        price: Math.max(1, parseFloat(fd.get('price')) || 1),
        saved: Math.max(0, parseFloat(fd.get('saved')) || 0)
      };
      if (existing) {
        state.futurePurchases = state.futurePurchases.map(p => p.id === existing.id ? item : p);
      } else {
        state.futurePurchases.push(item);
      }
      renderAll();
      showToast(existing ? 'Compra futura atualizada!' : 'Compra futura adicionada!');
    }
  );
}

function openNegotiationModal(existing = null) {
  openModal(
    existing ? 'Editar Negociação Serasa' : 'Nova Negociação no Serasa',
    `
      <div>
        <label class="block text-xs font-semibold text-slate-300 mb-1">Credor / Instituição (Serasa)</label>
        <input name="creditor" required value="${escapeHtml(existing?.creditor || '')}" placeholder="Ex: Banco X, Loja Y..." class="w-full px-3 py-2 rounded-xl border border-slate-700 bg-slate-800 text-slate-100 text-sm" />
      </div>
      <div class="grid grid-cols-2 gap-3">
        ${ownerSelectHtml(existing?.owner, state.activeProfile)}
        <div>
          <label class="block text-xs font-semibold text-slate-300 mb-1">Valor Original (R$)</label>
          <input name="originalAmount" type="number" min="0" step="10" required value="${existing?.originalAmount ?? ''}" class="w-full px-3 py-2 rounded-xl border border-slate-700 bg-slate-800 text-slate-100 text-sm" />
        </div>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="block text-xs font-semibold text-slate-300 mb-1">Valor Negociado (R$)</label>
          <input name="negotiatedAmount" type="number" min="1" step="10" required value="${existing?.negotiatedAmount ?? ''}" class="w-full px-3 py-2 rounded-xl border border-slate-700 bg-slate-800 text-slate-100 text-sm" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-300 mb-1">Juros do Acordo (% a.m.)</label>
          <input name="interestRate" type="number" min="0" max="30" step="0.1" value="${existing?.interestRate ?? 2.5}" class="w-full px-3 py-2 rounded-xl border border-slate-700 bg-slate-800 text-slate-100 text-sm" />
        </div>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="block text-xs font-semibold text-slate-300 mb-1">Total de Parcelas</label>
          <input name="totalInstallments" type="number" min="1" max="60" required value="${existing?.totalInstallments ?? 6}" class="w-full px-3 py-2 rounded-xl border border-slate-700 bg-slate-800 text-slate-100 text-sm" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-300 mb-1">Parcelas Já Pagas</label>
          <input name="paidInstallments" type="number" min="0" max="60" value="${existing?.paidInstallments ?? 0}" class="w-full px-3 py-2 rounded-xl border border-slate-700 bg-slate-800 text-slate-100 text-sm" />
        </div>
      </div>
      <label class="flex items-center gap-2 text-xs text-slate-300 cursor-pointer bg-slate-950/70 p-2.5 rounded-xl border border-slate-800">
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
        originalAmount: Math.max(0, parseFloat(fd.get('originalAmount')) || 0),
        negotiatedAmount: Math.max(1, parseFloat(fd.get('negotiatedAmount')) || 1),
        totalInstallments: totalInst,
        paidInstallments: paidInst,
        interestRate: Math.max(0, parseFloat(fd.get('interestRate')) || 0),
        hasIof: fd.get('hasIof') === 'on',
        status: paidInst >= totalInst ? 'Quitada' : 'Em andamento'
      };
      if (existing) {
        state.negotiations = state.negotiations.map(n => n.id === existing.id ? item : n);
      } else {
        state.negotiations.push(item);
      }
      renderAll();
      showToast(existing ? 'Negociação atualizada!' : 'Negociação cadastrada!');
    }
  );
}

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.profile-pill').forEach(btn => {
    btn.addEventListener('click', () => {
      state.activeProfile = btn.dataset.profile;
      renderAll();
    });
  });

  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.activeTab = btn.dataset.tab;
      renderAll();
    });
  });

  document.querySelectorAll('.strategy-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.settings.strategy = btn.dataset.strategy;
      renderAll();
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
          renderAll();
          showToast('Dados importados com sucesso!');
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
      'Restaurar Dados de Exemplo?',
      `<p class="text-sm text-slate-300">Isso vai substituir os dados atuais pelos valores iniciais (mantendo Sicredi R$ 1.500, Neon R$ 3.000 e Mercado Pago R$ 700). Deseja continuar?</p>`,
      () => {
        state = getDefaultState();
        renderAll();
        showToast('Dados de exemplo restaurados!');
      }
    );
  };
  document.getElementById('btnResetDemo')?.addEventListener('click', handleReset);
  document.getElementById('btnResetDemoMobile')?.addEventListener('click', handleReset);

  document.getElementById('btnCloseBanner')?.addEventListener('click', () => {
    state.bannerDismissed = true;
    renderAll();
  });

  document.getElementById('toggleSimulateCuts')?.addEventListener('change', e => {
    state.simulateCuts = e.target.checked;
    renderAll();
    showToast(state.simulateCuts ? 'Simulando cortes recomendados!' : 'Exibindo gastos atuais.');
  });

  document.getElementById('spendingLimitSlider')?.addEventListener('input', e => {
    state.settings.spendingLimitPct = parseInt(e.target.value, 10) || 75;
    renderSaldoTab(state);
    saveState(state);
  });

  document.getElementById('investmentGoalInput')?.addEventListener('input', e => {
    const val = parseFloat(e.target.value);
    if (Number.isFinite(val) && val >= 25) {
      state.settings.investmentGoal = val;
      renderSaldoTab(state);
      renderComprasTab(state);
      saveState(state);
    }
  });

  document.getElementById('expenseCategoryFilter')?.addEventListener('change', e => {
    state.expenseCategoryFilter = e.target.value;
    renderDespesasTab(state);
    if (window.lucide) lucide.createIcons();
  });

  document.getElementById('expensePaymentFilter')?.addEventListener('change', e => {
    state.expensePaymentFilter = e.target.value;
    renderDespesasTab(state);
    if (window.lucide) lucide.createIcons();
  });

  document.getElementById('btnAddIncome')?.addEventListener('click', () => openIncomeModal());
  document.getElementById('btnAddCard')?.addEventListener('click', () => openCardModal());
  document.getElementById('btnAddExpense')?.addEventListener('click', () => openExpenseModal());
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
      currentModalSubmit(fd);
      closeModal();
    }
  });

  document.body.addEventListener('click', e => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const action = btn.dataset.action;
    const id = btn.dataset.id;

    if (action === 'edit-income') {
      const item = state.incomes.find(i => i.id === id);
      if (item) openIncomeModal(item);
    } else if (action === 'delete-income') {
      state.incomes = state.incomes.filter(i => i.id !== id);
      renderAll();
      showToast('Receita removida.');
    } else if (action === 'edit-card') {
      const item = state.cards.find(c => c.id === id);
      if (item) openCardModal(item);
    } else if (action === 'delete-card') {
      state.cards = state.cards.filter(c => c.id !== id);
      state.expenses = state.expenses.map(x => x.cardId === id ? { ...x, cardId: '' } : x);
      renderAll();
      showToast('Cartão removido.');
    } else if (action === 'edit-expense') {
      const item = state.expenses.find(x => x.id === id);
      if (item) openExpenseModal(item);
    } else if (action === 'delete-expense') {
      state.expenses = state.expenses.filter(x => x.id !== id);
      renderAll();
      showToast('Despesa removida.');
    } else if (action === 'pay-expense-debt') {
      state.expenses = state.expenses.map(x =>
        (x.id === id && x.remainingMonths > 0) ? { ...x, remainingMonths: x.remainingMonths - 1 } : x
      );
      renderAll();
      showToast('Parcela registrada! Projeção atualizada.');
    } else if (action === 'edit-purchase') {
      const item = state.futurePurchases.find(x => x.id === id);
      if (item) openPurchaseModal(item);
    } else if (action === 'delete-purchase') {
      state.futurePurchases = state.futurePurchases.filter(x => x.id !== id);
      renderAll();
      showToast('Compra futura removida.');
    } else if (action === 'deposit-purchase') {
      state.futurePurchases = state.futurePurchases.map(x =>
        x.id === id ? { ...x, saved: Math.min(x.price, x.saved + 100) } : x
      );
      renderAll();
      showToast('+ R$ 100,00 guardado na meta!');
    } else if (action === 'edit-negotiation') {
      const item = state.negotiations.find(x => x.id === id);
      if (item) openNegotiationModal(item);
    } else if (action === 'delete-negotiation') {
      state.negotiations = state.negotiations.filter(x => x.id !== id);
      renderAll();
      showToast('Negociação removida.');
    } else if (action === 'pay-negotiation') {
      state.negotiations = state.negotiations.map(x => {
        if (x.id === id && x.paidInstallments < x.totalInstallments) {
          const next = x.paidInstallments + 1;
          return { ...x, paidInstallments: next, status: next >= x.totalInstallments ? 'Quitada' : 'Em andamento' };
        }
        return x;
      });
      renderAll();
      showToast('Parcela do Serasa registrada como paga!');
    } else if (action === 'settle-negotiation') {
      state.negotiations = state.negotiations.map(x =>
        x.id === id ? { ...x, paidInstallments: x.totalInstallments, status: 'Quitada' } : x
      );
      renderAll();
      showToast('Dívida quitada! Fluxo mensal liberado.');
    }
  });

  renderAll();
});
