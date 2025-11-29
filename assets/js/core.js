/* ===================================
   VacinaFácil - Core JavaScript
   Utility Functions & Helpers
   =================================== */

// ========== JSON Loading ==========
async function loadJSON(path) {
  try {
    const response = await fetch(path)
    if (!response.ok) {
      throw new Error(`Failed to load ${path}: ${response.statusText}`)
    }
    return await response.json()
  } catch (error) {
    console.error('Error loading JSON:', error)
    return null
  }
}

// ========== LocalStorage Helpers ==========
function saveToStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch (error) {
    console.error('Error saving to localStorage:', error)
    return false
  }
}

function getFromStorage(key) {
  try {
    const item = localStorage.getItem(key)
    return item ? JSON.parse(item) : null
  } catch (error) {
    console.error('Error reading from localStorage:', error)
    return null
  }
}

function removeFromStorage(key) {
  try {
    localStorage.removeItem(key)
    return true
  } catch (error) {
    console.error('Error removing from localStorage:', error)
    return false
  }
}

// ========== Authentication System ==========
function registerUser(userData) {
  const { email, cpf, nome, dataNascimento, telefone, senha } = userData

  if (!email || !cpf || !nome || !dataNascimento || !senha) {
    return { success: false, message: 'Preencha todos os campos obrigatórios' }
  }

  if (!validateCPF(cpf)) {
    return { success: false, message: 'CPF inválido' }
  }

  if (!validateEmail(email)) {
    return { success: false, message: 'E-mail inválido' }
  }

  const users = getFromStorage('users') || []
  const cpfClean = cpf.replace(/\D/g, '')

  if (users.some(u => u.cpf === cpfClean)) {
    return { success: false, message: 'CPF já cadastrado' }
  }

  if (users.some(u => u.email === email.toLowerCase())) {
    return { success: false, message: 'E-mail já cadastrado' }
  }

  const newUser = {
    id: generateId(),
    email: email.toLowerCase(),
    cpf: cpfClean,
    nome,
    dataNascimento,
    telefone: telefone || '',
    senha: senha,
    criadoEm: new Date().toISOString()
  }

  users.push(newUser)
  saveToStorage('users', users)

  return { success: true, user: { ...newUser, senha: undefined } }
}

function loginUser(emailOrCpf, senha) {
  if (!emailOrCpf || !senha) {
    return { success: false, message: 'Preencha todos os campos' }
  }

  const users = getFromStorage('users') || []
  const cpfClean = emailOrCpf.replace(/\D/g, '')

  const user = users.find(u =>
    (u.email === emailOrCpf.toLowerCase() || u.cpf === cpfClean) &&
    u.senha === senha
  )

  if (!user) {
    return { success: false, message: 'E-mail/CPF ou senha incorretos' }
  }

  const sessionData = {
    userId: user.id,
    email: user.email,
    cpf: user.cpf,
    nome: user.nome,
    dataNascimento: user.dataNascimento,
    telefone: user.telefone,
    loginTime: new Date().toISOString()
  }

  saveToStorage('currentSession', sessionData)
  return { success: true, user: sessionData }
}

function logoutUser() {
  removeFromStorage('currentSession')
  return true
}

function getCurrentUser() {
  return getFromStorage('currentSession')
}

function isAuthenticated() {
  return getCurrentUser() !== null
}

function requireAuth() {
  if (!isAuthenticated()) {
    window.location.href = 'login.html'
    return false
  }
  return true
}

// ========== ID Generation ==========
function generateId() {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
}

// ========== Date Helpers ==========
function parseDate(dateString) {
  return new Date(dateString)
}

function addDays(date, days) {
  const result = new Date(date)
  result.setDate(result.getDate() + days)
  return result
}

function isOverdue(targetDate) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const target = new Date(targetDate)
  target.setHours(0, 0, 0, 0)
  return target < today
}

function daysBetween(date1, date2) {
  const oneDay = 24 * 60 * 60 * 1000
  const firstDate = new Date(date1)
  const secondDate = new Date(date2)
  return Math.round(Math.abs((firstDate - secondDate) / oneDay))
}

