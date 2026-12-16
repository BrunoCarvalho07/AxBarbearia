# Arquitetura Técnica — Ax Barbearia

Este documento descreve a organização modular, a ordem de carregamento dos scripts, os contratos de dados, as regras de agendamento e o funcionamento da renderização 3D e SVG do projeto.

---

## 1. Visão Geral da Arquitetura

O projeto adota o padrão **IIFE Module Pattern** (`window.AX*`) em JavaScript puro, sem bundlers ou frameworks externos além do Three.js r160 (`assets/vendor/three.min.js`). Cada módulo expõe uma API enxuta no escopo global e recebe suas dependências dos módulos carregados anteriormente.

```mermaid
flowchart TD
    DATA["assets/js/data/catalog.js (AX_CATALOG)"]
    CFG["assets/js/core/config.js (AX_CONFIG)"]
    UTILS["assets/js/core/utils.js (AXUtils)"]
    SCHED["assets/js/core/schedule.js (AXSchedule)"]
    STORE["assets/js/core/store.js (AXStore)"]

    DATA --> STORE
    CFG --> SCHED
    UTILS --> SCHED
    UTILS --> STORE
    SCHED --> STORE

    subgraph SITE ["Site Público (index.html)"]
        THREE["vendor/three.min.js (THREE)"]
        TOOLS["site/tools.js (AXTools)"]
        RENDER["site/render.js (AXRender)"]
        BOOK["site/booking.js (AXBooking)"]
        CHAIR["site/chair.js (AXChair)"]
        UI["site/ui.js"]

        TOOLS --> RENDER
        STORE --> RENDER
        STORE --> BOOK
        SCHED --> BOOK
        THREE --> CHAIR
        RENDER --> UI
        BOOK --> UI
        CHAIR --> UI
        STORE --> UI
    end

    subgraph ADMIN ["Painel do Barbeiro (admin.html)"]
        AUTH["admin/auth.js (AXAuth)"]
        AGENDA["admin/agenda.js (AXAgenda)"]
        MANAGE["admin/manage.js (AXManage)"]
        AMAIN["admin/main.js"]

        CFG --> AUTH
        STORE --> AGENDA
        SCHED --> AGENDA
        STORE --> MANAGE
        AUTH --> AMAIN
        AGENDA --> AMAIN
        MANAGE --> AMAIN
        STORE --> AMAIN
    end
```

---

## 2. Ordem de Carregamento dos Scripts

Como não há sistema de módulos ES (`import/export`), a ordem das tags `<script>` no final de cada HTML é obrigatória:

### `index.html`
1. `assets/vendor/three.min.js` (`window.THREE`)
2. `assets/js/data/catalog.js` (`window.AX_CATALOG`)
3. `assets/js/core/config.js` (`window.AX_CONFIG`)
4. `assets/js/core/utils.js` (`window.AXUtils`)
5. `assets/js/core/schedule.js` (`window.AXSchedule`)
6. `assets/js/core/store.js` (`window.AXStore`)
7. `assets/js/site/tools.js` (`window.AXTools`)
8. `assets/js/site/render.js` (`window.AXRender`)
9. `assets/js/site/booking.js` (`window.AXBooking`)
10. `assets/js/site/chair.js` (`window.AXChair`)
11. `assets/js/site/ui.js` (listener `DOMContentLoaded`)

### `admin.html`
1. `assets/js/data/catalog.js`
2. `assets/js/core/config.js`
3. `assets/js/core/utils.js`
4. `assets/js/core/schedule.js`
5. `assets/js/core/store.js`
6. `assets/js/admin/auth.js` (`window.AXAuth`)
7. `assets/js/admin/agenda.js` (`window.AXAgenda`)
8. `assets/js/admin/manage.js` (`window.AXManage`)
9. `assets/js/admin/main.js` (listener `DOMContentLoaded`)

---

## 3. Responsabilidade dos Módulos

### Camada de Dados e Configuração
- **`window.AX_CATALOG` (`assets/js/data/catalog.js`)**: Catálogo padrão publicado no repositório (`updatedAt`, `services`, `combos`, `plans`, `barbers`).
- **`window.AX_CONFIG` (`assets/js/core/config.js`)**: Número do WhatsApp (`whatsapp`), tamanho base de slot (`slotMinutes`), grade semanal (`hours`), rótulo descritivo (`hoursLabel`) e hash SHA-256 de acesso ao painel (`adminHash`).

