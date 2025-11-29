/* ===================================
   VacinaFácil - Header JavaScript
   User Authentication Display
   =================================== */

function updateHeader() {
  const user = getCurrentUser()
  const headerNavs = document.querySelectorAll('header nav')
  
  headerNavs.forEach(nav => {
    // Remove existing auth elements
    const existingAuth = nav.querySelector('.auth-section')
    if (existingAuth) {
      existingAuth.remove()
    }

    // Create auth section
    const authSection = document.createElement('div')
    authSection.className = 'auth-section'
    authSection.style.cssText = 'display: flex; align-items: center; gap: 12px;'

    if (user) {
      // User is logged in
      const userInfo = document.createElement('div')
      userInfo.style.cssText = 'display: flex; align-items: center; gap: 8px;'
      userInfo.innerHTML = `
        <span style="font-size: 14px; color: var(--text-secondary);">
          Olá, <strong>${user.nome.split(' ')[0]}</strong>
        </span>
      `
      
      const logoutBtn = document.createElement('button')
      logoutBtn.className = 'btn btn-secondary btn-sm'
      logoutBtn.textContent = 'Sair'
      logoutBtn.addEventListener('click', () => {
        logoutUser()
        showToast('Logout realizado com sucesso', 'success')
        setTimeout(() => {
          window.location.reload()
        }, 500)
      })

      authSection.appendChild(userInfo)
      authSection.appendChild(logoutBtn)
    } else {
      // User is not logged in
      const loginBtn = document.createElement('a')
      loginBtn.href = 'login.html'
      loginBtn.className = 'btn btn-primary btn-sm'
      loginBtn.textContent = 'Entrar'
      
      authSection.appendChild(loginBtn)
    }

    nav.appendChild(authSection)
  })
}

// Initialize header on page load
document.addEventListener('DOMContentLoaded', () => {
  updateHeader()
})

