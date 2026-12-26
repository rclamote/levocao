# Pedidos da comunidade (piloto de alojamentos)

- `/pedidos`: consulta sem conta, pesquisa por zona, novos pedidos.
- `/pedidos/<uuid>`: link direto; só pedidos aprovados ou resolvidos são públicos. Quem publicou pode consultar os seus pedidos em revisão, resolver ou retirar.
- `/pedidos?view=mine`: área própria, código de email Supabase já usado pelo Levocão; sem registo obrigatório de cão.
- `/pedidos?view=admin`: aprovação/rejeição de pedidos e respostas, remoção de publicação, Story PNG 1080×1920 (apenas de pedidos em aberto com consentimento), avisos de email em rascunho manual. A administração mantém o acesso normal do site; não deve fazer login por código como administrador.
- `/pedidos?view=history`: histórico privado de todos os estados, incluindo resolvidos, rejeitados e retirados; pesquisa por zona, cães e condições, filtro de estado, 25 pedidos por página. O detalhe privado mostra todas as respostas e respetivas datas/estado (50 por página). Não devolve IDs de conta nem emails; retirar um pedido remove-o do público, não do histórico de moderação. A política de retenção e eliminação deve ser confirmada antes da ativação.
- As respostas distinguem recomendações e declarações de alojamentos (não são um selo de verificação). Quando possível ligam a uma ficha ativa de alojamento. Contactar usa apenas o WhatsApp público dessa ficha e abre a conversa com mensagem preparada. Se não existir botão público, abre a ficha. Novos espaços podem ser indicados por nome e localidade; a sua inclusão no mapa continua sujeita ao fluxo normal de aprovação.
- A comunicação é direta entre utilizador e alojamento. Não há chat, disponibilidade, preços, reservas, pagamentos ou alteração a fichas.
- Avisos novos em Os meus pedidos. Email opcional: a administração pode preparar um rascunho e enviá-lo diretamente. Não existe envio automático de email neste piloto.

## Preview, segurança e ativação

A API de configuração responde `demo` em qualquer Preview Vercel. O teste utiliza pedidos fictícios e armazenamento local no navegador, permite mudar de papel e não envia emails nem comunica com o Supabase. Links novos do teste funcionam apenas no mesmo navegador/origem. Produção responde `disabled` por defeito; o menu e o convite de pesquisa aparecem apenas quando o modo autorizado está ativo.

A migração acrescenta tabelas **num esquema privado**, com RLS, sem grants de leitura/escrita às funções API; o único acesso público é o RPC `community_requests_dispatch` com operações explícitas e autorização no servidor. Nenhum ID de utilizador, email ou contacto é devolvido em respostas públicas. Uma resposta reivindicando representar um alojamento não concede selo. A moderação é obrigatória; pedidos e respostas têm limite por utilizador. Não guardar contactos pessoais no texto livre. O email confirmado só aparece para a administração na fila voluntária de avisos.
 
**Não aplicar a migração de produção nem configurar `COMMUNITY_REQUESTS_ENABLED` sem aprovação do Rui.** Mesmo aplicada, fica desativada por defeito. Após revisão, ensaiar num projeto de teste com Auth/PostgREST, confirmar política de retenção e privacidade, confirmar que o email de login/OTP funciona na página nova e verificar permissões. Depois de autorização explícita: aplicar migração, ativar o registo único em `levocao_community_private.settings` e flag Vercel `COMMUNITY_REQUESTS_ENABLED=true` apenas em produção. Para parar, desativar flag e registo; não apagar pedidos. Não alterar outros dados.

## Testes locais
- `node tests/community-sql.cjs` em PostgreSQL embebido PGlite com auth simulada: acesso anónimo, isolamento de dados, consentimento, papéis, limites de estado, moderação, avisos, fechar/retirar e histórico paginado com testes de autorização.
- `node tests/community-browser.cjs` com Playwright e Chromium: percurso em desktop e emulação iPhone 13; formulário, filtrar, aprovar no admin, PNG, responder, avisos, resolver, consultar e filtrar o histórico privado. O teste verifica ausência de ligações Supabase no modo demo.
- Dependências de teste: `@electric-sql/pglite`, `@sparticuz/chromium`, `playwright`. Instalar num ambiente de testes; `COMMUNITY_TEST_DEPS` pode apontar para `node_modules` alternativo dos dois primeiros. Nenhuma dependência adicional de produção.
