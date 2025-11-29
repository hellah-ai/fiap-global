/* ===================================
   VacinaFácil - Buscar Vacinas JavaScript
   Search, Filter & Booking Logic
   =================================== */

let vacinas = []
let postos = []
let filteredPostos = []

document.addEventListener('DOMContentLoaded', async () => {
  await initBuscarPage()
})

async function initBuscarPage() {
  // Load data
  vacinas = await loadJSON('assets/data/vacinas.json')
  postos = await loadJSON('assets/data/postos.json')

  if (!vacinas || !postos) {
    showToast('Erro ao carregar dados', 'danger')
    return
  }

  // Initialize
  populateVacinaSelect()
  checkQueryParams()
  setupFilters()
  renderPostos(postos)
  setupModals()
}

// Populate vaccine select
function populateVacinaSelect() {
  const select = document.getElementById('filtro-vacina')
  if (!select) return

  select.innerHTML = '<option value="">Todas as vacinas</option>'
  vacinas.forEach(vacina => {
    const option = document.createElement('option')
    option.value = vacina.id
    option.textContent = vacina.nome
    select.appendChild(option)
  })
}

// Check for query parameters
function checkQueryParams() {
  const vacinaParam = getQueryParam('vacina')
  if (vacinaParam) {
    const select = document.getElementById('filtro-vacina')
    if (select) {
      select.value = vacinaParam
      applyFilters()
    }
  }
}

// Setup filter event listeners
function setupFilters() {
  const filterBtn = document.getElementById('btn-aplicar-filtros')
  const clearBtn = document.getElementById('btn-limpar-filtros')

  if (filterBtn) {
    filterBtn.addEventListener('click', applyFilters)
  }

  if (clearBtn) {
    clearBtn.addEventListener('click', clearFilters)
  }
}

// Apply filters
function applyFilters() {
  const vacinaId = document.getElementById('filtro-vacina')?.value || ''
  const faixaEtaria = document.getElementById('filtro-faixa-etaria')?.value || ''
  const localizacao = document.getElementById('filtro-localizacao')?.value.toLowerCase() || ''
  const dataFiltro = document.getElementById('filtro-data')?.value || ''

  filteredPostos = postos.filter(posto => {
    // Filter by vaccine
    if (vacinaId) {
      const hasVacina = posto.vacinas.some(v =>
        v.id === vacinaId && v.status !== 'indisponivel'
      )
      if (!hasVacina) return false
    }

    // Filter by age range (check if vaccine is appropriate for age)
    if (faixaEtaria) {
      let ageMin, ageMax
      
      if (faixaEtaria.includes('+')) {
        ageMin = parseInt(faixaEtaria.replace('+', ''))
        ageMax = 120
      } else {
        const ages = faixaEtaria.split('-')
        ageMin = parseInt(ages[0])
        ageMax = parseInt(ages[1])
      }
      
      const hasVacinaAdequada = posto.vacinas.some(v => {
        const vacina = vacinas.find(vac => vac.id === v.id)
        if (!vacina || v.status === 'indisponivel') return false
        
        return vacina.minAge <= ageMax && vacina.maxAge >= ageMin
      })
      
      if (!hasVacinaAdequada) return false
    }

    // Filter by location
    if (localizacao) {
      const matchLocation =
        posto.bairro.toLowerCase().includes(localizacao) ||
        posto.endereco.toLowerCase().includes(localizacao) ||
        posto.cep.includes(localizacao)
      if (!matchLocation) return false
    }

    return true
  })

  renderPostos(filteredPostos)
  showToast(`${filteredPostos.length} posto(s) encontrado(s)`, 'success')
}

// Clear filters
function clearFilters() {
  document.getElementById('filtro-vacina').value = ''
  document.getElementById('filtro-faixa-etaria').value = ''
  document.getElementById('filtro-localizacao').value = ''
  document.getElementById('filtro-data').value = ''

  renderPostos(postos)
  showToast('Filtros limpos', 'info')
}

