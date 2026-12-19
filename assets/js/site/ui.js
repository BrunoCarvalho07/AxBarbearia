/**
 * AX BARBEARIA · INTERFACE DO SITE
 * Menu lateral, tema, cabeçalho, progresso de rolagem e animações de entrada.
 */
(() => {
  const { $ } = window.AXUtils;
  const root = document.documentElement, burger = $('burger'), drawer = $('drawer'), header = $('header');

  /* ---------- Menu lateral ---------- */
  function setMenu(open) {
    root.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
    drawer.inert = !open; // menu fechado não recebe foco pelo teclado
  }
  burger.addEventListener('click', () => setMenu(!root.classList.contains('menu-open')));
  $('drawerBackdrop').addEventListener('click', () => setMenu(false)); // clique fora
  drawer.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && root.classList.contains('menu-open')) { setMenu(false); burger.focus(); } });
  matchMedia('(min-width: 1121px)').addEventListener('change', () => setMenu(false));

  /* ---------- Tema claro/escuro ---------- */
  $('themeToggle').addEventListener('click', () => {
    const light = root.dataset.theme !== 'light';
    root.dataset.theme = light ? 'light' : '';
    try { localStorage.setItem('ax_theme', light ? 'light' : 'dark'); } catch { /* preferência opcional */ }
  });

  /* ---------- Rolagem: um único cálculo por quadro ---------- */
  let waiting = false;
  function onScroll() {
    waiting = false;
    const max = root.scrollHeight - innerHeight;
    header.classList.toggle('scrolled', scrollY > 20);
    $('scrollProgress').style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
  }
  addEventListener('scroll', () => { if (!waiting) { waiting = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  /* ---------- Animações ao entrar na tela ---------- */
  const observer = new IntersectionObserver(entries => entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add('in');
    observer.unobserve(entry.target);
  }), { threshold: .08 });
  document.querySelectorAll('[data-razor], [data-stagger]').forEach(el => {
    // Elementos com clip-path fechado não contam como visíveis: observa o pai
    if (el.hasAttribute('data-razor')) {
      const proxy = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { el.classList.add('in'); proxy.disconnect(); } });
      proxy.observe(el.parentElement);
    } else observer.observe(el);
  });

  /* ---------- Galeria: foto que não carrega é removida ---------- */
  document.querySelectorAll('.gallery img').forEach(img => {
    const drop = () => img.closest('figure')?.remove();
    img.addEventListener('error', drop);
    if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) setTimeout(() => { if (img.naturalWidth === 0 && img.complete) drop(); }, 0);
  });

  /* ---------- Pré-carregamento ---------- */
  setTimeout(() => $('preloader').classList.add('done'), 450);

  /* ---------- Links de WhatsApp com mensagem pronta ---------- */
  document.querySelectorAll('[data-wa]').forEach(a => { a.href = window.AXUtils.waLink(window.AX_CONFIG.whatsapp, a.dataset.wa); });

  /* ---------- Avaliações: setas rolam o carrossel para o lado ---------- */
  const revTrack = document.getElementById('revTrack');
  if (revTrack) {
    const step = () => Math.max(240, revTrack.clientWidth * 0.8);
    document.querySelector('.rev-prev')?.addEventListener('click', () => revTrack.scrollBy({ left: -step(), behavior: 'smooth' }));
    document.querySelector('.rev-next')?.addEventListener('click', () => revTrack.scrollBy({ left: step(), behavior: 'smooth' }));
  }
})();
