# Passo a passo: colocar o site no ar com banco de dados (Supabase)

Tempo estimado: 30 a 40 minutos. Não precisa de domínio: você começa com um endereço grátis e troca depois.

O que você vai ter no fim: cliente agenda pelo celular e o horário some para os outros; o barbeiro entra no painel de qualquer aparelho, vê agendamentos, ativa planos, bloqueia horários, edita preços e acompanha o faturamento.

---

## Parte 1 · Criar o banco (Supabase)

1. Acesse **supabase.com**, clique em **Start your project** e entre com GitHub ou e-mail.
2. **New project**. Escolha um nome (ex.: `ax-barbearia`), crie uma **senha do banco** (guarde, mas você não vai usá-la no site) e em **Region** escolha **South America (São Paulo)**. Plano **Free**.
3. Espere uns 2 minutos até o projeto ficar pronto.

## Parte 2 · Criar as tabelas

1. No menu da esquerda, abra **SQL Editor** > **New query**.
2. Abra o arquivo `supabase/schema.sql` do projeto, **antes de colar** procure a última linha:
   `insert into admin_emails (email) values ('seu-email@exemplo.com')`
   e troque pelo **e-mail do barbeiro** (o mesmo que será usado no login).
3. Copie o arquivo inteiro, cole no editor e clique em **Run**. Deve aparecer "Success".
   Pode rodar de novo sem medo: não apaga dados.

## Parte 3 · Criar o login do barbeiro

1. **Authentication** > **Users** > **Add user** > **Create new user**.
2. Digite o e-mail (igual ao da Parte 2) e uma senha forte (mínimo 8 caracteres). Marque **Auto Confirm User**.
3. **Authentication** > **Sign In / Providers** (ou **Providers**) > **Email** e **desligue "Allow new users to sign up"** (cadastros abertos). Assim ninguém consegue criar conta por conta própria.

## Parte 4 · Conectar o site ao banco

1. No Supabase: **Project Settings** > **API** (ou **API Keys**).
2. Copie a **Project URL** (algo como `https://abcdxyz.supabase.co`).
3. Copie a chave pública: **anon public** (começa com `eyJ...`) ou **publishable** (começa com `sb_publishable_`).
   **Nunca use a `service_role` / `secret`.** Ela dá acesso total ao banco.
4. Abra `assets/js/data/config.js` e preencha:
   ```js
   supabase: { url: 'https://abcdxyz.supabase.co', anonKey: 'sua-chave-publica' }
   ```
5. No mesmo arquivo, deixe `demoData: false`.

## Parte 5 · Publicar o site (grátis, sem domínio)

Escolha **uma** opção:

**A) Netlify (mais fácil)**
1. Acesse **app.netlify.com/drop**.
2. Arraste a **pasta inteira do projeto**. Em segundos você ganha um endereço como `nome-aleatorio.netlify.app`.
3. Em **Site configuration** você pode trocar o nome do endereço.

**B) GitHub Pages**
1. Envie os arquivos para o repositório no GitHub.
2. **Settings** > **Pages** > **Deploy from a branch** > `main` / `(root)` > Save.
3. O endereço será `seu-usuario.github.io/nome-do-repositorio`.

## Parte 6 · Testar (faça tudo antes de divulgar)

1. Abra o site no celular, escolha um serviço e **faça um agendamento de teste**.
2. Abra o site em outro aparelho (ou aba anônima): o horário deve aparecer **riscado/indisponível**.
3. Abra `seu-site/admin.html`, entre com o e-mail e a senha da Parte 3. O agendamento deve aparecer em **Agenda**.
4. Faça um **pedido de assinatura** no site. Em **Clientes**, o pedido aparece como "Aguardando pagamento". Toque em **Ativar assinatura**.
5. No agendamento do site, digite o WhatsApp desse cliente: deve aparecer o plano e o serviço coberto por R$ 0.
6. Em **Preços e planos**, mude um valor e salve. Atualize o site: o novo preço aparece.
7. Apague os agendamentos de teste: no painel, cancele-os (ou, no Supabase, **Table Editor** > `appointments` > selecione as linhas > Delete).

## Parte 7 · Quando o domínio chegar

1. **Netlify**: Domain management > Add a domain, e siga as instruções de DNS. **GitHub Pages**: Settings > Pages > Custom domain.
2. Em `index.html`, troque `https://axbarbearia.com.br/` (tags `canonical`, `og:url`, `og:image`, `twitter:image` e dados estruturados) pelo domínio real. Faça o mesmo em `sitemap.xml` e `robots.txt`.
3. Nada muda no banco.

---

## Dia a dia do barbeiro

- Entrar: `seu-site/admin.html` com e-mail e senha. Funciona em qualquer celular ou computador.
- **Agenda**: filtre por Hoje, Próximos ou Histórico. Botões: Confirmar, Concluir atendimento, Reagendar, Cancelar, WhatsApp. Use **+ Encaixe** para marcar manualmente.
- **Bloquear horário**: abra "Bloquear horários", escolha o dia e toque nos horários. O site mostra como indisponível na hora.
- **Clientes**: busque por nome ou telefone. Quando o cliente pagar o plano, toque em **Ativar assinatura**; depois de 30 dias, **Renovar +30 dias**. **Validar presença** registra o atendimento.
- **Preços e planos**: edite e salve. Vale para todos os visitantes imediatamente.
- **Ajustes > Baixar backup**: faça de vez em quando (o plano grátis do Supabase não tem backup automático).

## Cuidados importantes

- **Plano grátis pausa por inatividade**: o Supabase pausa projetos grátis depois de cerca de 7 dias sem uso. Com a barbearia em uso isso não deve ocorrer; se acontecer, é só clicar em **Restore** no painel do Supabase. Para segurança total, o plano Pro remove essa pausa.
- **O telefone identifica o cliente**: quem souber o WhatsApp de um assinante consegue marcar usando o plano dele. Por isso todo agendamento chega como **Aguardando** e o barbeiro confirma; desconfie de horários estranhos e cancele.
- **Sem proteção contra robôs**: o banco limita 5 horários em aberto por telefone, mas um spam grande exigiria CAPTCHA (próxima etapa).
- **Pagamento e avisos**: o pagamento do plano continua sendo combinado direto (Pix). Aviso automático de novo agendamento não existe ainda; confira o painel ou o WhatsApp.
- **Horários de funcionamento** ficam na tabela `hours` do banco (Table Editor). O texto "Quarta a sexta..." do site está em `config.js` (`hoursLabel`) e no HTML.
- **Se algo der erro**: abra o site, aperte F12 > Console e veja a mensagem. O erro mais comum é URL ou chave digitada errada em `config.js`.