### Camada Core (`assets/js/core/`)
- **`AXUtils` (`utils.js`)**:
  - `toDateStr(date)` / `parseDate(str)`: Manipulam datas no formato `YYYY-MM-DD` no fuso local do dispositivo (evitando o deslocamento UTC de `toISOString()` após 21h no Brasil).
  - `toMinutes(time)`: Converte `'HH:MM'` em minutos inteiros desde 00:00.
  - `dateBR(str)`: Converte `'YYYY-MM-DD'` para `'DD/MM/YYYY'`.
  - `money(value)`: Formata em `BRL` (`pt-BR`), omitindo centavos quando o valor for inteiro.
  - `esc(str)`: Escapa `& < > " '` para prevenção de XSS ao interpolar HTML.
  - `uid(prefix)`: Gera IDs únicos no formato `<prefix>-<timestamp36><random36>`.
  - `phoneDigits(str)`: Remove não-dígitos e remove o prefixo `55` quando o número possui 12+ dígitos.

- **`AXSchedule` (`schedule.js`)**:
  - `slotsFor(date)`: Retorna a lista de horários configurados em `AX_CONFIG.hours` para o dia da semana (`0`–`6`).
  - `span(duration)`: Arredonda a duração do item para cima em múltiplos de `AX_CONFIG.slotMinutes` (ex.: `45 min` ocupa `60 min`; `75 min` ocupa `120 min`, ou 2 slots).
  - `findBooking(appointments, opts)`: Verifica interseção de intervalos `[start, start + span(duration))` na mesma data para agendamentos não cancelados e do mesmo barbeiro.
  - `unavailableReason(opts)`: Retorna `null` (disponível) ou o motivo de indisponibilidade: `'closing'`, `'past'`, `'booked'` ou `'blocked'`.

- **`AXStore` (`store.js`)**:
  - Única camada autorizada a ler e gravar dados persistentes.
  - Escuta o evento `window.addEventListener('storage', ...)` para sincronizar múltiplas abas abertas no mesmo navegador via `onChange(fn)`.
  - `catalog()` compara `local.updatedAt >= published.updatedAt` para decidir se usa o rascunho editado no navegador ou o `AX_CATALOG` recém-publicado no código.
  - `appointments()` normaliza registros legados (preços formatados como string, status `'confirmed'` convertido para `'pending'` e `duration` padrão `60`).

### Camada Pública (`assets/js/site/`)
- **`AXTools` (`tools.js`)**: Define os SVGs inline de `clipper`, `razor`, `scissors`, `brow` e `brush`. As animações de movimento/vapor/corte são aplicadas via classes `.tool-*` em `assets/css/style.css`.
- **`AXRender` (`render.js`)**: Renderiza cardápio (`#serviceMenu`), palco de ferramentas (`#toolStage`), combos (`#comboGrid`), planos (`#planGrid`), letreiro (`#marquee`) e serviços do rodapé (`#footerServices`). Oculta automaticamente as seções `#combos` ou `#planos` caso não existam itens ativos.
- **`AXBooking` (`booking.js`)**: Controla a seleção encadeada (`itemRef` -> `barberId` -> `date` -> `time`), valida formulário, cria o agendamento via `AXStore.createBooking` e abre o link `https://wa.me/...` com a mensagem estruturada.
- **`AXChair` (`chair.js`)**: Constrói a cena 3D completa com Three.js r160:
  - Ambiente de estúdio gerado via `PMREMGenerator` para reflexos realistas nos materiais `chrome` e `steel`.
  - Geometria composta da cadeira (base hidráulica, pedal, assento com gomos em `CapsuleGeometry`, encosto inclinado, apoio de cabeça e braços tubulares em `CatmullRomCurve3`).
  - Piso com poça de luz radial em `CanvasTexture` + `ShadowMaterial`, `SpotLight` com mapa de sombra `1024x1024` e cone volumétrico via `ShaderMaterial` aditivo.
  - Deslocamento de câmera (`camera.setViewOffset`) adaptado para desktop e telas estreitas (`< 900px`), além de pausa automática fora do viewport (`IntersectionObserver`) ou aba oculta (`visibilitychange`).
