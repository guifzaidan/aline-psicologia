// Esqueletos de carregamento das páginas: a forma da tela em blocos cinza com
// brilho (shimmer), no lugar do spinner. Espelham os componentes reais (cartões,
// linhas, gráficos) para a troca pelo conteúdo não dar pulo.
// Spinner fica só para botão e operação (salvar, enviar, buscar).
import { cn } from '@/lib/cn';

/** Bloco com brilho. Tamanho e raio pelas classes (sem raio, é pílula). */
function B({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return <span aria-hidden="true" className={cn('esqueleto block', className)} style={style} />;
}

/** Envoltório: leitores de tela ouvem "carregando" uma vez, não os blocos. */
function Esqueleto({ rotulo, children }: { rotulo: string; children: React.ReactNode }) {
  return (
    <div role="status" aria-live="polite" aria-label={rotulo} className="pb-4">
      {children}
    </div>
  );
}

/**
 * Espelha `CabecalhoPagina`: linha do título com a altura dos controles e, no
 * desktop, a ferramenta da página (busca, mês), o sino e o "Novo paciente".
 */
function Cabecalho({ largura = 'w-56', apoio = true, ferramenta }: { largura?: string; apoio?: boolean; ferramenta?: string }) {
  return (
    <div className="flex items-start gap-3.5 pt-6 pb-5 desktop:pt-0 desktop:pb-6">
      <div className="min-w-0 flex-1">
        <div className="flex items-center desktop:min-h-[var(--toque)]">
          <B className={cn('sobre-fundo h-9 rounded-2xl', largura)} />
        </div>
        {apoio && <B className="sobre-fundo mt-3 h-3.5 w-72 max-w-full" />}
      </div>
      <div className="hidden shrink-0 items-center gap-3.5 desktop:flex">
        {ferramenta && <B className={cn('sobre-fundo h-11', ferramenta)} />}
        <B className="sobre-fundo size-11" />
        <B className="sobre-fundo h-11 w-[164px]" />
      </div>
    </div>
  );
}

function CartaoIndicador({ escuro }: { escuro?: boolean }) {
  return (
    <div className={cn('flex flex-col gap-3 rounded-card px-[18px] py-[18px] tablet:px-[22px] tablet:py-5', escuro ? 'bg-tinta/90' : 'bg-superficie shadow-card')}>
      <B className={cn('h-3 w-24', escuro && 'opacity-30')} />
      <B className={cn('h-7 w-28 rounded-xl tablet:h-8', escuro && 'opacity-30')} />
      <B className={cn('h-2.5 w-20', escuro && 'opacity-30')} />
    </div>
  );
}

/** Linha de cobrança: avatar, nome e apoio, valor e os botões em pílula. */
function LinhaCobranca() {
  return (
    <div className="flex flex-wrap items-center gap-3 border-t border-borda py-3.5 first:border-t-0">
      <B className="size-10 shrink-0" />
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <B className="h-3.5 w-36 max-w-full" />
        <B className="h-2.5 w-24" />
      </div>
      <B className="h-4 w-20" />
      <div className="flex w-full items-center gap-2 tablet:w-auto">
        <B className="mr-auto h-[26px] w-20 tablet:mr-0" />
        <B className="h-[34px] w-[86px]" />
        <B className="h-[34px] w-[104px]" />
      </div>
    </div>
  );
}

function SecaoLinhas({ titulo = 'w-28', linhas = 4 }: { titulo?: string; linhas?: number }) {
  return (
    <div className="rounded-card bg-superficie px-5 pt-5 pb-2 shadow-card tablet:px-6">
      <B className={cn('mb-2 h-4', titulo)} />
      <div>
        {Array.from({ length: linhas }, (_, i) => (
          <LinhaCobranca key={i} />
        ))}
      </div>
    </div>
  );
}

/** Colunas em pílula de alturas variadas, como o gráfico de recebidos. */
function Colunas({ alturas = [38, 70, 56, 104, 84, 120] }: { alturas?: number[] }) {
  return (
    <div className="flex h-[132px] items-end gap-2">
      {alturas.map((h, i) => (
        <div key={i} className="flex flex-1 justify-center">
          <B className="w-full max-w-10" style={{ height: h }} />
        </div>
      ))}
    </div>
  );
}

export function EsqueletoPainel() {
  return (
    <Esqueleto rotulo="Carregando o painel">
      {/* Celular: data e saudação grande */}
      <div className="pt-7 pb-6 desktop:hidden">
        <B className="sobre-fundo h-3.5 w-40" />
        <B className="sobre-fundo mt-4 h-10 w-48 rounded-2xl" />
        <B className="sobre-fundo mt-2 h-10 w-32 rounded-2xl" />
        <B className="sobre-fundo mt-4 h-3.5 w-64 max-w-full" />
      </div>
      <div className="hidden desktop:block">
        <Cabecalho largura="w-80" />
      </div>
      <B className="sobre-fundo mb-3.5 ml-1 h-6 w-28 rounded-xl" />
      <div className="grid grid-cols-2 gap-3 desktop:grid-cols-4 desktop:gap-3.5">
        <CartaoIndicador />
        <CartaoIndicador />
        <CartaoIndicador />
        <CartaoIndicador escuro />
      </div>
      {/* Perfil (rosca) e faixa etária (colunas) */}
      <div className="mt-3.5 grid gap-3.5 desktop:grid-cols-[1fr_1.45fr]">
        <div className="flex flex-wrap items-center gap-6 rounded-card bg-superficie px-5 pt-5 pb-5 shadow-card tablet:px-6">
          <B className="w-full max-w-24 h-4" />
          <span aria-hidden="true" className="esqueleto block size-[148px] shrink-0 rounded-pilula" />
          <div className="flex min-w-[150px] flex-1 flex-col gap-3">
            <B className="h-3 w-full" />
            <B className="h-3 w-4/5" />
            <B className="mt-3 h-6 w-24 rounded-xl" />
          </div>
        </div>
        <div className="rounded-card bg-superficie px-5 pt-5 pb-5 shadow-card tablet:px-6">
          <B className="mb-5 h-4 w-28" />
          <Colunas alturas={[24, 70, 120, 84, 40, 24]} />
        </div>
      </div>
      {/* Atendimentos (mapa de calor) e a coluna de frequência e atraso */}
      <div className="mt-3.5 grid gap-3.5 desktop:grid-cols-[1.45fr_1fr] desktop:items-start">
        <div className="rounded-card bg-superficie px-5 pt-5 pb-5 shadow-card tablet:px-6">
          <B className="h-4 w-28" />
          <B className="mt-3 mb-5 h-8 w-16 rounded-xl" />
          <div className="grid gap-1" style={{ gridTemplateColumns: 'repeat(16, minmax(0, 1fr))' }}>
            {Array.from({ length: 16 * 5 }, (_, i) => (
              <B key={i} className="h-4" />
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-3.5">
          <div className="rounded-card bg-superficie px-5 pt-5 pb-5 shadow-card tablet:px-6">
            <B className="mb-4 h-4 w-28" />
            <B className="h-3.5 w-full" />
            <div className="mt-4 flex flex-col gap-3">
              <B className="h-3 w-3/4" />
              <B className="h-3 w-2/3" />
              <B className="h-3 w-3/4" />
            </div>
          </div>
          <SecaoLinhas titulo="w-24" linhas={2} />
        </div>
      </div>
    </Esqueleto>
  );
}

export function EsqueletoPacientes() {
  return (
    <Esqueleto rotulo="Carregando os pacientes">
      <Cabecalho largura="w-44" apoio={false} ferramenta="w-[280px]" />
      <B className="mb-5 h-11 w-full desktop:hidden" />
      <div className="mb-5 flex gap-8 px-1">
        <B className="sobre-fundo h-4 w-16" />
        <B className="sobre-fundo h-4 w-20" />
      </div>
      <div className="grid gap-3.5 tablet:grid-cols-2 desktop:grid-cols-[repeat(auto-fill,minmax(320px,1fr))]">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="rounded-card bg-superficie px-6 pt-6 shadow-card">
            <div className="flex items-start gap-3.5">
              <B className="size-10 shrink-0" />
              <div className="flex flex-1 flex-col gap-2 pt-0.5">
                <B className="h-4 w-40 max-w-full" />
                <B className="h-3 w-32" />
              </div>
            </div>
            <div className="mt-4 flex gap-2">
              <B className="h-[30px] w-20" />
              <B className="h-[30px] w-28" />
            </div>
            <div className="mt-5 flex h-[58px] items-center justify-center border-t border-borda">
              <B className="h-4 w-24" />
            </div>
          </div>
        ))}
      </div>
    </Esqueleto>
  );
}

export function EsqueletoCobrancas() {
  return (
    <Esqueleto rotulo="Carregando as cobranças">
      <Cabecalho largura="w-52" apoio={false} ferramenta="w-[220px]" />
      <B className="mb-4 h-11 w-[220px] desktop:hidden" />
      <div className="grid grid-cols-2 gap-3 tablet:grid-cols-[1.4fr_1fr_1fr] desktop:gap-3.5">
        <div className="col-span-2 flex flex-col gap-3 rounded-card bg-superficie px-[22px] py-5 shadow-card tablet:col-span-1">
          <B className="h-3 w-20" />
          <B className="h-8 w-36 rounded-xl" />
          <B className="h-1.5 w-full" />
        </div>
        <CartaoIndicador />
        <CartaoIndicador escuro />
      </div>
      <div className="mt-6 mb-3 flex gap-8 px-1">
        <B className="sobre-fundo h-4 w-20" />
        <B className="sobre-fundo h-4 w-16" />
        <B className="sobre-fundo h-4 w-16" />
      </div>
      <SecaoLinhas linhas={6} />
    </Esqueleto>
  );
}

/** Linha de sessão: horário, avatar, nome e apoio, selo e os botões de presença. */
function LinhaSessao() {
  return (
    <div className="flex flex-wrap items-center gap-3 border-t border-borda py-3.5 first:border-t-0">
      <B className="h-3.5 w-[42px] shrink-0" />
      <B className="size-10 shrink-0" />
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <B className="h-3.5 w-36 max-w-full" />
        <B className="h-2.5 w-24" />
      </div>
      <div className="flex w-full items-center gap-2 tablet:w-auto">
        <B className="mr-auto h-[26px] w-20 tablet:mr-0" />
        <B className="h-[34px] w-[82px]" />
        <B className="h-[34px] w-[124px]" />
      </div>
    </div>
  );
}

export function EsqueletoAgenda() {
  return (
    <Esqueleto rotulo="Carregando a agenda">
      <Cabecalho largura="w-40" apoio={false} ferramenta="w-[220px]" />
      <B className="mb-4 h-11 w-[220px] desktop:hidden" />
      <div className="grid grid-cols-2 gap-3 tablet:grid-cols-[1.4fr_1fr_1fr] desktop:gap-3.5">
        <div className="col-span-2 flex flex-col gap-3 rounded-card bg-superficie px-[22px] py-5 shadow-card tablet:col-span-1">
          <B className="h-3 w-28" />
          <B className="h-8 w-24 rounded-xl" />
          <B className="h-1.5 w-full" />
        </div>
        <CartaoIndicador />
        <CartaoIndicador escuro />
      </div>
      {/* Um cartão por dia */}
      <div className="mt-6 flex flex-col gap-3.5">
        {[3, 2].map((linhas, i) => (
          <div key={i} className="rounded-card bg-superficie px-5 pt-5 pb-2 shadow-card tablet:px-6">
            <B className="mb-2 h-4 w-40" />
            {Array.from({ length: linhas }, (_, j) => (
              <LinhaSessao key={j} />
            ))}
          </div>
        ))}
      </div>
    </Esqueleto>
  );
}

/** Formulário em grupos de linhas (ficha do paciente, ajustes) enquanto carrega. */
export function EsqueletoFormulario({ grupos = [4, 5, 3] }: { grupos?: number[] }) {
  return (
    <div role="status" aria-label="Carregando" className="pt-2">
      {grupos.map((linhas, g) => (
        <div key={g} className="mt-5 first:mt-2">
          <B className="sobre-fundo mb-2 ml-2 h-3 w-20" />
          <div className="divide-y divide-borda overflow-hidden rounded-cartao bg-superficie shadow-card">
            {Array.from({ length: linhas }, (_, i) => (
              <div key={i} className="flex min-h-[54px] items-center justify-between gap-6 px-4">
                <B className="h-3.5 w-24" />
                <B className="h-3.5" style={{ width: `${30 + ((i * 17 + g * 11) % 30)}%` }} />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
