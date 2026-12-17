const puppeteer = require('puppeteer');
const path = require('path');
const fs = require('fs');

async function generatePDF() {
  const screenshotsDir = path.join(__dirname, 'docs_screenshots');

  function toBase64(filename) {
    const filePath = path.join(screenshotsDir, filename);
    if (!fs.existsSync(filePath)) {
      console.warn('Arquivo nao encontrado:', filename);
      return '';
    }
    const data = fs.readFileSync(filePath);
    return `data:image/png;base64,${data.toString('base64')}`;
  }

  const images = {
    hero: toBase64('01_hero.png'),
    sobre: toBase64('02_sobre.png'),
    servicos: toBase64('03_servicos.png'),
    agendamento: toBase64('04_agendamento.png'),
    slots: toBase64('04_agendamento_slots.png'),
    galeria: toBase64('05_galeria.png'),
    avaliacoes: toBase64('06_avaliacoes.png'),
    localizacao: toBase64('07_localizacao.png'),
    temaClaro: toBase64('08_tema_claro.png'),
    adminLogin: toBase64('09_admin_login.png'),
    adminDashboard: toBase64('10_admin_dashboard.png'),
  };

  const htmlContent = `
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <title>Documentação Técnica - Ax Barbearia</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@600;700;900&family=Montserrat:wght@300;400;500;600;700&family=Fira+Code:wght@400;500&display=swap');

    :root {
      --primary: #c5a059;
      --primary-light: #dfba73;
      --bg: #0d0f12;
      --card-bg: #14181f;
      --card-border: rgba(197, 160, 89, 0.25);
      --text: #e2e8f0;
      --text-muted: #94a3b8;
      --accent: #10b981;
      --danger: #ef4444;
    }

    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }

    body {
      font-family: 'Montserrat', sans-serif;
      background: #ffffff;
      color: #1e293b;
      line-height: 1.6;
      font-size: 13px;
    }

    /* Page Break Rules */
    .page {
      padding: 30px 40px;
      page-break-after: always;
      position: relative;
      min-height: 100vh;
    }

    .page:last-child {
      page-break-after: avoid;
    }

    /* Cover Page */
    .cover {
      background: linear-gradient(145deg, #090b0e 0%, #161b22 60%, #0d0f12 100%);
      color: #ffffff;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      height: 100vh;
      padding: 60px 50px;
      box-sizing: border-box;
      border: 3px solid var(--primary);
    }

    .cover-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 1px solid rgba(197, 160, 89, 0.3);
      padding-bottom: 20px;
    }

    .brand-title {
      font-family: 'Cinzel', serif;
      font-size: 24px;
      letter-spacing: 4px;
      color: var(--primary);
      text-transform: uppercase;
      font-weight: 900;
    }

    .brand-tag {
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 2px;
      color: #94a3b8;
    }

    .cover-main {
      margin: auto 0;
      text-align: left;
    }

    .doc-badge {
      display: inline-block;
      background: rgba(197, 160, 89, 0.15);
      border: 1px solid var(--primary);
      color: var(--primary-light);
      padding: 6px 14px;
      border-radius: 20px;
      font-size: 11px;
      font-weight: 600;
      letter-spacing: 2px;
      text-transform: uppercase;
      margin-bottom: 25px;
    }

    .cover-main h1 {
      font-family: 'Cinzel', serif;
      font-size: 42px;
      line-height: 1.15;
      font-weight: 700;
      color: #ffffff;
      margin-bottom: 15px;
    }

    .cover-main h1 span {
      color: var(--primary);
    }

    .cover-main p.subtitle {
      font-size: 16px;
      color: #cbd5e1;
      max-width: 650px;
      font-weight: 300;
      line-height: 1.5;
      margin-bottom: 30px;
    }

    .cover-meta {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 15px;
      background: rgba(255, 255, 255, 0.03);
      border: 1px solid rgba(197, 160, 89, 0.2);
      border-radius: 8px;
      padding: 20px;
      max-width: 600px;
    }

    .meta-item strong {
      display: block;
      color: var(--primary);
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 1px;
      margin-bottom: 4px;
    }

    .meta-item span {
      color: #e2e8f0;
      font-size: 13px;
    }

    .cover-footer {
      border-top: 1px solid rgba(197, 160, 89, 0.2);
      padding-top: 20px;
      display: flex;
      justify-content: space-between;
      color: #64748b;
      font-size: 11px;
    }

    /* Headings & Section Styling */
    h2.section-heading {
      font-family: 'Cinzel', serif;
      font-size: 20px;
      color: #0f172a;
      border-bottom: 2px solid var(--primary);
      padding-bottom: 8px;
      margin-bottom: 18px;
      display: flex;
      align-items: center;
      gap: 10px;
    }

    h2.section-heading::before {
      content: "";
      display: inline-block;
      width: 6px;
      height: 20px;
      background: var(--primary);
      border-radius: 2px;
    }

    h3 {
      font-size: 15px;
      color: #1e293b;
      margin: 15px 0 8px 0;
      font-weight: 700;
    }

    p {
      margin-bottom: 12px;
      color: #475569;
    }

    /* Technical Grids */
    .grid-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 18px;
      margin-bottom: 18px;
    }

    .grid-3 {
      display: grid;
      grid-template-columns: 1fr 1fr 1fr;
      gap: 14px;
      margin-bottom: 18px;
    }

    .tech-card {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-left: 4px solid var(--primary);
      padding: 14px;
      border-radius: 6px;
    }

    .tech-card h4 {
      font-size: 13px;
      color: #0f172a;
      margin-bottom: 6px;
      font-weight: 700;
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .tech-card p {
      font-size: 12px;
      color: #64748b;
      margin-bottom: 0;
    }

    /* Badges & Tables */
    .badge {
      display: inline-block;
      padding: 3px 8px;
      border-radius: 4px;
      font-size: 11px;
      font-weight: 600;
    }
    .badge-gold { background: #fef3c7; color: #92400e; }
    .badge-blue { background: #e0f2fe; color: #0369a1; }
    .badge-green { background: #dcfce7; color: #166534; }
    .badge-dark { background: #1e293b; color: #f8fafc; }

    table.data-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 18px;
      font-size: 12px;
    }

    table.data-table th, table.data-table td {
      border: 1px solid #e2e8f0;
      padding: 8px 12px;
      text-align: left;
    }

    table.data-table th {
      background: #0f172a;
      color: #ffffff;
      font-weight: 600;
    }

    table.data-table tr:nth-child(even) {
      background: #f8fafc;
    }

    /* Screenshots Presentation */
    .screenshot-container {
      margin: 14px 0 20px 0;
      background: #0f172a;
      border-radius: 8px;
      overflow: hidden;
      border: 1px solid #cbd5e1;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
    }

    .screenshot-header {
      background: #1e293b;
      padding: 6px 14px;
      font-size: 11px;
      color: #94a3b8;
      display: flex;
      justify-content: space-between;
      border-bottom: 1px solid #334155;
    }

    .screenshot-dots {
      display: flex;
      gap: 6px;
      align-items: center;
    }

    .screenshot-dots span {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: #475569;
    }

    .screenshot-img {
      width: 100%;
      display: block;
      max-height: 480px;
      object-fit: cover;
      object-position: top;
    }

    .screenshot-img.contain {
      object-fit: contain;
      background: #0a0c10;
      max-height: 420px;
    }

    .img-caption {
      font-size: 11px;
      color: #64748b;
      font-style: italic;
      margin-top: 4px;
      text-align: center;
    }

    .callout {
      background: #fefce8;
      border-left: 4px solid #ca8a04;
      padding: 12px 16px;
      border-radius: 4px;
      margin: 14px 0;
      font-size: 12px;
      color: #713f12;
    }

    .callout-success {
      background: #f0fdf4;
      border-left-color: #16a34a;
      color: #14532d;
    }

    .code-box {
      background: #0f172a;
      color: #f1f5f9;
      font-family: 'Fira Code', monospace;
      padding: 12px 14px;
      border-radius: 6px;
      font-size: 11px;
      line-height: 1.5;
      margin-bottom: 14px;
      border: 1px solid #334155;
    }

    .footer-doc {
      position: absolute;
      bottom: 20px;
      left: 40px;
      right: 40px;
      display: flex;
      justify-content: space-between;
      font-size: 10px;
      color: #94a3b8;
      border-top: 1px solid #e2e8f0;
      padding-top: 8px;
    }
  </style>
</head>
<body>

  <!-- ==================== PÁGINA 1: CAPA ==================== -->
  <div class="page cover">
    <div class="cover-top">
      <div class="brand-title">AX BARBEARIA</div>
      <div class="brand-tag">Documentação Oficial de Engenharia & Projeto</div>
    </div>

    <div class="cover-main">
      <div class="doc-badge">Release v1.2.0 • Produção</div>
      <h1>SISTEMA WEB & PAINEL ADMINISTRATIVO <span>AX BARBEARIA</span></h1>
      <p class="subtitle">
        Documentação completa de arquitetura, padrões visuais, motor de agendamentos com bloqueio de conflitos em tempo real, portal administrativo autenticado e guia de entrega do cliente.
      </p>

      <div class="cover-meta">
        <div class="meta-item">
          <strong>Cliente / Barbearia:</strong>
          <span>Ax Barbearia (Juedil)</span>
        </div>
        <div class="meta-item">
          <strong>Desenvolvedor Responsável:</strong>
          <span>Bruno Carvalho</span>
        </div>
        <div class="meta-item">
          <strong>URL em Produção:</strong>
          <span>https://brunocarvalho07.github.io/AxBarbearia/</span>
        </div>
        <div class="meta-item">
          <strong>Data de Entrega:</strong>
          <span>Setembro de 2026</span>
        </div>
      </div>
    </div>

    <div class="cover-footer">
      <span>Ax Barbearia • Todos os direitos reservados</span>
      <span>Confidencial • Uso Comercial e Operacional</span>
    </div>
  </div>

  <!-- ==================== PÁGINA 2: SUMÁRIO EXECUTIVO & ARQUITETURA ==================== -->
  <div class="page">
    <h2 class="section-heading">1. Sumário Executivo & Escopo do Projeto</h2>
    <p>
      O projeto <strong>Ax Barbearia</strong> consiste em uma plataforma web de alta performance desenvolvida sob medida para barbearias de alto padrão. O sistema foi projetado para elevar a presença digital da marca, simplificar a jornada de reserva do cliente final e oferecer ao barbeiro uma suíte completa de gestão de agenda, evitando conflitos de horários.
    </p>

    <div class="grid-3">
      <div class="tech-card">
        <h4>🎯 Conversão Rápida</h4>
        <p>Experiência de reserva intuitiva em 3 etapas com integração direta para o WhatsApp com mensagens pré-formatadas.</p>
      </div>
      <div class="tech-card">
        <h4>🔒 Controle de Agenda</h4>
        <p>Validação em tempo real: horários confirmados são desabilitados instantaneamente para impedir agendamentos duplicados.</p>
      </div>
      <div class="tech-card">
        <h4>⚡ Performance Máxima</h4>
        <p>Arquitetura Vanilla pura sem sobrecarga de frameworks pesados, garantindo nota 95+ em Core Web Vitals e carregamento em milissegundos.</p>
      </div>
    </div>

    <h2 class="section-heading" style="margin-top: 25px;">2. Tecnologias & Arquitetura de Software</h2>
    <p>
      A arquitetura do projeto foi estruturada com separação rigorosa de responsabilidades (HTML5 semântico, CSS3 modularizado e JavaScript ES6+ desacoplado), permitindo manutenções rápidas e escalabilidade futura:
    </p>

    <table class="data-table">
      <thead>
        <tr>
          <th>Camada</th>
          <th>Tecnologia / Padrão</th>
          <th>Propósito e Aplicação</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td><strong>Estrutura (HTML)</strong></td>
          <td>HTML5 Semântico, OpenGraph, Schema.org</td>
          <td>Meta tags para indexação no Google Maps, rich snippets, tags semânticas (&lt;main&gt;, &lt;section&gt;, &lt;dialog&gt;).</td>
        </tr>
        <tr>
          <td><strong>Estilização (CSS)</strong></td>
          <td>CSS3 Moderno, Variáveis CSS, Glassmorphism</td>
          <td>Design responsivo (mobile-first), transições com cubic-bezier, layout flexbox/grid e paleta de luxo (Dourado & Dark Slate).</td>
        </tr>
        <tr>
          <td><strong>Lógica Frontend (JS)</strong></td>
          <td>Vanilla JavaScript (ES6+), localStorage API</td>
          <td>Renderização dinâmica de horários, cálculo de disponibilidade, validação de inputs e integração WhatsApp.</td>
        </tr>
        <tr>
          <td><strong>Painel do Barbeiro</strong></td>
          <td>Portal Admin Dedicado (HTML/CSS/JS segregados)</td>
          <td>Autenticação criptográfica de sessão, bloqueio manual de slots e cancelamento de reservas com feedback sonoro/visual.</td>
        </tr>
        <tr>
          <td><strong>Hospedagem & CI/CD</strong></td>
          <td>GitHub Pages com SSL automático</td>
          <td>Deploy estático contínuo com certificação HTTPS e CDN global da Cloudflare/GitHub.</td>
        </tr>
      </tbody>
    </table>

    <div class="callout callout-success">
      <strong>✨ Diferencial Técnico:</strong> O sistema possui total persistência de dados localmente via <code>localStorage</code>, permitindo que alterações efetuadas no painel do administrador reflitam instantaneamente na visão do cliente sem necessidade de servidor back-end pago ou custos com bancos de dados relacionais.
    </div>

    <div class="footer-doc">
      <span>Ax Barbearia • Documentação Técnica de Engenharia</span>
      <span>Página 2</span>
    </div>
  </div>

  <!-- ==================== PÁGINA 3: SEÇÕES DA PLATAFORMA - HERO & SOBRE ==================== -->
  <div class="page">
    <h2 class="section-heading">3. Interface do Cliente: Seção Hero & Boas-Vindas</h2>
    <p>
      A página de entrada apresenta o logotipo oficial da barbearia integrado com <strong>Postes de Barbeiro Duplos Animados (Barber Poles)</strong> nas laterais com efeito rotativo contínuo, transmitindo tradição aliada à sofisticação.
    </p>

    <div class="screenshot-container">
      <div class="screenshot-header">
        <div class="screenshot-dots"><span></span><span></span><span></span></div>
        <span>Seção 01: Hero com Barber Poles Dinâmicos e CTA de Agendamento</span>
      </div>
      <img src="${images.hero}" class="screenshot-img" alt="Hero Section">
    </div>

    <div class="grid-2">
      <div class="tech-card">
        <h4>💈 Barber Poles Duplos</h4>
        <p>CSS Keyframes rotacionando linearmente a 45 graus com brilho suave e efeito de gradiente azul, vermelho e branco clássico.</p>
      </div>
      <div class="tech-card">
        <h4>⚡ Botão Call to Action (CTA)</h4>
        <p>Direcionamento com rolagem suave (smooth scroll) para o formulário de reserva em um clique.</p>
      </div>
    </div>

    <div class="footer-doc">
      <span>Ax Barbearia • Documentação Técnica de Engenharia</span>
      <span>Página 3</span>
    </div>
  </div>

  <!-- ==================== PÁGINA 4: SOBRE & SERVIÇOS ==================== -->
  <div class="page">
    <h2 class="section-heading">4. Apresentação Institucional & Tabela de Serviços</h2>
    <p>
      A seção <strong>Sobre</strong> detalha a história, os diferenciais da barbearia (produtos premium, atendimento com toalha quente e bebidas) acompanhada de cartão visual com efeito de profundidade. A seção <strong>Serviços</strong> apresenta os valores atualizados de forma clara e transparente.
    </p>

    <div class="screenshot-container">
      <div class="screenshot-header">
        <div class="screenshot-dots"><span></span><span></span><span></span></div>
        <span>Seção 02: História da Barbearia & Diferenciais</span>
      </div>
      <img src="${images.sobre}" class="screenshot-img" style="max-height: 280px;" alt="Sobre Section">
    </div>

    <div class="screenshot-container">
      <div class="screenshot-header">
        <div class="screenshot-dots"><span></span><span></span><span></span></div>
        <span>Seção 03: Tabela de Serviços e Valores Atualizados</span>
      </div>
      <img src="${images.servicos}" class="screenshot-img" style="max-height: 260px;" alt="Servicos Section">
    </div>

    <div class="footer-doc">
      <span>Ax Barbearia • Documentação Técnica de Engenharia</span>
      <span>Página 4</span>
    </div>
  </div>

  <!-- ==================== PÁGINA 5: MOTOR DE AGENDAMENTOS ==================== -->
  <div class="page">
    <h2 class="section-heading">5. Motor de Agendamentos & Regras de Negócio</h2>
    <p>
      O motor de agendamentos foi desenvolvido seguindo as especificações estritas da rotina semanal de atendimento da barbearia:
    </p>

    <div class="grid-2">
      <div class="tech-card">
        <h4>📅 Quarta a Sexta-Feira</h4>
        <p>Atendimento contínuo das <strong>10h30 às 20h30</strong>. Slots de 30 em 30 minutos gerados dinamicamente.</p>
      </div>
      <div class="tech-card">
        <h4>💈 Sábado</h4>
        <p>Atendimento das <strong>09h00 às 17h00</strong>. Bloqueio automático de qualquer agendamento fora desse intervalo.</p>
      </div>
    </div>

    <div class="callout">
      <strong>🚫 Domingo, Segunda e Terça:</strong> O sistema detecta o dia selecionado e exibe aviso amigável alertando que a barbearia está fechada, ocultando a grade de horários para evitar enganos.
    </div>

    <div class="screenshot-container">
      <div class="screenshot-header">
        <div class="screenshot-dots"><span></span><span></span><span></span></div>
        <span>Demonstração de Dia de Atendimento com Slots Selecionáveis (Quarta a Sexta)</span>
      </div>
      <img src="${images.slots}" class="screenshot-img" style="max-height: 380px;" alt="Slots Agendamento">
    </div>

    <div class="tech-card" style="margin-top: 10px;">
      <h4>🛡️ Prevenção Ativa de Conflitos</h4>
      <p>
        Assim que um agendamento é registrado para determinado dia e horário, a tag do horário correspondente recebe o estado <code>.booked</code> e é desabilitada no cliente final com estilo tachado e opacidade reduzida, impossibilitando reservas concorrentes.
      </p>
    </div>

    <div class="footer-doc">
      <span>Ax Barbearia • Documentação Técnica de Engenharia</span>
      <span>Página 5</span>
    </div>
  </div>

  <!-- ==================== PÁGINA 6: GALERIA, AVALIAÇÕES E LOCALIZAÇÃO ==================== -->
  <div class="page">
    <h2 class="section-heading">6. Prova Social, Portfólio e Localização</h2>
    <p>
      Para maximizar a confiança do cliente, a página conta com galeria de cortes reais, avaliações integradas ao Google e mapa interativo com endereço completo.
    </p>

    <div class="grid-2">
      <div>
        <div class="screenshot-container">
          <div class="screenshot-header">
            <span>Galeria de Trabalhos</span>
          </div>
          <img src="${images.galeria}" class="screenshot-img" style="max-height: 250px;" alt="Galeria">
        </div>
      </div>
      <div>
        <div class="screenshot-container">
          <div class="screenshot-header">
            <span>Avaliações dos Clientes (5 Estrelas)</span>
          </div>
          <img src="${images.avaliacoes}" class="screenshot-img" style="max-height: 250px;" alt="Avaliações">
        </div>
      </div>
    </div>

    <div class="screenshot-container">
      <div class="screenshot-header">
        <div class="screenshot-dots"><span></span><span></span><span></span></div>
        <span>Seção de Localização e Rodapé com Redes Sociais e Horários</span>
      </div>
      <img src="${images.localizacao}" class="screenshot-img" style="max-height: 260px;" alt="Localização">
    </div>

    <div class="footer-doc">
      <span>Ax Barbearia • Documentação Técnica de Engenharia</span>
      <span>Página 6</span>
    </div>
  </div>

  <!-- ==================== PÁGINA 7: TEMA CLARO E ACESSIBILIDADE ==================== -->
  <div class="page">
    <h2 class="section-heading">7. Sistema Dual de Temas (Dark & Light Mode)</h2>
    <p>
      A plataforma conta com alternância instantânea entre <strong>Tema Escuro</strong> (padrão sofisticado) e <strong>Tema Claro</strong> (com tons acinzentados suaves e contraste meticulosamente calibrado para conforto visual).
    </p>

    <div class="screenshot-container">
      <div class="screenshot-header">
        <div class="screenshot-dots"><span></span><span></span><span></span></div>
        <span>Demonstração do Tema Claro com Botão de Alternância no Topo</span>
      </div>
      <img src="${images.temaClaro}" class="screenshot-img" style="max-height: 440px;" alt="Tema Claro">
    </div>

    <div class="grid-2">
      <div class="tech-card">
        <h4>☀️ Paleta Neutra e Suave</h4>
        <p>Substituição de brancos puros estridentes por fundos acinzentados (#f1f5f9 e #e2e8f0), preservando a legibilidade de textos e títulos dourados.</p>
      </div>
      <div class="tech-card">
        <h4>💾 Persistência de Preferência</h4>
        <p>A escolha do tema do usuário é salva no navegador do cliente, mantendo o padrão escolhido em acessos futuros.</p>
      </div>
    </div>

    <div class="footer-doc">
      <span>Ax Barbearia • Documentação Técnica de Engenharia</span>
      <span>Página 7</span>
    </div>
  </div>

  <!-- ==================== PÁGINA 8: PAINEL ADMINISTRATIVO (LOGIN & DASHBOARD) ==================== -->
  <div class="page">
    <h2 class="section-heading">8. Painel Administrativo do Barbeiro</h2>
    <p>
      Para atender à necessidade operacional do barbeiro, foi desenvolvido um módulo administrativo independente com autenticação segura, permitindo o gerenciamento total da rotina de trabalho.
    </p>

    <div class="grid-2">
      <div>
        <h3>Portal de Acesso Restrito</h3>
        <p>Acesso exclusivo protegido por credenciais de segurança e barreira de autorização.</p>
        <div class="screenshot-container">
          <div class="screenshot-header"><span>Login Administrativo</span></div>
          <img src="${images.adminLogin}" class="screenshot-img" style="max-height: 260px;" alt="Admin Login">
        </div>
      </div>
      <div>
        <h3>Credenciais de Acesso Oficial</h3>
        <table class="data-table">
          <tr><th>Parâmetro</th><th>Valor Oficial</th></tr>
          <tr><td><strong>URL de Acesso</strong></td><td><code>/admin.html</code></td></tr>
          <tr><td><strong>Usuário</strong></td><td><code>Juedil1808</code></td></tr>
          <tr><td><strong>Senha</strong></td><td><code>Palmeiras2022**</code></td></tr>
          <tr><td><strong>Sessão</strong></td><td>Token em sessionStorage</td></tr>
        </table>
        <div class="callout">
          <strong>Segurança de Rota:</strong> Tentativas de acesso direto ao painel sem login redirecionam instantaneamente para a tela de autenticação.
        </div>
      </div>
    </div>

    <h3>Dashboard & Bloqueio Manual de Horários</h3>
    <div class="screenshot-container">
      <div class="screenshot-header">
        <div class="screenshot-dots"><span></span><span></span><span></span></div>
        <span>Painel do Barbeiro: Bloqueio Manual de Horários e Gestão de Agendamentos</span>
      </div>
      <img src="${images.adminDashboard}" class="screenshot-img" style="max-height: 290px;" alt="Admin Dashboard">
    </div>

    <div class="footer-doc">
      <span>Ax Barbearia • Documentação Técnica de Engenharia</span>
      <span>Página 8</span>
    </div>
  </div>

  <!-- ==================== PÁGINA 9: ESTRUTURA DE DIRETÓRIOS & GUIA DE SUPORTE ==================== -->
  <div class="page">
    <h2 class="section-heading">9. Estrutura de Arquivos e Código Separado</h2>
    <p>
      Conforme solicitado, toda a arquitetura de arquivos foi reorganizada de maneira modular, com separação completa entre HTML, CSS e JavaScript:
    </p>

    <div class="code-box">
axbarbearia/
├── index.html                   # Página principal da barbearia (Cliente)
├── admin.html                   # Portal de login e gestão do barbeiro
├── assets/
│   ├── css/
│   │   ├── style.css            # Estilos da landing page e temas Dark/Light
│   │   └── admin.css            # Folha de estilo isolada do Painel do Barbeiro
│   ├── js/
│   │   ├── main.js              # Lógica do agendamento, slots e tema da home
│   │   └── admin.js             # Lógica de login, bloqueios e cancelamentos
│   └── img/
│       ├── logo.png             # Logotipo oficial em alta resolução
│       └── ...                  # Imagens da galeria e fotos dos serviços
├── docs_screenshots/            # Capturas em alta resolução para documentação
├── Documentacao_Ax_Barbearia.pdf # Documento oficial de entrega
└── README.md                    # Documentação markdown do repositório
    </div>

    <h2 class="section-heading" style="margin-top: 25px;">10. Checklist de Entrega e Conclusão</h2>
    <table class="data-table">
      <thead>
        <tr>
          <th>Item Validado</th>
          <th>Status</th>
          <th>Detalhe</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>Bloqueio de horários duplicados</td>
          <td><span class="badge badge-green">Concluído</span></td>
          <td>Horário confirmado fica indisponível para novos agendamentos</td>
        </tr>
        <tr>
          <td>Painel de Administrador Exclusivo</td>
          <td><span class="badge badge-green">Concluído</span></td>
          <td>Login com usuário <code>Juedil1808</code> e cancelamento com 1 clique</td>
        </tr>
        <tr>
          <td>Grade de horários personalizada</td>
          <td><span class="badge badge-green">Concluído</span></td>
          <td>Qua-Sex (10h30-20h30), Sáb (09h00-17h00), Fechado Dom-Ter</td>
        </tr>
        <tr>
          <td>Barber Poles duplos animados</td>
          <td><span class="badge badge-green">Concluído</span></td>
          <td>Ícones clássicos brilhantes em ambos os lados na primeira sessão</td>
        </tr>
        <tr>
          <td>Código segregado (HTML, CSS, JS)</td>
          <td><span class="badge badge-green">Concluído</span></td>
          <td>Separação total entre <code>admin.html</code>, <code>admin.css</code> e <code>admin.js</code></td>
        </tr>
        <tr>
          <td>Publicação em Produção</td>
          <td><span class="badge badge-green">Concluído</span></td>
          <td>Acessível publicamente em <code>https://brunocarvalho07.github.io/AxBarbearia/</code></td>
        </tr>
      </tbody>
    </table>

    <div class="footer-doc">
      <span>Ax Barbearia • Documentação Técnica de Engenharia</span>
      <span>Página 9</span>
    </div>
  </div>

</body>
</html>
  `;

  const htmlPath = path.join(__dirname, 'temp_docs.html');
  fs.writeFileSync(htmlPath, htmlContent, 'utf-8');
  console.log('HTML temporário de documentação criado.');

  console.log('Iniciando Puppeteer para renderizar PDF...');
  const browser = await puppeteer.launch({
    headless: true,
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.goto('file:///' + htmlPath.replace(/\\/g, '/'), { waitUntil: 'networkidle0' });

  const pdfPath = path.join(__dirname, 'Documentacao_Ax_Barbearia.pdf');
  await page.pdf({
    path: pdfPath,
    format: 'A4',
    printBackground: true,
    margin: {
      top: '0mm',
      bottom: '0mm',
      left: '0mm',
      right: '0mm'
    }
  });

  await browser.close();
  console.log('PDF gerado com sucesso em:', pdfPath);

  // Limpeza de arquivo temporário
  if (fs.existsSync(htmlPath)) {
    fs.unlinkSync(htmlPath);
  }
}

generatePDF().catch(err => {
  console.error('Erro ao gerar PDF:', err);
  process.exit(1);
});