function formatDate(date, format = 'short') {
  const d = new Date(date)

  if (format === 'short') {
    return d.toLocaleDateString('pt-BR')
  }

  if (format === 'long') {
    return d.toLocaleDateString('pt-BR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    })
  }

  if (format === 'iso') {
    return d.toISOString().split('T')[0]
  }

  return d.toLocaleDateString('pt-BR')
}

function getToday() {
  return formatDate(new Date(), 'iso')
}

// ========== Query String Helpers ==========
function getQueryParam(name) {
  const urlParams = new URLSearchParams(window.location.search)
  return urlParams.get(name)
}

function setQueryParam(name, value) {
  const url = new URL(window.location)
  url.searchParams.set(name, value)
  window.history.pushState({}, '', url)
}

// ========== CPF Validation ==========
function validateCPF(cpf) {
  // Remove non-numeric characters
  cpf = cpf.replace(/\D/g, '')

  // Check if has 11 digits
  if (cpf.length !== 11) return false

  // Check if all digits are the same
  if (/^(\d)\1{10}$/.test(cpf)) return false

  // Validate check digits
  let sum = 0
  let remainder

  for (let i = 1;i <= 9;i++) {
    sum += parseInt(cpf.substring(i - 1, i)) * (11 - i)
  }

  remainder = (sum * 10) % 11
  if (remainder === 10 || remainder === 11) remainder = 0
  if (remainder !== parseInt(cpf.substring(9, 10))) return false

  sum = 0
  for (let i = 1;i <= 10;i++) {
    sum += parseInt(cpf.substring(i - 1, i)) * (12 - i)
  }

  remainder = (sum * 10) % 11
  if (remainder === 10 || remainder === 11) remainder = 0
  if (remainder !== parseInt(cpf.substring(10, 11))) return false

  return true
}

function formatCPF(cpf) {
  cpf = cpf.replace(/\D/g, '')
  return cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4')
}

// ========== Form Validation ==========
function validateEmail(email) {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return re.test(email)
}

function validatePhone(phone) {
  const cleaned = phone.replace(/\D/g, '')
  return cleaned.length >= 10 && cleaned.length <= 11
}

function formatPhone(phone) {
  const cleaned = phone.replace(/\D/g, '')
  if (cleaned.length === 11) {
    return cleaned.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3')
  } else if (cleaned.length === 10) {
    return cleaned.replace(/(\d{2})(\d{4})(\d{4})/, '($1) $2-$3')
  }
  return phone
}

// ========== Modal Helpers ==========
function openModal(modalId) {
  const modal = document.getElementById(modalId)
  if (modal) {
    modal.classList.add('active')
    document.body.style.overflow = 'hidden'
  }
}

function closeModal(modalId) {
  const modal = document.getElementById(modalId)
  if (modal) {
    modal.classList.remove('active')
    document.body.style.overflow = ''
  }
}

// Close modal when clicking overlay
document.addEventListener('click', (e) => {
  if (e.target.classList.contains('modal-overlay')) {
    closeModal(e.target.id)
  }
})

// Close modal with Escape key
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    const activeModal = document.querySelector('.modal-overlay.active')
    if (activeModal) {
      closeModal(activeModal.id)
    }
  }
})

// ========== Toast Notifications ==========
function showToast(message, type = 'info', duration = 3000) {
  // Remove existing toast
  const existingToast = document.querySelector('.toast')
  if (existingToast) {
    existingToast.remove()
  }

  // Create toast element
  const toast = document.createElement('div')
  toast.className = `alert alert-${type}`
  toast.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    z-index: 10000;
    min-width: 300px;
    animation: slideIn 0.3s ease;
  `
  toast.classList.add('toast')
  toast.textContent = message

  document.body.appendChild(toast)

  // Auto remove
  setTimeout(() => {
    toast.style.animation = 'slideOut 0.3s ease'
    setTimeout(() => toast.remove(), 300)
  }, duration)
}

// Add animations for toast
const style = document.createElement('style')
style.textContent = `
  @keyframes slideIn {
    from {
      transform: translateX(400px);
      opacity: 0;
    }
    to {
      transform: translateX(0);
      opacity: 1;
    }
  }
  
  @keyframes slideOut {
    from {
      transform: translateX(0);
      opacity: 1;
    }
    to {
      transform: translateX(400px);
      opacity: 0;
    }
  }
`
document.head.appendChild(style)

// ========== Smooth Scroll ==========
function smoothScroll(targetId) {
  const element = document.getElementById(targetId)
  if (element) {
    element.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
}

// ========== Age Calculation ==========
function calculateAge(birthDate) {
  const today = new Date()
  const birth = new Date(birthDate)
  let age = today.getFullYear() - birth.getFullYear()
  const monthDiff = today.getMonth() - birth.getMonth()

  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--
  }

  return age
}

// ========== Array Helpers ==========
function shuffleArray(array) {
  const shuffled = [...array]
  for (let i = shuffled.length - 1;i > 0;i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
  }
  return shuffled
}

function groupBy(array, key) {
  return array.reduce((result, item) => {
    const group = item[key]
    if (!result[group]) {
      result[group] = []
    }
    result[group].push(item)
    return result
  }, {})
}

// ========== Number Formatting ==========
function formatNumber(num) {
  return new Intl.NumberFormat('pt-BR').format(num)
}

function formatPercentage(num, decimals = 1) {
  return `${num.toFixed(decimals)}%`
}

// ========== Debounce ==========
function debounce(func, wait) {
  let timeout
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout)
      func(...args)
    }
    clearTimeout(timeout)
    timeout = setTimeout(later, wait)
  }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    loadJSON,
    saveToStorage,
    getFromStorage,
    removeFromStorage,
    generateId,
    parseDate,
    addDays,
    isOverdue,
    daysBetween,
    formatDate,
    getToday,
    getQueryParam,
    setQueryParam,
    validateCPF,
    formatCPF,
    validateEmail,
    validatePhone,
    formatPhone,
    openModal,
    closeModal,
    showToast,
    smoothScroll,
    calculateAge,
    shuffleArray,
    groupBy,
    formatNumber,
    formatPercentage,
    debounce
  }
}
