/* ===================================
   VacinaFácil - Carteira Digital JavaScript
   Health Card Management Logic
   =================================== */

let vacinas = []
let currentUser = null
let currentCarteira = null

document.addEventListener('DOMContentLoaded', async () => {
  await initCarteiraPage()
})

async function initCarteiraPage() {
  // Check authentication first
  const authUser = getCurrentUser()
  if (!authUser) {
    showToast('Por favor, faça login para acessar sua carteira', 'warning')
    setTimeout(() => {
      window.location.href = `login.html?redirect=${encodeURIComponent(window.location.href)}`
    }, 1500)
    return
  }

  // Load vaccines data
  vacinas = await loadJSON('assets/data/vacinas.json')

  if (!vacinas) {
    showToast('Erro ao carregar dados', 'danger')
    return
  }

  // Use authenticated user data
  currentUser = {
    cpf: authUser.cpf,
    dataNascimento: authUser.dataNascimento
  }

  await loadCarteira()
  showCarteiraScreen()
  setupEventListeners()
}

// Show login screen
function showLoginScreen() {
  document.getElementById('login-screen').style.display = 'block'
  document.getElementById('carteira-screen').style.display = 'none'
  const btnLogout = document.getElementById('btn-logout')
  if (btnLogout) {
    btnLogout.style.display = 'none'
  }
}

// Show carteira screen
function showCarteiraScreen() {
  document.getElementById('login-screen').style.display = 'none'
  document.getElementById('carteira-screen').style.display = 'block'
  const btnLogout = document.getElementById('btn-logout')
  if (btnLogout) {
    btnLogout.style.display = 'block'
  }
}

// Setup event listeners
function setupEventListeners() {
  const loginForm = document.getElementById('form-login')
  if (loginForm) {
    loginForm.addEventListener('submit', handleLogin)
    
    // Setup CPF formatting on login form
    const cpfInput = document.getElementById('login-cpf')
    if (cpfInput) {
      cpfInput.addEventListener('input', (e) => {
        const formatted = formatCPF(e.target.value)
        if (formatted !== e.target.value) {
          e.target.value = formatted
        }
      })
    }
  }

  const btnLogout = document.getElementById('btn-logout')
  if (btnLogout) {
    btnLogout.addEventListener('click', handleLogout)
  }

  const btnAddManual = document.getElementById('btn-add-manual')
  if (btnAddManual) {
    btnAddManual.addEventListener('click', () => {
      // Set maximum date to today for adding vaccines
      const dataInput = document.getElementById('add-vacina-data')
      if (dataInput) {
        dataInput.max = getToday()
        dataInput.value = ''
      }
      openModal('modal-add-vacina')
    })
  }

  const btnExportar = document.getElementById('btn-exportar')
  if (btnExportar) {
    btnExportar.addEventListener('click', exportCarteira)
  }

  const formAddVacina = document.getElementById('form-add-vacina')
  if (formAddVacina) {
    formAddVacina.addEventListener('submit', handleAddVacina)
  }
}

// Handle login
async function handleLogin(e) {
  e.preventDefault()

  const cpf = document.getElementById('login-cpf').value
  const dataNascimento = document.getElementById('login-nascimento').value

  // Validate CPF
  if (!validateCPF(cpf)) {
    showToast('CPF inválido', 'danger')
    return
  }

  currentUser = { cpf, dataNascimento }
  saveToStorage('currentUser', currentUser)

  await loadCarteira()
  
  // Update user name from agendamentos if available
  const agendamentos = getFromStorage('agendamentos') || []
  const agendamentoUsuario = agendamentos.find(a => 
    a.paciente.cpf.replace(/\D/g, '') === cpf.replace(/\D/g, '')
  )
  
  if (agendamentoUsuario && !currentCarteira.nome) {
    currentCarteira.nome = agendamentoUsuario.paciente.nome
    const carteiraKey = `carteira_${currentUser.cpf.replace(/\D/g, '')}`
    saveToStorage(carteiraKey, currentCarteira)
  }
  
  showCarteiraScreen()
}

// Handle logout
function handleLogout() {
  logoutUser()
  currentUser = null
  currentCarteira = null
  showToast('Logout realizado com sucesso', 'success')
  setTimeout(() => {
    window.location.href = 'index.html'
  }, 1000)
}

