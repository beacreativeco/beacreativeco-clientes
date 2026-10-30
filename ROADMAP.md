# Roadmap

No ar em `https://clientes.beacreativeco.com.br` desde 06/10/2026 (versão 1.0.0). Local: `npx wrangler pages dev public --port 8788 --r2 MIDIAS`.

Ao fim de cada entrega, este arquivo é atualizado e a próxima é indicada. Desde 07/10/2026 o trabalho vai na branch `dev` (Preview em `https://dev.beacreativeco-clientes.pages.dev`) e só chega à `main` com "pode subir pra produção" (regras no `CLAUDE.md`).

## Ordem

1. [x] **Editor: legenda ao vivo e carrossel navegável na prévia**
   - Prévia estilo Instagram (Reels, Story, post e carrossel), com "Ocultar interface" e "Áreas cobertas"
   - Legenda ao vivo, cortada em 2 linhas com "… mais", com quebras de linha, emojis e #tags/@menções na cor de link
   - Carrossel: deslizar com encaixe, setinhas no computador, teclado, contador e bolinhas; mudar a ordem mantém a posição
2. [x] **Página do cliente:** lista de conteúdos liberados, prévia estilo Instagram, aprovar e pedir ajuste
   - Lista agrupada em "Esperando você" (prazo mais próximo em cima), "Em ajuste com a Bea" e "Aprovados"
   - Conteúdo: prévia (a mesma do editor, sem "Áreas cobertas"), prazo, Drive, "✦ Aprovado" com confirmação e "Pedir ajuste" com texto
   - Histórico nas duas pontas: no editor da Bea aparece logo abaixo do título
   - Banco: funções `aprovar_conteudo` e `pedir_ajuste` (migração `20261007000000`)
   - A conversa por conteúdo (2b) substitui o campo de texto do "Pedir ajuste"
2b. [x] **Conversa por conteúdo, estilo WhatsApp**
   - [x] Entrega 1: conversa de texto, tempo real, não lidas nas listas, "Pedir ajuste" vira a primeira mensagem, Caixa de mensagens e avisos da Bea (migração `20261008000000`)
   - [x] Entrega 2: editar e apagar as próprias mensagens (migração `20261009000000`; apagar até 48 h; "Copiar texto" no menu)
     - Editar só texto, até 15 min, com "editada"; apagar vira "Mensagem apagada" (arquivo sai do armazenamento)
     - Aprovação e pedido de ajuste não podem ser editados nem apagados
     - Menu nos três pontinhos (computador) ou segurando o balão (celular), em tempo real
     - Regras no Supabase, não só na tela
   - [x] Entrega 3: imagens de referência (comprimidas no navegador, miniatura e tela cheia, também como pedido de ajuste; "Excluir rascunho" tira os arquivos da conversa do armazenamento)
   - [x] Entrega 4: áudio (até 3 min, gravar com toques) — gravação, envio e player funcionando; M4A no Chrome/Edge/Safari, WEBM só no Firefox (sem conversão: lá não há codificador AAC); testado no Android
     - Ondas ao vivo gravando (volume do microfone) e onda no balão preenchendo conforme toca (guardada em `mensagens.onda`, migração `20261010000000`)
     - Conversa no celular: cabe na largura, minhas à direita na cor de destaque, balões compactos, sem caixa em volta
     - Pendente para quando houver um iPhone à mão: testar gravação e player no Safari
   - Uma conversa por conteúdo, embaixo da prévia, balões dos dois lados com horário
   - Texto, áudio, imagens de referência e links
   - Áudio gravado no navegador (inclusive iPhone/Safari), com tempo correndo, cancelar e player no balão
   - "Pedir ajuste" abre a conversa e o pedido vira a primeira mensagem
   - A Bea responde pelo painel, também com áudio
   - Tempo real (Supabase Realtime) e contador de não lidas nas listas, dos dois lados
   - Segurança: cliente só nas conversas dos próprios conteúdos; arquivos com as mesmas regras de armazenamento e exclusão
2c. [x] **Sobre o sistema e crédito** (igual ao do LAEG-BIO, versão 0.6.0)
   - Janela "Sobre o sistema" no rodapé do painel da Bea e da página do cliente: nome, versão, "O que há de novo" com todas as versões (lido do `public/CHANGELOG.md`), descrição, "Desenvolvido por" com a logo vict.<OR> e o portfólio, e o responsável pela manutenção
   - Crédito "Desenvolvido por Victor Carvalho" no rodapé do login
   - Versionamento semântico: regras no `CLAUDE.md`, seção "Versão"
3. [x] **Identidade:** logo original da BeaCreative e acabamento visual
   - [x] Logo original em SVG no topo de todas as páginas, no login e no "definir senha"
   - [x] Ícones (favicon, iPhone e Android) com o monograma b✦, iguais aos do site
   - [x] Monograma b✦ no "Carregando…", na falha ao carregar e nas telas vazias
   - [x] Painel da Bea: botões dos cabeçalhos não quebram mais em duas linhas no celular
   - [x] Páginas do cliente revisadas (360, 390 e computador): "Pedir ajuste" não quebra mais em duas linhas
