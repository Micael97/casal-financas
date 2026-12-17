/* ==========================================================================
   js/charts.js — Gráficos Chart.js (Modo Claro/Escuro) com valores visíveis na projeção
   ========================================================================== */

let projectionChartInstance = null;
let breakdownChartInstance = null;

function formatChartValue(value, compact) {
  const num = Number(value) || 0;
  const abs = Math.abs(num);
  const sign = num < 0 ? '-' : '';
  if (compact && abs >= 1000) {
    return `${sign}${(abs / 1000).toFixed(1).replace('.', ',')}k`;
  }
  return `${sign}${Math.round(abs).toLocaleString('pt-BR')}`;
}

const projectionValueLabelsPlugin = {
  id: 'projectionValueLabels',
  afterDatasetsDraw(chart) {
    const { ctx, chartArea, width } = chart;
    if (!chartArea) return;

    const isDark = document.documentElement.classList.contains('dark');
    const compact = width < 560;
    const barMeta = chart.getDatasetMeta(0);
    const balMeta = chart.getDatasetMeta(1);
    const accMeta = chart.getDatasetMeta(2);

    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = compact ? '700 9px Inter, sans-serif' : '700 10px Inter, sans-serif';

    // 1. Valores de Despesas + Dívidas (barras)
    if (barMeta && !barMeta.hidden) {
      const barData = chart.data.datasets[0].data || [];
      ctx.fillStyle = isDark ? '#fda4af' : '#be123c';
      barMeta.data.forEach((bar, idx) => {
        const val = Number(barData[idx]) || 0;
        if (val <= 0) return;
        const text = formatChartValue(val, compact);
        const y = Math.max(chartArea.top + 10, bar.y - 5);
        ctx.fillText(text, bar.x, y);
      });
    }

    // 2. Valores de Saldo Mensal (linha principal)
    if (balMeta && !balMeta.hidden) {
      const balData = chart.data.datasets[1].data || [];
      balMeta.data.forEach((pt, idx) => {
        const val = Number(balData[idx]) || 0;
        const text = (val > 0 ? '+' : '') + formatChartValue(val, compact);
        ctx.fillStyle = val >= 0
          ? (isDark ? '#34d399' : '#047857')
          : (isDark ? '#fb7185' : '#e11d48');

        // Evita sobreposição com o rótulo da barra se estiverem muito próximos
        const barEl = barMeta && !barMeta.hidden ? barMeta.data[idx] : null;
        let y = val >= 0 ? pt.y - 10 : pt.y + 14;
        if (barEl && Math.abs(y - (barEl.y - 5)) < 14) {
          y = pt.y + 14;
        }
        y = Math.min(chartArea.bottom - 4, Math.max(chartArea.top + 10, y));
        ctx.fillText(text, pt.x, y);
      });
    }

    // 3. Valor final do Acumulado Conta Conjunta (12º mês)
    if (accMeta && !accMeta.hidden && accMeta.data.length > 0) {
      const accData = chart.data.datasets[2].data || [];
      const lastIdx = accMeta.data.length - 1;
      const lastVal = Number(accData[lastIdx]) || 0;
      if (lastVal > 0) {
        const lastPt = accMeta.data[lastIdx];
        ctx.fillStyle = isDark ? '#2dd4bf' : '#0f766e';
        ctx.textAlign = 'right';
        ctx.fillText(
          `R$ ${formatChartValue(lastVal, false)}`,
          Math.min(chartArea.right, lastPt.x + 2),
          Math.max(chartArea.top + 10, lastPt.y - 10)
        );
      }
    }

    ctx.restore();
  }
};

function renderCharts(snap, projRows) {
  if (typeof Chart === 'undefined') return;

  const isDark = document.documentElement.classList.contains('dark');
  const tickColor = isDark ? '#94a3b8' : '#64748b';
  const legendColor = isDark ? '#cbd5e1' : '#334155';
  const gridColor = isDark ? 'rgba(51, 65, 85, 0.5)' : '#f1f5f9';
  const tooltipBg = isDark ? '#0f172a' : '#ffffff';
  const tooltipBorder = isDark ? '#334155' : '#e2e8f0';
  const tooltipTitle = isDark ? '#f8fafc' : '#0f172a';
  const tooltipBody = isDark ? '#e2e8f0' : '#334155';

  const ctxProj = document.getElementById('projectionChart');
  if (ctxProj) {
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
            pointRadius: 3.5,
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
            pointRadius: 2.5,
            tension: 0.3,
            fill: false,
            order: 2
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        layout: {
          padding: { top: 24, right: 8, left: 4, bottom: 0 }
        },
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              color: legendColor,
              usePointStyle: true,
              boxWidth: 8,
              font: { family: 'Inter', size: 11 }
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
              font: { family: 'Inter', size: 11 },
              callback: v => 'R$ ' + Number(v).toLocaleString('pt-BR')
            }
          },
          x: {
            grid: { display: false },
            ticks: {
              color: tickColor,
              font: { family: 'Inter', size: 11 }
            }
          }
        }
      }
    });
  }

  const ctxBreak = document.getElementById('breakdownChart');
  if (ctxBreak) {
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
          <strong class="text-slate-800 dark:text-slate-100">${total > 0 ? Math.round((i.value / total) * 100) : 0}%</strong>
        </div>
      `).join('');
    }
  }
}
