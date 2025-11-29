/* ===================================
   VacinaFácil - Authentication JavaScript
   Login & Register Logic
   =================================== */

document.addEventListener('DOMContentLoaded', () => {
  initAuthPage()
})

function initAuthPage() {
  setupTabs()
  setupLoginForm()
  setupRegisterForm()
  setupFormFormatting()
  
  // Check if user is already logged in
  if (isAuthenticated()) {
    const user = getCurrentUser()
    showToast(`Bem-vindo de volta, ${user.nome}!`, 'success')
    setTimeout(() => {
      window.location.href = 'index.html'
    }, 1500)
  }
}

// Setup tab switching
function setupTabs() {
  const btnSwitchToRegister = document.getElementById('btn-switch-to-register')
  const btnSwitchToLogin = document.getElementById('btn-switch-to-login')
  const loginTab = document.getElementById('login-tab')
  const registerTab = document.getElementById('register-tab')

  if (btnSwitchToRegister) {
    btnSwitchToRegister.addEventListener('click', () => {
      loginTab.style.display = 'none'
      registerTab.style.display = 'block'
      window.scrollTo({ top: 0, behavior: 'smooth' })
    })
  }

  if (btnSwitchToLogin) {
    btnSwitchToLogin.addEventListener('click', () => {
      registerTab.style.display = 'none'
      loginTab.style.display = 'block'
      window.scrollTo({ top: 0, behavior: 'smooth' })
    })
  }
}

// Setup login form
function setupLoginForm() {
  const form = document.getElementById('form-login')
  if (!form) return

  form.addEventListener('submit', async (e) => {
    e.preventDefault()

    const emailOrCpf = document.getElementById('login-email').value.trim()
    const senha = document.getElementById('login-senha').value

    const result = loginUser(emailOrCpf, senha)

    if (result.success) {
      showToast(`Bem-vindo, ${result.user.nome}!`, 'success')
      
      // Redirect to previous page or home
      const redirectTo = getQueryParam('redirect') || 'index.html'
      setTimeout(() => {
        window.location.href = redirectTo
      }, 1000)
    } else {
      showToast(result.message, 'danger')
    }
  })
}

// Setup register form
function setupRegisterForm() {
  const form = document.getElementById('form-register')
  if (!form) return

  form.addEventListener('submit', async (e) => {
    e.preventDefault()

    const nome = document.getElementById('register-nome').value.trim()
    const cpf = document.getElementById('register-cpf').value
    const dataNascimento = document.getElementById('register-nascimento').value
    const email = document.getElementById('register-email').value.trim()
    const telefone = document.getElementById('register-telefone').value
    const senha = document.getElementById('register-senha').value
    const confirmarSenha = document.getElementById('register-confirmar-senha').value

    // Validate passwords match
    if (senha !== confirmarSenha) {
      showToast('As senhas não coincidem', 'danger')
      return
    }

    // Validate password length
    if (senha.length < 6) {
      showToast('A senha deve ter no mínimo 6 caracteres', 'danger')
      return
    }

    const userData = {
      nome,
      cpf,
      dataNascimento,
      email,
      telefone,
      senha
    }

    const result = registerUser(userData)

    if (result.success) {
      showToast('Conta criada com sucesso! Fazendo login...', 'success')
      
      // Auto login after registration
      setTimeout(() => {
        const loginResult = loginUser(email, senha)
        if (loginResult.success) {
          window.location.href = 'index.html'
        }
      }, 1500)
    } else {
      showToast(result.message, 'danger')
    }
  })
}

// Setup form field formatting
function setupFormFormatting() {
  // CPF formatting
  const cpfInputs = [
    document.getElementById('register-cpf'),
    document.getElementById('login-email')
  ]

  cpfInputs.forEach(input => {
    if (input) {
      input.addEventListener('input', (e) => {
        const value = e.target.value
        // Only format if it looks like a CPF (numbers)
        if (/^\d/.test(value) || value.includes('.')) {
          const formatted = formatCPF(value)
          if (formatted !== value) {
            e.target.value = formatted
          }
        }
      })
    }
  })

  // Phone formatting
  const telefoneInput = document.getElementById('register-telefone')
  if (telefoneInput) {
    telefoneInput.addEventListener('input', (e) => {
      const formatted = formatPhone(e.target.value)
      if (formatted !== e.target.value) {
        e.target.value = formatted
      }
    })
  }
}