4. [x] **Página da Bea: clientes, calendário e Trello** (o sistema complementa o Trello, não substitui: conversa nos dois sentidos)
   - [x] 4a. Calendário (versão 0.7.0): `/admin/calendario/`, entregas do mês de todos os clientes com cor por cliente, total e aprovadas por cliente (filtra ao tocar), grade no computador e lista por dia no celular, "Sem data"; navegação Clientes · Calendário · Mensagens no painel
   - [x] 4b. Trello ↔ sistema
     - [x] Trello → sistema (versão 0.8.0, migração `20261011000000`): cadastro do cliente escolhe o quadro; `/api/trello/sincronizar` cria rascunhos dos cartões das listas de entregas, atualiza título/data (formato só em rascunho), etapa e link do cartão em `conteudos_internos`; rascunho vazio some quando o cartão sai, o resto fica com aviso; sincroniza ao abrir o calendário e pelo botão
     - [x] Sistema → Trello (versão 0.8.0, migração `20261012000000`; testado no ar em 06/10/2026 no "quadro - teste", ligado ao cliente victordev: etiquetas AGUARDANDO APROVAÇÃO e APROVADO e comentário da aprovação funcionando; o anexo do link e o comentário do pedido de ajuste ficam para conferir no uso)
       - Enviar ao cliente: etiqueta AGUARDANDO APROVAÇÃO (sai quando o cliente decide ou a Bea retira)
       - Aprovado: etiqueta APROVADO e comentário "Sistema de aprovação: ✦ Aprovado por …"
       - Pedido de ajuste: comentário com o texto (áudio/imagem: aviso para ver no sistema)
       - Link "Abrir no sistema de aprovação" anexado ao cartão só com `SITE_URL` (site publicado)
       - Disparado pela página depois da ação (`/api/trello/refletir`), que lê o estado no banco; sem repetir comentário
     - [x] Cartões com POSTADO (de antes do sistema): só registro no calendário, sem envio ao cliente
     - Quadros das clientes (vistos em 06/10/2026): "comunicação - casa coelho", "comunicação | j.franco", "comunicação | le bel"; listas por mês e "[FEED] semana um…cinco"; cartão sem título com capa = separador de semana
     - Padrão combinado: data e formato no título do cartão ("13/10 · Reels · Título", como já faz o Casa Coelho); a "Data de entrega" do Trello fica livre para os prazos internos da Bea
     - Etiquetas de etapa (GRAVAR, GRAVADO, EDITAR, CRIAR ARTE, AGUARDANDO APROVAÇÃO, PROGRAMAR, PROGRAMADO, POSTADO) viram a etapa no sistema, só para a Bea (em `conteudos_internos`)
     - Trello → sistema: título, data, formato e etapa; nunca mexe em situação, mídias e legenda
     - Sistema → Trello: a definir (ex.: etiqueta/comentário quando o cliente aprova, link do conteúdo no cartão)
     - Precisa: chave e token da API do Trello da conta da Bea (no `.dev.vars`) e a Bea renomear os cartões do J.Franco e da Le Bel no padrão
   - [x] 4c. Tempo real com o webhook do Trello (versões 1.1.0 e 1.1.1; testado no ar em 06/10/2026: cartão renomeado no "quadro - teste" chegou ao sistema em segundos, com o sistema fechado)
     - O Trello avisa `/api/trello/webhook` a cada mudança num quadro ligado e o sistema sincroniza só aquele quadro (título, data, formato, lista, etapa, cartão saindo); comentários, anexos, descrição e arrastar na mesma lista não disparam
     - Assinatura de cada aviso conferida com `TRELLO_API_SECRET` (precisa estar nas variáveis do Pages); responde na hora e sincroniza em seguida
     - Webhooks criados/removidos por `/api/trello/webhooks`: depois de salvar um cliente com o quadro mudado e depois de cada sincronização do Calendário; quadro desligado responde 410 e o Trello apaga o webhook sozinho
     - Sincronização movida para `functions/_lib/trello-sincronizar.js` (a mesma no botão e no webhook)
5. [x] **Exclusão automática das mídias e espaço usado no painel** (versão 0.9.0, migração `20261013000000`)
   - [x] R2 ativado na conta da BeaCreative: bucket `beacreativeco-midias` (Standard, sem acesso público), alerta de orçamento de US$ 1 e de uso em 9 GB
   - [x] Pastas `trabalho/`, `aprovados/`, `vitrine/`; arquivos novos já nascem na pasta da situação; `/api/conteudo/organizar` move ao mudar de situação (chaves antigas, sem pasta, continuam funcionando)
   - [x] Prazos: `aprovados/` 30 dias depois da aprovação; `vitrine/` nunca; `trabalho/` sem regra; uploads incompletos cancelados depois de 1 dia
   - [x] "Arquivo expirado, veja no Drive" na prévia, no editor e na conversa (pela data ou quando o arquivo dá 404)
   - [x] Espaço usado na página Clientes, com aviso a partir de 8 GB
   - [x] Testado no bucket local: aprovar move para `aprovados/` com validade de 30 dias; voltar desfaz; arquivo de outro conteúdo não é tocado; "expirado" na prévia e na conversa
   - [x] Lifecycle Rules criadas no R2 (06/10/2026): `apagar-aprovados` (prefixo `aprovados/`, 30 dias depois do upload) e uploads incompletos cancelados depois de 1 dia (bucket inteiro)
   - [x] Binding `MIDIAS` do bucket com o projeto do Pages (na publicação); testado no ar: upload em `trabalho/` e aprovação movendo para `aprovados/`
5b. [x] **Excluir cliente** (versão 0.10.0, migrações `20261014000000` e `20261015000000`)
   - Também para quem nunca recebeu convite (sem login para suspender)
   - Botão "Excluir cliente" na página do cliente, só com o acesso suspenso
   - Confirmação forte: digitar o nome do cliente, aviso de que não dá para desfazer, e o que vai ser apagado (conteúdos, conversas, arquivos e o espaço liberado)
   - Apaga login, conteúdos, conversas e todos os arquivos dele no R2 (todas as pastas)
   - Vitrine: se houver conteúdos na vitrine, a Bea escolhe manter (o cadastro fica arquivado, sem login, só para a vitrine) ou apagar junto
   - No servidor (`/api/clientes/excluir`), com a chave de serviço, conferindo que é a admin; o Trello não é tocado
   - Testado no bucket local: apagar tudo (nada sobra no banco nem no R2), manter a vitrine (cadastro arquivado, conteúdo e arquivo da vitrine ficam), cliente ativo barrado na tela e no servidor
   - O teste achou uma falha da 0.9.0, corrigida na migração `20261015000000`: `mensagem_valida` recusava arquivos da conversa com a pasta na frente (imagem e áudio na conversa não enviavam)
5c. [x] **Perfil da Bea** (no padrão do menu do avatar do LAEG-BIO; versão 1.2.0, migração `20261016000000`, já rodada)
   - **Falta testar com login:** foto, nome, dados da agência, troca de senha e troca de e-mail (esta só no ar); nome e foto da Bea na conversa do cliente
   - Junto: "Entrar com o Google" no login (embaixo do Entrar), só para quem já tem acesso e com o mesmo e-mail; Google configurado no Supabase e testado em 07/10/2026
   - Foto ou iniciais no topo, abrindo o menu: nome e e-mail, "Meu perfil", "Sobre o sistema", "Sair"
   - Meu perfil: foto, nome, e-mail (dá para trocar, com confirmação no e-mail novo) e troca de senha
   - Dados da agência: nome, WhatsApp, Instagram e e-mail de contato (usados no envio do link e nos e-mails aos clientes, quando essas partes entrarem)
   - Foto e nome da Bea nos balões da conversa, do lado do cliente
