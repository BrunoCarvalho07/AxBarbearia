# Ax Barbearia — Unidade Penha

[![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white)](index.html)
[![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css3&logoColor=white)](assets/css/style.css)
[![JavaScript](https://img.shields.io/badge/JavaScript-Vanilla%20ES6+-F7DF1E?style=flat-square&logo=javascript&logoColor=black)](assets/js/core/store.js)
[![Three.js](https://img.shields.io/badge/Three.js-r160-000000?style=flat-square&logo=three.js&logoColor=white)](assets/vendor/three.min.js)
[![Build](https://img.shields.io/badge/Build-Zero%20Build%20(Estático)-2ea44f?style=flat-square)](#como-executar-localmente)
[![Licença](https://img.shields.io/badge/Vendor%20Three.js-MIT-blue?style=flat-square)](assets/vendor/LICENSE)

Site institucional, sistema de agendamento online integrado ao WhatsApp e painel administrativo para a **Ax Barbearia (Unidade Penha)** — localizada ao lado do Metrô Guilhermina, em São Paulo (SP).

Construído integralmente em **HTML, CSS e JavaScript puro (sem etapa de build)**, com cena 3D procedural em WebGL (Three.js r160), catálogo dinâmico (serviços, combos e planos mensais) e arquitetura modular preparada para futura integração com backend.

---

## Índice

- [Visão Geral](#-visão-geral)
- [Funcionalidades](#-funcionalidades)
- [Identidade Visual & Experiência](#️-identidade-visual--experiência)
- [Estrutura do Repositório](#-estrutura-do-repositório)
- [Como Executar Localmente](#-como-executar-localmente)
- [Configuração e Publicação do Catálogo](#️-configuração-e-publicação-do-catálogo)
- [Persistência de Dados e Limitações Atuais](#-persistência-de-dados-e-limitações-atuais)
- [SEO Local & Acessibilidade](#-seo-local--acessibilidade)
- [Documentação Técnica](#-documentação-técnica)
- [Autor e Licenças](#-autor-e-licenças)

---

## Visão Geral

O repositório entrega duas interfaces estáticas independentes que compartilham a mesma camada central de regras (`assets/js/core/` e `assets/js/data/`):

1. **Site Público (`index.html`)**: Landing page editorial com cadeira de barbeiro 3D no hero, cardápio interativo com ilustrações SVG animadas, combos com cálculo automático de economia, planos mensais (**Clube AX**), fluxo de agendamento com verificação de conflitos por duração e envio formatado para o WhatsApp da barbearia.
2. **Painel do Barbeiro (`admin.html`)**: Área administrativa protegida por trava de tela (SHA-256) para gestão da grade diária de horários, bloqueios manuais, agendamentos, assinantes de planos e edição ao vivo do catálogo com exportação para publicação.

---

## Funcionalidades

### Site Institucional & Agendamento (`index.html`)

- **Hero 3D Procedural (`AXChair`)**: Cadeira de barbeiro modelada via código em Three.js r160 com iluminação dramática (spotlight com sombras suaves, rim light, cone de luz volumétrico em GLSL e névoa exponencial), parallax por ponteiro, rotação vinculada ao scroll e fallback automático (`no-webgl` / `prefers-reduced-motion`).
- **Cardápio Interativo (`AXRender` + `AXTools`)**: Lista de serviços carregada de `AX_CATALOG` que exibe ilustrações SVG técnicas animadas em CSS (`clipper`, `razor`, `scissors`, `brow`, `brush`) ao passar o mouse, focar ou clicar.
- **Combos Promocionais**: Cálculo automático do valor cheio a partir da soma dos serviços incluídos (`AXStore.originalPrice`) e destaque da economia gerada.
- **Planos Mensais (Clube AX)**: Exibição de pacotes recorrentes com lista de benefícios e selo `"Mais assinado"` configurável.
- **Agendamento Inteligente (`AXBooking` + `AXSchedule`)**:
  - Seleção de **serviço, combo ou plano**, **barbeiro**, **data** (iniciando automaticamente no primeiro dia com horário livre nos próximos 8 dias) e **horário**.
  - Validação automática de **horários passados**, **fechamento** (duração do item não pode ultrapassar o último slot do dia), **conflitos com outros agendamentos** por intervalo de duração e **bloqueios manuais**.
  - Validação de nome e WhatsApp com DDD (10 ou 11 dígitos) e geração de link `wa.me` com resumo completo da reserva.
- **Tema Escuro & Claro**: Alternância persistida em `localStorage` (`ax_theme`), preservando o hero sempre escuro para destacar a cena 3D.

### Painel do Barbeiro (`admin.html`)

- **Trava de Acesso (`AXAuth`)**: Autenticação via hash SHA-256 em JavaScript puro (`usuario:senha`), permitindo rodar mesmo fora de contextos HTTPS e trocar a senha localmente com geração automática do código para `config.js`.
- **Métricas em Tempo Real**: Contadores de **Agendamentos hoje**, **Estimado hoje**, **Estimado no mês** (somando agendamentos avulsos + mensalidades de assinantes ativos) e **Assinantes ativos**.
- **Aba Agenda (`AXAgenda`)**:
  - Grade de horários por data mostrando status (`Livre`, nome do cliente ou `Bloqueado`) e bloqueio/liberação com 1 clique.
  - Registro rápido de **+ Novo agendamento** (para pedidos recebidos diretamente via WhatsApp, inclusive em horários passados via `allowPast`).
  - Filtros (`Próximos`, `Data selecionada`, `Todos`, `Cancelados`), alteração de status (`Pendente`, `Concluído`, `Cancelado`), atalho direto para o WhatsApp do cliente e exclusão de cancelados.
- **Aba Assinantes**: Cadastro manual de assinantes do Clube AX e controle de situação (`Aguardando`, `Ativo`, `Cancelado`). Ao agendar um plano pelo site, o cliente também é registrado automaticamente como assinante `Aguardando`.
- **Aba Preços e Serviços (`AXManage`)**: Edição instantânea de serviços, combos (com quantidade de cada serviço incluído), planos mensais, barbeiros e ativação/pausa de itens, com botão **Exportar catálogo** para gerar o arquivo `catalog.js` pronto para publicação.
- **Aba Senha**: Alteração de usuário/senha com geração do novo `adminHash` para atualização permanente no código.

---

## Identidade Visual & Experiência

| Elemento | Especificação |
| :--- | :--- |
| **Direção de Arte** | Dark Minimalist / Editorial com suporte a Light Theme (`body.light-theme`) |
| **Paleta (Dark)** | Fundo `#050505` · Superfície `#0d0d0d` · Texto `#f4f4f2` · Dourado `#c9a86a` |
| **Paleta (Light)** | Fundo `#f4f3f0` · Superfície `#ffffff` · Texto `#0c0c0c` · Dourado `#8a6a2c` |
| **Tipografia** | `Archivo` (Display / 500, 700, 900) e `Inter` (Corpo / 300–600) via Google Fonts |
| **Ícones** | Font Awesome 6.5.1 (CDN) + SVGs customizados em `AXTools` |
| **Curva de Animação** | `cubic-bezier(.22, 1, .36, 1)` com `IntersectionObserver` para revelação ao rolar |

---

## Estrutura do Repositório

```text
AxBarbearia/
├── index.html                      # Landing page, cardápio, combos, planos e agendamento
├── admin.html                      # Painel administrativo do barbeiro (noindex)
├── README.md                       # Documentação principal do repositório
├── robots.txt                      # Diretivas de rastreamento para buscadores
├── sitemap.xml                     # Mapa do site para indexação no Google
├── docs/
│   ├── ARQUITETURA.md              # Arquitetura de módulos, contratos de dados e cena 3D
│   ├── GUIA_DO_ADMIN.md            # Manual operacional do painel administrativo
│   └── DEPLOY_E_BACKEND.md         # Guia de publicação estática e migração para backend
└── assets/
    ├── css/
    │   ├── style.css               # Design tokens, layout do site, animações e tema claro
    │   └── admin.css               # Estilos específicos do painel administrativo
    ├── images/
    │   ├── logo.png                # Logotipo oficial (usado em favicon, header, footer e OG)
    │   ├── logo-hd.png             # Logotipo em alta resolução
    │   └── logo.jpg                # Versão JPG do logotipo
    ├── vendor/
    │   ├── three.min.js            # Three.js r160
    │   └── LICENSE                 # Licença MIT do Three.js
    └── js/
        ├── data/
        │   └── catalog.js          # Catálogo publicado (serviços, combos, planos, barbeiros)
        ├── core/
        │   ├── config.js           # WhatsApp, grade de horários e hash de acesso do painel
        │   ├── utils.js            # Funções puras (datas locais, moeda BRL, escape HTML, telefone)
        │   ├── schedule.js         # Regras de slots, duração e detecção de conflitos
        │   └── store.js            # Estado central (AXStore) e persistência em localStorage
        ├── site/
        │   ├── tools.js            # Ilustrações SVG animadas por ferramenta
        │   ├── render.js           # Renderização do cardápio, combos, planos e rodapé
        │   ├── booking.js          # Fluxo de agendamento e montagem da mensagem WhatsApp
        │   ├── chair.js            # Cadeira de barbeiro 3D procedural (Three.js r160)
        │   └── ui.js               # Tema claro/escuro, header, menu mobile, scroll reveal
        └── admin/
            ├── auth.js             # SHA-256 em JS puro e controle de sessão do painel
            ├── agenda.js           # Métricas, grade de horários, agendamentos e assinantes
            ├── manage.js           # Editor do catálogo e exportação de catalog.js
            └── main.js             # Orquestração do painel, abas, toasts e troca de senha
```

> **Nota sobre arquivos legados:** O repositório ainda mantém `assets/js/main.js`, `assets/js/admin.js`, `img/` e `Documentacao_Ax_Barbearia.pdf` de versões anteriores à modularização. As páginas atuais (`index.html` e `admin.html`) utilizam exclusivamente os módulos em `assets/js/{data,core,site,admin}/` e as imagens em `assets/images/`.

---

## Como Executar Localmente

Por ser um projeto **100% estático sem dependências de build**, você pode executá-lo de duas formas:

### Opção 1 — Abertura Direta
1. Clone o repositório:
   ```bash
   git clone https://github.com/BrunoCarvalho07/AxBarbearia.git
   cd AxBarbearia
   ```
2. Abra `index.html` (ou `admin.html`) diretamente no navegador.

### Opção 2 — Servidor HTTP Local (Recomendado)
Rodar via servidor local evita restrições pontuais de `file://` entre abas no `localStorage`/`sessionStorage`:

```bash
# Com Node.js
npx serve .

# Ou com Python 3
python -m http.server 8080
```

Depois acesse `http://localhost:8080` (ou `http://localhost:8080/admin.html`).

---

## Configuração e Publicação do Catálogo

### Configurações de Negócio (`assets/js/core/config.js`)
Centraliza telefone, horários e hash de acesso ao painel:

- `whatsapp`: Número oficial no formato DDI + DDD + número (ex.: `'5511948568716'`).
- `slotMinutes`: Tamanho base do slot em minutos (`60`).
- `hours`: Mapa de dias da semana (`0` = domingo a `6` = sábado) com os horários disponíveis. Atualmente configurado para **Quarta a Sexta (`10:30`–`20:30`)** e **Sábado (`09:00`–`17:00`)**.
- `hoursLabel`: Texto exibido quando a data selecionada está fechada.
- `adminHash`: Hash SHA-256 no formato `usuario:senha`.

> **Segurança:** Nunca versionar usuário ou senha em texto puro no repositório. Para alterar o acesso, utilize **Painel > Senha** e substitua apenas o valor de `adminHash` em `assets/js/core/config.js`.

### Publicando Novos Preços, Serviços, Combos ou Planos
1. Acesse `admin.html` e entre na aba **Preços e serviços**.
2. Edite nomes, descrições, preços, durações, ferramentas ou barbeiros (as alterações aparecem imediatamente no navegador atual).
3. Clique em **Exportar catálogo** para baixar um novo arquivo `catalog.js`.
4. Substitua `assets/js/data/catalog.js` pelo arquivo exportado e publique o repositório.

---

## Persistência de Dados e Limitações Atuais

Atualmente, a camada `AXStore` (`assets/js/core/store.js`) persiste catálogo editado, agendamentos, bloqueios e assinantes no **`localStorage` de cada navegador**:

- Agendamentos feitos pelo celular de um cliente **não aparecem automaticamente** no painel do computador do barbeiro; por isso, a confirmação do cliente abre o **WhatsApp** com todos os dados preenchidos para o barbeiro registrar em **Novo agendamento**.
- O bloqueio de horários e a prevenção de conflito acontecem localmente no dispositivo do usuário (e globalmente no dispositivo do barbeiro quando usado para controle interno).
- A trava de login de `admin.html` é uma proteção de interface client-side; em um site puramente estático, o código-fonte é público.

A arquitetura do `AXStore` já expõe métodos assíncronos (`async/await`) isolados em uma única camada para facilitar a substituição por uma API REST, Supabase ou Firebase. Veja o passo a passo em [docs/DEPLOY_E_BACKEND.md](docs/DEPLOY_E_BACKEND.md).

---

## SEO Local & Acessibilidade

- **Schema.org (`JSON-LD`)**: Dados estruturados do tipo `BarberShop` com endereço, coordenadas geográficas (`-23.5278026, -46.5179237`), horários de funcionamento e avaliação agregada.
- **Open Graph & Twitter Cards**: Metatags configuradas para pré-visualização com título, descrição e logotipo ao compartilhar links no WhatsApp e redes sociais.
- **Indexação Seletiva**: `robots.txt` e `sitemap.xml` apontando para `https://axbarbearia.com.br/`, enquanto `admin.html` possui `meta name="robots" content="noindex, nofollow"`.
- **Acessibilidade**: Navegação por teclado com `:focus-visible` destacado, atributos `aria-label`, `aria-live`, `aria-expanded`, `inert` no menu mobile fechado e respeito a `prefers-reduced-motion` na cena 3D.

---

## Documentação Técnica

Para aprofundar na manutenção e evolução do projeto, consulte os guias dedicados:

- [**Arquitetura do Sistema**](docs/ARQUITETURA.md) — Fluxo de módulos, contratos de dados (`AX_CATALOG`, `Appointment`, `Subscriber`), regras de agenda e detalhes da cena 3D.
- [**Guia do Administrador**](docs/GUIA_DO_ADMIN.md) — Passo a passo operacional para gerenciar agenda, bloqueios, assinantes, catálogo e senha no `admin.html`.
- [**Deploy e Migração para Backend**](docs/DEPLOY_E_BACKEND.md) — Publicação em hospedagem estática, checklist de SEO e plano de integração do `AXStore` com API/banco de dados.

---

## Autor e Licenças

Desenvolvido por **Bruno Carvalho** — [LinkedIn](https://www.linkedin.com/in/bruno-carvalho-silvaa)

- O código de terceiros incluído em `assets/vendor/three.min.js` (Three.js r160) é distribuído sob a [Licença MIT](assets/vendor/LICENSE).
