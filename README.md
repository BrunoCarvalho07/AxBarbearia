# AX Barbearia · Unidade Penha

Site institucional com agendamento online, Clube AX (assinaturas) e painel do barbeiro.
HTML, CSS e JavaScript puros: sem build, sem dependências para instalar.

## Recursos

- **Site**: hero, serviços e combos, químicas (sob consulta), galeria, avaliações e localização.
- **Identidade**: tipografia condensada (Oswald + Jakarta), azul-marinho profundo com dourado, barber poles com brilho e divisores de navalha.
- **Animações** (CSS, 60fps, respeitam `prefers-reduced-motion`): revelação diagonal de títulos, barber pole animado, brilho de borda nos planos e entrada em sequência.
- **Menu mobile**: botão de três linhas que vira X, gaveta com desfoque, links numerados e fechamento ao tocar fora.
- **Clube AX**: planos de 30 dias com limite de usos (ex.: 4 cortes por R$ 100). O agendamento reconhece o assinante pelo WhatsApp, mostra o uso do mês e permite usar o plano (R$ 0) ou pagar avulso.
- **Painel** (`admin.html`): agenda por período/status/tipo, clientes com selos e contador mensal, ativar/renovar/trocar/cancelar plano, validar presença, reagendar, encaixe, bloqueio de horários, edição de preços e planos.

## Como rodar

Abra `index.html` no navegador. Para testar o painel: `admin.html`.
No primeiro acesso o painel pede para você **criar um PIN** (6 a 12 números). Nenhuma senha fica no código.

```bash
node --test tests/    # testes das regras de negócio
```

## Estrutura

```
index.html · admin.html
assets/
  css/    base.css  site.css  admin.css
  js/
    data/    config.js (contato, horários) · catalog.js (preços e planos) · demo.js
    core/    rules.js (regras puras) · storage.js · store.js (serviços) · utils.js
    site/    ui.js · catalog-view.js · booking.js · subscribe.js
    admin/   ui.js · agenda.js · clients.js · pricing.js · auth.js
  vendor/    fontes e ícones locais (funciona sem CDN)
tests/       rules.test.js
```

## Onde mudar cada coisa

| O que | Onde |
|---|---|
| Preços, combos, planos | `assets/js/data/catalog.js` ou painel > Preços e planos |
| Horários, WhatsApp | `assets/js/data/config.js` |
| Dados de exemplo | `demoData` em `config.js` (**use `false` em produção**) |

Preços editados no painel valem **no navegador do dono**. Para publicar a todos: painel > Ajustes > Exportar catálogo e substitua `catalog.js`.

## Regras do Clube AX

- Assinatura pedida no site nasce **aguardando pagamento**; o barbeiro ativa após receber.
- Plano vale 30 dias (renovar emenda +30 dias) e tem limite de usos por período.
- O plano só zera o serviço se cobrir tudo o que ele inclui; senão cobra o valor avulso.
- Assinante é identificado pelo telefone. CPF é guardado mascarado.

## Dados e limitações

Os dados ficam no `localStorage`: **cada navegador tem os seus**. Agendamentos feitos por clientes não chegam ao celular do barbeiro; a confirmação acontece pela mensagem de WhatsApp. O PIN é uma trava de tela, não segurança de servidor.

Para um sistema multiusuário, troque `core/storage.js` e `core/store.js` por Supabase ou Firebase (as telas já usam funções `async`) e use a autenticação do provedor.

## Créditos

Desenvolvido por [Bruno Carvalho](https://www.linkedin.com/in/bruno-carvalho-silvaa). Fontes Oswald e Plus Jakarta Sans (SIL OFL); ícones Font Awesome Free. Fotos da galeria são ilustrativas.