5d. [x] **Perfil do cliente** (mesmo estilo; versão 1.3.0, migração `20261017000000`, já rodada)
   - **Falta:** rodar a migração no Supabase e testar no Preview (foto, nome, troca de senha, "Esqueci a senha atual"; nome e foto do cliente na conversa da Bea)
   - Menu do avatar nas páginas do cliente (foto ou iniciais): nome e e-mail, "Meu perfil", "Sobre o sistema", "Sair"
   - Meu perfil (`/cliente/perfil/`): foto (ou logo) e nome de quem aprova (`clientes.contato_nome` e `contato_foto_url`, nome pela função `salvar_meu_nome`); e-mail só leitura (quem troca é a Bea); troca de senha
   - Foto e nome nos balões da conversa, do lado da Bea (sem nome, o do cadastro), e "… aprovou" com o nome
   - A foto e o @ da prévia dos posts continuam os que a Bea cadastrou (o cliente não mexe)
   - `/api/perfil/foto` serve aos dois lados; excluir cliente apaga a foto dele do R2
   - Junto, nos dois perfis: "Esqueci a senha atual" (manda o link de criar senha), para quem só entrou com o Google ou pelo convite e nunca teve senha
5e. [x] **Prévia opcional** (versão 1.4.0; Bea e cliente; só front, sem migração; testada numa página local com arquivos de teste)
   - Testado no Preview, no editor da Bea (conteúdo com 1 imagem). **Falta:** conteúdo com vários arquivos e vídeo, e a página do cliente
   - Por padrão, os arquivos crus: imagens uma por vez (deslizar, sem moldura) e vídeo no player normal
   - Botão "Ver prévia" liga a simulação do Instagram (`previa-instagram.js`); "Ver arquivos" volta
   - Quem vê escolhe quais arquivos entram na prévia (não precisa ser todos juntos); os formatos seguem a escolha: 1 vídeo → Reels ou Story; 1 imagem → Post ou Story; 2 ou mais → Carrossel
   - A prévia abre no formato cadastrado pela Bea (se for possível com os arquivos), com seletor para comparar; nada disso grava no banco
   - "Ocultar interface" e "Áreas cobertas" (só Bea) continuam dentro da prévia
5f. [x] **Instalar o sistema como app** (versão 1.4.0; PWA, no padrão do LAEG-BIO; `instalar.js`, `sw.js`)
   - Testado no Preview (Chrome no computador: convite, "Agora não" pausando, item no menu) e o convite do iPhone simulado localmente. **Falta:** instalar de verdade no Android e no iPhone
   - `site.webmanifest` com `display: standalone`, nome "BeaCreative" e ícones da marca (comuns e maskable), mais um service worker mínimo (rede primeiro, nunca guarda `/api/`)
   - Convite depois do login: Chrome/Edge (Android e computador) usam o botão do navegador; iPhone no Safari mostra o passo a passo (Compartilhar → Adicionar à Tela de Início); Chrome no iPhone orienta abrir no Safari
   - "Fechar" (volta depois de 30 dias, como no LAEG) e "Não mostrar de novo"; nada aparece se já estiver instalado
   - "Instalar o sistema" no menu do avatar, para Bea e cliente, a qualquer momento (só quando dá para instalar)
5g. [x] **Enviar arquivos pro Trello e pro Drive** (versão 1.4.0; só a Bea, no editor; migração nova)
   - Botões ao lado de cada arquivo; depois de enviado mostra "✓ No Trello" / "✓ No Drive" (com link), e mandar de novo pede confirmação
   - Trello (plano grátis, anexo até 10 MB): pelo servidor, anexa no cartão do conteúdo (`trello_card_id`) a versão do sistema; acima de 10 MB anexa o link do arquivo no sistema
   - Drive: login do Google só com a permissão `drive.file` + Google Picker (a Bea escolhe a pasta de cada cliente uma vez); envio direto do navegador para o Google, na pasta do cliente (`drive_pasta_url`); manda o original se ele ainda estiver na página, senão pede para escolher o arquivo original (ou manda a versão do sistema, avisando)
   - Precisa: projeto no Google Cloud com Drive API e Picker API, OAuth client (origens da produção, do Preview e do localhost) e chave de API restrita aos domínios
   - Registro em `midias`: quando e o id do anexo/arquivo, e se foi o original (migração `20261018000000`, já rodada)
   - **Trello pronto e testado no Preview** (imagem como arquivo; vídeo de 15 MB como link; "de novo" com confirmação)
   - **Drive pronto** (`drive.js`, chave e ID do cliente em `config.js`): no Preview o botão aparece e o login do Google abre (app em modo de teste, com aviso "não verificado"). **Falta:** teste completo com a conta Google definitiva (autorizar, escolher a pasta no Picker, enviar, "✓ No Drive"); essa conta precisa estar em "Usuários de teste", ou o app publicado
5h. [x] **Avisar o cliente no WhatsApp** (versão 1.4.0; decisão de 07/10: só WhatsApp, mensagem simples)
   - Botão "Avisar no WhatsApp" no rodapé do editor enquanto o conteúdo está em aprovação: abre o `wa.me` no número do cadastro do cliente com "Oi, [nome]! Tem conteúdo novo pra você aprovar: “[título]”. Dá uma olhada aqui: [link]" (nova versão: "Tem uma nova versão de …")
   - Sem número no cadastro, o WhatsApp abre para escolher o contato. Link da página do conteúdo: logado, abre direto; sem login, entra e cai na lista
   - O `wa.me` abre o WhatsApp logado no aparelho de quem clica (o Business da Bea no celular, ou o WhatsApp Web com o número dela)
   - **Envio automático: pesquisado em 07/10/2026 e adiado** (decidir depois). Cloud API da Meta, modelo de mensagem aprovado (categoria utilidade, ~US$ 0,007–0,008 por mensagem no Brasil). Ou número novo só para o sistema (direto com a Meta, sem mensalidade) ou o mesmo número do Business da Bea (coexistência, em geral via parceiro BSP pago). Precisa de Portfólio empresarial na Meta; envio só pela produção
