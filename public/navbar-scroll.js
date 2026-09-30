const updateNavbar = () => {
  document.body.classList.toggle('navbar-scrolled', window.scrollY > 20)
}

window.addEventListener('scroll', updateNavbar, { passive: true })
updateNavbar()

document.addEventListener('toggle', (event) => {
  const menu = event.target
  if (!(menu instanceof HTMLDetailsElement) || !menu.matches('.mobile-menu')) return

  if (menu.open) {
    menu.dataset.previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
  } else {
    document.body.style.overflow = menu.dataset.previousOverflow || ''
  }
}, true)

document.addEventListener('click', (event) => {
  if (!(event.target instanceof Element) || !event.target.closest('.navbar-backdrop')) return
  document.querySelector('.mobile-menu[open]')?.removeAttribute('open')
})

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') document.querySelector('.mobile-menu[open]')?.removeAttribute('open')
})