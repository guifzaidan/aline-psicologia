import Link from 'next/link';
import { BotaoFicha, BotaoNovoPaciente } from '@/components/botoes-app';
import { CabecalhoPagina } from '@/components/casca/casca';
import { IconAgenda, IconCalendario, IconCheckCirculo, IconExterno, IconPacientes, IconPessoa } from '@/components/icons';
import { BarraFrequencia } from '@/components/painel/barra-frequencia';
import { GraficoColunas } from '@/components/painel/grafico-colunas';
import { LegendaCalor, MapaDeCalor } from '@/components/painel/mapa-calor';
import { Rosca } from '@/components/painel/rosca';
import { EsqueletoPainel } from '@/components/esqueletos';
import { CarregarPagina } from '@/components/transicao';
import { Avatar } from '@/components/ui/avatar';
import { estiloBotao } from '@/components/ui/botao';
import { NumeroAnimado } from '@/components/ui/numero-animado';
import { Vazio } from '@/components/ui/vazio';
import { DIAS_SEMANA_CURTOS, DIAS_SEMANA_LONGOS, MESES, diaDaSemana, partes } from '@/lib/calendario';
import { cn } from '@/lib/cn';
import { urlFoto } from '@/lib/dominio';
import { dataPilula, reais } from '@/lib/formato';
import { lerPainel, type DadosPainel } from '@/lib/servidor/dados';

export default function PaginaPainel() {
  return (
    <CarregarPagina esqueleto={<EsqueletoPainel />}>
      <Painel />
    </CarregarPagina>
  );
}

/** A hora vem com os dados (`lerPainel`): ler o relógio aqui tiraria a tela do pré-carregamento. */
function saudacao(h: number) {
  return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
}

function textoApoio(d: DadosPainel) {
  const atrasadas = d.atrasadas.length;
  const hoje = d.deHoje.length;
  if (!d.pacientesAtivos) return 'Cadastre os pacientes para acompanhar os vencimentos.';
  if (!atrasadas && !hoje) return d.proximas.length ? `Tudo em dia. ${d.proximas.length} ${d.proximas.length === 1 ? 'cobrança vence' : 'cobranças vencem'} nos próximos 7 dias.` : 'Tudo em dia por aqui.';
  const partesTexto = [];
  if (hoje) partesTexto.push(`${hoje} ${hoje === 1 ? 'cobrança vence' : 'cobranças vencem'} hoje`);
  if (atrasadas) partesTexto.push(`${atrasadas} ${atrasadas === 1 ? 'está atrasada' : 'estão atrasadas'}`);
  return `${partesTexto.join(' e ')}.`;
}

function Indicador({
  rotulo,
  valor,
  apoio,
  escuro,
  children,
}: {
  rotulo: string;
  valor: number;
  apoio?: React.ReactNode;
  escuro?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        'card-vivo flex min-w-0 flex-col gap-1.5 rounded-card px-[18px] py-[18px] tablet:px-[22px] tablet:py-5',
        escuro ? 'escuro bg-tinta text-sobre-tinta shadow-escuro' : 'bg-superficie shadow-card',
      )}
    >
      <div className="flex items-center gap-2">
        <span className={cn('text-[13px]', escuro ? 'text-tinta-escura-2' : 'text-tinta-2')}>{rotulo}</span>
        {children}
      </div>
      <span className="truncate text-[24px] font-bold tracking-[-0.02em] tabular-nums tablet:text-[32px] desktop:text-[34px]">
        <NumeroAnimado valor={valor} />
      </span>
      {apoio && <span className={cn('text-[12px]', escuro ? 'text-tinta-escura-2' : 'text-tinta-2')}>{apoio}</span>}
    </div>
  );
}

function Secao({ titulo, contagem, acao, children, id }: { titulo: string; contagem?: number; acao?: React.ReactNode; children: React.ReactNode; id?: string }) {
  return (
    <section id={id} className="secao-viva scroll-mt-6 rounded-card bg-superficie px-5 pt-5 pb-2 shadow-card tablet:px-6">
      <div className="flex items-center gap-2 pb-1">
        <h2 className="text-[15px] font-semibold">{titulo}</h2>
        {contagem != null && contagem > 0 && (
          <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-pilula bg-fundo px-[7px] text-[12px] font-semibold tabular-nums">
            {contagem}
          </span>
        )}
        {acao && <span className="ml-auto">{acao}</span>}
      </div>
      {children}
    </section>
  );
}