6. [ ] **Avisos por e-mail**
7. [x] **Publicação (versão 1.0.0, 06/10/2026):** R2, Cloudflare Pages, variáveis, subdomínio e URLs no Supabase; tag `v1.0.0` e Release no GitHub
   - Testado no ar: upload, pasta `trabalho/`, aprovação do cliente movendo os arquivos para `aprovados/`
   - Variáveis no Pages: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `TRELLO_API_KEY`, `TRELLO_API_SECRET`, `TRELLO_TOKEN` e `SITE_URL` (`https://clientes.beacreativeco.com.br`, liga o link do sistema nos cartões do Trello)

8. [ ] **Fase visual (só front-end, sem mudar regras nem banco)**: direção "Estúdio" aprovada em 07/10/2026, com modo claro e escuro (padrão: o do aparelho; escolha salva no aparelho). Comparação das direções: https://claude.ai/artifact/SS61pAWhiqnBXjeWUgpGa3. Uma área por vez, na `dev`, aprovada antes da próxima:
   - 8.1 [x] Tokens (`tokens.css`), claro e escuro (`tema.js`), "Aparência" no menu do avatar, botões e escala tipográfica; todos os pares de cor passam no WCAG AA
   - 8.2 [x] Navegação: topo espresso com abas e indicador da ativa; barra embaixo no celular (Bea e cliente); transições entre telas (View Transitions, indicador desliza)
     - Cliente: Para aprovar, Aprovados (`/cliente/?ver=aprovados`) e Perfil. **Falta:** ver a barra num celular de verdade e as páginas do cliente logado
   - 8.3 [x] Estados: esqueleto da própria tela no carregamento (lista, agenda, editor, calendário, perfil), telas vazias com ação (`data-aciona`), falha ao abrir com "Tentar de novo" (diz quando é falta de internet), avisos com ícone
     - **Falta:** ver a tela de falha de verdade (só aparece com erro de conexão)
   - 8.4 [x] Formulários e janelas: moldura do Estúdio nas janelas (cabeçalho espresso com a inicial, ✦ no canto, fio periwinkle; corpo que rola; rodapé fixo; folha no celular); "Editar cliente" em seções (Marca e contato, Acesso, Drive e Trello, Combinado); "Excluir cliente" com a mesma moldura em vermelho; campos de 48px com anel no foco em todos os formulários
   - 8.4b [x] Revisão de contraste (WCAG AA) nas páginas do cliente, nos dois modos: menu do perfil, bordas de campos (3:1), 28 textos esmaecidos com opacidade passaram a `--cor-texto-2`, botões desativados com cor própria, placeholders; "Adicionar seu nome" no menu. **Falta:** rodar a auditoria nas telas da Bea
   - 8.4c [x] Ações dos arquivos no editor: ordem/baixar/remover em botões de ícone 44px com dica, Remover com confirmação; Trello e Drive com ícones oficiais (`assets/img/marcas/`) e estados normal/enviando/enviado/erro; Sincronizar com o Trello com ícone girando
   - 8.4d [x] Etiquetas de situação coloridas em todo o sistema; trilha de navegação (`montarTrilha`, "‹ Voltar para …" no celular); "Abrir no Trello / Drive" no editor; prévia vazia com "Enviar arquivos"; formato escolhido com ✓. **Proposta pendente:** nova ordem do editor
   - 8.5 [ ] Telas do cliente e microinteração do ✦ Aprovado
   - 8.6 [ ] Demais telas da Bea (editor, calendário, mensagens, perfil)

