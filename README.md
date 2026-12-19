<div align="center">

<img src="assets/images/logo.png" alt="Logo da AX Barbearia" width="120">

# AX Barbearia — Site Institucional

**Corte na régua · Barba no desenho · Clube AX de assinaturas**

📍 Unidade Penha · São Paulo, SP · [@axbarbeariastudio](https://www.instagram.com/axbarbeariastudio)

Site moderno, rápido e 100% responsivo, com **agendamento online**, **Clube AX** e **painel do barbeiro** com faturamento — feito para converter visitantes em horários marcados.

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat&logo=javascript&logoColor=black)
![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?style=flat&logo=supabase&logoColor=white)
![dependências](https://img.shields.io/badge/depend%C3%AAncias-zero-D4AF37?style=flat)
![mobile first](https://img.shields.io/badge/mobile-first-0B1220?style=flat)

<img src="docs/screenshots/hero-desktop.png" alt="Topo do site da AX Barbearia no computador" width="860">

</div>

---

## 📚 Sumário

- [Visão geral](#-visão-geral)
- [Principais recursos](#-principais-recursos)
- [Pré-visualização](#-pré-visualização)
- [Tecnologias](#-tecnologias)
- [Estrutura do projeto](#-estrutura-do-projeto)
- [Como executar](#-como-executar)
- [Painel do barbeiro](#-painel-do-barbeiro)
- [Banco de dados e segurança](#-banco-de-dados-e-segurança)
- [Regras do Clube AX](#-regras-do-clube-ax)
- [Personalização](#-personalização)
- [SEO](#-seo)
- [Acessibilidade e desempenho](#-acessibilidade-e-desempenho)
- [Publicação (deploy)](#-publicação-deploy)
- [Testes](#-testes)
- [Boas práticas adotadas](#-boas-práticas-adotadas)
- [Checklist antes de publicar](#-checklist-antes-de-publicar)
- [Limitações conhecidas](#-limitações-conhecidas)
- [Licença e créditos](#-licença-e-créditos)

---

## 🎯 Visão geral

Projeto de site institucional para a **AX Barbearia (Unidade Penha)**, ao lado do metrô Guilhermina. O objetivo é transmitir **tradição, precisão e confiança** e levar o visitante a **agendar um horário** em poucos toques.

O projeto é feito apenas com **HTML, CSS e JavaScript puros**: sem frameworks, sem bundler e sem etapa de build. Basta abrir o `index.html`. Para ter agenda compartilhada entre aparelhos, ele se conecta a um banco **Supabase** (plano gratuito).

**Horário de funcionamento:** terça a sexta, 9h às 19h · sábado, 9h às 17h · domingo e segunda fechado.

---

## ✨ Principais recursos

| Área | O que oferece |
|---|---|
| **Hero** | Selo animado de barbearia (poste girando), chamada forte e horários à vista |
| **Serviços e combos** | Tabela de preços com 3 serviços avulsos e 7 combos; químicas "sob consulta" |
| **Clube AX** | Planos mensais (Corte R$ 100 e Corte + Barba R$ 200) com pedido de assinatura pelo site |
| **Agendamento online** | **Faixa com os próximos 30 dias** e horários livres do dia; horário ocupado ou bloqueado some na hora |
| **Galeria** | "Nosso Trabalho": fotos de estilos e transformações; imagem quebrada é removida sozinha |
| **Avaliações reais** | 24 avaliações do Google Maps em **carrossel lateral**; cada cartão abre o Maps |
| **Localização** | Endereço, horários, mapa incorporado e botão "Como chegar" |
| **WhatsApp e Instagram** | Botões flutuantes empilhados à direita, com mensagem pronta |
| **Tema claro/escuro** | Alternância com um toque; padrão azul-marinho com dourado |
| **Painel do barbeiro** | Agenda, bloqueio de horários, clientes, planos, preços e **faturamento** |

---

## 🖼️ Pré-visualização

<div align="center">

<img src="docs/screenshots/agendamento.png" alt="Agendamento com faixa dos próximos 30 dias" width="760">

<img src="docs/screenshots/avaliacoes.png" alt="Carrossel de avaliações do Google Maps" width="760">

<img src="docs/screenshots/painel-faturamento.png" alt="Painel do barbeiro, aba Faturamento" width="760">

<img src="docs/screenshots/hero-mobile.png" alt="Versão para celular" width="260">

</div>

---

## 🛠️ Tecnologias

- **HTML5 semântico** (`header`, `main`, `section`, `footer`, `nav`)
- **CSS3**: variáveis (custom properties), Grid, Flexbox, tema claro/escuro, scroll-snap
- **JavaScript** (sem frameworks): regras de negócio isoladas e testadas, camada de dados com dois modos (local e Supabase)
- **Supabase**: Postgres, Row Level Security, funções seguras e Auth para o login do barbeiro
- **Fontes hospedadas localmente:** Oswald e Plus Jakarta Sans (licença SIL OFL)
- **Ícones:** Font Awesome Free, também local (sem CDN)

---

## 📁 Estrutura do projeto

```
axbarbearia/
├─ index.html                 # Site público
├─ admin.html                 # Painel do barbeiro
├─ robots.txt                 # Regras de rastreamento
├─ sitemap.xml                # Mapa do site
├─ package.json               # Só para rodar os testes
├─ assets/
│  ├─ css/
│  │  ├─ base.css             # Variáveis, reset, tipografia, tema
│  │  ├─ site.css             # Páginas públicas (hero, agendamento, avaliações...)
│  │  └─ admin.css            # Painel do barbeiro
│  ├─ js/
│  │  ├─ data/
│  │  │  ├─ config.js         # WhatsApp, horários, dias de agenda, chaves do Supabase
│  │  │  ├─ catalog.js        # Serviços, combos e planos
│  │  │  └─ demo.js           # Dados de demonstração
│  │  ├─ core/                # Regras, utilitários, armazenamento, Supabase
│  │  ├─ site/                # Interface, catálogo, agendamento e assinatura
│  │  └─ admin/               # Agenda, clientes, preços, faturamento e login
│  ├─ images/                 # Logotipo
│  └─ vendor/                 # Fontes e ícones locais
├─ supabase/
│  ├─ schema.sql              # Cria o banco do zero
│  └─ atualizar_horarios.sql  # Atualiza só os horários de um banco já criado
├─ docs/
│  ├─ PASSO_A_PASSO_SUPABASE.md
│  └─ screenshots/            # Imagens usadas neste README
└─ tests/                     # Regras de negócio e banco
```

---

## 🚀 Como executar

Não há instalação. Escolha uma opção:

**1. Abrindo o arquivo:** dê dois cliques em `index.html`. Sem Supabase configurado, o site roda em **modo local** (dados no navegador), ótimo para demonstração.

**2. Servidor local (opcional):**

```bash
npx serve .
# ou
python3 -m http.server 8080
```

Depois acesse `http://localhost:8080`. O painel fica em `/admin.html`.

**3. Com banco online (produção):** siga o guia [`docs/PASSO_A_PASSO_SUPABASE.md`](docs/PASSO_A_PASSO_SUPABASE.md).

| Modo | Quando | O que acontece |
|---|---|---|
| **Local** | `supabase.url` vazio em `config.js` | Tudo no `localStorage` de cada navegador. Cada aparelho tem os seus dados. |
| **Supabase** | `url` e `anonKey` preenchidos | Banco compartilhado: o agendamento bloqueia o horário para todos e o painel funciona em qualquer aparelho. |

---

## 💈 Painel do barbeiro

Acesse `admin.html` e entre com o e-mail e a senha criados no Supabase.

- **Agenda:** lista por período, status e tipo; confirma, conclui, cancela, reagenda e cria encaixes.
- **Bloqueios:** bloqueia horários ou dias; o cliente deixa de ver o horário na hora.
- **Clientes:** assinantes, pedidos pendentes, ativação e renovação por 30 dias.
- **Faturamento:**
  - destaque do **mês atual até hoje**: soma das sessões **confirmadas** (avulsas e de plano), valor dos avulsos, mensalidades de planos e total;
  - **filtro por período** (data inicial e final, com atalhos "Este mês", "Mês passado" e "Últimos 7 dias") com a quantidade e o valor dos cortes confirmados e dos planos recebidos, mais um quadro por serviço.
- **Preços e planos:** altera valores e ativa ou desativa serviços e planos.

> **Como o faturamento é calculado:** sessão avulsa vale o preço do serviço; sessão de plano conta como sessão, mas vale R$ 0 (o dinheiro entra na mensalidade); cada ciclo de 30 dias de um plano conta uma mensalidade, no dia em que o ciclo começou, pelo preço atual do plano.

---

## 🔐 Banco de dados e segurança

- **Row Level Security:** o visitante não lê clientes nem agendamentos. O site público usa só 4 funções (`ax_book`, `ax_member_info`, `ax_taken_slots`, `ax_request_subscription`), que validam tudo no servidor.
- **Sem horário duplo:** índice único no banco, mesmo com dois cliques ao mesmo tempo.
- **Preço e benefício do plano** são calculados **no servidor**.
- **Painel protegido:** só e-mails da tabela `admin_emails` acessam; o cadastro público de usuários deve ficar desligado.
- **Chaves:** a chave `anon`/publishable é pública por natureza. **Nunca** coloque a `service_role` no site ou no GitHub.

---

## 🎟️ Regras do Clube AX

- A assinatura pedida no site nasce **aguardando pagamento**; o barbeiro ativa após receber.
- O plano vale **30 dias** (renovar soma +30 dias) e tem limite de usos por período.
- O plano só zera o serviço se cobrir tudo o que ele inclui; senão cobra o valor avulso.
- O assinante é identificado pelo telefone; o CPF é guardado mascarado.

---

## 🎨 Personalização

| O que | Onde |
|---|---|
| WhatsApp, horários, dias de agenda | `assets/js/data/config.js` (`whatsapp`, `hours`, `bookingDays`) |
| Preços, combos e planos | `assets/js/data/catalog.js` ou painel > Preços e planos |
| Cores e tema | variáveis no topo de `assets/css/base.css` |
| Textos e seções | `index.html` |
| Horários no banco online | `supabase/atualizar_horarios.sql` (rodar no SQL Editor) |

**Mudar horários de funcionamento:** altere `hours` em `config.js` (0 = domingo, 6 = sábado; dia ausente = fechado), o texto de `hoursLabel` e, no modo online, rode o `atualizar_horarios.sql` com os mesmos horários.

**Avaliações:** ficam em `index.html`, seção `#avaliacoes`. Para incluir uma nova, copie um bloco `rev-card` e ajuste nome e texto.

---

## 🔎 SEO

| Recurso | Detalhe |
|---|---|
| Meta tags | título, descrição e `theme-color` |
| Open Graph | pré-visualização ao compartilhar |
| Dados estruturados | JSON-LD de negócio local (endereço, horários, nota 5,0 com 44 avaliações) |
| Indexação | `robots.txt` e `sitemap.xml` |
| Imagens | `alt` descritivos e `loading="lazy"` |

---

## ♿ Acessibilidade e desempenho

- Navegação por teclado, foco visível e rótulos `aria` nos controles.
- Carrossel de avaliações com setas, rolagem por toque e `scroll-snap`.
- Respeita `prefers-reduced-motion`.
- Sem CDN: fontes, ícones e scripts vêm do próprio projeto.
- Sem rolagem lateral em celular e computador.

---

## 🌐 Publicação (deploy)

O site é estático e roda em qualquer hospedagem:

- **GitHub Pages:** *Settings > Pages > Deploy from a branch*, branch `main`, pasta raiz.
- **Netlify ou Vercel:** arraste a pasta ou conecte o repositório (sem comando de build).

Depois de publicar, recarregue com `Ctrl + F5` para não pegar arquivos antigos do cache. Quando o domínio próprio chegar, atualize a URL canônica e as de compartilhamento no `index.html`, o `sitemap.xml` e o `robots.txt`.

---

## 🧪 Testes

```bash
npm test                          # regras de negócio (sem instalar nada)
npm install && npm run test:db    # schema.sql em um Postgres de verdade (PGlite)
```

---

## ✅ Boas práticas adotadas

- Código comentado, dividido em módulos pequenos e sem dependências externas.
- Regras de negócio separadas da interface e cobertas por testes.
- Validação de preço, plano e horário **no servidor**, não só no navegador.
- Textos escapados antes de entrar no HTML (proteção contra injeção).
- Mobile first, com tema claro e escuro.

---

## 📋 Checklist antes de publicar

- [ ] `demoData: false` em `assets/js/data/config.js`
- [ ] URL e chave pública do Supabase preenchidas (nunca a `service_role`)
- [ ] `schema.sql` executado e e-mail do barbeiro em minúsculas em `admin_emails`
- [ ] Cadastro público de usuários desligado no Supabase
- [ ] WhatsApp e horários conferidos em `config.js` e no banco
- [ ] Preços e planos conferidos
- [ ] Teste real: agendar, ver o horário bloqueado, confirmar no painel e conferir o faturamento
- [ ] Arquivos antigos e senhas antigas removidos do repositório

---

## ⚠️ Limitações conhecidas

- O telefone identifica o assinante (não há login do cliente). Todo agendamento chega como "Aguardando" para o barbeiro confirmar.
- Sem CAPTCHA nem limite por IP; sem pagamento automático; sem aviso automático de novo agendamento.
- O faturamento de planos é estimado pelos ciclos de 30 dias e pelo preço atual do plano (não há histórico de pagamentos).
- O site permite agendar até 30 dias à frente; o banco aceita até 90.
- No modo local, o PIN é só uma trava de tela.

---

## 📄 Licença e créditos

Projeto desenvolvido para a **AX Barbearia** por [Bruno Carvalho](https://www.linkedin.com/in/bruno-carvalho-silvaa). Todos os direitos reservados ao cliente.

Fontes Oswald e Plus Jakarta Sans (SIL OFL) · ícones Font Awesome Free · fotos da galeria ilustrativas · avaliações do Google Maps de clientes reais.