// Load carteira
async function loadCarteira() {
  const carteiraKey = `carteira_${currentUser.cpf.replace(/\D/g, '')}`
  currentCarteira = getFromStorage(carteiraKey)

  // If no carteira exists, create initial one
  if (!currentCarteira) {
    // Try to load example data for testing
    const exemplo = await loadJSON('assets/data/carteira-exemplo.json')
    if (exemplo && exemplo.cpf === currentUser.cpf.replace(/\D/g, '')) {
      currentCarteira = exemplo
    } else {
      currentCarteira = {
        cpf: currentUser.cpf.replace(/\D/g, ''),
        nome: '',
        dataNascimento: currentUser.dataNascimento,
        vacinasTomadas: [],
        vacinasPendentes: []
      }
    }
    saveToStorage(carteiraKey, currentCarteira)
  }

  renderCarteira()
}

// Render carteira
function renderCarteira() {
  // Update header
  document.getElementById('user-nome').textContent = currentCarteira.nome || 'Usuário'
  document.getElementById('user-cpf').textContent = formatCPF(currentCarteira.cpf)

  // Calculate completion
  const { completude, vacinasPendentes, vacinasAtrasadas } = calculateCarteiraStatus()

  // Update progress
  document.getElementById('completude-valor').textContent = `${completude.toFixed(0)}%`
  const progressBar = document.getElementById('completude-bar')
  progressBar.style.width = `${completude}%`
  progressBar.className = 'progress-bar'
  if (completude >= 80) progressBar.classList.add('success')
  else if (completude >= 50) progressBar.classList.add('warning')
  else progressBar.classList.add('danger')

  // Render sections
  renderVacinasTomadas()
  renderVacinasPendentes(vacinasPendentes, vacinasAtrasadas)
  renderProximasDoses()
}

// Calculate carteira status
function calculateCarteiraStatus() {
  const idade = calculateAge(currentCarteira.dataNascimento)
  const vacinasRecomendadas = vacinas.filter(v =>
    idade >= v.minAge && idade <= v.maxAge
  )

  const vacinasTomadas = currentCarteira.vacinasTomadas || []
  const vacinasPendentes = []
  const vacinasAtrasadas = []

  vacinasRecomendadas.forEach(vacina => {
    const dosesTomadas = vacinasTomadas.filter(v => v.vacinaId === vacina.id)

    if (dosesTomadas.length < vacina.doses) {
      const proximaDose = dosesTomadas.length + 1
      let dataPrevista = null

      if (dosesTomadas.length > 0) {
        const ultimaDose = dosesTomadas[dosesTomadas.length - 1]
        dataPrevista = addDays(ultimaDose.data, vacina.intervaloDias)
      }

      const pendente = {
        vacinaId: vacina.id,
        nome: vacina.nome,
        dose: proximaDose,
        totalDoses: vacina.doses,
        dataPrevista: dataPrevista ? formatDate(dataPrevista, 'iso') : null,
        status: dataPrevista && isOverdue(dataPrevista) ? 'atrasada' : 'pendente'
      }

      if (pendente.status === 'atrasada') {
        vacinasAtrasadas.push(pendente)
      } else {
        vacinasPendentes.push(pendente)
      }
    }
  })

  // Calculate completeness: total doses taken / total doses recommended
  let totalDosesRecomendadas = 0
  let totalDosesTomadas = 0

  vacinasRecomendadas.forEach(vacina => {
    totalDosesRecomendadas += vacina.doses
    const dosesTomadas = vacinasTomadas.filter(v => v.vacinaId === vacina.id)
    totalDosesTomadas += dosesTomadas.length
  })

  const completude = totalDosesRecomendadas > 0
    ? Math.min(100, (totalDosesTomadas / totalDosesRecomendadas) * 100)
    : 0

  return { completude, vacinasPendentes, vacinasAtrasadas }
}

