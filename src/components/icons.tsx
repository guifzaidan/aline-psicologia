// Fonte única de ícones. Desenhos do Lucide, traço 1.8 como nas referências,
// sempre `currentColor`. Nenhuma tela importa lucide-react direto.
import type { LucideProps } from 'lucide-react';
import {
  ArrowLeft,
  ArrowUpRight,
  Bell,
  BellOff,
  CalendarCheck,
  CalendarDays,
  Camera,
  ChartColumn,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  CircleCheck,
  Ellipsis,
  LogOut,
  MapPin,
  MessageCircle,
  Moon,
  Pencil,
  Plus,
  Search,
  Settings,
  Sun,
  Trash2,
  Undo2,
  UserRound,
  Users,
  WalletCards,
  X,
} from 'lucide-react';
import type { ComponentType } from 'react';
import { CEREBRO } from '@/lib/marca';

type Icone = ComponentType<LucideProps>;
type Movimento = 'gira' | 'engrenagem' | 'rabisca' | 'treme' | 'avanca' | 'volta' | 'desce' | 'diagonal' | 'lupa' | 'sino' | 'pula';

function traco(Componente: Icone, nome: string, mov?: Movimento) {
  function IconeDaCasa({ size = 20, strokeWidth = 1.8, className, ...resto }: LucideProps) {
    return (
      <Componente
        size={size}
        strokeWidth={strokeWidth}
        aria-hidden="true"
        className={mov ? `mov mov-${mov}${className ? ` ${className}` : ''}` : className}
        {...resto}
      />
    );
  }
  IconeDaCasa.displayName = nome;
  return IconeDaCasa;
}

// Navegação
export const IconPainel = traco(ChartColumn, 'IconPainel', 'pula');
export const IconPacientes = traco(Users, 'IconPacientes', 'pula');
export const IconAgenda = traco(CalendarCheck, 'IconAgenda', 'pula');
export const IconCobrancas = traco(WalletCards, 'IconCobrancas', 'pula');
export const IconAjustes = traco(Settings, 'IconAjustes', 'engrenagem');
export const IconNotificacao = traco(Bell, 'IconNotificacao', 'sino');
export const IconSemNotificacao = traco(BellOff, 'IconSemNotificacao', 'sino');
// Ações
export const IconVoltar = traco(ArrowLeft, 'IconVoltar', 'volta');
export const IconAnterior = traco(ChevronLeft, 'IconAnterior', 'volta');
export const IconSeta = traco(ChevronRight, 'IconSeta', 'avanca');
export const IconFechar = traco(X, 'IconFechar', 'gira');
export const IconAdicionar = traco(Plus, 'IconAdicionar', 'gira');
export const IconEditar = traco(Pencil, 'IconEditar', 'rabisca');
export const IconExcluir = traco(Trash2, 'IconExcluir', 'treme');
export const IconBusca = traco(Search, 'IconBusca', 'lupa');
export const IconMais = traco(Ellipsis, 'IconMais', 'pula');
export const IconCheck = traco(Check, 'IconCheck', 'pula');
export const IconCheckCirculo = traco(CircleCheck, 'IconCheckCirculo', 'pula');
export const IconDesfazer = traco(Undo2, 'IconDesfazer', 'volta');
export const IconSair = traco(LogOut, 'IconSair', 'avanca');
export const IconSol = traco(Sun, 'IconSol', 'gira');
export const IconLua = traco(Moon, 'IconLua', 'rabisca');
export const IconWhatsapp = traco(MessageCircle, 'IconWhatsapp', 'pula');
export const IconExterno = traco(ArrowUpRight, 'IconExterno', 'diagonal');

/** Aviso de campo com erro. */
export const IconAviso = traco(CircleAlert, 'IconAviso');

// Conteúdo
export const IconCalendario = traco(CalendarDays, 'IconCalendario', 'pula');
export const IconCamera = traco(Camera, 'IconCamera', 'pula');
export const IconLocal = traco(MapPin, 'IconLocal', 'pula');
export const IconPessoa = traco(UserRound, 'IconPessoa', 'pula');

/** Símbolo da marca (cérebro, `CEREBRO` em `lib/marca.ts`), em `currentColor` para os dois temas. */
export function MarcaCerebro({ size = 28, strokeWidth = 2.2, className }: { size?: number; strokeWidth?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {CEREBRO.map(d => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
