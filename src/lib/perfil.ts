// Perfil dos pacientes ativos para o painel: sexo, faixa etária e idade média.
import type { Sexo } from './dominio';
import { idade } from './formato';

export const FAIXAS_ETARIAS: { rotulo: string; ate: number }[] = [
  { rotulo: 'até 17', ate: 17 },
  { rotulo: '18-29', ate: 29 },
  { rotulo: '30-39', ate: 39 },
  { rotulo: '40-49', ate: 49 },
  { rotulo: '50-59', ate: 59 },
  { rotulo: '60+', ate: Infinity },
];

export interface Perfil {
  total: number;
  sexo: { F: number; M: number; semInfo: number };
  faixas: { rotulo: string; n: number }[];
  /** Pacientes sem data de nascimento (ficam fora das faixas e da média). */
  semIdade: number;
  idadeMedia: number | null;
}

export function montarPerfil(pacientes: { sexo: Sexo | null; nascimento: string | null }[], hoje: string): Perfil {
  const sexo = { F: 0, M: 0, semInfo: 0 };
  const faixas = FAIXAS_ETARIAS.map(f => ({ rotulo: f.rotulo, n: 0 }));
  let somaIdades = 0;
  let comIdade = 0;
  for (const p of pacientes) {
    if (p.sexo === 'F' || p.sexo === 'M') sexo[p.sexo]++;
    else sexo.semInfo++;
    const anos = p.nascimento ? idade(p.nascimento, hoje) : null;
    if (anos == null || anos < 0) continue;
    somaIdades += anos;
    comIdade++;
    faixas[FAIXAS_ETARIAS.findIndex(f => anos <= f.ate)].n++;
  }
  return {
    total: pacientes.length,
    sexo,
    faixas,
    semIdade: pacientes.length - comIdade,
    idadeMedia: comIdade ? Math.round(somaIdades / comIdade) : null,
  };
}
