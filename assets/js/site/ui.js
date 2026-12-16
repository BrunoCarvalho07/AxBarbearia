/** Cabeçalho, menu mobile, tema, revelação ao rolar e inicialização do site. */
document.addEventListener('DOMContentLoaded', () => {
  const $ = id => document.getElementById(id);
  window.AXRender.init();
  window.AXBooking.init();
  window.AXStore.onChange(() => { window.AXRender.all(); window.AXBooking.refresh(); });
  window.AXChair?.init($('chairCanvas'), $('inicio'));

  // Tema claro/escuro (mesma chave de antes)
  const readTheme = () => { try { return localStorage.getItem('ax_theme'); } catch { return null; } };
  const applyTheme = light => { document.body.classList.toggle('light-theme', light); $('themeToggle').textContent = light ? '☀' : '☾'; };
  applyTheme(readTheme() === 'light');
  $('themeToggle').addEventListener('click', () => {
    const light = !document.body.classList.contains('light-theme');
    applyTheme(light);
    try { localStorage.setItem('ax_theme', light ? 'light' : 'dark'); } catch { /* sem armazenamento */ }
  });

  const onScroll = () => {
    $('mainHeader').classList.toggle('scrolled', scrollY > 40);
    document.body.classList.toggle('past-hero', scrollY > innerHeight * 0.6);
    const max = document.documentElement.scrollHeight - innerHeight;
    $('scrollProgress').style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const nav = $('mobileNav'), toggle = $('menuToggle');
  const setMenu = open => {
    nav.classList.toggle('open', open);
    nav.inert = !open;
    toggle.setAttribute('aria-expanded', open);
    document.body.style.overflow = open ? 'hidden' : '';
  };
  setMenu(false);
  toggle.addEventListener('click', () => setMenu(true));
  nav.addEventListener('click', e => { if (e.target.closest('a, #mobileNavClose')) setMenu(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

  const reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => entries.forEach(en => {
      if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
    }), { threshold: 0.08 });
    reveals.forEach(el => io.observe(el));
  } else reveals.forEach(el => el.classList.add('in'));
});
