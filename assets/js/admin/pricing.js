/**
 * AX BARBEARIA · PAINEL: edição de preços e planos
 */
(() => {
  const A = window.AXAdmin, S = window.AXStore, U = window.AXUtils;
  const { $, esc } = U;
  const form = $('priceForm');
  let dirty = false; // evita apagar o que está sendo digitado

  const field = (label, name, value, attrs = '') => `<label>${label}<input name="${name}" value="${esc(value)}" ${attrs}></label>`;
  const check = (label, name, on) => `<label class="check"><input type="checkbox" name="${name}" ${on ? 'checked' : ''}> ${label}</label>`;
  const money = name => `min="0" step="0.01" type="number" inputmode="decimal" required data-money="${name}"`;

  function render() {
    if (dirty) return;
    const catalog = S.catalog();
    $('editServices').innerHTML = catalog.services.map(s => `<fieldset data-id="${esc(s.id)}"><legend>${esc(s.name)}</legend>
      ${field('Nome', 'name', s.name)}${field('Descrição', 'desc', s.desc)}${field('Preço (R$)', 'price', s.price, money('price'))}
      ${check('Ativo no site', 'active', s.active)}</fieldset>`).join('');
    $('editPlans').innerHTML = catalog.plans.map(p => `<fieldset data-id="${esc(p.id)}"><legend>${esc(p.name)}</legend>
      ${field('Nome', 'name', p.name)}${field('Descrição', 'desc', p.desc)}${field('Preço por 30 dias (R$)', 'price', p.price, money('price'))}
      ${field('Usos em 30 dias (0 = sem limite)', 'limit', p.limit, 'type="number" min="0" step="1" required')}
      <label>Benefícios (um por linha)<textarea name="benefits" rows="4">${esc(p.benefits.join('\n'))}</textarea></label>
      ${check('Ativo no site', 'active', p.active)}${check('Destaque', 'featured', p.featured)}</fieldset>`).join('');
  }

  /** Lê um cartão de edição e valida antes de aceitar. */
  function read(fieldset, item) {
    const get = name => fieldset.querySelector(`[name="${name}"]`);
    const next = { ...item, name: get('name').value.trim(), desc: get('desc').value.trim(), price: Number(get('price').value), active: get('active').checked };
    if (!next.name) throw new Error('Todo item precisa de um nome.');
    if (get('price').value === '' || !(next.price >= 0)) throw new Error(`Preço inválido em "${next.name}".`);
    if (next.active && next.price <= 0) throw new Error(`Defina um preço antes de ativar "${next.name}".`);
    if (get('limit')) {
      next.limit = Number(get('limit').value);
      if (!Number.isInteger(next.limit) || next.limit < 0) throw new Error(`Limite de usos inválido em "${next.name}".`);
      next.benefits = get('benefits').value.split('\n').map(x => x.trim()).filter(Boolean);
      next.featured = get('featured').checked;
    }
    return next;
  }

  form.addEventListener('input', () => { dirty = true; });
  form.addEventListener('submit', async e => {
    e.preventDefault();
    try {
      const catalog = S.catalog();
      const update = (container, list) => list.map(item => read($(container).querySelector(`[data-id="${item.id}"]`), item));
      const next = { ...catalog, services: update('editServices', catalog.services), plans: update('editPlans', catalog.plans) };
      dirty = false;
      await S.saveCatalog(next);
      A.toast('Preços atualizados. O site já mostra os novos valores neste navegador.');
    } catch (error) { A.toast(error.message); }
  });

  A.render.push(render);
})();
