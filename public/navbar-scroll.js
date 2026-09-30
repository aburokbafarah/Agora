const updateNavbar = () => {
  document.body.classList.toggle('navbar-scrolled', window.scrollY > 20)
}

window.addEventListener('scroll', updateNavbar, { passive: true })
updateNavbar()