- **`ui.js`**: Inicializa `AXRender`, `AXBooking`, `AXChair`, persistência de tema (`ax_theme`), barra de progresso de leitura (`#scrollProgress`), header fixo, drawer mobile acessível (`inert` + tecla `Escape`) e revelação de elementos `.reveal`.

### Camada Administrativa (`assets/js/admin/`)
- **`AXAuth` (`auth.js`)**: Implementação pura de SHA-256 em JS (necessária porque `window.crypto.subtle` não está disponível em origens `http://` fora de `localhost`). Mantém o estado de login em `sessionStorage` e permite sobrescrever o hash localmente em `localStorage`.
- **`AXAgenda` (`agenda.js`)**: Renderiza os 4 cartões de métrica, a grade de horários da data selecionada (com bloqueio/liberação), a lista filtrada de agendamentos, o formulário manual e o gerenciamento de assinantes.
- **`AXManage` (`manage.js`)**: Gera formulários dinâmicos por tipo (`services`, `combos`, `plans`, `barbers`), salva cada alteração diretamente em `AXStore.saveCatalog` e exporta o arquivo `catalog.js` via `Blob`.
- **`main.js`**: Controla exibição entre `#login` e `#panel`, alternância de abas, toasts de feedback e formulário de troca de senha.

---

## 4. Contratos de Dados e Armazenamento Local

### Chaves no Navegador

| Armazenamento | Chave | Conteúdo |
| :--- | :--- | :--- |
| `localStorage` | `ax_catalog` | Cópia editada localmente do objeto `AX_CATALOG` |
| `localStorage` | `ax_appointments` | Array de objetos `Appointment` |
| `localStorage` | `ax_blocked_slots` | Array de objetos `BlockedSlot` |
| `localStorage` | `ax_subscribers` | Array de objetos `Subscriber` |
| `localStorage` | `ax_admin_hash` | Hash SHA-256 sobrescrito ao trocar a senha no painel |
| `localStorage` | `ax_theme` | Preferência de tema (`'light'` ou `'dark'`) |
| `sessionStorage` | `ax_admin_session_auth` | Flag `'true'` enquanto a sessão admin está autenticada |

### Estruturas Principais

```ts
interface Catalog {
  updatedAt: number;
  services: Array<{
    id: string;
    name: string;
    desc: string;
    price: number;
    duration: number;
    tool: 'clipper' | 'razor' | 'scissors' | 'brow' | 'brush';
    active: boolean;
  }>;
  combos: Array<{
    id: string;
    name: string;
    desc: string;
    items: string[]; // IDs de services (permite repetição, ex.: ['corte', 'corte'])
    price: number;
    duration: number;
    active: boolean;
  }>;
  plans: Array<{
    id: string;
    name: string;
    desc: string;
    price: number;
    duration: number;
    featured: boolean;
    active: boolean;
    benefits: string[];
  }>;
  barbers: Array<{
    id: string;
    name: string;
    active: boolean;
  }>;
}

interface Appointment {
  id: string;           // Ex.: "AX-..."
  clientName: string;
  phone: string;        // Apenas dígitos sem DDI 55
  notes: string;
  barberId: string;
  date: string;         // "YYYY-MM-DD"
  time: string;         // "HH:MM"
  itemType: 'service' | 'combo' | 'plan';
  itemId: string;
  service: string;      // Nome no momento da reserva
  price: number;
  duration: number;     // Em minutos
  status: 'pending' | 'done' | 'cancelled';
  createdAt: string;    // ISO 8601
}

interface BlockedSlot {
  date: string;         // "YYYY-MM-DD"
  time: string;         // "HH:MM"
  blockedAt: string;    // ISO 8601
}

interface Subscriber {
  id: string;           // Ex.: "SUB-..."
  name: string;
  phone: string;
  planId: string;
  planName: string;
  price: number;
  status: 'pending' | 'active' | 'cancelled';
  createdAt: string;    // ISO 8601
}
```

---

## 5. Arquivos Legados no Repositório

Os itens abaixo pertencem à versão anterior à modularização e **não são carregados** por `index.html` nem por `admin.html`:

- `assets/js/main.js`
- `assets/js/admin.js`
- `img/` (imagens duplicadas; os HTMLs usam `assets/images/`)
- `Documentacao_Ax_Barbearia.pdf` (documentação gerada antes da refatoração modular)

Eles podem ser removidos em uma limpeza futura caso não sejam mais necessários como histórico imediato de referência.
