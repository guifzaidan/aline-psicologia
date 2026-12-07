@AGENTS.md

# Aline Psicologia

Gestão de pagamentos dos pacientes de uma psicóloga: cadastro do paciente (nome, nascimento, CPF, WhatsApp,
endereço com CEP automático), valor e duas agendas próprias de cada um (semanal, quinzenal ou mensal): a de
atendimento (sessões com presença) e a de cobrança; acompanhamento dos vencimentos e aviso de quem cobrar. Uso só da psicóloga, celular em primeiro lugar.

Next.js 16 (App Router, `cacheComponents`), React 19, Tailwind v4, Radix, motion, Lucide, Turso/libsql, web-push.

## Arquitetura

- **Telas**:
  - `/` painel: saudação e a seção **pacientes** (o usuário tirou do painel, em 22/11/2026, os indicadores do
    mês, o "cobrar agora", os próximos 7 dias e o recebido por mês; as cobranças ficam no sino e em `/cobrancas`):
    - indicadores: total, ativos, inativos, inadimplentes;
    - mapa de calor dos atendimentos em 16 semanas (`lib/mapa-calor.ts`, com teste) e a frequência de
      comparecimento (`lib/presenca.ts`, com teste);
    - colunas por dia da semana, barra por frequência (das sessões) e lista de quem está em atraso.
    - "Atendimento" é cada sessão marcada como "compareceu" (pedido do usuário em 07/12/2026: frequência de
      comparecimento no lugar da de pagamento). Faltas vão no balão do mapa.
  - `/agenda?semana=AAAA-MM-DD`: a semana (segunda a domingo) com o resumo da presença e um cartão por dia,
    cada sessão com "Faltou" / "Compareceu" e o menu (desmarcou, tirar a marcação, abrir ficha).
  - `/pacientes`: cartões, busca, ativos/inativos.
  - `/cobrancas?mes=AAAA-MM`: resumo e **um cartão só** com as cobranças do filtro, no mesmo formato de linha do
    "cobrar agora" (data em pílula; no celular a data vai na linha de apoio).
  - Gráficos de colunas sempre por `painel/grafico-colunas.tsx`.
  - Cabeçalho sempre por `CabecalhoPagina` (pedido do usuário em 24/11/2026: nada muda de lugar entre páginas).
    A página só passa `ferramentas` (busca, mês), que ficam à esquerda; o sino e o "Novo paciente" são do
    cabeçalho e ficam sempre por último, no mesmo canto. Controles alinhados pelo topo, na linha do título
    (44px), com ou sem apoio. O `<main>` reserva o espaço da barra de rolagem (`scrollbar-gutter: stable`).
    O esqueleto (`Cabecalho` em `esqueletos.tsx`) espelha isso.
- **Foto e sexo do paciente**:
  - A foto é recortada em quadrado e reduzida no aparelho (`lib/foto.ts`, 320px WebP) e guardada no banco como
    data URL (coluna `foto`).
  - As listas nunca carregam a foto: vai só a versão (`foto_versao` = `atualizado_em`) e o endereço vem de
    `urlFoto(id, versao)`, servido por `/api/pacientes/[id]/foto` (com sessão, cache imutável).
  - `Avatar` recebe `foto`; sem foto, mostra as iniciais.
  - O sexo é `'F' | 'M'` (opcional), no segmentado da ficha.
  - Coluna nova em tabela existente: `COLUNAS_NOVAS` em `lib/servidor/schema.ts`, aplicada por ALTER na primeira
    consulta.
- **Perfil no painel** (`lib/perfil.ts`, com teste), dos pacientes ativos: sexo em rosca (`painel/rosca.tsx`),
  faixa etária em colunas e idade média.
- **Estado vazio**: sempre `ui/vazio.tsx` (`Vazio`: ilustração animada, título, texto e ação opcional; `compacto`
  dentro de cartões). Nunca um parágrafo solto de "nada aqui".
  Cada página é um Server Component com o conteúdo atrás de `<Suspense>` (lê sessão e banco no pedido).
- **Casca** (`components/casca/casca.tsx`): uma árvore só. Desktop (>= 960px) é a janela arredondada com menu
  lateral **retraído por padrão** (76px, só ícones), que abre por cima do conteúdo com o mouse e pode ser fixado
  pelo alfinete (empurra o conteúdo; lembrado no aparelho em `localStorage` `aline_menu` e aplicado em
  `<html data-menu="fixado">` por script antes da pintura). Tudo em CSS (`.menu`, `.menu-espaco` e a variante
  `menu-aberto:` em `globals.css`); itens do menu mostram o texto com `menu-aberto:opacity-100`. Celular/tablet tem topo (marca, sino, ajustes) e barra de baixo em pílula só com ícones: painel, pacientes,
  "+" preto no meio, agenda e cobranças (com a contagem). Pedido do usuário em 22/11/2026; o ajustes subiu para
  o topo em 07/12/2026, quando a agenda entrou na barra.
  Sino, contagem e conta vêm do servidor como slots (`casca/servidor.tsx`, `lib/servidor/casca.ts` com `cache`).
  A lista do sino é renderizada no servidor: atualiza sozinha após `refresh()`.