// Render postos list
function renderPostos(postosToRender) {
  const container = document.getElementById('postos-list')
  if (!container) return

  if (postosToRender.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">🏥</div>
        <h3 class="empty-state-title">Nenhum posto encontrado</h3>
        <p class="empty-state-text">Tente ajustar os filtros de busca</p>
      </div>
    `
    return
  }

  container.innerHTML = postosToRender.map(posto => {
    const distancia = (Math.random() * 9 + 1).toFixed(1)
    const vacinasDisponiveis = posto.vacinas.filter(v => v.status === 'disponivel')

    return `
      <div class="card card-interactive">
        <div class="card-header">
          <h3 class="card-title">${posto.nome}</h3>
          <p class="card-subtitle">
            📍 ${posto.bairro} • ${distancia} km
          </p>
        </div>
        <div class="card-body">
          <p class="text-sm mb-sm">
            <strong>Endereço:</strong> ${posto.endereco}<br>
            <strong>Horário:</strong> ${posto.horarioFuncionamento}
          </p>
          <div class="mb-sm">
            <strong class="text-sm">Vacinas disponíveis:</strong>
            <div class="flex flex-wrap gap-xs mt-xs">
              ${vacinasDisponiveis.slice(0, 3).map(v => {
      const vacina = vacinas.find(vac => vac.id === v.id)
      const badgeClass = v.estoque < 20 ? 'badge-warning' : 'badge-success'
      return `<span class="badge ${badgeClass}">${vacina?.nome || v.id}</span>`
    }).join('')}
              ${vacinasDisponiveis.length > 3 ? `<span class="badge badge-neutral">+${vacinasDisponiveis.length - 3}</span>` : ''}
            </div>
          </div>
        </div>
        <div class="card-footer">
          <button class="btn btn-primary btn-sm" onclick="openAgendamentoModal('${posto.id}')">
            Agendar
          </button>
        </div>
      </div>
    `
  }).join('')
}

// Open agendamento modal
function openAgendamentoModal(postoId) {
  // Check if user is logged in
  const currentUser = getCurrentUser()
  if (!currentUser) {
    showToast('Por favor, faça login para agendar', 'warning')
    setTimeout(() => {
      window.location.href = `login.html?redirect=${encodeURIComponent(window.location.href)}`
    }, 1500)
    return
  }

  const posto = postos.find(p => p.id === postoId)
  if (!posto) return

  // Store selected posto
  window.selectedPosto = posto

  // Populate modal
  document.getElementById('modal-posto-nome').textContent = posto.nome
  document.getElementById('modal-posto-endereco').textContent = posto.endereco

  // Populate vaccine select
  const vacinaSelect = document.getElementById('agendamento-vacina')
  vacinaSelect.innerHTML = posto.vacinas
    .filter(v => v.status === 'disponivel')
    .map(v => {
      const vacina = vacinas.find(vac => vac.id === v.id)
      return `<option value="${v.id}">${vacina?.nome || v.id}</option>`
    }).join('')

  // Populate time slots
  const horarioSelect = document.getElementById('agendamento-horario')
  horarioSelect.innerHTML = posto.slots.map(slot =>
    `<option value="${slot}">${slot}</option>`
  ).join('')

  // Set minimum date to today
  const dataInput = document.getElementById('agendamento-data')
  if (dataInput) {
    dataInput.min = getToday()
    dataInput.value = ''
  }

  // Pre-fill form with user data if logged in
  if (currentUser) {
    document.getElementById('paciente-dados-logado').style.display = 'block'
    document.getElementById('paciente-dados-form').style.display = 'none'
    
    // Display user info
    const userInfoDisplay = document.getElementById('user-info-display')
    if (userInfoDisplay) {
      userInfoDisplay.textContent = `${currentUser.nome} • CPF: ${formatCPF(currentUser.cpf)}`
    }
    
    // Remove required attributes since we're using logged in user data
    document.querySelectorAll('#paciente-dados-form input[required]').forEach(input => {
      input.removeAttribute('required')
    })
    
    // Still populate hidden fields for validation
    document.getElementById('paciente-nome').value = currentUser.nome || ''
    document.getElementById('paciente-cpf').value = formatCPF(currentUser.cpf) || ''
    document.getElementById('paciente-nascimento').value = currentUser.dataNascimento || ''
    document.getElementById('paciente-telefone').value = currentUser.telefone || ''
    document.getElementById('paciente-email').value = currentUser.email || ''
  } else {
    document.getElementById('paciente-dados-logado').style.display = 'none'
    document.getElementById('paciente-dados-form').style.display = 'block'
    
    // Ensure required attributes are set (telefone is optional)
    document.getElementById('paciente-nome').setAttribute('required', 'required')
    document.getElementById('paciente-cpf').setAttribute('required', 'required')
    document.getElementById('paciente-nascimento').setAttribute('required', 'required')
  }

  // Setup CPF and phone formatting
  setupFormFormatting()

  openModal('modal-agendamento')
}

// Setup modals
function setupModals() {
  const formAgendamento = document.getElementById('form-agendamento')
  if (formAgendamento) {
    formAgendamento.addEventListener('submit', handleAgendamento)
  }

  const btnCancelar = document.getElementById('btn-cancelar-agendamento')
  if (btnCancelar) {
    btnCancelar.addEventListener('click', () => {
      closeModal('modal-agendamento')
    })
  }

  const btnFecharConfirmacao = document.getElementById('btn-fechar-confirmacao')
  if (btnFecharConfirmacao) {
    btnFecharConfirmacao.addEventListener('click', () => {
      closeModal('modal-confirmacao')
    })
  }
}

// Setup form field formatting
function setupFormFormatting() {
  const cpfInput = document.getElementById('paciente-cpf')
  const telefoneInput = document.getElementById('paciente-telefone')

  if (cpfInput) {
    cpfInput.addEventListener('input', (e) => {
      const formatted = formatCPF(e.target.value)
      if (formatted !== e.target.value) {
        e.target.value = formatted
      }
    })
  }

  if (telefoneInput) {
    telefoneInput.addEventListener('input', (e) => {
      const formatted = formatPhone(e.target.value)
      if (formatted !== e.target.value) {
        e.target.value = formatted
      }
    })
  }
}

// Handle agendamento submission
function handleAgendamento(e) {
  e.preventDefault()

  // Check if user is logged in
  const currentUser = getCurrentUser()
  if (!currentUser) {
    showToast('Por favor, faça login para agendar', 'warning')
    setTimeout(() => {
      window.location.href = `login.html?redirect=${encodeURIComponent(window.location.href)}`
    }, 1500)
    return
  }

  const formData = {
    id: generateId(),
    postoId: window.selectedPosto.id,
    postoNome: window.selectedPosto.nome,
    vacinaId: document.getElementById('agendamento-vacina').value,
    data: document.getElementById('agendamento-data').value,
    horario: document.getElementById('agendamento-horario').value,
    paciente: {
      nome: currentUser.nome || document.getElementById('paciente-nome').value,
      cpf: currentUser.cpf || document.getElementById('paciente-cpf').value.replace(/\D/g, ''),
      dataNascimento: currentUser.dataNascimento || document.getElementById('paciente-nascimento').value,
      telefone: (currentUser.telefone || document.getElementById('paciente-telefone').value || '').trim(),
      email: currentUser.email || document.getElementById('paciente-email').value
    },
    userId: currentUser.userId,
    criadoEm: new Date().toISOString()
  }

  // Validate CPF
  if (!validateCPF(formData.paciente.cpf)) {
    showToast('CPF inválido', 'danger')
    return
  }

  // Telefone é opcional - não valida, apenas normaliza
  if (!formData.paciente.telefone) {
    formData.paciente.telefone = ''
  } else {
    formData.paciente.telefone = String(formData.paciente.telefone).trim()
    // Se após trim ficar vazio, define como string vazia
    if (formData.paciente.telefone === '') {
      formData.paciente.telefone = ''
    }
  }

  // Validate date (must be today or future)
  const selectedDate = new Date(formData.data)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  if (selectedDate < today) {
    showToast('A data deve ser hoje ou uma data futura', 'danger')
    return
  }

  // Save to localStorage
  let agendamentos = getFromStorage('agendamentos') || []
  agendamentos.push(formData)
  saveToStorage('agendamentos', agendamentos)

  // Show confirmation
  const vacina = vacinas.find(v => v.id === formData.vacinaId)
  document.getElementById('confirmacao-codigo').textContent = formData.id.substring(0, 8).toUpperCase()
  document.getElementById('confirmacao-vacina').textContent = vacina?.nome || formData.vacinaId
  document.getElementById('confirmacao-posto').textContent = formData.postoNome
  document.getElementById('confirmacao-data').textContent = formatDate(formData.data, 'long')
  document.getElementById('confirmacao-horario').textContent = formData.horario

  closeModal('modal-agendamento')
  openModal('modal-confirmacao')

  // Reset form
  e.target.reset()
}
