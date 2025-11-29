/* ===================================
   VacinaFácil - Admin Dashboard JavaScript
   KPIs, Charts & Analytics
   =================================== */

let estatisticas = null
let postos = []
let vacinas = []

document.addEventListener('DOMContentLoaded', async () => {
  await initAdminPage()
})

async function initAdminPage() {
  // Load data
  estatisticas = await loadJSON('assets/data/estatisticas.json')
  postos = await loadJSON('assets/data/postos.json')
  vacinas = await loadJSON('assets/data/vacinas.json')

  if (!estatisticas || !postos || !vacinas) {
    showToast('Erro ao carregar dados', 'danger')
    return
  }

  // Render components
  renderKPIs()
  renderChart()
  renderMapaCalor()
  renderTabelaEstoque()
}

// Render KPIs
function renderKPIs() {
  const kpis = estatisticas.kpis

  document.getElementById('kpi-doses').textContent = formatNumber(kpis.dosesAplicadas)
  document.getElementById('kpi-agendamentos').textContent = formatNumber(kpis.agendamentosFuturos)
  document.getElementById('kpi-cobertura').textContent = formatPercentage(Number(kpis.coberturaGeral) || 0)
  document.getElementById('kpi-estoques').textContent = kpis.estoquesCriticos
}

// Render Chart.js graph
function renderChart() {
  const ctx = document.getElementById('chartCobertura')
  if (!ctx) return

  const data = estatisticas.coberturaPorFaixaEtaria

  new Chart(ctx, {
    type: 'bar',
    data: {
      labels: data.map(d => d.faixa),
      datasets: [
        {
          label: 'Cobertura Atual (%)',
          data: data.map(d => d.cobertura),
          backgroundColor: 'rgba(0, 122, 255, 0.8)',
          borderColor: 'rgba(0, 122, 255, 1)',
          borderWidth: 2,
          borderRadius: 8
        },
        {
          label: 'Meta (%)',
          data: data.map(d => d.meta),
          backgroundColor: 'rgba(52, 199, 89, 0.3)',
          borderColor: 'rgba(52, 199, 89, 1)',
          borderWidth: 2,
          borderRadius: 8,
          borderDash: [5, 5]
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'top',
          labels: {
            font: {
              family: 'system-ui, -apple-system, sans-serif',
              size: 14
            },
            padding: 15,
            usePointStyle: true
          }
        },
        title: {
          display: true,
          text: 'Cobertura Vacinal por Faixa Etária',
          font: {
            family: 'system-ui, -apple-system, sans-serif',
            size: 18,
            weight: '600'
          },
          padding: 20
        }
      },
      scales: {
        y: {
          beginAtZero: true,
          max: 100,
          ticks: {
            callback: function (value) {
              return value + '%'
            },
            font: {
              family: 'system-ui, -apple-system, sans-serif'
            }
          },
          grid: {
            color: 'rgba(0, 0, 0, 0.05)'
          }
        },
        x: {
          ticks: {
            font: {
              family: 'system-ui, -apple-system, sans-serif'
            }
          },
          grid: {
            display: false
          }
        }
      }
    }
  })
}

// Render mapa de calor
function renderMapaCalor() {
  const container = document.getElementById('mapa-calor')
  if (!container) return

  const data = estatisticas.coberturaPorBairro
  const maxCobertura = Math.max(...data.map(d => d.cobertura))

  container.innerHTML = data.map(bairro => {
    const intensity = bairro.cobertura / maxCobertura
    let color, textColor

    if (intensity >= 0.8) {
      color = 'rgba(52, 199, 89, 0.8)'
      textColor = '#fff'
    } else if (intensity >= 0.6) {
      color = 'rgba(0, 122, 255, 0.7)'
      textColor = '#fff'
    } else if (intensity >= 0.4) {
      color = 'rgba(255, 159, 10, 0.7)'
      textColor = '#fff'
    } else {
      color = 'rgba(255, 59, 48, 0.7)'
      textColor = '#fff'
    }

    return `
      <div class="card" style="background-color: ${color}; color: ${textColor}; min-height: 120px;">
        <div class="card-body" style="text-align: center;">
          <strong style="display: block; margin-bottom: 8px;">${bairro.bairro}</strong>
          <div style="font-size: 28px; font-weight: 700; margin-bottom: 4px;">
            ${formatPercentage(Number(bairro.cobertura) || 0, 1)}
          </div>
          <div style="font-size: 13px; opacity: 0.9;">
            ${formatNumber(bairro.doses)} doses
          </div>
        </div>
      </div>
    `
  }).join('')
}

// Render tabela de estoque
function renderTabelaEstoque() {
  const container = document.getElementById('tabela-estoque')
  if (!container) return

  const estoqueData = []

  postos.forEach(posto => {
    posto.vacinas.forEach(v => {
      const vacina = vacinas.find(vac => vac.id === v.id)
      estoqueData.push({
        vacina: vacina?.nome || v.id,
        posto: posto.nome,
        bairro: posto.bairro,
        estoque: v.estoque,
        status: v.status
      })
    })
  })

  // Sort by estoque (critical first)
  estoqueData.sort((a, b) => a.estoque - b.estoque)

  container.innerHTML = `
    <div class="table-container">
      <table>
        <thead>
          <tr>
            <th>Vacina</th>
            <th>Posto</th>
            <th>Bairro</th>
            <th>Estoque</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          ${estoqueData.map(item => {
    let badgeClass = 'badge-success'
    let statusText = 'Disponível'

    if (item.status === 'indisponivel') {
      badgeClass = 'badge-danger'
      statusText = 'Indisponível'
    } else if (item.status === 'critico' || item.estoque < 20) {
      badgeClass = 'badge-warning'
      statusText = 'Crítico'
    }

    return `
              <tr>
                <td><strong>${item.vacina}</strong></td>
                <td>${item.posto}</td>
                <td class="text-sm">${item.bairro}</td>
                <td><strong>${formatNumber(item.estoque)}</strong> unidades</td>
                <td><span class="badge ${badgeClass}">${statusText}</span></td>
              </tr>
            `
  }).join('')}
        </tbody>
      </table>
    </div>
  `
}
