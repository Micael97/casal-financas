/* ==========================================================================
   js/charts.js — Gráficos Chart.js (Projeção 12 meses + Distribuição saídas)
   ========================================================================== */

let projectionChartInstance = null;
let breakdownChartInstance = null;

function renderCharts(snap, projRows) {
  if (typeof Chart === 'undefined') return;

  // 1. Gráfico de Projeção de Saldo e Despesas (12 meses)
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
            backgroundColor: 'rgba(244, 63, 94, 0.22)',
            borderColor: 'rgba(244, 63, 94, 0.8)',
            borderWidth: 1.5,
            borderRadius: 6,
            order: 3
          },
          {
            type: 'line',
            label: 'Saldo Mensal (R$)',
            data: projRows.map(r => Number(r.balance.toFixed(2))),
            borderColor: '#10b981',
            backgroundColor: 'rgba(16, 185, 129, 0.12)',
            borderWidth: 2.5,
            pointRadius: 3.5,
            pointBackgroundColor: projRows.map(r => r.balance >= 0 ? '#10b981' : '#e11d48'),
            tension: 0.3,
            fill: true,
            order: 1
          },
          {
            type: 'line',
            label: 'Acumulado Conta Conjunta (R$)',
            data: projRows.map(r => Number(r.accumulatedInvestment.toFixed(2))),
            borderColor: '#0f766e',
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
            labels: { usePointStyle: true, boxWidth: 8, font: { family: 'Inter', size: 11 } }
          },
          tooltip: {
            callbacks: {
              label: ctx => `${ctx.dataset.label}: ${formatBRL(ctx.parsed.y)}`
            }
          }
        },
        scales: {
          y: {
            grid: { color: '#f1f5f9' },
            ticks: {
              font: { family: 'Inter', size: 11 },
              callback: v => 'R$ ' + Number(v).toLocaleString('pt-BR')
            }
          },
          x: {
            grid: { display: false },
            ticks: { font: { family: 'Inter', size: 11 } }
          }
        }
      }
    });
  }

  // 2. Gráfico de Rosca — Para Onde Vai o Dinheiro
  const ctxBreak = document.getElementById('breakdownChart');
  if (ctxBreak) {
    if (breakdownChartInstance) breakdownChartInstance.destroy();
    const items = [
      { label: 'Fixas', value: snap.fixedTotal, color: '#3b82f6' },
      { label: 'Variáveis', value: snap.variableTotal, color: '#f59e0b' },
      { label: 'Dívidas Mensais', value: snap.debtMonthlyTotal, color: '#f43f5e' },
      { label: 'Acordos Serasa', value: snap.serasaMonthlyTotal, color: '#8b5cf6' }
    ];
    const total = items.reduce((a, b) => a + b.value, 0);

    breakdownChartInstance = new Chart(ctxBreak, {
      type: 'doughnut',
      data: {
        labels: items.map(i => i.label),
        datasets: [{
          data: total > 0 ? items.map(i => Number(i.value.toFixed(2))) : [1],
          backgroundColor: total > 0 ? items.map(i => i.color) : ['#e2e8f0'],
          borderWidth: 2,
          borderColor: '#ffffff'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '66%',
        plugins: {
          legend: { display: false },
          tooltip: {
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
        <div class="flex items-center justify-between gap-1.5 bg-slate-50 px-2.5 py-1.5 rounded-lg">
          <span class="flex items-center gap-1.5 truncate">
            <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${i.color}"></span>
            <span class="text-slate-600 truncate">${i.label}</span>
          </span>
          <strong class="text-slate-800">${total > 0 ? Math.round((i.value / total) * 100) : 0}%</strong>
        </div>
      `).join('');
    }
  }
}