- **Painéis** (`components/acoes-app.tsx`): paciente (novo/ficha), pagamento e ajustes, abertos de qualquer
  tela por `useAcoesApp()`. Paciente e pagamento só montam depois da primeira abertura (usam a data de hoje,
  que não pode entrar na casca estática).
- **Dados** (`lib/servidor/`): `banco.ts` (libsql; schema em `schema.ts` aplicado sozinho na primeira consulta),
  `dados.ts` (leituras e geração das cobranças), `push.ts`, `sessao.ts`. Escritas em `app/acoes.ts` (Server
  Functions, validadas com zod, sempre `exigirSessao()` e `refresh()` no fim).
- **Troca de página instantânea** (pedido do usuário em 28/11/2026): as leituras das telas (`telaPainel`,
  `telaPacientes`, `telaAgenda`, `telaCobrancas` em `dados.ts` e `resumoCasca`) são `'use cache: private'` com
  `cacheLife('minutes')`. Não ficam no servidor, mas vão junto no pré-carregamento dos links (App Shell), então
  o clique não vai ao servidor. O `refresh()` das ações limpa esse cache do aparelho.
  - Nada de `connection()`, `hoje()`, `horaAgora()` ou `Date.now()` fora dessas funções nas páginas (a hora e o
    mês padrão vêm nos dados): isso tira a tela do pré-carregamento e o clique volta a esperar o servidor.
  - `/cobrancas` lê `?mes=` e `/agenda` lê `?semana=` (dado da URL, fora do App Shell): todo link para lá
    leva `prefetch`.
  - Em `next dev`, o `'use cache: private'` fica na memória do servidor e o carregamento de página inteira pode
    vir com o dado anterior (o novo é gerado por trás). Em produção não. Não é defeito de tela.
  - Nas leituras, `garantirCobrancas` (cobranças e sessões, no máximo a cada 5 min por instância); o cron usa
    `sincronizarAgendas` direto. O schema confere tudo numa consulta só (`schema.test.ts`).
- **Cobranças**: uma linha por vencimento (único por paciente + data). `sincronizarCobrancas` cria as que
  faltam até o fim do mês que vem (ou do mês visto) e roda a cada leitura e no cron. Editar o paciente apaga as
  em aberto de hoje em diante e refaz; vencidas não pagas ficam (são dívida); pagas e dispensadas nunca mudam.
  "Não cobrar esta" (dispensada) é para falta combinada ou férias: não apaga, só tira da cobrança.
- **Sessões** (tabela `sessoes`, uma por paciente + data, `presenca` compareceu/faltou/desmarcou ou NULL):
  nascem da agenda de atendimento do paciente (`sessao_frequencia`, `sessao_dia`, `sessao_inicio`, `sessao_hora`;
  NULL = segue a de cobrança, paciente de antes da agenda) como as cobranças, mas nunca antes da semana atual
  para quem ainda não tem nenhuma (`inicioSessoes`). Editar o paciente apaga as sem presença de hoje em diante e
  refaz; marcadas ficam. Compareceu/faltou só a partir do dia (`marcarPresenca`). Taxa = compareceu sobre
  compareceu + faltou (desmarcar com antecedência não conta). Na ficha, "Cobrar no dia da sessão" (ligado por
  padrão) manda a agenda de atendimento também como a de cobrança; não é guardado, a ficha liga sozinha quando
  as duas agendas são iguais. Presença é independente do pagamento.
- **Agenda** (`lib/agenda.ts`, com teste): semanal no dia da semana, quinzenal de 14 em 14 dias a partir de
  `inicio`, mensal no dia (31 cai no último dia dos meses curtos). Mudou a regra, mudou o teste.
- **Hoje** é sempre o de `America/Sao_Paulo` (`lib/calendario.ts`), também no servidor.
- **Aviso diário**: Vercel Cron às 11h UTC (8h de Brasília, `vercel.json`) chama `/api/cron/lembretes` com
  `CRON_SECRET`; manda Web Push para os aparelhos inscritos (Ajustes > Ativar neste aparelho). Chaves VAPID das
  variáveis ou geradas e guardadas no banco na primeira vez. No iPhone, só com o app na Tela de Início.
