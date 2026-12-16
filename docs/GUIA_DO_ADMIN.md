# Guia do Administrador — Painel do Barbeiro

Este guia explica o uso diário do painel administrativo em `admin.html` para gerenciar agenda, assinantes, catálogo de preços e credenciais de acesso.

---

## 1. Acesso ao Painel

1. Abra `admin.html` diretamente ou clique no ícone de cadeado no cabeçalho do site (`index.html`).
2. Informe seu **Usuário** e **Senha**.
3. A sessão permanece ativa enquanto a aba/janela estiver aberta (`sessionStorage`). Clique em **Sair** no topo direito ao encerrar o uso em computadores compartilhados.

> **Importante sobre sincronização:** Todos os dados do painel ficam salvos no navegador atual (`localStorage`). Pedidos realizados pelos clientes no site chegam via **WhatsApp** e devem ser lançados manualmente no painel para manter sua agenda local e métricas atualizadas.

---

## 2. Aba Agenda

### Indicadores no Topo
- **Agendamentos hoje**: Total de agendamentos não cancelados na data atual.
- **Estimado hoje**: Soma dos valores dos atendimentos avulsos do dia (itens do tipo `plan` não somam por visita, pois são contabilizados na mensalidade do assinante).
- **Estimado no mês**: Soma dos atendimentos avulsos do mês atual + mensalidade de todos os assinantes com status `Ativo`.
- **Assinantes ativos**: Quantidade atual de assinantes com status `Ativo`.

### Grade de Horários e Bloqueios
1. Selecione a data desejada no campo de data (ou clique em **Hoje**).
2. Cada cartão representa um horário configurado em `assets/js/core/config.js`:
   - **Livre**: Disponível para registro. Clique em **Bloquear** para fechar o horário (ex.: pausa, almoço ou compromisso externo).
   - **Bloqueado**: Horário fechado manualmente. Clique em **Liberar** para reabrir.
   - **Ocupado (dourado)**: Exibe o nome do cliente agendado.
   - Se a barbearia estiver fechada no dia selecionado (Domingo, Segunda ou Terça), a grade exibirá `"Barbearia fechada neste dia."`.

### Registrar Agendamento Recebido pelo WhatsApp
1. Expanda **+ Novo agendamento**.
2. Preencha **Cliente**, **WhatsApp**, **Serviço**, **Barbeiro**, **Data** e **Horário**.
3. Clique em **Registrar**. O formulário manual permite registrar inclusive horários passados (`allowPast: true`) para manter o histórico financeiro completo.

### Gerenciar Lista de Agendamentos
Use o seletor de filtro (`Próximos`, `Data selecionada`, `Todos`, `Cancelados`) e execute ações em cada linha:
- **WhatsApp**: Abre conversa direta com o número informado pelo cliente.
- **Status (`Pendente` / `Concluído` / `Cancelado`)**: Atualiza o estado do atendimento. Ao reativar um agendamento cancelado, o sistema verifica automaticamente se o horário não foi ocupado por outro cliente.
- **Cancelar**: Libera o horário na grade imediatamente sem apagar o histórico.
- **Excluir**: Disponível apenas para itens já cancelados; remove o registro permanentemente após confirmação.

---

## 3. Aba Assinantes (Clube AX)

- Sempre que um cliente solicita um plano mensal pelo site, ele entra automaticamente nesta lista com o status **Aguardando** (`pending`).
- Após a confirmação e pagamento presencial na barbearia, altere a situação para **Ativo** (`active`) para que a mensalidade passe a compor o **Estimado no mês**.
- Também é possível cadastrar assinantes diretamente pelo formulário no topo da aba (já entram como `Ativo`).

---

## 4. Aba Preços e Serviços

Permite gerenciar todo o catálogo sem editar código manualmente:

- **Serviços**: Nome, descrição, preço (R$), duração (em múltiplos de 5 min), ferramenta animada (`Máquina`, `Navalha`, `Tesoura e pente`, `Acabamento`, `Pincel`) e status `Ativo no site`.
- **Combos**: Nome, descrição, preço promocional, duração e quantidade de cada serviço incluído. O site calcula automaticamente o valor original riscado e a etiqueta `"Economize R$ ..."`.
- **Planos mensais**: Nome, descrição, preço mensal, duração da sessão na agenda, lista de benefícios (um por linha) e checkbox **Selo "Mais assinado"** (aplicado exclusivamente a um plano por vez).
- **Barbeiros**: Nome do profissional e ativação no site.

Novos itens adicionados pelos botões **+ Serviço / + Combo / + Plano / + Barbeiro** são criados inicialmente pausados para que você preencha os campos antes de marcar **Ativo no site**.

### Como Publicar Alterações para Todos os Clientes
1. Após finalizar as edições, clique em **Exportar catálogo**.
2. O navegador fará o download do arquivo `catalog.js`.
3. Substitua o arquivo `assets/js/data/catalog.js` do repositório pelo arquivo baixado.
4. Faça o commit/deploy do projeto. Como o `updatedAt` exportado é atualizado para o timestamp atual, os navegadores dos visitantes passarão a exibir o novo catálogo automaticamente.

---

## 5. Aba Senha

1. Informe o **Usuário**, a **Senha atual** e a **Nova senha** (mínimo de 8 caracteres).
2. Ao clicar em **Trocar senha**, a nova credencial passa a valer imediatamente neste navegador (`localStorage`).
3. Para que a nova senha funcione em **todos os dispositivos**, copie a linha `adminHash: '...'` exibida abaixo do formulário e substitua a propriedade `adminHash` em `assets/js/core/config.js`.
