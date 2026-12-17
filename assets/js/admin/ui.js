/**
 * AX BARBEARIA · PAINEL: base
 * Indicadores, abas, janela (modal), avisos e distribuição dos botões.
 * Cada tela registra suas funções em AXAdmin.render e AXAdmin.actions.
 */
window.AXAdmin = (() => {
  const S = window.AXStore, R = window.AXRules, U = window.AXUtils;
  const { $, money } = U;
  const admin = { render: [], actions: {} };
  let onSave = null, toastTimer;

  admin.toast = text => {
    $('toast').textContent = text;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { $('toast').textContent = ''; }, 3500);
  };

  /** Abre a janela. save() recebe os campos; se lançar erro, a janela continua aberta. */
  admin.modal = (title, html, save) => {
    $('modalTitle').textContent = title;
    $('modalBody').innerHTML = html;
    $('modalError').textContent = '';
    onSave = save;
    $('modal').showModal();
  };
  $('modalClose').addEventListener('click', () => $('modal').close());
  $('modalForm').addEventListener('submit', async e => {
    e.preventDefault();
    try {
      await onSave(Object.fromEntries(new FormData(e.target)));
      $('modal').close();
      admin.toast('Salvo.');
    } catch (error) { $('modalError').textContent = error.message; }
  });

  function cards() {
    const today = R.toDateStr(), all = S.appointments().filter(a => a.status !== 'cancelled');
    const clients = S.clients(), plans = S.catalog().plans;
    const walkins = all.filter(a => !a.covered && R.monthKey(a.date) === R.monthKey(today));
    $('cards').innerHTML = [
      ['Agendamentos hoje', all.filter(a => a.date === today).length],
      ['Assinantes ativos', clients.filter(c => R.subscriptionState(c) === 'active').length],
      ['Receita mensal dos planos', money(R.mrr(clients, plans))],
      ['Avulsos no mês', walkins.length]
    ].map(([label, value]) => `<div class="card"><small>${label}</small><strong>${value}</strong></div>`).join('');
    $('demoNotice').hidden = ![...clients, ...S.appointments()].some(x => x.demo);
  }

  admin.refresh = () => { cards(); admin.render.forEach(fn => fn()); };

  document.querySelector('.tabs').addEventListener('click', e => {
    const tab = e.target.closest('[data-tab]');
    if (!tab) return;
    document.querySelectorAll('[data-tab]').forEach(t => t.setAttribute('aria-selected', t === tab));
    document.querySelectorAll('[data-panel]').forEach(p => { p.hidden = p.dataset.panel !== tab.dataset.tab; });
  });

  // Um só ouvinte para todos os botões com data-act
  document.addEventListener('click', async e => {
    const button = e.target.closest('[data-act]');
    if (!button || $('app').hidden) return;
    try { await admin.actions[button.dataset.act](button.dataset); }
    catch (error) { admin.toast(error.message); }
  });

  /** Gera um arquivo para download. */
  function download(filename, text) {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
    link.download = filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }

  admin.actions['remove-demo'] = async () => { if (confirm('Remover todos os dados de exemplo?')) await S.removeDemo(); };
  admin.actions['export-catalog'] = () => download('catalog.js', `/** Catálogo publicado · exportado pelo painel */\nwindow.AX_CATALOG = ${JSON.stringify(S.catalog(), null, 2)};\n`);
  admin.actions.backup = () => download(`backup-ax-${R.toDateStr()}.json`, JSON.stringify({ clients: S.clients(), appointments: S.appointments(), blocked: S.blocked() }, null, 2));

  return admin;
})();
