/* ===================================
   VacinaFácil - Home Page JavaScript
   Interactions for index.html
   =================================== */

document.addEventListener('DOMContentLoaded', () => {
  initHomePage()
})

function initHomePage() {
  setupCTAButtons()
  setupSmoothScroll()
  setupAnimations()
}

// Setup CTA buttons
function setupCTAButtons() {
  const btnBuscar = document.getElementById('btn-buscar-vacinas')
  const btnCarteira = document.getElementById('btn-acessar-carteira')

  if (btnBuscar) {
    btnBuscar.addEventListener('click', () => {
      window.location.href = 'buscar-vacinas.html'
    })
  }

  if (btnCarteira) {
    btnCarteira.addEventListener('click', () => {
      window.location.href = 'carteira.html'
    })
  }
}

// Setup smooth scroll for internal links
function setupSmoothScroll() {
  const links = document.querySelectorAll('a[href^="#"]')

  links.forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault()
      const targetId = link.getAttribute('href').substring(1)
      smoothScroll(targetId)
    })
  })
}

// Setup scroll animations (optional enhancement)
function setupAnimations() {
  const observerOptions = {
    threshold: 0.1,
    rootMargin: '0px 0px -100px 0px'
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.style.opacity = '1'
        entry.target.style.transform = 'translateY(0)'
      }
    })
  }, observerOptions)

  // Observe cards and sections
  const animatedElements = document.querySelectorAll('.card, .stat-card')
  animatedElements.forEach(el => {
    el.style.opacity = '0'
    el.style.transform = 'translateY(20px)'
    el.style.transition = 'opacity 0.6s ease, transform 0.6s ease'
    observer.observe(el)
  })
}
