/**
 * AX BARBEARIA · AJUDANTES DE TELA
 */
window.AXUtils = {
  $: id => document.getElementById(id),

  /** Escapa texto digitado por pessoas antes de colocar no HTML (evita injeção de código). */
  esc: v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),

  money: v => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: Number(v) % 1 ? 2 : 0 }),
  dateBR: s => String(s || '').split('-').reverse().join('/'),
  monthName: date => new Date(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }),
  uid: prefix => `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`,

  /** Nome exibido: combos mostram também o que incluem. */
  serviceName: s => s.group === 'combo' ? `${s.name} · ${s.desc}` : s.name,

  /** (11) 98888-7777 */
  phoneBR: v => String(v || '').replace(/^(\d{2})(\d{4,5})(\d{4})$/, '($1) $2-$3'),

  waLink: (phone, text = '') => `https://wa.me/${phone}${text ? `?text=${encodeURIComponent(text)}` : ''}`
};