// Render vacinas tomadas
function renderVacinasTomadas() {
  const container = document.getElementById('vacinas-tomadas-list')
  const vacinas = currentCarteira.vacinasTomadas || []

  if (vacinas.length === 0) {
    container.innerHTML = '<p class="text-secondary">Nenhuma vacina registrada ainda.</p>'
    return
  }

  container.innerHTML = `
    <div class="table-container">
      <table>
        <thead>
          <tr>
            <th>Vacina</th>
            <th>Dose</th>
            <th>Data</th>
            <th>Lote</th>
            <th>Local</th>
          </tr>
        </thead>
        <tbody>
          ${vacinas.map(v => `
            <tr>
              <td><strong>${v.nome}</strong></td>
              <td>${v.dose}ª dose</td>
              <td>${formatDate(v.data)}</td>
              <td class="text-sm">${v.lote}</td>
              <td class="text-sm">${v.local}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `
}

// Render vacinas pendentes
function renderVacinasPendentes(pendentes, atrasadas) {
  const container = document.getElementById('vacinas-pendentes-list')
  const todasPendentes = [...atrasadas, ...pendentes]

  if (todasPendentes.length === 0) {
    container.innerHTML = '<p class="text-success">✓ Todas as vacinas em dia!</p>'
    return
  }

  container.innerHTML = todasPendentes.map(v => `
    <div class="card">
      <div class="card-header">
        <div class="flex justify-between items-center">
          <h4 class="card-title">${v.nome}</h4>
          <span class="badge ${v.status === 'atrasada' ? 'badge-danger' : 'badge-warning'}">
            ${v.status === 'atrasada' ? 'Atrasada' : 'Pendente'}
          </span>
        </div>
        <p class="card-subtitle">
          ${v.dose}ª dose de ${v.totalDoses}
          ${v.dataPrevista ? ` • Prevista para ${formatDate(v.dataPrevista)}` : ''}
        </p>
      </div>
      <div class="card-footer">
        <a href="buscar-vacinas.html?vacina=${v.vacinaId}" class="btn btn-primary btn-sm">
          Agendar
        </a>
      </div>
    </div>
  `).join('')
}

// Render próximas doses
function renderProximasDoses() {
  const container = document.getElementById('proximas-doses-list')
  const vacinasTomadas = currentCarteira.vacinasTomadas || []
  const proximasDoses = []

  vacinasTomadas.forEach(tomada => {
    const vacina = vacinas.find(v => v.id === tomada.vacinaId)
    if (!vacina) return

    if (tomada.dose < vacina.doses) {
      const proximaData = addDays(tomada.data, vacina.intervaloDias)
      proximasDoses.push({
        nome: vacina.nome,
        dose: tomada.dose + 1,
        data: proximaData
      })
    }
  })

  if (proximasDoses.length === 0) {
    container.innerHTML = '<p class="text-secondary">Nenhuma dose programada.</p>'
    return
  }

  container.innerHTML = proximasDoses.map(p => `
    <div class="card">
      <div class="card-body">
        <strong>${p.nome}</strong> - ${p.dose}ª dose<br>
        <span class="text-sm text-secondary">Prevista para ${formatDate(p.data, 'long')}</span>
      </div>
    </div>
  `).join('')
}

// Handle add vacina
function handleAddVacina(e) {
  e.preventDefault()

  const dataInput = document.getElementById('add-vacina-data').value
  const selectedDate = new Date(dataInput)
  const today = new Date()
  today.setHours(23, 59, 59, 999)

  // Validate date (must be today or past)
  if (selectedDate > today) {
    showToast('A data deve ser hoje ou uma data passada', 'danger')
    return
  }

  const novaVacina = {
    id: generateId(),
    vacinaId: document.getElementById('add-vacina-tipo').value,
    nome: vacinas.find(v => v.id === document.getElementById('add-vacina-tipo').value)?.nome,
    dose: parseInt(document.getElementById('add-vacina-dose').value),
    data: dataInput,
    lote: document.getElementById('add-vacina-lote').value,
    fabricante: document.getElementById('add-vacina-fabricante').value,
    local: document.getElementById('add-vacina-local').value,
    profissional: document.getElementById('add-vacina-profissional').value
  }

  currentCarteira.vacinasTomadas = currentCarteira.vacinasTomadas || []
  currentCarteira.vacinasTomadas.push(novaVacina)

  // Save
  const carteiraKey = `carteira_${currentUser.cpf.replace(/\D/g, '')}`
  saveToStorage(carteiraKey, currentCarteira)

  // Update UI
  renderCarteira()
  closeModal('modal-add-vacina')
  e.target.reset()
  showToast('Vacina adicionada com sucesso!', 'success')
}

// Export carteira
function exportCarteira() {
  window.print()
}
