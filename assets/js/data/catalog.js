/**
 * AX BARBEARIA · CATÁLOGO PUBLICADO (preços que todo visitante vê)
 *
 * O painel altera os valores no navegador do dono. Para publicar a todos:
 * Painel > Ajustes > "Exportar catálogo" e substitua este arquivo.
 *
 * services:  avulsos e combos. "includes" lista o que o serviço entrega
 *            (usado para saber se um plano cobre o atendimento).
 * plans:     assinaturas válidas por 30 dias. "covers" lista o que sai por
 *            R$ 0,00 e "limit" é a quantidade de usos no período (0 = sem limite).
 * chemicals: químicas com valor sob consulta (não entram no agendamento).
 *
 * Valores conforme as tabelas oficiais da barbearia.
 */
window.AX_CATALOG = {
  updatedAt: 2,
  services: [
    { id: 'corte', group: 'single', name: 'Corte', desc: 'Tesoura e máquina, acabamento na navalha.', price: 45, includes: ['corte'], active: true },
    { id: 'barba', group: 'single', name: 'Barba', desc: 'Toalha quente, navalha e finalização.', price: 45, includes: ['barba'], active: true },
    { id: 'sobrancelha', group: 'single', name: 'Sobrancelha', desc: 'Limpa e alinha sem mudar o desenho.', price: 20, includes: ['sobrancelha'], active: true },
    { id: 'combo1', group: 'combo', name: 'Combo 1', desc: 'Corte, barba e sobrancelha', price: 90, includes: ['corte', 'barba', 'sobrancelha'], active: true },
    { id: 'combo2', group: 'combo', name: 'Combo 2', desc: 'Corte e barba', price: 75, includes: ['corte', 'barba'], active: true },
    { id: 'combo3', group: 'combo', name: 'Combo 3', desc: 'Corte e barba (1 pente, sem navalha)', price: 60, includes: ['corte', 'barba'], active: true },
    { id: 'combo4', group: 'combo', name: 'Combo 4', desc: 'Corte e sobrancelha', price: 55, includes: ['corte', 'sobrancelha'], active: true },
    { id: 'combo5', group: 'combo', name: 'Combo 5', desc: 'Barba, pezinho e sobrancelha', price: 65, includes: ['barba', 'pezinho', 'sobrancelha'], active: true },
    { id: 'combo6', group: 'combo', name: 'Combo 6', desc: 'Barba e pezinho (acabamento do cabelo)', price: 50, includes: ['barba', 'pezinho'], active: true },
    { id: 'combo7', group: 'combo', name: 'Combo 7', desc: 'Barba e sobrancelha', price: 55, includes: ['barba', 'sobrancelha'], active: true },
    { id: 'pigmentacao', group: 'single', name: 'Pigmentação de barba', desc: 'Não consta nas tabelas atuais. Confirme o valor antes de ativar.', price: 40, includes: ['pigmentacao'], active: false }
  ],
  plans: [
    { id: 'plano-corte', name: 'Plano Corte', desc: '4 cortes em 30 dias.', price: 100, covers: ['corte'], limit: 4, featured: false, active: true,
      benefits: ['4 cortes no período', 'Válido por 30 dias', 'Horário marcado pelo site'] },
    { id: 'plano-black', name: 'Plano Corte + Barba', desc: '4x cabelo e barba em 30 dias.', price: 200, covers: ['corte', 'barba'], limit: 4, featured: true, active: true,
      benefits: ['4 visitas de cabelo e barba', 'Válido por 30 dias', 'Horário marcado pelo site'] },
    /* Sem preço nas tabelas: defina um valor no painel antes de ativar */
    { id: 'plano-barba', name: 'Plano Barba', desc: 'Só barba, válido por 30 dias.', price: 0, covers: ['barba'], limit: 4, featured: false, active: false,
      benefits: ['4 barbas no período', 'Válido por 30 dias', 'Horário marcado pelo site'] }
  ],
  chemicals: ['Desondulação (botox)', 'Hidratação', 'Luzes', 'Platinado ou nevou']
};
