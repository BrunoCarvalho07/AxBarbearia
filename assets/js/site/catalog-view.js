/**
 * AX BARBEARIA · CATÁLOGO NA TELA
 * Desenha letreiro, lista de preços, planos e os seletores a partir do catálogo.
 * Roda de novo sempre que o dono altera um valor no painel.
 */
(() => {
  const S = window.AXStore, { $, esc, money } = window.AXUtils;
  let lastSignature = '';

  /** Atualiza as opções sem perder o que o visitante já escolheu. */
  function fillSelect(select, items, label, fallback) {
    const current = select.value || fallback;
    select.innerHTML = items.map(i => `<option value="${esc(i.id)}">${esc(label(i))}</option>`).join('');
    if (items.some(i => i.id === current)) select.value = current;
  }

  function render() {
    const catalog = S.catalog(), signature = JSON.stringify(catalog);
    if (signature === lastSignature) return;
    lastSignature = signature;
    const services = catalog.services.filter(s => s.active), plans = catalog.plans.filter(p => p.active);

    const strip = ['Corte', 'Barba', 'Sobrancelha', 'Combos', 'Químicas', 'Clube AX', 'Ao lado do metrô Guilhermina'].map(n => `<span>${esc(n)}</span>`).join('');
    $('marquee').innerHTML = strip + strip; // duas cópias para o laço não ter emenda

    const row = (s, i) => `
      <button type="button" class="price-item" style="--i:${i}" data-service="${esc(s.id)}">
        <span><strong>${esc(s.name)}</strong><small>${esc(s.desc)}</small></span>
        <span class="value">${money(s.price)}</span>
        <i class="fa-solid fa-arrow-right" aria-hidden="true"></i>
      </button>`;
    const group = (title, items) => items.length ? `<div><h3 class="group-title">${title}</h3>${items.map(row).join('')}</div>` : '';
    $('priceList').innerHTML = group('Avulsos', services.filter(s => s.group !== 'combo')) + group('Combos', services.filter(s => s.group === 'combo'));

    $('chemicals').innerHTML = (catalog.chemicals || []).map(c => `<li>${esc(c)}</li>`).join('');

    $('plans').innerHTML = plans.map((p, i) => `
      <article class="plan${p.featured ? ' featured' : ''}" style="--i:${i}">
        ${p.featured ? '<span class="badge badge-gold tag">Mais completo</span>' : ''}
        <h3>${esc(p.name)}</h3>
        <p>${esc(p.desc)}</p>
        <div class="price">${money(p.price)} <small>/ 30 dias</small></div>
        <ul>${p.benefits.map(b => `<li>${esc(b)}</li>`).join('')}</ul>
        <button type="button" class="btn btn-pole${p.featured ? ' btn-gold' : ''}" data-plan="${esc(p.id)}">Assinar plano</button>
      </article>`).join('');

    fillSelect($('bookService'), services, s => `${window.AXUtils.serviceName(s)} · ${money(s.price)}`, 'combo2');
    fillSelect($('subPlan'), plans, p => `${p.name} · ${money(p.price)} por 30 dias`);
    document.dispatchEvent(new CustomEvent('ax:catalog'));
  }

  render();
  S.onChange(render);
})();
