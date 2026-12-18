/**
 * AX BARBEARIA · CONFIGURAÇÃO DO NEGÓCIO
 * Dados que mudam raramente: contato e horário de funcionamento.
 * Preços e planos ficam em catalog.js (ou no painel).
 */
window.AX_CONFIG = {
  /** WhatsApp no formato país + DDD + número. */
  whatsapp: '5511948568716',

  /** Horários por dia da semana (0 = domingo). Dia ausente = fechado. */
  hours: {
    3: ['10:30', '11:30', '12:30', '13:30', '14:30', '15:30', '16:30', '17:30', '18:30', '19:30', '20:30'],
    4: ['10:30', '11:30', '12:30', '13:30', '14:30', '15:30', '16:30', '17:30', '18:30', '19:30', '20:30'],
    5: ['10:30', '11:30', '12:30', '13:30', '14:30', '15:30', '16:30', '17:30', '18:30', '19:30', '20:30'],
    6: ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00']
  },
  hoursLabel: 'Quarta a sexta, 10:30 às 20:30. Sábado, 9h às 17h.',

  /**
   * Carrega clientes e horários fictícios na primeira visita, para demonstração.
   * ANTES DE PUBLICAR PARA CLIENTES REAIS, mude para false.
   */
  demoData: false,

  /**
   * Banco de dados online (Supabase). Deixe vazio para usar só o navegador (modo local).
   * Preencha com os dados de Project Settings > API do seu projeto.
   * A chave "anon" (pública) é feita para ficar aqui. NUNCA coloque a "service_role".
   */
  supabase: { url: 'https://pbbfonpyylcbqudnkfwx.supabase.co', anonKey: 'sb_publishable_e2jcH0jrxLvAzdAIzts-tg_sn_U6rHq' }
};
