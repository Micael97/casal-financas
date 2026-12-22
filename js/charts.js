/* ==========================================================================
   js/charts.js — Gráficos Chart.js (Modo Claro/Escuro) com valores visíveis na projeção
   ========================================================================== */

let projectionChartInstance = null;
let breakdownChartInstance = null;
let mesMonthlyTrendChartInstance = null;
let mesCardsTrendChartInstance = null;

function formatChartValue(value, compact) {
  const num = Number(value) || 0;
  const abs = Math.abs(num);
  const sign = num < 0 ? '-' : '';
  if (compact && abs >= 1000) {
    return `${sign}${(abs / 1000).toFixed(1).replace('.', ',')}k`;
  }
  return `${sign}${Math.round(abs).toLocaleString('pt-BR')}`;
}

function formatAxisMoney(value, isCompact) {
  const num = Number(value) || 0;
  const abs = Math.abs(num);
  const sign = num < 0 ? '-' : '';
  if (isCompact && abs >= 1000) {
    const k = abs / 1000;
    const formatted = Number.isInteger(k) ? String(k) : k.toFixed(1).replace('.', ',');
    return `${sign}R$${formatted}k`;
  }
  return `${sign}R$ ${Math.round(abs).toLocaleString('pt-BR')}`;
}

function resizeVisibleCharts() {
  [projectionChartInstance, breakdownChartInstance, mesMonthlyTrendChartInstance, mesCardsTrendChartInstance].forEach(inst => {
    if (inst && inst.canvas && inst.canvas.offsetParent !== null) {
      inst.resize();
    }
  });
}

const projectionValueLabelsPlugin = {
  id: 'projectionValueLabels',
  afterDatasetsDraw(chart) {
    const { ctx, chartArea, width } = chart;
    if (!chartArea || width < 180) return;

    const isDark = document.documentElement.classList.contains('dark');
    const compact = width < 560;
    const veryNarrow = width < 400;
    const barMeta = chart.getDatasetMeta(0);
    const balMeta = chart.getDatasetMeta(1);
    const accMeta = chart.getDatasetMeta(2);
    const placed = [];

    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = compact ? '700 9px Inter, sans-serif' : '700 10px Inter, sans-serif';

    const canPlace = (x, y, halfW) => !placed.some(p =>
      Math.abs(p.x - x) < (halfW + p.halfW + 3) && Math.abs(p.y - y) < 12
    );

    // 1. Valores de Despesas + Dívidas (barras)
    if (barMeta && !barMeta.hidden) {
      const barData = chart.data.datasets[0].data || [];
      ctx.fillStyle = isDark ? '#fda4af' : '#be123c';
      barMeta.data.forEach((bar, idx) => {
        if (veryNarrow && idx % 2 === 1 && idx !== barMeta.data.length - 1) return;
        const val = Number(barData[idx]) || 0;
        if (val <= 0) return;
        const text = formatChartValue(val, compact);
        const halfW = ctx.measureText(text).width / 2;
        const x = Math.min(chartArea.right - halfW - 2, Math.max(chartArea.left + halfW + 2, bar.x));
        const y = Math.max(chartArea.top + 10, bar.y - 5);
        if (!canPlace(x, y, halfW)) return;
        ctx.fillText(text, x, y);
        placed.push({ x, y, halfW });
      });
    }

    // 2. Valores de Saldo Mensal (linha principal)
    if (balMeta && !balMeta.hidden) {
      const balData = chart.data.datasets[1].data || [];
      balMeta.data.forEach((pt, idx) => {
        if (veryNarrow && idx % 2 === 1 && idx !== balMeta.data.length - 1) return;
        const val = Number(balData[idx]) || 0;
        const text = (val > 0 ? '+' : '') + formatChartValue(val, compact);
        const halfW = ctx.measureText(text).width / 2;
        const x = Math.min(chartArea.right - halfW - 2, Math.max(chartArea.left + halfW + 2, pt.x));
        ctx.fillStyle = val >= 0
          ? (isDark ? '#34d399' : '#047857')
          : (isDark ? '#fb7185' : '#e11d48');

        let y = val >= 0 ? pt.y - 10 : pt.y + 14;
        if (!canPlace(x, y, halfW)) {
          const altY = val >= 0 ? pt.y + 14 : pt.y - 10;
          if (canPlace(x, altY, halfW)) {
            y = altY;
          } else {
            return;
          }
        }
        y = Math.min(chartArea.bottom - 4, Math.max(chartArea.top + 10, y));
        ctx.fillText(text, x, y);
        placed.push({ x, y, halfW });
      });
    }

    // 3. Valor final do Acumulado Conta Conjunta (12º mês)
    if (accMeta && !accMeta.hidden && accMeta.data.length > 0) {
      const accData = chart.data.datasets[2].data || [];
      const lastIdx = accMeta.data.length - 1;
      const lastVal = Number(accData[lastIdx]) || 0;
      if (lastVal > 0) {
        const lastPt = accMeta.data[lastIdx];
        const accText = `R$ ${formatChartValue(lastVal, false)}`;
        const accHalfW = ctx.measureText(accText).width / 2;
        const rightX = Math.min(chartArea.right, lastPt.x + 2);
        const centerX = rightX - accHalfW;
        let accY = Math.max(chartArea.top + 10, lastPt.y - 10);
        if (!canPlace(centerX, accY, accHalfW)) {
          const aboveY = Math.max(chartArea.top + 10, accY - 14);
          const belowY = Math.min(chartArea.bottom - 4, lastPt.y + 16);
          accY = canPlace(centerX, aboveY, accHalfW) ? aboveY : belowY;
        }
        ctx.fillStyle = isDark ? '#2dd4bf' : '#0f766e';
        ctx.textAlign = 'right';
        ctx.fillText(accText, rightX, accY);
      }
    }

    ctx.restore();
  }
};