- **WhatsApp**: botão "Cobrar" abre `wa.me` com a mensagem do modelo dos Ajustes (`{nome}`, `{valor}`,
  `{vencimento}`, `{pix}`; `lib/mensagem.ts`).
- **Acesso**: senha única (`SENHA_ACESSO`), cookie `ap_sessao` assinado com HMAC (`SESSION_SECRET`).
  `proxy.ts` só redireciona sem cookie; a assinatura é conferida no servidor. Em dev sem variável, senha `1234`.

## Identidade visual

Referência "Monocromático" (Dashboard, Tarefas e suave): Hanken Grotesk; janela `#F2F2F2` sobre cenário cinza com
luz radial (desktop); cartões brancos raio 26, sombra `0 6px 18px rgba(0,0,0,.04)`; tudo em pílula. Estado por
contraste, sem cor: neutro cinza (`a vencer`), tracejado (`vence hoje`), preto (`atrasada`). Vermelho só em excluir e em campo com erro.
Marca **Psique.** (pedido do usuário em 28/11/2026: nome geral de psicologia no lugar de "Aline."), com o
cérebro em traço como símbolo: nome e desenho só em `lib/marca.ts` (`NOME_APP`, `CEREBRO`), logo por
`MarcaCerebro` (`icons.tsx`, `currentColor`) e ícones do app por `lib/icone.tsx`. "Aline" segue só como nome
padrão da profissional na saudação (Ajustes). As chaves `aline_*` do `localStorage` ficam (trocar perde a escolha).
Rótulos de indicador e navegação em minúsculas. Tokens em `globals.css` (`fundo`, `superficie`, `sutil`, `trilho`,
`tinta`, `tinta-2`, `tinta-nav`...). Sem hex solto em componente.

**Tema escuro** (pedido do usuário em 24/11/2026): os mesmos tokens redefinidos em `html[data-tema="escuro"]`
(`globals.css`); a `tinta` vira quase branca, então o "preto" urgente vira o claro sem mudar componente. Cor nova
entra como token nos dois temas (nunca hex no CSS de componente). Escolha do aparelho em `localStorage`
`aline_tema`; sem escolha, segue o sistema. Script do `<head>` (`SCRIPT_TEMA`, `lib/tema.ts`) aplica antes da
pintura; `definirTema` troca com as cores passando suave (`.trocando-tema`) e acerta o `theme-color`. Botões:
`BotaoTema` (`components/tema.tsx`) na pílula da conta do menu lateral (avatar abre Ajustes, tema, sair) e o
segmentado "Aparência" nos Ajustes (celular).

Formatação e componentes do sheep-mapeamento (`C:\dev\sheep-projects\sheep-mapeamento`): `Painel` com
`Grupo`/`Linha*` (`ui/linhas.tsx`), `Segmentado`, `GradeEscolha`, `LinhaData` (calendário da casa), `Confirmar`.

**Painel = lateral direito** no tablet e desktop (440px, com margem) e folha de baixo no celular.
- O usuário testou um quadro centralizado com tela cheia e **preferiu o lateral** (22/11/2026). Não volte para o
  centralizado sem ele pedir.
- Sub-telas deslizam para o lado; Esc volta da sub-tela e depois fecha.
- O título da ficha é o nome do paciente.
- Não passe `y: undefined` no `style` do motion: trava a animação de saída.

## Padrões obrigatórios

- Interface em pt-BR. Nunca emoji. Nunca travessão longo nem médio em texto: use ` - `.
- Ícones só de `components/icons.tsx` (nenhuma tela importa `lucide-react` direto).
- Nada de `<select>`, `<input type="date">` cru ou `window.confirm`. Alvo de toque >= 44px.
- Campo obrigatório ou inválido: destaque em vermelho, no padrão dos sistemas (pedido do usuário em 22/11/2026).
  - Toda `Linha*` (texto, número, máscara, data, segmentado, grade) aceita `erro`: fundo `risco-fundo`, barra
    vermelha à esquerda, rótulo vermelho e a mensagem embaixo (`ui/erro-campo.tsx`, `data-erro`).
  - O formulário valida no aparelho antes de enviar (`lib/validacao-paciente.ts`, com teste) e mostra no topo o
    resumo com os nomes dos campos (`ErroFormulario`, também em vermelho).
  - Ao errar, o painel rola até o primeiro campo em vermelho e põe o foco nele; o vermelho sai ao corrigir.
  - O servidor devolve `campos` no `Resultado` (zod `path`), então erro só pego lá também vai para o campo.
