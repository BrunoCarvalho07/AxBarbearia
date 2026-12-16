/** Desenha cardápio, combos, planos, marquee e rodapé a partir do estado central. */
window.AXRender = (() => {
  const U = window.AXUtils, Store = window.AXStore, Tools = window.AXTools;
  const $ = id => document.getElementById(id);
  let activeService = null;

  function showTool(id, data = Store.catalog()) {
    const service = data.services.find(s => s.id === id);
    if (!service) return;
    const changed = activeService !== id;
    activeService = id;
    document.querySelectorAll('.menu-row').forEach(r => r.classList.toggle('active', r.dataset.id === id));
    const stage = $('toolStage'), tool = Tools[service.tool] || Tools.scissors;
    if (!changed && stage.childElementCount) return;
    stage.innerHTML = `<div class="tool-frame">${tool.svg}</div><p>${tool.label}</p><strong>${U.esc(service.name)}</strong>`;
  }

  function services(data) {
    const list = data.services.filter(s => s.active);
    $('serviceMenu').innerHTML = list.map(s => `
      <li class="menu-row" data-id="${U.esc(s.id)}">
        <button type="button" class="menu-main">
          <span class="menu-name">${U.esc(s.name)}</span>
          <span class="menu-desc">${U.esc(s.desc)}</span>
          <span class="menu-time">${s.duration} min</span>
        </button>
        <span class="menu-price">${U.money(s.price)}</span>
        <button type="button" class="pill pill-ghost pill-sm" data-book="service:${U.esc(s.id)}">Agendar</button>
      </li>`).join('');
    const current = list.some(s => s.id === activeService) ? activeService : list[0]?.id;
    activeService = null;
    $('toolStage').innerHTML = '';
    if (current) showTool(current, data);
  }

  function combos(data) {
    const list = data.combos.filter(c => c.active);
    $('combos').hidden = !list.length;
    $('comboGrid').innerHTML = list.map(c => {
      const full = Store.originalPrice(c, data);
      return `<article class="card">
        <h3>${U.esc(c.name)}</h3><p class="card-desc">${U.esc(c.desc)}</p>
        <div class="card-price">${full > c.price ? `<s>${U.money(full)}</s>` : ''}<b>${U.money(c.price)}</b></div>
        ${full > c.price ? `<span class="tag">Economize ${U.money(full - c.price)}</span>` : ''}
        <button type="button" class="pill pill-ghost" data-book="combo:${U.esc(c.id)}">Agendar este combo</button>
      </article>`;
    }).join('');
  }

  function plans(data) {
    const list = data.plans.filter(p => p.active);
    $('planos').hidden = !list.length;
    $('planGrid').innerHTML = list.map(p => `
      <article class="card ${p.featured ? 'featured' : ''}">
        ${p.featured ? '<span class="badge">Mais assinado</span>' : ''}
        <h3>${U.esc(p.name)}</h3><p class="card-desc">${U.esc(p.desc)}</p>
        <div class="card-price"><b>${U.money(p.price)}</b><small>/mês</small></div>
        <ul class="benefits">${p.benefits.map(b => `<li>${U.esc(b)}</li>`).join('')}</ul>
        <button type="button" class="pill ${p.featured ? 'pill-solid' : 'pill-ghost'}" data-book="plan:${U.esc(p.id)}">Assinar e agendar</button>
      </article>`).join('');
  }

  function extras(data) {
    const names = [...data.services, ...data.combos].filter(x => x.active).map(x => x.name).concat('Ao lado do Metrô Guilhermina');
    const half = `<div class="marquee-content">${names.map(n => `<span>${U.esc(n)}</span>`).join('')}</div>`;
    $('marquee').innerHTML = half + half;
    $('footerServices').innerHTML = data.services.filter(s => s.active).map(s => `<li><a href="#servicos">${U.esc(s.name)}</a></li>`).join('');
  }

  function all() {
    const data = Store.catalog();
    services(data); combos(data); plans(data); extras(data);
  }

  function init() {
    const menu = $('serviceMenu');
    ['mouseover', 'focusin', 'click'].forEach(type => menu.addEventListener(type, e => {
      const row = e.target.closest('.menu-row');
      if (row) showTool(row.dataset.id);
    }));
    all();
  }
  return { init, all };
})();