function renderCharts(snap, projRows) {
  if (typeof Chart === 'undefined') return;

  const isDark = document.documentElement.classList.contains('dark');
  const isCompactScreen = window.innerWidth < 640 && !document.documentElement.classList.contains('force-desktop-mode');
  const tickColor = isDark ? '#94a3b8' : '#64748b';
  const legendColor = isDark ? '#cbd5e1' : '#334155';
  const gridColor = isDark ? 'rgba(51, 65, 85, 0.5)' : '#f1f5f9';
  const tooltipBg = isDark ? '#0f172a' : '#ffffff';
  const tooltipBorder = isDark ? '#334155' : '#e2e8f0';
  const tooltipTitle = isDark ? '#f8fafc' : '#0f172a';
  const tooltipBody = isDark ? '#e2e8f0' : '#334155';

  const ctxProj = document.getElementById('projectionChart');
  if (ctxProj && ctxProj.offsetParent !== null) {
    if (projectionChartInstance) projectionChartInstance.destroy();
    projectionChartInstance = new Chart(ctxProj, {
      type: 'bar',
      plugins: [projectionValueLabelsPlugin],
      data: {
        labels: projRows.map(r => r.label),
        datasets: [
          {
            type: 'bar',
            label: 'Despesas + Dívidas (R$)',
            data: projRows.map(r => Number(r.outflow.toFixed(2))),
            backgroundColor: isDark ? 'rgba(244, 63, 94, 0.30)' : 'rgba(244, 63, 94, 0.22)',
            borderColor: isDark ? 'rgba(251, 113, 133, 0.85)' : 'rgba(244, 63, 94, 0.8)',
            borderWidth: 1.5,
            borderRadius: 6,
            order: 3
          },
          {
            type: 'line',
            label: 'Saldo Mensal (R$)',
            data: projRows.map(r => Number(r.balance.toFixed(2))),
            borderColor: isDark ? '#34d399' : '#10b981',
            backgroundColor: isDark ? 'rgba(52, 211, 153, 0.14)' : 'rgba(16, 185, 129, 0.12)',
            borderWidth: 2.5,
            pointRadius: isCompactScreen ? 2.5 : 3.5,
            pointBackgroundColor: projRows.map(r => r.balance >= 0 ? (isDark ? '#34d399' : '#10b981') : '#f43f5e'),
            tension: 0.3,
            fill: true,
            order: 1
          },
          {
            type: 'line',
            label: 'Acumulado Conta Conjunta (R$)',
            data: projRows.map(r => Number(r.accumulatedInvestment.toFixed(2))),
            borderColor: isDark ? '#2dd4bf' : '#0f766e',
            borderDash: [5, 4],
            borderWidth: 2,
            pointRadius: isCompactScreen ? 2 : 2.5,
            tension: 0.3,
            fill: false,
            order: 2
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 220 },
        layout: {
          padding: { top: 24, right: 8, left: 2, bottom: 0 }
        },
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              color: legendColor,
              usePointStyle: true,
              boxWidth: 8,
              padding: isCompactScreen ? 10 : 14,
              font: { family: 'Inter', size: isCompactScreen ? 10 : 11 }
            }
          },
          tooltip: {
            backgroundColor: tooltipBg,
            borderColor: tooltipBorder,
            borderWidth: 1,
            titleColor: tooltipTitle,
            bodyColor: tooltipBody,
            callbacks: {
              label: ctx => `${ctx.dataset.label}: ${formatBRL(ctx.parsed.y)}`
            }
          }
        },
        scales: {
          y: {
            grid: { color: gridColor },
            ticks: {
              color: tickColor,
              maxTicksLimit: isCompactScreen ? 5 : 7,
              font: { family: 'Inter', size: isCompactScreen ? 10 : 11 },
              callback: v => formatAxisMoney(v, isCompactScreen)
            }
          },
          x: {
            grid: { display: false },
            ticks: {
              color: tickColor,
              maxRotation: isCompactScreen ? 45 : 0,
              autoSkip: isCompactScreen,
              font: { family: 'Inter', size: isCompactScreen ? 10 : 11 }
            }
          }
        }
      }
    });
  }

  const ctxBreak = document.getElementById('breakdownChart');
  if (ctxBreak && ctxBreak.offsetParent !== null) {
    if (breakdownChartInstance) breakdownChartInstance.destroy();
    const items = [
      { label: 'Fixas', value: snap.fixedTotal, color: isDark ? '#60a5fa' : '#3b82f6' },
      { label: 'Variáveis', value: snap.variableTotal, color: isDark ? '#fbbf24' : '#f59e0b' },
      { label: 'Dívidas Mensais', value: snap.debtMonthlyTotal, color: isDark ? '#fb7185' : '#f43f5e' },
      { label: 'Acordos Serasa', value: snap.serasaMonthlyTotal, color: isDark ? '#a78bfa' : '#8b5cf6' }
    ];
    const total = items.reduce((a, b) => a + b.value, 0);

    breakdownChartInstance = new Chart(ctxBreak, {
      type: 'doughnut',
      data: {
        labels: items.map(i => i.label),
        datasets: [{
          data: total > 0 ? items.map(i => Number(i.value.toFixed(2))) : [1],
          backgroundColor: total > 0 ? items.map(i => i.color) : [isDark ? '#1f2937' : '#e2e8f0'],
          borderWidth: 2,
          borderColor: isDark ? '#111827' : '#ffffff'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 220 },
        cutout: '66%',
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: tooltipBg,
            borderColor: tooltipBorder,
            borderWidth: 1,
            titleColor: tooltipTitle,
            bodyColor: tooltipBody,
            callbacks: {
              label: ctx => total > 0 ? `${ctx.label}: ${formatBRL(ctx.parsed)}` : 'Sem saídas'
            }
          }
        }
      }
    });

    const legendEl = document.getElementById('breakdownLegend');
    if (legendEl) {
      legendEl.innerHTML = items.map(i => `
        <div class="flex items-center justify-between gap-1.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700/70 px-2.5 py-1.5 rounded-lg">
          <span class="flex items-center gap-1.5 truncate">
            <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${i.color}"></span>
            <span class="text-slate-600 dark:text-slate-300 truncate">${i.label}</span>
          </span>
          <strong class="text-slate-800 dark:text-slate-100 tabular-nums">${total > 0 ? Math.round((i.value / total) * 100) : 0}%</strong>
        </div>
      `).join('');
    }
  }
}
const mesLineValueLabelsPlugin = {
  id: 'mesLineValueLabels',
  afterDatasetsDraw(chart) {
    const { ctx, chartArea, width } = chart;
    if (!chartArea) return;

    const isDark = document.documentElement.classList.contains('dark');
    const compact = width < 520;
    const placed = [];

    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = compact ? '700 9px Inter, sans-serif' : '700 10px Inter, sans-serif';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 3;
    const haloColor = isDark ? 'rgba(15, 23, 42, 0.88)' : 'rgba(255, 255, 255, 0.92)';

    chart.data.datasets.forEach((ds, dsIdx) => {
      if (ds.showValueLabels === false) return;
      const meta = chart.getDatasetMeta(dsIdx);
      if (!meta || meta.hidden) return;

      const labelColor = ds.valueLabelColor || ds.borderColor || (isDark ? '#e2e8f0' : '#0f172a');

      meta.data.forEach((pt, idx) => {
        const val = Number(ds.data[idx]) || 0;
        if (val <= 0) return;

        const text = formatChartValue(val, compact);
        const halfW = ctx.measureText(text).width / 2;
        const x = Math.min(chartArea.right - halfW - 2, Math.max(chartArea.left + halfW + 2, pt.x));

        // Posiciona acima do ponto por padrão; se estiver muito perto do topo, joga abaixo sem encostar no ponto
        let placeBelow = (pt.y - 10) < (chartArea.top + 8);
        let y = placeBelow ? pt.y + 10 : pt.y - 9;

        // Só muda de lado se colidir com rótulo de OUTRA linha no mesmo ponto
        const clashesOther = candidateY => placed.some(p =>
          p.dsIdx !== dsIdx &&
          Math.abs(p.x - x) < (halfW + p.halfW + 3) &&
          Math.abs(p.y - candidateY) < 13
        );

        if (clashesOther(y)) {
          const altBelow = !placeBelow;
          const altY = altBelow ? pt.y + 10 : pt.y - 9;
          if (!clashesOther(altY)) {
            placeBelow = altBelow;
            y = altY;
          } else {
            y = placeBelow ? y + 12 : y - 12;
          }
        }

        // Em telas muito estreitas, evita encavalar dois rótulos consecutivos da mesma linha
        const clashesSame = placed.some(p =>
          p.dsIdx === dsIdx &&
          Math.abs(p.x - x) < (halfW + p.halfW + 2) &&
          Math.abs(p.y - y) < 11
        );
        if (clashesSame) return;

        ctx.textBaseline = placeBelow ? 'top' : 'bottom';
        ctx.strokeStyle = haloColor;
        ctx.fillStyle = labelColor;
        ctx.strokeText(text, x, y);
        ctx.fillText(text, x, y);

        placed.push({ dsIdx, x, y: placeBelow ? y + 5 : y - 5, halfW });
      });
    });

    ctx.restore();
  }
};

