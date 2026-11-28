'use client';

// Conteúdo dos painéis: grupos brancos com linhas (rótulo à esquerda, valor à
// direita). Padrão do sheep-mapeamento, com a pele do Monocromático.
import { useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { IconCamera, IconSeta } from '@/components/icons';
import { cn } from '@/lib/cn';
import { ErroFoto, reduzirFoto } from '@/lib/foto';
import { lerNumero, mascaraMoeda, moedaParaCampo, numeroParaCampo } from '@/lib/formato';
import { Avatar } from './avatar';
import { classeErro, MensagemErro } from './erro-campo';
import { usePainelOpcional } from './painel';

export function Grupo({ titulo, children, rodape }: { titulo?: string; children: ReactNode; rodape?: ReactNode }) {
  return (
    <section className="mt-5 first:mt-2">
      {titulo && <h3 className="mb-2 px-2 text-[13px] font-semibold text-tinta-2">{titulo}</h3>}
      <div className="divide-y divide-borda overflow-hidden rounded-cartao bg-superficie shadow-card">{children}</div>
      {rodape && <div className="mt-2 px-2 text-[12.5px] leading-relaxed text-tinta-2">{rodape}</div>}
    </section>
  );
}

/** Linha que abre uma sub-tela (ou faz uma ação). */
export function Linha({
  rotulo,
  valor,
  vazio = 'Não informado',
  subtela,
  aoClicar,
  destaque,
}: {
  rotulo: string;
  valor?: ReactNode;
  vazio?: string;
  subtela?: string;
  aoClicar?: () => void;
  destaque?: boolean;
}) {
  const painel = usePainelOpcional();
  const temValor = valor !== null && valor !== undefined && valor !== '';
  return (
    <button
      type="button"
      onClick={() => {
        aoClicar?.();
        if (subtela && painel) painel.abrir(subtela);
      }}
      className="foco flex min-h-[54px] w-full items-center gap-3 px-4 text-left transition-colors hover:bg-sutil/60"
    >
      <span className={cn('shrink-0 text-[15px]', destaque ? 'font-semibold' : 'font-medium')}>{rotulo}</span>
      <span className={cn('min-w-0 flex-1 truncate text-right text-[15px]', temValor ? 'text-tinta-2' : 'text-tinta-3')}>
        {temValor ? valor : vazio}
      </span>
      <IconSeta size={18} className="shrink-0 text-tinta-3" />
    </button>
  );
}

const classeEntrada =
  'min-w-0 flex-1 bg-transparent py-3 text-right text-[15px] text-tinta outline-none placeholder:text-tinta-3';

/** Texto curto direto na linha. */
export function LinhaTexto({
  rotulo,
  valor,
  aoMudar,
  placeholder = 'Não informado',
  autoFocus,
  autoComplete = 'off',
  maxLength,
  carregando,
  chegou = 0,
  atrasoChegada = 0,
  larguraEsqueleto = '55%',
  erro,
}: {
  rotulo: string;
  valor: string | null | undefined;
  aoMudar: (v: string) => void;
  /** Mensagem de erro: a linha fica em vermelho e a mensagem aparece embaixo. */
  erro?: string | null;
  placeholder?: string;
  autoFocus?: boolean;
  autoComplete?: string;
  maxLength?: number;
  /** Valor vindo de fora (ex.: CEP): mostra um esqueleto com brilho no lugar do campo. */
  carregando?: boolean;
  /** Muda quando o valor chega de fora: ele aparece animado e a linha acende um instante. */
  chegou?: number;
  /** Atraso (ms) da animação de chegada, para várias linhas entrarem em cascata. */
  atrasoChegada?: number;
  larguraEsqueleto?: string;
}) {
  const atraso = chegou > 0 ? { animationDelay: `${atrasoChegada}ms` } : undefined;
  const id = useId();
  return (
    <div data-erro={erro ? 'true' : undefined} className={cn('transition-colors duration-200', erro && classeErro)}>
      <div
        key={chegou || undefined}
        aria-busy={carregando || undefined}
        className={cn(
          'flex min-h-[54px] items-center gap-3 px-4',
          !erro && 'focus-within:bg-sutil/60',
          chegou > 0 && 'linha-acende',
        )}
        style={atraso}
      >
        <label htmlFor={id} className={cn('shrink-0 text-[15px] font-medium', erro && 'text-risco')}>
          {rotulo}
        </label>
        {carregando ? (
          <span className="flex min-w-0 flex-1 justify-end py-5" aria-hidden="true">
            <span className="esqueleto block h-3.5" style={{ width: larguraEsqueleto }} />
          </span>
        ) : (
          <input
            id={id}
            className={cn(classeEntrada, chegou > 0 && 'valor-chega')}
            style={atraso}
            value={valor ?? ''}
            placeholder={placeholder}
            autoFocus={autoFocus}
            autoComplete={autoComplete}
            maxLength={maxLength}
            aria-invalid={erro ? true : undefined}
            aria-describedby={erro ? `${id}-erro` : undefined}
            onChange={e => aoMudar(e.target.value)}
          />
        )}
      </div>
      <MensagemErro id={`${id}-erro`} erro={erro} />
    </div>
  );
}

/** Quantos dígitos e vírgulas há antes da posição: o que importa para recolocar o cursor depois da máscara. */
const significativos = (t: string, ate: number) => t.slice(0, ate).replace(/[^\d,]/g, '').length;

/**
 * Número direto na linha, com teclado numérico e vírgula decimal. Vazio guarda null.
 * Com `moeda`: separador de milhar enquanto digita ("12.000"), vírgula para os
 * centavos ("12.000,50") e, ao sair do campo, os centavos completos ("12.000,00").
 */
export function LinhaNumero({
  rotulo,
  valor,
  aoMudar,
  prefixo,
  decimais,
  moeda,
  placeholder = 'Não informado',
  erro,
}: {
  rotulo: string;
  valor: number | null | undefined;
  aoMudar: (v: number | null) => void;
  prefixo?: string;
  decimais?: boolean;
  moeda?: boolean;
  placeholder?: string;
  erro?: string | null;
}) {
  const id = useId();
  const paraCampo = moeda ? moedaParaCampo : numeroParaCampo;
  const [texto, setTexto] = useState(() => paraCampo(valor));
  const [focado, setFocado] = useState(false);
  const campo = useRef<HTMLInputElement>(null);
  // Onde o cursor deve ficar depois que a máscara reescrever o texto (em dígitos e vírgulas).
  const cursor = useRef<number | null>(null);
  // Valor que mudou por fora entra no campo, mas nunca por cima de quem digita.
  const [valorVisto, setValorVisto] = useState(valor);
  if (valor !== valorVisto) {
    setValorVisto(valor);
    if (!focado) setTexto(paraCampo(valor));
  }
  useLayoutEffect(() => {
    const el = campo.current;
    if (cursor.current == null || !el) return;
    let pos = 0;
    let vistos = 0;
    while (pos < texto.length && vistos < cursor.current) {
      if (/[\d,]/.test(texto[pos])) vistos++;
      pos++;
    }
    el.setSelectionRange(pos, pos);
    cursor.current = null;
  }, [texto]);
  return (
    <div data-erro={erro ? 'true' : undefined} className={cn('transition-colors duration-200', erro && classeErro)}>
      <div className={cn('flex min-h-[54px] items-center gap-2 px-4', !erro && 'focus-within:bg-sutil/60')}>
        <label htmlFor={id} className={cn('shrink-0 text-[15px] font-medium', erro && 'text-risco')}>
          {rotulo}
        </label>
        {prefixo && texto && <span className="ml-auto text-[15px] text-tinta-2">{prefixo}</span>}
        <input
          id={id}
          ref={campo}
          className={cn(classeEntrada, 'numeros', prefixo && texto && 'flex-none')}
          style={prefixo && texto ? { width: `${Math.max(texto.length, 2) + 1}ch` } : undefined}
          inputMode={decimais || moeda ? 'decimal' : 'numeric'}
          enterKeyHint="next"
          autoComplete="off"
          placeholder={placeholder}
          aria-invalid={erro ? true : undefined}
          aria-describedby={erro ? `${id}-erro` : undefined}
          value={texto}
          onFocus={() => setFocado(true)}
          onBlur={() => {
            setFocado(false);
            setTexto(paraCampo(valor));
          }}
          onChange={e => {
            if (moeda) {
              let bruto = e.target.value;
              let pos = e.target.selectionStart ?? bruto.length;
              // Backspace logo depois do ponto de milhar só tiraria o ponto (que a máscara
              // põe de volta) e o campo pareceria travado: apaga o dígito antes dele.
              const soTirouPonto =
                (e.nativeEvent as InputEvent).inputType === 'deleteContentBackward' &&
                bruto.replace(/[^\d,]/g, '') === texto.replace(/[^\d,]/g, '') &&
                pos > 0;
              if (soTirouPonto) {
                bruto = bruto.slice(0, pos - 1) + bruto.slice(pos);
                pos -= 1;
              }
              const { texto: novo, valor: v } = mascaraMoeda(bruto);
              cursor.current = significativos(bruto, pos);
              setTexto(novo);
              aoMudar(v);
              return;
            }
            const limpo = e.target.value.replace(decimais ? /[^\d.,]/g : /[^\d]/g, '');
            setTexto(limpo);
            aoMudar(lerNumero(limpo));
          }}
        />
      </div>
      <MensagemErro id={`${id}-erro`} erro={erro} />
    </div>
  );
}

/** Texto com máscara (CPF, telefone, CEP, data) direto na linha. */
export function LinhaMascara({
  rotulo,
  valor,
  aoMudar,
  mascara,
  modo = 'numeric',
  placeholder = 'Não informado',
  dica,
  acessorio,
  erro,
}: {
  rotulo: string;
  valor: string | null | undefined;
  aoMudar: (v: string) => void;
  mascara: (t: string) => string;
  erro?: string | null;
  modo?: 'numeric' | 'tel';
  placeholder?: string;
  /** Linha pequena embaixo, à direita (idade, CPF inválido). */
  dica?: ReactNode;
  acessorio?: ReactNode;
}) {
  const id = useId();
  return (
    <div data-erro={erro ? 'true' : undefined} className={cn('transition-colors duration-200', erro && classeErro)}>
      <div className={cn('px-4', !erro && 'focus-within:bg-sutil/60')}>
        <div className="flex min-h-[54px] items-center gap-3">
          <label htmlFor={id} className={cn('shrink-0 text-[15px] font-medium', erro && 'text-risco')}>
            {rotulo}
          </label>
          <input
            id={id}
            inputMode={modo}
            autoComplete="off"
            className={cn(classeEntrada, 'numeros')}
            value={valor ?? ''}
            placeholder={placeholder}
            aria-invalid={erro ? true : undefined}
            aria-describedby={erro ? `${id}-erro` : undefined}
            onChange={e => aoMudar(mascara(e.target.value))}
          />
          {acessorio}
        </div>
        {/* Com erro, a mensagem embaixo substitui a dica (ex.: "CPF inválido"). */}
        {dica && !erro && <p className="-mt-2 pb-2.5 text-right text-[12.5px] text-tinta-2">{dica}</p>}
      </div>
      <MensagemErro id={`${id}-erro`} erro={erro} />
    </div>
  );
}

/** Texto longo: rótulo em cima, campo que cresce com o conteúdo. */
export function LinhaTextoLongo({
  rotulo,
  valor,
  aoMudar,
  placeholder,
  linhas = 2,
}: {
  rotulo: string;
  valor: string | null | undefined;
  aoMudar: (v: string) => void;
  placeholder?: string;
  linhas?: number;
}) {
  const id = useId();
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 320)}px`;
  }, [valor]);
  return (
    <div className="px-4 pt-3 pb-2 focus-within:bg-sutil/60">
      <label htmlFor={id} className="block text-[13px] font-medium text-tinta-2">
        {rotulo}
      </label>
      <textarea
        id={id}
        ref={ref}
        rows={linhas}
        className="mt-1 w-full resize-none bg-transparent text-[15px] leading-relaxed outline-none placeholder:text-tinta-3"
        placeholder={placeholder ?? 'Não informado'}
        value={valor ?? ''}
        onChange={e => aoMudar(e.target.value)}
      />
    </div>
  );
}

/** Interruptor (sim/não) na linha. */
export function LinhaInterruptor({
  rotulo,
  dica,
  ligado,
  aoMudar,
}: {
  rotulo: string;
  dica?: string;
  ligado: boolean;
  aoMudar: (v: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={ligado}
      onClick={() => aoMudar(!ligado)}
      className="foco flex min-h-[54px] w-full items-center gap-3 px-4 py-2 text-left transition-colors hover:bg-sutil/60"
    >
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-medium">{rotulo}</span>
        {dica && <span className="block text-[12.5px] text-tinta-2">{dica}</span>}
      </span>
      <span
        className={cn(
          'relative h-[26px] w-[44px] shrink-0 rounded-pilula transition-colors duration-200',
          ligado ? 'bg-tinta' : 'bg-borda-forte',
        )}
      >
        <span
          className={cn(
            'absolute top-[3px] left-[3px] size-5 rounded-pilula bg-superficie shadow-card transition-transform duration-200 ease-mono',
            ligado && 'translate-x-[18px]',
          )}
        />
      </span>
    </button>
  );
}

/** Segmentado por toque (2 a 4 opções curtas). */
export function Segmentado<T extends string | number>({
  opcoes,
  valor,
  aoMudar,
  rotulo,
  mostrarRotulo = true,
  erro,
}: {
  opcoes: { valor: T; rotulo: string }[];
  valor: T | null | undefined;
  aoMudar: (v: T) => void;
  rotulo: string;
  mostrarRotulo?: boolean;
  erro?: string | null;
}) {
  const id = useId();
  return (
    <div data-erro={erro ? 'true' : undefined} className={cn('transition-colors duration-200', erro && classeErro)}>
      <div className="px-4 py-3">
        {mostrarRotulo && <p className={cn('mb-2 text-[13px] font-medium', erro ? 'text-risco' : 'text-tinta-2')}>{rotulo}</p>}
        <div
          role="radiogroup"
          aria-label={rotulo}
          aria-invalid={erro ? true : undefined}
          aria-describedby={erro ? `${id}-erro` : undefined}
          className="grid auto-cols-fr grid-flow-col gap-1 rounded-pilula bg-sutil p-1"
        >
          {opcoes.map(o => {
            const ativo = o.valor === valor;
            return (
              <button
                key={String(o.valor)}
                type="button"
                role="radio"
                aria-checked={ativo}
                onClick={() => aoMudar(o.valor)}
                className={cn(
                  'foco min-h-10 truncate rounded-pilula px-2 text-[13.5px] font-semibold transition-[background-color,color,box-shadow] duration-150',
                  ativo ? 'bg-tinta text-sobre-tinta shadow-card' : 'text-tinta-2 hover:text-tinta',
                )}
              >
                {o.rotulo}
              </button>
            );
          })}
        </div>
      </div>
      <MensagemErro id={`${id}-erro`} erro={erro} />
    </div>
  );
}

/** Grade de escolha por toque (dias do mês, dias da semana). */
export function GradeEscolha<T extends string | number>({
  opcoes,
  valor,
  aoMudar,
  rotulo,
  colunas = 7,
  erro,
}: {
  opcoes: { valor: T; rotulo: string; titulo?: string }[];
  valor: T | null | undefined;
  aoMudar: (v: T) => void;
  rotulo: string;
  colunas?: number;
  erro?: string | null;
}) {
  const id = useId();
  return (
    <div data-erro={erro ? 'true' : undefined} className={cn('transition-colors duration-200', erro && classeErro)}>
      <div className="px-4 py-3">
        <p className={cn('mb-2 text-[13px] font-medium', erro ? 'text-risco' : 'text-tinta-2')}>{rotulo}</p>
        <div
          role="radiogroup"
          aria-label={rotulo}
          aria-invalid={erro ? true : undefined}
          aria-describedby={erro ? `${id}-erro` : undefined}
          className="grid gap-1.5"
          style={{ gridTemplateColumns: `repeat(${colunas}, minmax(0, 1fr))` }}
        >
          {opcoes.map(o => {
            const ativo = o.valor === valor;
            return (
              <button
                key={String(o.valor)}
                type="button"
                role="radio"
                aria-checked={ativo}
                aria-label={o.titulo}
                onClick={() => aoMudar(o.valor)}
                className={cn(
                  'foco aperta h-10 rounded-pilula text-[14px] font-semibold tabular-nums transition-colors',
                  ativo ? 'bg-tinta text-sobre-tinta' : 'bg-sutil text-tinta hover:bg-trilho',
                )}
              >
                {o.rotulo}
              </button>
            );
          })}
        </div>
      </div>
      <MensagemErro id={`${id}-erro`} erro={erro} />
    </div>
  );
}

export { LinhaData } from './seletor-data';

/**
 * Foto do paciente: prévia redonda, enviar ou trocar (no celular o sistema
 * oferece câmera ou galeria) e remover. A imagem é recortada e reduzida no
 * aparelho (lib/foto.ts) antes de ir para o servidor. Sem foto, as iniciais.
 */
export function LinhaFoto({
  nome,
  foto,
  aoMudar,
}: {
  nome: string;
  foto: string | null;
  aoMudar: (dataUrl: string | null) => void;
}) {
  const id = useId();
  const [erro, setErro] = useState<string | null>(null);
  const [lendo, setLendo] = useState(false);
  return (
    <div className="flex items-center gap-4 px-4 py-4">
      <span key={foto ?? 'sem-foto'} className="pop">
        <Avatar nome={nome || 'Paciente'} foto={foto} tamanho={64} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-medium">Foto</p>
        <p className={cn('text-[12.5px]', erro ? 'font-medium text-tinta' : 'text-tinta-2')}>
          {erro ?? 'Opcional. Sem foto, aparecem as iniciais.'}
        </p>
        <div className="mt-2 flex gap-2">
          <label
            htmlFor={id}
            className="foco inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-pilula bg-tinta px-3.5 text-[13px] font-semibold text-sobre-tinta transition-transform focus-within:outline-2 hover:-translate-y-px active:scale-[0.97]"
          >
            {lendo ? <span className="spinner sm claro" /> : <IconCamera size={16} />}
            {foto ? 'Trocar' : 'Enviar foto'}
          </label>
          <input
            id={id}
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={async e => {
              const arquivo = e.target.files?.[0];
              e.target.value = '';
              if (!arquivo) return;
              setLendo(true);
              try {
                aoMudar(await reduzirFoto(arquivo));
                setErro(null);
              } catch (err) {
                setErro(err instanceof ErroFoto ? err.message : 'Não foi possível ler a imagem.');
              } finally {
                setLendo(false);
              }
            }}
          />
          {foto && (
            <button
              type="button"
              onClick={() => aoMudar(null)}
              className="foco h-9 rounded-pilula border border-borda-forte px-3.5 text-[13px] font-semibold transition-colors hover:bg-sutil"
            >
              Remover
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
