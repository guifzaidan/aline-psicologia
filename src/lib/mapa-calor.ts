// Mapa de calor dos atendimentos: semanas em colunas (de segunda a domingo) e
// dias da semana em linhas, com a intensidade pela quantidade de atendimentos.
// "Atendimento" aqui é cada sessão em que o paciente compareceu (marcada na
// agenda); as faltas do dia vão junto, só para o balão.
import { diaDaSemana, somarDias } from './calendario';

export interface DiaCalor {
  iso: string;
  /** Comparecimentos no dia. */
  n: number;
  faltas: number;
  /** Depois de hoje: ainda não aconteceu (aparece só em contorno). */
  futuro: boolean;
  /** 0 a 4, para a cor (0 = nenhum). */
  nivel: number;
}

export interface MapaCalor {
  /** Uma coluna por semana, da mais antiga para a atual. Cada uma com os 7 dias (segunda primeiro). */
  semanas: DiaCalor[][];
  /** Índices das linhas mostradas (0 = segunda ... 6 = domingo). Sábado e domingo só se tiverem atendimento. */
  linhas: number[];
  total: number;
  /** Atendimentos por dia da semana (0 = segunda), no período até hoje. */
  porDiaSemana: number[];
}

/** Segunda-feira da semana do dia. */
export function segundaDaSemana(iso: string): string {
  return somarDias(iso, -((diaDaSemana(iso) + 6) % 7));
}

export function montarMapaCalor(contagens: Map<string, { n: number; faltas: number }>, hoje: string, quantasSemanas = 16): MapaCalor {
  const inicio = somarDias(segundaDaSemana(hoje), -7 * (quantasSemanas - 1));
  const porDiaSemana = [0, 0, 0, 0, 0, 0, 0];
  let total = 0;
  let maximo = 0;
  const semanas: DiaCalor[][] = [];
  for (let s = 0; s < quantasSemanas; s++) {
    const dias: DiaCalor[] = [];
    for (let d = 0; d < 7; d++) {
      const iso = somarDias(inicio, s * 7 + d);
      const c = contagens.get(iso);
      const futuro = iso > hoje;
      const n = futuro ? 0 : (c?.n ?? 0);
      if (!futuro) {
        total += n;
        porDiaSemana[d] += n;
        maximo = Math.max(maximo, n);
      }
      dias.push({ iso, n, faltas: futuro ? 0 : (c?.faltas ?? 0), futuro, nivel: 0 });
    }
    semanas.push(dias);
  }
  // Nível relativo ao dia mais cheio (o mapa se ajusta ao tamanho do consultório).
  // Num consultório são poucos atendimentos por dia (1 a 3): dia com atendimento
  // já começa no cinza médio (nível 2), para não sumir no fundo.
  for (const dias of semanas)
    for (const dia of dias) dia.nivel = dia.n ? Math.min(4, Math.ceil((dia.n / maximo) * 3) + 1) : 0;
  const linhas = [0, 1, 2, 3, 4, ...[5, 6].filter(d => porDiaSemana[d] > 0)];
  return { semanas, linhas, total, porDiaSemana };
}