- Campo de dinheiro: sempre `LinhaNumero moeda`.
  - Milhar enquanto digita, vírgula para os centavos e centavos completos ao sair (`mascaraMoeda` e
    `moedaParaCampo` em `lib/formato.ts`, com teste).
  - O cursor se mantém ao editar no meio; Backspace logo depois do ponto apaga o dígito anterior.
- Carregando:
  - **Página ou conteúdo**: esqueleto com brilho no formato da tela (`components/esqueletos.tsx`: `EsqueletoPainel`,
    `EsqueletoPacientes`, `EsqueletoCobrancas`, `EsqueletoFormulario`; bloco `.esqueleto` + `block` e tamanho).
    Toda página usa `CarregarPagina esqueleto={...}`. Tela nova ganha o seu esqueleto, espelhando os componentes.
  - **Spinner** (`.spinner`) só em botão e operação (salvar, enviar, ler a foto, buscar o CEP).
  - Nunca texto de "Carregando".
  - Pedido do usuário em 22/11/2026.
- Movimento (pedido do usuário em 22/11/2026: mais motion e hover em tudo):
  - Páginas entram com `.entra`.
  - Indicadores e resumos usam `.card-vivo` (o preto com `escuro`) e `NumeroAnimado` (`formato="reais"`, nasce do
    zero e corre até o valor novo).
  - Com `cacheComponents`, o Next guarda a página ao sair (`<Activity>`: esconde, não desmonta) e mostra de volta
    com o estado de antes. As animações de CSS recomeçam sozinhas; animação que guarda estado em JS precisa
    zerar quando a página é escondida (cleanup do efeito), como o `NumeroAnimado`, ou não anima de novo.
  - Seções brancas usam `.secao-viva`.
  - Barras de progresso crescem ao aparecer e deslizam quando o valor muda; as colunas do gráfico sobem em cascata
    com mola, e no hover/foco escurecem com balão (`.grafico`, `.alvo`, `.coluna`, `.balao`).
  - Listas de cobrança sempre por `ListaCobrancas` (sai encolhendo com `ItemVivo`).
  - Seção ou aba ativa desliza por `layoutId` (motion); contagem que muda dá `.pop`; ícones se mexem pelo
    `.mov-*` de `icons.tsx`; botões sobem 1px no hover.
  - Transição entre páginas (View Transitions, `components/transicao.tsx`, CSS em `globals.css`):
    - `TransicaoConteudo` envolve o `<main>` na casca e desliza a área de conteúdo, recortada pela janela, na
      direção da navegação.
    - As seções ficam em fila (painel, pacientes, agenda, cobranças); os links levam
      `transitionTypes={['nav-avanca' | 'nav-volta']}` (`direcao()` na casca; ‹ › dos meses também).
    - Menu lateral e barra de baixo têm `viewTransitionName` próprio e ficam parados por cima.
    - Cada página usa `CarregarPagina` (Suspense em que o spinner sai e o conteúdo sobe).
    - Não ponha `<ViewTransition>` de entrada/saída por página: o conteúdo voa por cima do menu e vaza da janela.
  - Dado que chega de fora (endereço do CEP): `LinhaTexto` com `carregando` (esqueleto com brilho, `.esqueleto`)
    e `chegou` + `atrasoChegada` (valor entra em cascata, `.valor-chega`, e a linha acende, `.linha-acende`).
    A busca do CEP segura o esqueleto por pelo menos 550ms, para a troca ser vista.
  - `MotionConfig reducedMotion="user"` na casca e a regra de `prefers-reduced-motion` no CSS desligam tudo para
    quem pede menos movimento.
- Valor da hora atual (`hoje()`, `Date.now()`) no servidor só depois de `exigirSessao()`/`connection()`.
- React 19 + lint: nada de `setState` síncrono em `useEffect`; ajuste no render.

## Comandos

- `npm run dev` (porta 3020), `npm test`, `npm run lint`, `npm run build`
- `npm run db:exemplo` (ou `-- --limpar`) popula o `local.db` com 9 pacientes fictícios (cobranças e sessões
  com presença). Nunca roda no Turso.
- Cuidado: o `.env.local` (do `vercel env pull`) tem o `TURSO_DATABASE_URL` de produção, então `npm run dev`
  puro usa o banco de produção. Para testar no `local.db`, suba com `TURSO_DATABASE_URL=file:local.db`.
- No Windows, rode a partir de `C:\` maiúsculo: com `c:\` o Vitest duplica módulos e falha.
- Tailwind entra pelo PostCSS (`postcss.config.mjs` + `@tailwindcss/postcss`). Não volte para a regra
  `turbopack.rules['*.css']` com `@tailwindcss/turbopack`: com ela o `next dev` seguia servindo o `globals.css`
  antigo depois de editar (só reiniciando).