async function Painel() {
  const d = await lerPainel();
  const p = partes(d.hoje)!;
  const mesNome = MESES[p.mes].toLowerCase();
  const dataExtenso = `${DIAS_SEMANA_LONGOS[diaDaSemana(d.hoje)]}, ${p.dia} de ${mesNome}`;
  const pctAtivos = d.pacientes.total ? d.pacientes.ativos / d.pacientes.total : 0;
  const pctInadimplentes = d.pacientes.ativos ? Math.min(d.pacientes.inadimplentes / d.pacientes.ativos, 1) : 0;
  const diaMaisCheio = d.mapaCalor.porDiaSemana.indexOf(Math.max(...d.mapaCalor.porDiaSemana));
  const ano = p.ano;
  const faixaMaior = d.perfil.faixas.reduce((a, b) => (b.n > a.n ? b : a), d.perfil.faixas[0]);

  return (
    <div className="pb-4">
      {/* Celular: data em cima e saudação grande em duas linhas (referência suave). */}
      <header className="entra pt-7 pb-6 desktop:hidden">
        <p className="text-[14px] text-tinta-2 first-letter:uppercase">{dataExtenso}</p>
        <h1 className="saudacao mt-3">
          {saudacao(d.hora)},
          <br />
          {d.config.nome}
        </h1>
        <p className="mt-3.5 text-[15px] leading-relaxed text-tinta-2">{textoApoio(d)}</p>
      </header>
      <div className="hidden desktop:block">
        <CabecalhoPagina titulo={`${saudacao(d.hora)}, ${d.config.nome}`} apoio={textoApoio(d)} />
      </div>

      {!d.pacientes.total ? (
        <div className="rounded-card bg-superficie shadow-card">
          <Vazio
            Icone={IconPacientes}
            titulo="Comece pelos pacientes"
            texto="Cadastre cada paciente com o valor e o dia de pagamento. As cobranças, os avisos de vencimento e os gráficos aparecem aqui sozinhos."
            acao={<BotaoNovoPaciente tamanho="lg" />}
          />
        </div>
      ) : (
        <>
          {/* ─── Pacientes: números da carteira, atendimentos e quem está em atraso ─── */}
          <div className="mb-3.5 flex items-end gap-3 px-1">
            <h2 className="text-[22px] font-bold tracking-tight">pacientes</h2>
            <Link
              href="/pacientes"
              transitionTypes={['nav-avanca']}
              className="foco mb-1 ml-auto inline-flex items-center gap-1 rounded text-[13px] font-semibold hover:underline"
            >
              ver todos <IconExterno size={14} />
            </Link>
          </div>
          <div className="cascata grid grid-cols-2 gap-3 desktop:grid-cols-4 desktop:gap-3.5">
            <Indicador rotulo="pacientes" valor={d.pacientes.total} apoio="cadastrados no total" />
            <Indicador
              rotulo="ativos"
              valor={d.pacientes.ativos}
              apoio={
                <span className="flex items-center gap-2">
                  <span className="barra flex-1" aria-hidden="true">
                    <span style={{ width: `${pctAtivos * 100}%` }} />
                  </span>
                  {Math.round(pctAtivos * 100)}%
                </span>
              }
            />
            <Indicador rotulo="inativos" valor={d.pacientes.inativos} apoio={d.pacientes.inativos ? 'pararam de vir' : 'nenhum parou de vir'} />
            <Indicador
              rotulo="inadimplentes"
              valor={d.pacientes.inadimplentes}
              escuro
              apoio={d.pacientes.inadimplentes ? `${Math.round(pctInadimplentes * 100)}% dos ativos` : 'todos em dia'}
            />
          </div>

          {/* Perfil dos ativos: sexo (rosca) e faixa etária (colunas). */}
          <div className="mt-3.5 grid gap-3.5 desktop:grid-cols-[1fr_1.45fr] desktop:items-stretch">
            <section className="secao-viva rounded-card bg-superficie px-5 pt-5 pb-5 shadow-card tablet:px-6">
              <div className="mb-4 flex items-center">
                <h2 className="text-[15px] font-semibold">perfil</h2>
                <span className="ml-auto text-[13px] text-tinta-nav">ativos</span>
              </div>
              {d.perfil.total ? (
                <div className="flex flex-wrap items-center gap-x-6 gap-y-5">
                  <Rosca
                    fatias={[
                      { chave: 'F', rotulo: 'feminino', valor: d.perfil.sexo.F, cor: 'stroke-tinta' },
                      { chave: 'M', rotulo: 'masculino', valor: d.perfil.sexo.M, cor: 'stroke-calor-2' },
                      { chave: 'semInfo', rotulo: 'sem informação', valor: d.perfil.sexo.semInfo, cor: 'stroke-calor-1' },
                    ]}
                    centro={
                      <span>
                        <span className="block text-[28px] leading-none font-bold tracking-tight tabular-nums">
                          <NumeroAnimado valor={d.perfil.total} />
                        </span>
                        <span className="mt-1 block text-[11px] text-tinta-nav">ativos</span>
                      </span>
                    }
                  />
                  <div className="flex min-w-[150px] flex-1 flex-col gap-2.5">
                    {[
                      { rotulo: 'feminino', n: d.perfil.sexo.F, cor: 'bg-tinta' },
                      { rotulo: 'masculino', n: d.perfil.sexo.M, cor: 'bg-calor-2' },
                      ...(d.perfil.sexo.semInfo ? [{ rotulo: 'sem informação', n: d.perfil.sexo.semInfo, cor: 'bg-calor-1' }] : []),
                    ].map(item => (
                      <div key={item.rotulo} className="flex items-center gap-2.5 text-[13px]">
                        <span className={`size-2.5 rounded-pilula ${item.cor}`} aria-hidden="true" />
                        <span className="text-tinta-2">{item.rotulo}</span>
                        <span className="ml-auto font-semibold tabular-nums">{item.n}</span>
                        <span className="w-10 text-right text-[12px] text-tinta-nav tabular-nums">
                          {Math.round((item.n / d.perfil.total) * 100)}%
                        </span>
                      </div>
                    ))}
                    <div className="mt-2 border-t border-borda pt-3">
                      <span className="text-[12px] text-tinta-nav">idade média</span>
                      <p className="text-[22px] font-bold tracking-tight tabular-nums">
                        {d.perfil.idadeMedia != null ? (
                          <>
                            <NumeroAnimado valor={d.perfil.idadeMedia} /> anos
                          </>
                        ) : (
                          '-'
                        )}
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <Vazio compacto Icone={IconPessoa} titulo="Sem perfil ainda" texto="Com pacientes ativos, aparecem aqui o sexo e a idade média." />
              )}
            </section>

            <section className="secao-viva min-w-0 rounded-card bg-superficie px-5 pt-5 pb-5 shadow-card tablet:px-6">
              <div className="mb-1 flex items-center">
                <h2 className="text-[15px] font-semibold">faixa etária</h2>
                <span className="ml-auto text-[13px] text-tinta-nav">
                  {d.perfil.semIdade ? `${d.perfil.semIdade} sem data de nascimento` : 'ativos'}
                </span>
              </div>
              {d.perfil.total - d.perfil.semIdade > 0 ? (
                <>
                  <p className="mb-4 text-[12px] text-tinta-2">
                    faixa mais comum: {faixaMaior.rotulo === '60+' ? '60 anos ou mais' : `${faixaMaior.rotulo} anos`}
                  </p>
                  <GraficoColunas
                    destaque={faixaMaior.rotulo}
                    colunas={d.perfil.faixas.map(f => ({
                      chave: f.rotulo,
                      rotulo: f.rotulo,
                      valor: f.n,
                      descricao: `${f.rotulo} anos: ${f.n} ${f.n === 1 ? 'paciente' : 'pacientes'}`,
                      balao: `${f.n} ${f.n === 1 ? 'paciente' : 'pacientes'}`,
                      dentro: String(f.n),
                    }))}
                  />
                </>
              ) : (
                <Vazio compacto Icone={IconCalendario} titulo="Sem datas de nascimento" texto="Preencha o nascimento na ficha dos pacientes para ver as faixas de idade." />
              )}
            </section>
          </div>

          <div className="mt-3.5 grid gap-3.5 desktop:grid-cols-[1.45fr_1fr] desktop:items-start">
            {/* Atendimentos = comparecimentos marcados na agenda (não mais o dia de cada cobrança). */}
            <section className="secao-viva min-w-0 rounded-card bg-superficie px-5 pt-5 pb-5 shadow-card tablet:px-6">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <h2 className="text-[15px] font-semibold">atendimentos</h2>
                <Link
                  href="/agenda"
                  prefetch
                  transitionTypes={['nav-avanca']}
                  className="foco inline-flex items-center gap-1 rounded text-[13px] font-semibold hover:underline"
                >
                  agenda <IconExterno size={14} />
                </Link>
                <span className="ml-auto">
                  <LegendaCalor />
                </span>
              </div>
              {d.mapaCalor.total > 0 ? (
                <>
                  <div className="mt-1 mb-4 flex flex-wrap items-end gap-x-8 gap-y-3">
                    <div>
                      <p className="numero-grande">
                        <NumeroAnimado valor={d.mapaCalor.total} />
                      </p>
                      <p className="text-[12px] text-tinta-2">comparecimentos nas últimas 16 semanas</p>
                    </div>
                    {d.presenca.taxa != null && (
                      <div className="min-w-[150px] flex-1 pb-0.5">
                        <div className="mb-1.5 flex items-baseline gap-2 text-[12px] text-tinta-2">
                          frequência de comparecimento
                          <span className="ml-auto text-[14px] font-bold text-tinta tabular-nums">
                            <NumeroAnimado valor={Math.round(d.presenca.taxa * 100)} />%
                          </span>
                        </div>
                        <span className="barra block" aria-hidden="true">
                          <span style={{ width: `${d.presenca.taxa * 100}%` }} />
                        </span>
                        <p className="mt-1.5 text-[12px] text-tinta-2">
                          {d.presenca.faltou} {d.presenca.faltou === 1 ? 'falta' : 'faltas'}
                          {d.presenca.desmarcou ? `, ${d.presenca.desmarcou} ${d.presenca.desmarcou === 1 ? 'desmarcada' : 'desmarcadas'}` : ''}
                        </p>
                      </div>
                    )}
                  </div>
                  <MapaDeCalor mapa={d.mapaCalor} hoje={d.hoje} />
                  <div className="mt-6 border-t border-borda pt-5">
                    <div className="mb-3 flex items-center">
                      <h3 className="text-[14px] font-semibold">por dia da semana</h3>
                      <span className="ml-auto text-[12px] text-tinta-nav">mais cheio: {DIAS_SEMANA_LONGOS[(diaMaisCheio + 1) % 7]}</span>
                    </div>
                    <GraficoColunas
                      altura={96}
                      destaque={String(diaMaisCheio)}
                      colunas={d.mapaCalor.linhas.map(dia => {
                        const n = d.mapaCalor.porDiaSemana[dia];
                        return {
                          chave: String(dia),
                          rotulo: DIAS_SEMANA_CURTOS[(dia + 1) % 7],
                          valor: n,
                          descricao: `${DIAS_SEMANA_LONGOS[(dia + 1) % 7]}: ${n} comparecimentos`,
                          balao: `${n} ${n === 1 ? 'comparecimento' : 'comparecimentos'}`,
                          dentro: String(n),
                        };
                      })}
                    />
                  </div>
                </>
              ) : (
                <Vazio
                  compacto
                  Icone={IconAgenda}
                  titulo="Sem comparecimentos marcados"
                  texto="Marque a presença nas sessões da agenda e o mapa das últimas semanas se preenche aqui."
                  acao={
                    <Link href="/agenda" prefetch transitionTypes={['nav-avanca']} className={estiloBotao({ variante: 'secundario', tamanho: 'sm' })}>
                      Abrir a agenda
                    </Link>
                  }
                />
              )}
            </section>

            <div className="flex min-w-0 flex-col gap-3.5">
              <section className="secao-viva rounded-card bg-superficie px-5 pt-5 pb-5 shadow-card tablet:px-6">
                <div className="mb-4 flex items-center">
                  <h2 className="text-[15px] font-semibold">por frequência</h2>
                  <span className="ml-auto text-[13px] text-tinta-nav">sessões dos ativos</span>
                </div>
                {d.pacientesAtivos ? (
                  <BarraFrequencia porFrequencia={d.porFrequencia} />
                ) : (
                  <Vazio compacto Icone={IconPacientes} titulo="Nenhum paciente ativo" texto="Os ativos aparecem divididos pela frequência das sessões." />
                )}
              </section>

              <Secao titulo="em atraso" contagem={d.emAtraso.length}>
                {d.emAtraso.length ? (
                  <ul className="cascata pb-2">
                    {d.emAtraso.slice(0, 5).map(pac => (
                      <li key={pac.id} className="border-t border-borda first:border-t-0">
                        <BotaoFicha
                          id={pac.id}
                          rotulo={`Abrir a ficha de ${pac.nome}`}
                          className="-mx-3 flex w-[calc(100%+24px)] items-center gap-3 rounded-[18px] px-3 py-3 transition-colors hover:bg-fundo/70"
                        >
                          <Avatar nome={pac.nome} foto={urlFoto(pac.id, pac.fotoVersao)} tamanho={36} />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[14px] font-semibold">{pac.nome}</span>
                            <span className="block text-[12px] text-tinta-2">
                              {pac.cobrancas} {pac.cobrancas === 1 ? 'atrasada' : 'atrasadas'}, desde {dataPilula(pac.desde, ano)}
                            </span>
                          </span>
                          <span className="text-[14px] font-semibold tabular-nums">{reais(pac.valor)}</span>
                        </BotaoFicha>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <Vazio compacto Icone={IconCheckCirculo} titulo="Ninguém em atraso" texto="Todos os pacientes estão com os pagamentos em dia." />
                )}
              </Secao>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