9. [x] **Conversa por cliente** (pedido de 07/10/2026; plano e rascunhos: https://claude.ai/artifact/X67MYmy3D7DndaGdX91jaw). A conversa sai da tela do conteúdo e vira uma só por cliente, na aba Mensagens; cada mensagem pode carregar o conteúdo de que fala
   - [x] Entrega 1: conversa por cliente (migração `20261019000000`, já rodada; compatível com a 1.5.1 no ar)
     - Banco: `mensagens.cliente_id` (preenchido nas antigas pelo conteúdo), `conteudo_id` opcional (conteúdo excluído: a mensagem fica), `so_bea` (escrita num rascunho: o cliente nunca vê; conteúdo retirado da aprovação: a conversa continua visível), `leituras_cliente`, `marcar_conversa_do_cliente_lida`, `conversas_por_cliente`
     - Bea: `/admin/mensagens/` com lista de clientes (foto, nome, última mensagem com "…", data, não lidas, busca) e conversa ao lado; no celular, lista → conversa em tela cheia, sem topo nem barra de baixo
     - Cliente: aba Mensagens (`/cliente/mensagens/`) com a conversa direto e o número de não lidas na barra
     - Cartão do conteúdo no balão (miniatura, título, situação; abre o conteúdo); aprovação com o título; apagadas seguidas viram "N mensagens apagadas"; balões até 80%, sem rolagem lateral; onda do áudio na largura do balão; a conversa fica no fim quando a tela muda (teclado, página aparecendo)
     - Imagem e áudio sem conteúdo vão para `conversa/<cliente_id>/` (30 dias). **Falta:** criar no R2 a regra `apagar-conversa` (prefixo `conversa/`, 30 dias)
     - Testado com dados de exemplo (computador e 375px). **Falta:** testar no Preview com o victordev e num celular de verdade (teclado no Android e no iPhone)
   - [x] Entrega 2: conteúdos na conversa (só front, sem migração)
     - Clipe na conversa inteira: "Imagem" ou "Conteúdo" (lista dos conteúdos do cliente, fora rascunho; folha embaixo no celular); o conteúdo escolhido fica em cima da caixa e vai com a próxima mensagem (texto, áudio ou imagem, que sobe na pasta do conteúdo)
     - "Pedir ajuste" na tela do conteúdo do cliente abre `/cliente/mensagens/?conteudo=…&ajuste=1`: conversa inteira com o conteúdo anexado como "Pedido de ajuste"; a próxima mensagem vai por `pedir_ajuste` (recarregar não reabre o pedido)
     - Conversa filtrada: `/admin/mensagens/?cliente=…&conteudo=…` e `/cliente/mensagens/?conteudo=…`, com a faixa "Só [título] · Ver tudo"
     - Avisos no meio da conversa: "✦ … aprovou “título”" e "… pediu ajuste em “título”" (antes do balão do pedido); o cartão atualiza a situação quando chega aprovação ou pedido
     - Testado com dados de exemplo em 375px. **Falta:** testar no Preview (pedido de ajuste de verdade, com texto, áudio e imagem, e o comentário no Trello)
   - [x] Entrega 3: tela do conteúdo sem chat (só front)
     - Editor da Bea e página do cliente: no lugar da conversa, o último pedido de ajuste (data, texto cortado em 4 linhas, ou aviso de áudio/imagem) e "Conversar sobre este conteúdo (N)", que abre a conversa filtrada (`resumo-conversa.js`, em tempo real)
     - No editor, aprovação ou pedido de ajuste chegando continua atualizando a situação na hora; link antigo com `#conversa` leva à conversa filtrada
     - A seta de voltar da conversa filtrada volta para a tela do conteúdo de onde se veio
     - Testado com dados de exemplo em 375px. **Falta:** testar tudo no Preview com o victordev e num celular de verdade; regra `apagar-conversa` no R2
   - Na subida para produção: MINOR (1.6.0), mudança visível sem mudar o jeito de aprovar

10. [x] **Notificações push** (pedido de 07/10/2026, depois da conversa por cliente da 1.6.0): avisos na barra do celular e do computador mesmo com o app fechado (Web Push, service worker e chaves VAPID). Plano aprovado em 07/10/2026 (aviso de prazo às 9h; aprovação avisa sempre, separada da mensagem)
   - Quando avisa:
     - Bea: mensagem nova de cliente (título = nome do cliente), pedido de ajuste e aprovação
     - Cliente: mensagem nova da Bea (título "BeaCreative"), conteúdo liberado para aprovação (novo ou nova versão) e prazo de aprovação vencendo amanhã
     - Prévia curta no corpo; tocar abre direto a conversa (`/admin/mensagens/?cliente=`, `/cliente/mensagens/`) ou o conteúdo
     - Conversa aberta e em foco na tela: não avisa de novo; avisos da mesma conversa se substituem (não empilham)
   - Disparo sempre no servidor, mesmo quando a mensagem é gravada direto no Supabase:
     - Gatilhos no banco (`pg_net`) em `mensagens` (INSERT) e `conteudos` (situação mudando para `em_aprovacao`) chamam `POST /api/push/evento` com um segredo no cabeçalho; o endereço e o segredo ficam no Vault do Supabase (fora do Git)
     - O banco chama só a produção (o Preview usa o mesmo banco): nada dispara duas vezes, e `/api/push/evento` recusa fora da produção (`ehProducao`)
     - Prazo: `pg_cron` todo dia às 9h (Brasília) chama `POST /api/push/prazos`; `conteudos.prazo_avisado_em` evita aviso repetido
   - Envio: Web Push feito à mão com WebCrypto nas Functions (criptografia `aes128gcm` e assinatura VAPID ES256; sem pacote npm, porque as Functions não têm build). Aparelho que responde 404/410 é apagado sozinho
   - Banco: tabela `push_aparelhos` (user_id, endpoint, chaves, nome do aparelho, criado/último uso), RLS: cada um vê e apaga só os seus
   - Permissão: só no botão "Ativar notificações", nunca sozinha. iPhone: só com o sistema instalado na tela de início (iOS 16.4+); fora dele, explica como instalar
   - Perfil (Bea e cliente): seção "Notificações" com ligar/desligar neste aparelho, "Enviar notificação de teste" e a lista dos aparelhos com "Remover". Na aba Mensagens da Bea, "Avisar no navegador" vira o mesmo "Ativar notificações"
   - Segredos: `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` e `PUSH_SEGREDO` como Secret no Cloudflare (Production e Preview) e no `.dev.vars`; a chave pública VAPID vai em `config.js`
   - [x] Entrega 1: chaves, tabela, envio, service worker, seção Notificações e teste (só o "Enviar notificação de teste" dispara)
     - `functions/_lib/webpush.js`: criptografia conferida byte a byte com o exemplo da RFC 8291 e assinatura VAPID verificada com a chave pública
     - Migração `20261020000000` (`push_aparelhos` + `registrar_aparelho`); `POST /api/push/teste`; `sw.js` mostra o aviso e abre a tela ao tocar (no Safari sempre mostra: o WebKit cancela quem recebe push sem aviso)
     - `notificacoes.js`: ativar (permissão só no toque), desligar, testar, lista de aparelhos com "Remover"; ao abrir uma página logada confirma a inscrição; "Sair" tira o aparelho da conta
     - Aba Mensagens da Bea: "Avisar no navegador" virou "Ativar notificações"
     - Chave pública em `config.js`; `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` e `PUSH_SEGREDO` gerados no `.dev.vars`
     - Migração rodada e Secrets gravados (Production e Preview, pelo `wrangler pages secret put`, direto do `.dev.vars`). Testado no Preview em 07/10/2026: teste chegou no Chrome do Android (victordev) e no Chrome do Windows (Bea). **Falta:** iPhone com o sistema instalado
   - [x] Entrega 2: avisos automáticos de mensagem, aprovação, pedido de ajuste e conteúdo liberado (migração `20261021000000`, rodada)
     - Mudança no plano: em vez do Vault, o endereço e o segredo ficam em `push_destinos` (RLS, sem acesso para anon/authenticated), gravada pela chave de serviço; ninguém copia segredo à mão
     - `push_eventos` reserva cada aviso uma vez só: o banco chama a produção e o Preview, e o Preview só envia para os clientes de teste (`PUSH_SO_CLIENTES`, Secret só no Preview, com o id do victordev)
     - `POST /api/push/evento` confere o segredo, relê a linha no banco, responde 202 na hora e envia depois (`waitUntil`)
     - Com push ativo no aparelho, a aba da Bea não manda mais o aviso local do navegador (não sai em dobro)
     - Testado no Preview em 07/10/2026 (Bea no Chrome do Windows, victordev no Chrome do Android): mensagem nos dois sentidos, áudio, conteúdo novo, nova versão, pedido de ajuste e aprovação; com o app fechado
   - [x] Entrega 3: prazo vencendo amanhã (migração `20261022000000`, rodada; `pg_cron` às 12h UTC = 9h de Brasília, job `push-prazos`, chama `/api/push/evento` com `{ tipo: 'prazos' }`)
     - Um aviso por conteúdo e prazo ("vence amanhã às HH:MM"); prazo mudado avisa de novo
     - Testado no Preview em 07/10/2026 disparando à mão (prazo do conteúdo de teste do victordev posto para 08/10 às 18h): chegou no Android
   - **Falta:** iPhone com o sistema instalado; conferir o primeiro aviso de prazo de verdade às 9h (no ar desde a 1.7.0)
11. [x] **Instalar no iPhone por qualquer navegador** (pedido de 07/10/2026; a Bea usa o Chrome)
   - `navegadorIos()` no `instalar.js` lê o navegador (Safari, Chrome/CriOS, Edge/EdgiOS, Firefox/FxiOS) e a versão do iOS; o convite e o "Instalar o sistema" do menu mostram o caminho de cada um até "Adicionar à Tela de Início"
   - Safari como alternativa só no iOS anterior ao 16.4 ou em navegador sem a opção (app do Google, navegadores internos do Instagram/Facebook etc.)
   - Lembrete no convite: instalado, abre pelo ícone e as notificações funcionam igual, qualquer que seja o navegador
   - Testado com user agents reais de cada navegador. **Falta:** conferir num iPhone com o Chrome
12. [x] **Notificações à vista** (pedido de 07/10/2026; `sino.js`)
   - Sino no topo, ao lado da foto, em todas as telas: pontinho de alerta enquanto não estiver ativado; depois, o número de novidades. Tocar abre o painel com o convite e a lista de novidades (decisão de 07/10: lista, não só o número): mensagens não lidas por conversa (Bea: com "Pediu ajuste"/"Aprovou" quando for o caso); cliente: também os conteúdos esperando aprovação
   - Faixa no topo das telas iniciais (`/admin/` e `/cliente/`) enquanto não estiver ativado: "Ativar" e "Agora não" (esconde por um dia, guardado no aparelho)
   - Menu do perfil: "Notificações" com o status ("Ativadas ✓" leva à seção do Meu perfil; "Ativar" ativa na hora)
   - Permissão bloqueada: os mesmos lugares mostram "Como liberar", com o passo a passo do aparelho (iPhone, Android no navegador ou instalado, Chrome/Edge, Firefox, Safari no Mac) e "Já liberei"
   - iPhone sem instalar: os mesmos lugares levam ao "Como instalar"
   - Um convite por vez: com a faixa na tela, o convite automático de instalar espera outra visita
   - A seção completa continua no Meu perfil (`#notificacoes`)
   - Testado com dados de exemplo no computador e em 375px. **Falta:** testar no Preview (ativar pelo sino, pela faixa e pelo menu; bloquear e liberar)

13. [x] **Conversa dentro da tela do conteúdo** (pedido de 09/10/2026: a cliente gostou de ver o conteúdo enquanto escreve; só front, sem migração; `tela-conteudo.js`, sai o `resumo-conversa.js`)
   - Computador: prévia à esquerda (rola sozinha, com "✦ Aprovado" e "Pedir ajuste" presos embaixo) e a conversa daquele conteúdo à direita, na altura da tela, com a caixa de escrever fixa embaixo
   - Celular: abas "Prévia | Conversa" no topo, com o número de não lidas; na Conversa, tela cheia (acompanha o teclado) e a miniatura do conteúdo fixa em cima; tocar abre a prévia ampliada por cima (carrossel navegável, vídeo tocando) e fechar (ou o voltar do celular) volta para a conversa no mesmo ponto
   - "Pedir ajuste" abre a conversa com o pedido pronto para escrever ou gravar; a situação muda na hora
   - Bea: abas "Editar | Conversa" no editor (a conversa não se mistura com arquivos e legenda); em rascunho, aviso de que o cliente não vê; aprovação ou pedido chegando atualiza a situação
   - Aba Mensagens continua igual (tudo junto, com o cartão de cada conteúdo): é a mesma conversa
   - Mensagens só contam como lidas com a conversa à vista (na aba Prévia do celular, não)
   - Correções: `#app` não fica mais com `transform` depois da entrada (prendia os elementos fixos); balões até 80%, nada passa da borda e sem rolagem lateral (conferido com link longo, palavra enorme, imagem e áudio)
   - Testado com dados de exemplo em 390px e no computador (cliente e Bea). **Falta:** testar no Preview com o victordev e num celular de verdade (teclado no Android e no iPhone)
   - Na subida para produção: MINOR (1.9.0), mudança visível sem mudar o jeito de aprovar
   - [x] Ajuste de 09/10/2026 (celular do cliente): no lugar das abas, uma página só que rola. Prazo e prévia em cima; a conversa logo abaixo (as 6 mais recentes, "Ver mensagens anteriores" no topo dela sem pular a leitura, e a caixa de escrever no fim); "✦ Aprovado / Pedir ajuste" presos no pé
     - Teclado aberto: somem a barra de aprovação e a de navegação e a caixa fica logo acima do teclado; ao sair da caixa, voltam. Tocar em enviar não fecha o teclado
     - "Pedir ajuste" rola até a conversa e põe o cursor na caixa; mensagem nova com a pessoa lá em cima: "Nova mensagem ↓", que leva até ela; a conversa conta como lida quando o fim dela aparece na tela
     - Bea continua com as abas "Editar | Conversa" no celular; no computador nada muda
     - Modo cru da prévia: a imagem aparece inteira (contain), sem cortar, com fundo neutro em volta (a regra do post, "cover", vencia por vir depois no CSS)
     - Testado com dados de exemplo em 390px (print deitado no modo cru, conversa longa, mensagem chegando, teclado simulado). **Falta:** teclado de verdade no Android e no iPhone

14. [x] **Revisão de segurança e qualidade** (pedido de 24/10/2026, em etapas: acesso sem login, dados, scripts externos e CSP, acessibilidade, Biome e Knip, testes, Sentry)
   - [x] Etapa 1, acesso sem login: banco, funções e rotas negam quem não está logado (conferido no ar). O `anon` não tem mais nenhuma permissão de tabela, sequência ou função, nem nas que forem criadas depois (migração `20261024000000`, aplicada em 25/10/2026; desfazer em `supabase/desfazer/`)
   - [x] Etapa 2, dados: revisada (policies, funções security definer e endpoints). Correção: as datas da mensagem (`criado_em`, `editada_em`, `apagada_em`) agora são do servidor, e `arquivo_mb` só de 0 a 10 (migração `20261025000000`, aplicada em 25/10/2026). Fica para decidir: limite de envios de arquivo na conversa (hoje o cliente pode subir à vontade)
   - [x] Etapa 3, scripts externos e CSP: supabase-js fixo em 2.118.0 (Mediabunny já era fixo); scripts do login e do definir-senha saíram do HTML (`login.js`, `definir-senha.js`); CSP no `_headers`, testada em modo de teste no Preview (login, painel, editor, prévia, Drive, conversa) sem nenhum aviso e ligada pra valer em 25/10/2026. Junto: áudio com duração salva só carrega no play (sem 404 de arquivo sumido ao abrir a conversa) e o erro "Transition was aborted" ao trocar de tela rápido não aparece mais
   - [x] Etapa 4, acessibilidade: revisão do código feita (idioma, alt, rótulos, botões de verdade, contraste nos tokens, foco, menos animação: tudo certo). Correções: campos criados pelo JS com `name` (aviso do Chrome "form field should have an id or name") e contorno de foco nos itens de menu (conversa, perfil, sino). axe-core (WCAG 2.2 AA + boas práticas) no Preview, logado como Bea, em desktop: Clientes, cliente, calendário, mensagens, perfil e conteúdo (Editar, Conversa e Ver prévia) sem nenhuma violação, fora o h1 escondido na aba Conversa (corrigido com título só para leitor de tela). Teclado no menu do perfil ok (setas, contorno, Esc devolve o foco). Telas do cliente (lista, conteúdo, Ver prévia, mensagens, perfil) também sem violação, fora o h1 que faltava em Mensagens (corrigido igual). Não rodado em 375px (o axe confere código e contraste, que não mudam com a largura)
   - [x] Etapa 5, Biome e Knip: Biome 2.2.4 (lint, via npx, sem instalar) achou um bug de verdade: mandar imagem na conversa falhava sempre desde a 0.9.0 (`const arquivo` dentro do `for (const arquivo ...)` em `enviarImagens`), corrigido. O resto é estilo (forEach com retorno, `var` no tema.js, que é de propósito) e ficou. Knip não roda sem package.json: busca própria de exports e arquivos sem uso não achou código morto (19 exports usados só no próprio arquivo, inofensivos)
   - [x] Etapa 6, testes: `node --test "testes/*.test.js"` (sem instalar nada), 20 testes: chaves do R2 (inclusive tentativas com `..`), títulos e webhook do Trello, cifrar() do push contra a RFC 8291, regras de arquivo por formato e formato do CHANGELOG. Conferido que pegam erro (duas falhas plantadas, as duas acusadas). Fica de fora: RLS e funções do banco (precisam de um banco de teste)
   - [x] Etapa 7, Sentry: código pronto no Preview (`erros.js`, `/api/erros/config`, CSP, teste da limpeza de dados). Sem Session Replay, sem dados pessoais, só produção e Preview. `SENTRY_DSN` gravado pelo wrangler em Production e Preview (25/10/2026). Erro de teste no Preview com id, e-mail e `?id=` na mensagem: saiu com `<id>`, `<email>`, URL sem query, sem usuário e só o User-Agent. Na produção desde a 1.9.4 (25/10/2026)
   - Decisão de 24/10/2026: `/api/midia` continua sem login (chave impossível de adivinhar). **Links assinados, com validade, entram junto com a API da Meta** (envio automático no WhatsApp, item 5h), que vai precisar deles. Por enquanto, só o cache dos arquivos da conversa (áudio e imagem) caiu de 1 ano para 1 dia no navegador
   - `mensagem_valida` de 4 parâmetros fica: `pedir_ajuste` ainda usa
   - Realtime: o sistema usa só Postgres Changes (nada de Broadcast ou Presence). Desligar canal público no Supabase: decidir depois

15. [x] **Supabase de desenvolvimento** (concluído em 26/10/2026) (pedido de 25/10/2026; **pré-requisito da Fase 2**, antes de qualquer entrega nova da Fase 2): hoje o Preview usa o mesmo banco e o mesmo R2 da produção, então não dá para testar regras de acesso nem fluxos inteiros sem mexer em dados reais
   - [x] Criar um segundo projeto no Supabase só para desenvolvimento (`dwhpwlxnhxkmklrokxhq`, 25/10/2026, com a Bea de teste como admin)
   - [x] Rodar nele todas as migrações de `supabase/migrations/`, em ordem
   - [x] Apontar o Preview (e o localhost) para ele: URL e chaves nas variáveis do ambiente Preview do Cloudflare e no `.dev.vars`, e o `config.js` escolhendo o projeto pelo endereço
   - [x] Convite no banco de dev: o SMTP padrão do Supabase só entrega para a equipe do projeto, então fora da produção o "Enviar convite" gera o link e copia (abrir numa janela anônima)
   - [x] Testes de RLS (cada perfil só lê e escreve o que pode) rodando contra o banco de desenvolvimento: `testes/rls.test.js`, 8 testes (sem login, cliente, suspenso, escrita direta, `aprovar_conteudo`, conversa, tabelas do push, Bea), passando em 25/10/2026; conferido que acusa erro (falha plantada) e que não deixa sobra no banco
     - Ampliados em 25/10/2026 (14 testes; dois clientes, um suspenso e o anon): `pedir_ajuste`, editar/apagar mensagem (de outra pessoa e fora do prazo), marcar conversa como lida, `midias` e `push_aparelhos`. Falhas plantadas em mídias e aparelhos acusadas
     - **Achado:** cliente suspenso (`meu_cliente_id()` null) passava na checagem de dono de `minha_mensagem_alteravel` e editava/apagava mensagem de qualquer cliente (com o id); `marcar_conversa_do_cliente_lida` com o mesmo padrão. Correção: migração `20261026000000` (desfazer em `supabase/desfazer/`), aplicada no dev e na produção em 25/10/2026; os 38 testes passam
   - [x] Testes Playwright dos fluxos principais (login, enviar para aprovação, aprovar, pedir ajuste, conversa) no Preview: `e2e/fluxos.spec.js`, 4 fluxos × computador e 375px, 8 passando em 25/10/2026 (Playwright 1.64.0 fixo). Contas temporárias, apagadas no fim junto com os arquivos do R2 de dev (conferido: nada sobra no banco)
   - [x] R2 separado: bucket `beacreativeco-midias-dev`, ligado como `MIDIAS` só no ambiente Preview. Sem Lifecycle Rules, de propósito: é bucket de teste (decisão do Victor, 26/10/2026)
   - [x] `config.js`: banco de dev só em `dev.beacreativeco-clientes.pages.dev` e localhost; `clientes.beacreativeco.com.br` e `beacreativeco-clientes.pages.dev` são produção e o endereço do projeto novo na CSP do `_headers`. **Falta (Victor):** `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` e `TRELLO_QUADROS_TESTE` no Preview do Cloudflare e no `.dev.vars`
   - [x] Trava do Trello: fora do banco da produção, o servidor só mexe nos quadros de `TRELLO_QUADROS_TESTE` (ids separados por vírgula, variável do Preview e do `.dev.vars`); sem ela, nenhum. A lista de quadros do "Editar cliente" só mostra esses, e sincronizar, refletir e anexar recusam com aviso

## Plano do Supabase

Decisão de 26/10/2026: a produção fica no plano grátis do Supabase até um dos gatilhos abaixo. Sem backup automático no plano grátis, o banco tem um backup semanal próprio (proposta em https://claude.ai/artifact/ULBSX3PFUcKXTTK4UX2zHH, seção "Backup no plano grátis"), além do backup manual antes de cada migração na produção.

Mudar para o Supabase Pro quando acontecer o primeiro destes:

- [ ] Primeira agência pagante
- [ ] Banco acima de 400 MB (o limite do plano grátis é 500 MB)
- [ ] Qualquer pausa do projeto por inatividade

O uso do banco contra o limite de 500 MB entra no painel do dono (etapa 14 da proposta de várias agências). Pelas regras do Supabase (conferidas em 26/10/2026): projeto grátis pausa depois de 7 dias com pouca atividade; passar dos 500 MB não deixa o banco só leitura, mas a organização pode ter as chamadas bloqueadas (erro 402); o modo só leitura vem com 95% do disco de 2 GB.

### Backup semanal (opção A, escolhida em 26/10/2026)

Repositório privado `beacreativeco-backup` (GitHub Actions, domingo 3h): `pg_dump` de `public` e `auth` → restauração num Postgres temporário do workflow → contagens conferidas → só então cifra com a chave pública do age e envia ao bucket `beacreativeco-backups`. Regras no `CLAUDE.md`, seção "Backup do banco"; passo a passo no README do repositório do backup.

- [x] Código do workflow, dos scripts e do teste da conferência (pasta local `beacreativeco-backup`, ainda sem repositório no GitHub)
- [x] Migração `20261027000000_backup_leitura` (usuário só de leitura), com desfazer
- [x] Descoberto no dev (30/10/2026): o `backup_leitura` lê 14 de 14 tabelas de `public`, mas só 16 de 27 do `auth`. As 11 que faltam são do `supabase_auth_admin` (passkeys, recuperação de MFA, servidor OAuth, SCIM), vazias no dev e na produção. Decisão: ficam fora do dump, com trava que para o backup se alguma tiver linha (migração `20261030000000_backup_contagem_excluidas`, com desfazer; lista em `scripts/tabelas-excluidas.txt` do repositório do backup; teste em `testes/backup.test.js`)
- [ ] Restauração sem as 11: **código pronto, falta testar no dev**. Conferido no catálogo do dev (30/10/2026): só uma chave estrangeira aponta para elas (`auth.sessions` → `auth.oauth_clients`) e nenhuma sequência. A chave fica no dump; só as restaurações de teste (workflow e `restaurar-no-dev.sh`) a pulam, pela lista do `pg_restore -l` com as chaves buscadas no catálogo da origem (`fks-excluidas.txt` dentro do backup). Chave buscada que não aparece na lista: para. O formato da lista do `pg_restore -l` só se confirma com um dump de verdade (item d do script abaixo)
- [ ] Teste no dev (a `20261027000000` e o `\password` já foram; falta conferir que a `20261030000000` rodou): `scripts/testar-backup-leitura-dev.ps1` do repositório do backup (leitura, trava, dump sem as 11, formato da lista do `pg_restore`, não escreve e `testes/backup.test.js`); depois, a falha plantada do `backup.test.js`
- [ ] Contas (Victor, um passo de cada vez): chave do age, repositório privado, bucket, token do R2, secrets, aviso de falha por e-mail
- [ ] Primeira rodada com alvo `dev`; depois a migração na produção (com "pode subir pra produção") e a primeira rodada com alvo `producao`

**Teste de abertura e restauração, de 3 em 3 meses** (no computador do Victor, passo a passo no README do repositório do backup: abrir um backup com a chave privada e restaurar no banco de dev em esquemas separados). Anotar aqui a data e o resultado:

- [ ] Primeiro: na semana seguinte ao primeiro backup da produção
- [ ] 26/01/2027
- [ ] 26/04/2027
- [ ] 26/07/2027
- [ ] 26/10/2027

## Já pronto antes deste roadmap

- Login da Bea e dos clientes, com suspensão
- Cadastro de clientes com convite por e-mail
- Conteúdos no painel: agenda do cliente e editor (formato, legenda, data, Drive, observação interna, enviar e retirar da aprovação)
- Upload de imagens e vídeos em partes para o R2 (bucket local)
- Compressão no navegador antes de subir (imagem JPEG até 1080 × 1920, vídeo H.264 até 1080p)
