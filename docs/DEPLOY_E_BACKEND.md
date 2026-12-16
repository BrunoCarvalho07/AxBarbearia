# Deploy Estático e Migração para Backend

Este documento cobre a publicação do site atual em provedores de hospedagem estática e o roteiro técnico para evoluir o projeto para um sistema com agenda centralizada e autenticação real em servidor.

---

## 1. Deploy como Site Estático

Como não há build nem dependências em `node_modules`, basta publicar a raiz do repositório em qualquer servidor HTTP ou plataforma estática:

- **GitHub Pages**: Ative Pages apontando para a branch `main` e pasta raiz `/ (root)`.
- **Vercel / Netlify / Cloudflare Pages**: Importe o repositório com **Build Command vazio** e **Output Directory `.` (raiz)**.

### Checklist Pós-Deploy (SEO e Domínio)
Caso o domínio final seja diferente de `https://axbarbearia.com.br/`:
1. Atualize `<link rel="canonical">`, `og:url`, `og:image`, `twitter:image` e o bloco JSON-LD (`url`, `image`, `@id`) em `index.html`.
2. Atualize a URL do `Sitemap:` em `robots.txt`.
3. Atualize `<loc>` e `<lastmod>` em `sitemap.xml`.
4. Valide o site publicado no **Google Search Console** e no **Rich Results Test** (para conferir o schema `BarberShop`).

---

## 2. Migração de Persistência (`AXStore`) para Backend

Hoje, `assets/js/core/store.js` encapsula toda a leitura e escrita no objeto interno `db` usando `localStorage`. As funções públicas (`saveCatalog`, `createBooking`, `setStatus`, `removeAppointment`, `toggleBlock`, `addSubscriber`, `setSubscriberStatus`) já retornam Promises (`async`).

### Passo a Passo Recomendado

1. **Banco de Dados & API**:
   - Crie tabelas ou coleções equivalentes aos 4 conjuntos de dados: `catalog`, `appointments`, `blocked_slots` e `subscribers`.
   - Exponha endpoints HTTP (ou use um BaaS como Supabase/Firebase) garantindo validação server-side de conflitos de horário (`date`, `time`, `duration`, `barberId`) antes de inserir um novo agendamento.

2. **Substituição da Camada `AXStore`**:
   - Adicione um método de inicialização assíncrona (ex.: `await AXStore.init()`) chamado em `assets/js/site/ui.js` e `assets/js/admin/main.js` antes da primeira renderização, mantendo um cache em memória enquanto carrega os dados iniciais da API.
   - Atualize as mutações em `store.js` para realizar chamadas `fetch` (ou SDK) e, em caso de sucesso, atualizar o cache local e chamar `emit()`.

3. **Autenticação Real no Painel (`AXAuth`)**:
   - A checagem atual em `assets/js/admin/auth.js` compara um hash SHA-256 no cliente. Em produção com dados compartilhados no servidor, **nunca confie apenas em validação no navegador**.
   - Substitua `AXAuth.login` por uma chamada de autenticação no backend retornando token de sessão/cookie `HttpOnly` e proteja todas as rotas de escrita do painel (alteração de status, bloqueios, assinantes e catálogo) no servidor.

4. **Sincronização em Tempo Real (Opcional)**:
   - Em vez de depender apenas do evento `storage` entre abas locais, conecte WebSockets ou Realtime subscriptions dentro de `AXStore` para disparar `emit()` sempre que um novo cliente confirmar um horário.