function getHexLuminance(hex) {
  const clean = String(hex || '').trim().replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return 128;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

function resolveCardLineColor(card, idx, isDark) {
  const fallbackPalette = isDark
    ? ['#38bdf8', '#c084fc', '#4ade80', '#fbbf24', '#fb7185', '#2dd4bf']
    : ['#009ee3', '#7c3aed', '#16a34a', '#d97706', '#e11d48', '#0d9488'];

  const normalizedName = String(card?.name || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  // Cores oficiais de alto contraste por banco (evita linha preta invisível no modo escuro)
  if (normalizedName.includes('mercado')) return isDark ? '#38bdf8' : '#009ee3';
  if (normalizedName.includes('nubank') || normalizedName === 'nu') return isDark ? '#c084fc' : '#820ad1';
  if (normalizedName.includes('sicredi')) return isDark ? '#4ade80' : '#16a34a';
  if (normalizedName.includes('neon')) return isDark ? '#22d3ee' : '#0284c7';
  if (normalizedName.includes('inter')) return isDark ? '#fb923c' : '#ea580c';
  if (normalizedName.includes('itau')) return isDark ? '#fbbf24' : '#d97706';
  if (normalizedName.includes('santander') || normalizedName.includes('bradesco')) return isDark ? '#fb7185' : '#e11d48';
  if (normalizedName.includes('c6') || normalizedName.includes('xp')) return isDark ? '#e2e8f0' : '#334155';

  const theme = typeof resolveCardTheme === 'function' ? resolveCardTheme(card) : null;
  if (!theme || !theme.dotColor) return fallbackPalette[idx % fallbackPalette.length];

  const lum = getHexLuminance(theme.dotColor);
  if (isDark && lum < 115) {
    return fallbackPalette[idx % fallbackPalette.length];
  }
  if (!isDark && lum > 205) {
    return '#ca8a04';
  }
  return theme.dotColor;
}

function renderMesCharts(appState) {
  if (typeof Chart === 'undefined') return;

  const ctxMonthly = document.getElementById('mesMonthlyTrendChart');
  const ctxCards = document.getElementById('mesCardsTrendChart');
  const showMonthly = Boolean(ctxMonthly && ctxMonthly.offsetParent !== null);
  const showCards = Boolean(ctxCards && ctxCards.offsetParent !== null);
  if (!showMonthly && !showCards) return;

  const isDark = document.documentElement.classList.contains('dark');
  const isCompactScreen = window.innerWidth < 640 && !document.documentElement.classList.contains('force-desktop-mode');
  const tickColor = isDark ? '#94a3b8' : '#64748b';
  const legendColor = isDark ? '#cbd5e1' : '#334155';
  const gridColor = isDark ? 'rgba(51, 65, 85, 0.5)' : '#f1f5f9';
  const tooltipBg = isDark ? '#0f172a' : '#ffffff';
  const tooltipBorder = isDark ? '#334155' : '#e2e8f0';
  const tooltipTitle = isDark ? '#f8fafc' : '#0f172a';
  const tooltipBody = isDark ? '#e2e8f0' : '#334155';

  const activeKey = clampMonthKey(appState.activeMonth || getDefaultMonthKey());
  const monthKeys = getAvailableMonthKeys();
  const labels = monthKeys.map(mk => formatMonthLabel(mk, false));
  const { cards } = getFilteredData(appState);

  const monthlyOutflows = [];
  const monthlyIncomes = [];
  const monthlyCardsTotals = [];
  const perCardSeries = cards.map(() => []);

  monthKeys.forEach(mk => {
    const snap = computeSnapshot(appState, mk);
    monthlyOutflows.push(Number(snap.totalOutflow.toFixed(2)));
    monthlyIncomes.push(Number(snap.totalIncome.toFixed(2)));
    let cardsSum = 0;
    cards.forEach((c, idx) => {
      const committed = Number(computeCardUsage(c, appState.expenses, mk).monthlyCommitted.toFixed(2));
      perCardSeries[idx].push(committed);
      cardsSum += committed;
    });
    monthlyCardsTotals.push(Number(cardsSum.toFixed(2)));
  });

  const pointRadii = monthKeys.map(mk => (mk === activeKey ? (isCompactScreen ? 4.5 : 5.5) : (isCompactScreen ? 2.2 : 3)));
  const sharedOptions = {
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 220 },
    layout: {
      padding: { top: 24, right: 12, left: 2, bottom: 0 }
    },
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          color: legendColor,
          usePointStyle: true,
          boxWidth: 8,
          padding: isCompactScreen ? 10 : 14,
          font: { family: 'Inter', size: isCompactScreen ? 10 : 11 }
        }
      },
      tooltip: {
        backgroundColor: tooltipBg,
        borderColor: tooltipBorder,
        borderWidth: 1,
        titleColor: tooltipTitle,
        bodyColor: tooltipBody,
        callbacks: {
          label: ctx => `${ctx.dataset.label}: ${formatBRL(ctx.parsed.y)}`
        }
      }
    },
    scales: {
      y: {
        beginAtZero: true,
        grace: '18%',
        grid: { color: gridColor },
        ticks: {
          color: tickColor,
          maxTicksLimit: isCompactScreen ? 5 : 7,
          font: { family: 'Inter', size: isCompactScreen ? 10 : 11 },
          callback: v => formatAxisMoney(v, isCompactScreen)
        }
      },
      x: {
        grid: { display: false },
        ticks: {
          color: tickColor,
          maxRotation: isCompactScreen ? 45 : 0,
          autoSkip: isCompactScreen,
          font: { family: 'Inter', size: isCompactScreen ? 10 : 11 }
        }
      }
    }
  };

  // 1. Gráfico de Linha: Evolução Mensal (Saídas, Faturas e Receitas)
  if (showMonthly) {
    if (mesMonthlyTrendChartInstance) mesMonthlyTrendChartInstance.destroy();
    mesMonthlyTrendChartInstance = new Chart(ctxMonthly, {
      type: 'line',
      plugins: [mesLineValueLabelsPlugin],
      data: {
        labels,
        datasets: [
          {
            label: 'Saídas Totais (R$)',
            data: monthlyOutflows,
            borderColor: isDark ? '#fb7185' : '#e11d48',
            backgroundColor: isDark ? 'rgba(251, 113, 133, 0.14)' : 'rgba(225, 29, 72, 0.10)',
            valueLabelColor: isDark ? '#fda4af' : '#be123c',
            borderWidth: 2.5,
            pointRadius: pointRadii,
            pointHoverRadius: 6,
            pointBackgroundColor: isDark ? '#fb7185' : '#e11d48',
            tension: 0.32,
            fill: true
          },
          {
            label: 'Faturas Cartões (R$)',
            data: monthlyCardsTotals,
            borderColor: isDark ? '#a78bfa' : '#7c3aed',
            backgroundColor: isDark ? 'rgba(167, 139, 250, 0.10)' : 'rgba(124, 58, 237, 0.08)',
            valueLabelColor: isDark ? '#c4b5fd' : '#6d28d9',
            borderWidth: 2.2,
            pointRadius: pointRadii,
            pointHoverRadius: 6,
            pointBackgroundColor: isDark ? '#a78bfa' : '#7c3aed',
            tension: 0.32,
            fill: false
          },
          {
            label: 'Receitas (R$)',
            data: monthlyIncomes,
            borderColor: isDark ? '#34d399' : '#059669',
            borderDash: [5, 4],
            borderWidth: 2,
            pointRadius: monthKeys.map(mk => (mk === activeKey ? 4.5 : 2.5)),
            pointHoverRadius: 5,
            pointBackgroundColor: isDark ? '#34d399' : '#059669',
            tension: 0.32,
            fill: false,
            showValueLabels: false
          }
        ]
      },
      options: sharedOptions
    });
  }

  // 2. Gráfico de Linha: Faturas por Cartão (Mês a Mês)
  if (showCards) {
    if (mesCardsTrendChartInstance) mesCardsTrendChartInstance.destroy();

    const cardDatasets = cards.length > 0
      ? cards.map((card, idx) => {
          const lineColor = resolveCardLineColor(card, idx, isDark);
          return {
            label: card.name,
            data: perCardSeries[idx],
            borderColor: lineColor,
            backgroundColor: lineColor,
            valueLabelColor: lineColor,
            borderWidth: 2.3,
            pointRadius: pointRadii,
            pointHoverRadius: 6,
            pointBackgroundColor: lineColor,
            tension: 0.32,
            fill: false
          };
        })
      : [{
          label: 'Sem cartões cadastrados',
          data: monthKeys.map(() => 0),
          borderColor: isDark ? '#475569' : '#cbd5e1',
          borderWidth: 2,
          pointRadius: 2,
          tension: 0.3,
          fill: false,
          showValueLabels: false
        }];

    mesCardsTrendChartInstance = new Chart(ctxCards, {
      type: 'line',
      plugins: [mesLineValueLabelsPlugin],
      data: {
        labels,
        datasets: cardDatasets
      },
      options: sharedOptions
    });
  }
}
