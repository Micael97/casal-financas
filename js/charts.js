/* ==========================================================================
   js/charts.js — Gráficos Chart.js adaptados para Tema Dark
   ========================================================================== */

let projectionChartInstance = null;
let breakdownChartInstance = null;

function renderCharts(snap, projRows) {
  if (typeof Chart === 'undefined') return;

  const ctxProj = document.getElementById('projectionChart');
  if (ctxProj) {
    if (projectionChartInstance) projectionChartInstance.destroy();
    projectionChartInstance = new Chart(ctxProj, {
      type: 'bar',
      data: {
        labels: projRows.map(r => r.label),
        datasets: [
          {
            type: 'bar',
            label: 'Despesas + Dívidas (R$)',
            data: projRows.map(r => Number(r.outflow.toFixed(2))),
            backgroundColor: 'rgba(244, 63, 94, 0.30)',
            borderColor: 'rgba(251, 113, 133, 0.85)',
            borderWidth: 1.5,
            borderRadius: 6,
            order: 3
          },
          {
            type: 'line',
            label: 'Saldo Mensal (R$)',
            data: projRows.map(r => Number(r.balance.toFixed(2))),
            borderColor: '#34d399',
            backgroundColor: 'rgba(52, 211, 153, 0.14)',
            borderWidth: 2.5,
            pointRadius: 3.5,
            pointBackgroundColor: projRows.map(r => r.balance >= 0 ? '#34d399' : '#fb7185'),
            tension: 0.3,
            fill: true,
            order: 1
          },
          {
            type: 'line',
            label: 'Acumulado Conta Conjunta (R$)',
            data: projRows.map(r => Number(r.accumulatedInvestment.toFixed(2))),
            borderColor: '#2dd4bf',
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
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              color: '#cbd5e1',
              usePointStyle: true,
              boxWidth: 8,
              font: { family: 'Inter', size: 11 }
            }
          },
          tooltip: {
            backgroundColor: '#0f172a',
            borderColor: '#334155',
            borderWidth: 1,
            titleColor: '#f8fafc',
            bodyColor: '#e2e8f0',
            callbacks: {
              label: ctx => `${ctx.dataset.label}: ${formatBRL(ctx.parsed.y)}`
            }
          }
        },
        scales: {
          y: {
            grid: { color: 'rgba(51, 65, 85, 0.5)' },
            ticks: {
              color: '#94a3b8',
              font: { family: 'Inter', size: 11 },
              callback: v => 'R$ ' + Number(v).toLocaleString('pt-BR')
            }
          },
          x: {
            grid: { display: false },
            ticks: {
              color: '#94a3b8',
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
      { label: 'Fixas', value: snap.fixedTotal, color: '#60a5fa' },
      { label: 'Variáveis', value: snap.variableTotal, color: '#fbbf24' },
      { label: 'Dívidas Mensais', value: snap.debtMonthlyTotal, color: '#fb7185' },
      { label: 'Acordos Serasa', value: snap.serasaMonthlyTotal, color: '#a78bfa' }
    ];
    const total = items.reduce((a, b) => a + b.value, 0);

    breakdownChartInstance = new Chart(ctxBreak, {
      type: 'doughnut',
      data: {
        labels: items.map(i => i.label),
        datasets: [{
          data: total > 0 ? items.map(i => Number(i.value.toFixed(2))) : [1],
          backgroundColor: total > 0 ? items.map(i => i.color) : ['#1f2937'],
          borderWidth: 2,
          borderColor: '#111827'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '66%',
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#0f172a',
            borderColor: '#334155',
            borderWidth: 1,
            titleColor: '#f8fafc',
            bodyColor: '#e2e8f0',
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
        <div class="flex items-center justify-between gap-1.5 bg-slate-800/80 border border-slate-700/70 px-2.5 py-1.5 rounded-lg">
          <span class="flex items-center gap-1.5 truncate">
            <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${i.color}"></span>
            <span class="text-slate-300 truncate">${i.label}</span>
          </span>
          <strong class="text-slate-100">${total > 0 ? Math.round((i.value / total) * 100) : 0}%</strong>
        </div>
      `).join('');
    }
  }
}
