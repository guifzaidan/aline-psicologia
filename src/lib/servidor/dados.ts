import 'server-only';
// Leituras e a geração das cobranças. Toda função pública confere a sessão
// antes de tocar no banco (exceto as do cron, que tem a própria chave).
//
// As leituras das telas (painel, pacientes, cobranças) ficam em `'use cache: private'`:
// o resultado não é guardado no servidor, mas vai junto no pré-carregamento dos links
// (App Shell), então trocar de página já encontra os dados no aparelho. Toda ação chama
// `refresh()`, que limpa esse cache do aparelho na hora.
import type { Client, Row } from '@libsql/client';
import { cacheLife } from 'next/cache';
import { redirect } from 'next/navigation';
import { vencimentosEntre, type Agenda } from '@/lib/agenda';
import { montarMapaCalor, segundaDaSemana, type MapaCalor } from '@/lib/mapa-calor';
import { montarPerfil, type Perfil } from '@/lib/perfil';
import { fimDoMes, horaAgora, hoje as hojeSP, inicioDoMes, mesDe, mesValido, somarDias, somarMesesAoMes } from '@/lib/calendario';
import {
  CONFIG_PADRAO,
  type Cobranca,
  type Configuracoes,
  type FormaPagamento,
  type Frequencia,
  type Paciente,
} from '@/lib/dominio';
import { banco, novoId } from './banco';
import { exigirSessao, logado } from './sessao';

/**
 * Quanto o aparelho guarda uma tela pré-carregada: 5 minutos é o mínimo para entrar no
 * App Shell dos links (`cacheLife`, perfil `minutes`). As ações limpam antes disso.
 */
const VIDA_TELA = 'minutes';

// ─── Linhas do banco para o modelo ──────────────────────────────────────

const texto = (v: unknown) => (v == null ? null : String(v));

export function paraPaciente(r: Row): Paciente {
  return {
    id: String(r.id),
    nome: String(r.nome),
    nascimento: texto(r.nascimento),
    cpf: texto(r.cpf),
    telefone: texto(r.telefone),
    sexo: r.sexo === 'F' || r.sexo === 'M' ? r.sexo : null,
    fotoVersao: r.foto_versao == null ? null : Number(r.foto_versao),
    cep: texto(r.cep),
    logradouro: texto(r.logradouro),
    numero: texto(r.numero),
    complemento: texto(r.complemento),
    bairro: texto(r.bairro),
    cidade: texto(r.cidade),
    uf: texto(r.uf),
    valor: Number(r.valor),
    frequencia: String(r.frequencia) as Frequencia,
    dia: r.dia == null ? null : Number(r.dia),
    inicio: String(r.inicio),
    observacoes: texto(r.observacoes),
    ativo: Number(r.ativo) === 1,
    criadoEm: Number(r.criado_em),
  };
}

/** Versão da foto (a data da última edição) sem carregar a imagem: ver `urlFoto`. */
const FOTO_VERSAO = 'CASE WHEN p.foto IS NULL THEN NULL ELSE p.atualizado_em END AS foto_versao';

/** Colunas do paciente para as telas: tudo menos a foto em si (que vem pela rota da foto). */
const COLUNAS_PACIENTE = `p.id, p.nome, p.nascimento, p.cpf, p.telefone, p.sexo, p.cep, p.logradouro, p.numero,
  p.complemento, p.bairro, p.cidade, p.uf, p.valor, p.frequencia, p.dia, p.inicio, p.observacoes, p.ativo,
  p.criado_em, ${FOTO_VERSAO}`;

const SELECT_COBRANCA = `
  SELECT c.id, c.paciente_id, c.vencimento, c.valor, c.pago_em, c.valor_pago, c.forma, c.dispensada,
         p.nome AS paciente_nome, p.telefone, p.frequencia, ${FOTO_VERSAO}
  FROM cobrancas c JOIN pacientes p ON p.id = c.paciente_id`;

function paraCobranca(r: Row): Cobranca {
  return {
    id: String(r.id),
    pacienteId: String(r.paciente_id),
    pacienteNome: String(r.paciente_nome),
    fotoVersao: r.foto_versao == null ? null : Number(r.foto_versao),
    telefone: texto(r.telefone),
    frequencia: String(r.frequencia) as Frequencia,
    vencimento: String(r.vencimento),
    valor: Number(r.valor),
    pagoEm: texto(r.pago_em),
    valorPago: r.valor_pago == null ? null : Number(r.valor_pago),
    forma: texto(r.forma) as FormaPagamento | null,
    dispensada: Number(r.dispensada) === 1,
  };
}

// ─── Configurações ──────────────────────────────────────────────────────

export async function lerConfigSemSessao(db: Client): Promise<Configuracoes> {
  const { rows } = await db.execute('SELECT nome, chave_pix, mensagem FROM configuracoes WHERE id = 1');
  const r = rows[0];
  return {
    nome: (r && texto(r.nome)) || CONFIG_PADRAO.nome,
    chavePix: (r && texto(r.chave_pix)) || null,
    mensagem: (r && texto(r.mensagem)) || CONFIG_PADRAO.mensagem,
  };
}

export async function lerConfig(): Promise<Configuracoes> {
  await exigirSessao();
  return lerConfigSemSessao(await banco());
}

// ─── Geração das cobranças ──────────────────────────────────────────────

/** Até onde as cobranças existem de fato: o fim do mês que vem (dá para ver o próximo mês inteiro). */
export function horizontePadrao(hojeIso: string): string {
  return fimDoMes(somarMesesAoMes(mesDe(hojeIso), 1));
}

/** Cria as cobranças que faltam de um paciente entre `de` e `ate` (nunca duplica). */
export async function gerarCobrancas(db: Client, p: Pick<Paciente, 'id' | 'valor'> & Agenda, de: string, ate: string) {
  const datas = vencimentosEntre(p, de, ate);
  if (!datas.length) return;
  const agora = Date.now();
  await db.batch(
    datas.map(v => ({
      sql: 'INSERT OR IGNORE INTO cobrancas (id, paciente_id, vencimento, valor, criado_em) VALUES (?, ?, ?, ?, ?)',
      args: [novoId(), p.id, v, p.valor, agora],
    })),
    'write',
  );
}

/**
 * Garante as cobranças de todos os pacientes ativos até `ate`. Para cada um,
 * continua do dia seguinte ao último vencimento já criado (ou do início).
 */
export async function sincronizarCobrancas(db: Client, ate: string) {
  const { rows } = await db.execute(`
    SELECT p.id, p.valor, p.frequencia, p.dia, p.inicio, MAX(c.vencimento) AS ultimo
    FROM pacientes p LEFT JOIN cobrancas c ON c.paciente_id = p.id
    WHERE p.ativo = 1
    GROUP BY p.id`);
  for (const r of rows) {
    const inicio = String(r.inicio);
    const ultimo = texto(r.ultimo);
    const de = ultimo && ultimo >= inicio ? somarDias(ultimo, 1) : inicio;
    if (de > ate) continue;
    await gerarCobrancas(
      db,
      { id: String(r.id), valor: Number(r.valor), frequencia: String(r.frequencia) as Frequencia, dia: r.dia == null ? null : Number(r.dia), inicio },
      de,
      ate,
    );
  }
}

/**
 * `sincronizarCobrancas` para as leituras das telas: uma vez por horizonte a cada 5 minutos
 * nesta instância (e uma só quando a casca e a página leem juntas). As ações que criam ou
 * mudam paciente já geram as cobranças dele, e o cron sincroniza todo dia; aqui só falta
 * acompanhar o horizonte que anda com o mês.
 */
const sincronizadas = new Map<string, { quando: number; feito: Promise<void> }>();
const SINCRONIA_MS = 5 * 60 * 1000;

export function garantirCobrancas(db: Client, ate: string): Promise<void> {
  const agora = Date.now();
  const anterior = sincronizadas.get(ate);
  if (anterior && agora - anterior.quando < SINCRONIA_MS) return anterior.feito;
  const feito = sincronizarCobrancas(db, ate).catch(erro => {
    sincronizadas.delete(ate);
    throw erro;
  });
  sincronizadas.set(ate, { quando: agora, feito });
  return feito;
}

// ─── Painel ─────────────────────────────────────────────────────────────

export interface ResumoMes {
  mes: string;
  previsto: number;
  recebido: number;
  aberto: number;
  quantidade: number;
  pagas: number;
}

export interface DadosPainel {
  hoje: string;
  /** Hora (0 a 23) em São Paulo, para a saudação. */
  hora: number;
  config: Configuracoes;
  atrasadas: Cobranca[];
  deHoje: Cobranca[];
  proximas: Cobranca[];
  pacientesAtivos: number;
  porFrequencia: Record<Frequencia, number>;
  pacientes: { total: number; ativos: number; inativos: number; inadimplentes: number };
  /** Quem tem cobrança vencida e não paga, do maior valor para o menor. */
  emAtraso: { id: string; nome: string; fotoVersao: number | null; cobrancas: number; valor: number; desde: string }[];
  /** Perfil dos pacientes ativos: sexo, faixa etária, idade média. */
  perfil: Perfil;
  /** Atendimentos (cobranças não dispensadas) por dia, nas últimas 16 semanas. */
  mapaCalor: MapaCalor;
}

async function resumoDoMes(db: Client, mes: string): Promise<ResumoMes> {
  const { rows } = await db.execute({
    sql: `SELECT
            COALESCE(SUM(valor), 0) AS previsto,
            COALESCE(SUM(CASE WHEN pago_em IS NOT NULL THEN COALESCE(valor_pago, valor) END), 0) AS recebido,
            COALESCE(SUM(CASE WHEN pago_em IS NULL THEN valor END), 0) AS aberto,
            COUNT(*) AS quantidade,
            COUNT(pago_em) AS pagas
          FROM cobrancas WHERE dispensada = 0 AND vencimento BETWEEN ? AND ?`,
    args: [inicioDoMes(mes), fimDoMes(mes)],
  });
  const r = rows[0];
  return {
    mes,
    previsto: Number(r.previsto),
    recebido: Number(r.recebido),
    aberto: Number(r.aberto),
    quantidade: Number(r.quantidade),
    pagas: Number(r.pagas),
  };
}

export async function lerPainel(): Promise<DadosPainel> {
  return (await telaPainel()) ?? redirect('/entrar');
}

async function telaPainel(): Promise<DadosPainel | null> {
  'use cache: private';
  cacheLife(VIDA_TELA);
  if (!(await logado())) return null;
  const db = await banco();
  const hojeIso = hojeSP();
  await garantirCobrancas(db, horizontePadrao(hojeIso));

  const emAberto = `${SELECT_COBRANCA} WHERE c.pago_em IS NULL AND c.dispensada = 0 AND p.ativo = 1`;
  const inicioMapa = somarDias(segundaDaSemana(hojeIso), -7 * 15);
  const [config, atrasadas, deHoje, proximas, ativos, contagemPacientes, devedores, porDia, ativosPerfil] = await Promise.all([
    lerConfigSemSessao(db),
    db.execute({ sql: `${SELECT_COBRANCA} WHERE c.pago_em IS NULL AND c.dispensada = 0 AND c.vencimento < ? ORDER BY c.vencimento, p.nome`, args: [hojeIso] }),
    db.execute({ sql: `${emAberto} AND c.vencimento = ? ORDER BY p.nome`, args: [hojeIso] }),
    db.execute({ sql: `${emAberto} AND c.vencimento > ? AND c.vencimento <= ? ORDER BY c.vencimento, p.nome`, args: [hojeIso, somarDias(hojeIso, 7)] }),
    db.execute('SELECT frequencia, COUNT(*) AS n FROM pacientes WHERE ativo = 1 GROUP BY frequencia'),
    db.execute('SELECT COUNT(*) AS total, COALESCE(SUM(ativo), 0) AS ativos FROM pacientes'),
    db.execute({
      sql: `SELECT p.id, p.nome, ${FOTO_VERSAO}, COUNT(*) AS n, SUM(c.valor) AS valor, MIN(c.vencimento) AS desde
            FROM cobrancas c JOIN pacientes p ON p.id = c.paciente_id
            WHERE c.pago_em IS NULL AND c.dispensada = 0 AND c.vencimento < ?
            GROUP BY p.id ORDER BY valor DESC, p.nome`,
      args: [hojeIso],
    }),
    db.execute({
      sql: `SELECT vencimento, COUNT(*) AS n, SUM(valor) AS valor FROM cobrancas
            WHERE dispensada = 0 AND vencimento BETWEEN ? AND ? GROUP BY vencimento`,
      args: [inicioMapa, hojeIso],
    }),
    db.execute('SELECT sexo, nascimento FROM pacientes WHERE ativo = 1'),
  ]);
  const total = Number(contagemPacientes.rows[0].total);
  const ativosTotal = Number(contagemPacientes.rows[0].ativos);

  const porFrequencia: Record<Frequencia, number> = { semanal: 0, quinzenal: 0, mensal: 0 };
  for (const r of ativos.rows) porFrequencia[String(r.frequencia) as Frequencia] = Number(r.n);

  return {
    hoje: hojeIso,
    hora: horaAgora(),
    config,
    atrasadas: atrasadas.rows.map(paraCobranca),
    deHoje: deHoje.rows.map(paraCobranca),
    proximas: proximas.rows.map(paraCobranca),
    pacientesAtivos: porFrequencia.semanal + porFrequencia.quinzenal + porFrequencia.mensal,
    porFrequencia,
    pacientes: { total, ativos: ativosTotal, inativos: total - ativosTotal, inadimplentes: devedores.rows.length },
    emAtraso: devedores.rows.map(r => ({
      id: String(r.id),
      nome: String(r.nome),
      fotoVersao: r.foto_versao == null ? null : Number(r.foto_versao),
      cobrancas: Number(r.n),
      valor: Number(r.valor),
      desde: String(r.desde),
    })),
    perfil: montarPerfil(
      ativosPerfil.rows.map(r => ({ sexo: r.sexo === 'F' || r.sexo === 'M' ? r.sexo : null, nascimento: texto(r.nascimento) })),
      hojeIso,
    ),
    mapaCalor: montarMapaCalor(new Map(porDia.rows.map(r => [String(r.vencimento), { n: Number(r.n), valor: Number(r.valor) }])), hojeIso),
  };
}

// ─── Avisos (o sino) ────────────────────────────────────────────────────

/** Atrasadas e de hoje: o que precisa ser cobrado agora. */
export async function cobrarAgoraSemSessao(db: Client, hojeIso: string): Promise<Cobranca[]> {
  const { rows } = await db.execute({
    sql: `${SELECT_COBRANCA} WHERE c.pago_em IS NULL AND c.dispensada = 0 AND c.vencimento <= ? ORDER BY c.vencimento, p.nome`,
    args: [hojeIso],
  });
  return rows.map(paraCobranca);
}

export async function lerAvisos(): Promise<{ hoje: string; config: Configuracoes; cobrancas: Cobranca[] }> {
  await exigirSessao();
  const db = await banco();
  const hojeIso = hojeSP();
  await sincronizarCobrancas(db, horizontePadrao(hojeIso));
  const [config, cobrancas] = await Promise.all([lerConfigSemSessao(db), cobrarAgoraSemSessao(db, hojeIso)]);
  return { hoje: hojeIso, config, cobrancas };
}

// ─── Cobranças do mês ───────────────────────────────────────────────────

/** `pedido`: o `?mes=` da página; inválido ou ausente, o mês de hoje. */
export async function lerCobrancasDoMes(pedido: string | undefined) {
  return (await telaCobrancas(pedido)) ?? redirect('/entrar');
}

async function telaCobrancas(pedido: string | undefined) {
  'use cache: private';
  cacheLife(VIDA_TELA);
  if (!(await logado())) return null;
  const db = await banco();
  const hojeIso = hojeSP();
  const mes = pedido && mesValido(pedido) ? pedido : mesDe(hojeIso);
  const fim = fimDoMes(mes);
  const horizonte = horizontePadrao(hojeIso);
  await garantirCobrancas(db, fim > horizonte ? fim : horizonte);
  const [config, lista, resumo] = await Promise.all([
    lerConfigSemSessao(db),
    db.execute({ sql: `${SELECT_COBRANCA} WHERE c.vencimento BETWEEN ? AND ? ORDER BY c.vencimento, p.nome`, args: [inicioDoMes(mes), fim] }),
    resumoDoMes(db, mes),
  ]);
  return { mes, hoje: hojeIso, config, cobrancas: lista.rows.map(paraCobranca), resumo };
}

// ─── Pacientes ──────────────────────────────────────────────────────────

export interface PacienteNaLista extends Paciente {
  proximoVencimento: string | null;
  emAtraso: number;
  valorEmAtraso: number;
}

export async function lerPacientes(): Promise<{ hoje: string; pacientes: PacienteNaLista[] }> {
  return (await telaPacientes()) ?? redirect('/entrar');
}

async function telaPacientes(): Promise<{ hoje: string; pacientes: PacienteNaLista[] } | null> {
  'use cache: private';
  cacheLife(VIDA_TELA);
  if (!(await logado())) return null;
  const db = await banco();
  const hojeIso = hojeSP();
  await garantirCobrancas(db, horizontePadrao(hojeIso));
  const { rows } = await db.execute({
    sql: `SELECT ${COLUNAS_PACIENTE},
            (SELECT MIN(vencimento) FROM cobrancas c WHERE c.paciente_id = p.id AND c.pago_em IS NULL AND c.dispensada = 0 AND c.vencimento >= ?1) AS proximo,
            (SELECT COUNT(*) FROM cobrancas c WHERE c.paciente_id = p.id AND c.pago_em IS NULL AND c.dispensada = 0 AND c.vencimento < ?1) AS em_atraso,
            (SELECT COALESCE(SUM(valor), 0) FROM cobrancas c WHERE c.paciente_id = p.id AND c.pago_em IS NULL AND c.dispensada = 0 AND c.vencimento < ?1) AS valor_em_atraso
          FROM pacientes p ORDER BY p.nome COLLATE NOCASE`,
    args: [hojeIso],
  });
  return {
    hoje: hojeIso,
    pacientes: rows.map(r => ({
      ...paraPaciente(r),
      proximoVencimento: texto(r.proximo),
      emAtraso: Number(r.em_atraso),
      valorEmAtraso: Number(r.valor_em_atraso),
    })),
  };
}

export async function lerFichaPaciente(id: string): Promise<{ paciente: Paciente; cobrancas: Cobranca[] } | null> {
  await exigirSessao();
  const db = await banco();
  const { rows } = await db.execute({ sql: `SELECT ${COLUNAS_PACIENTE} FROM pacientes p WHERE p.id = ?`, args: [id] });
  if (!rows[0]) return null;
  const historico = await db.execute({
    sql: `${SELECT_COBRANCA} WHERE c.paciente_id = ? AND c.vencimento <= ? ORDER BY c.vencimento DESC LIMIT 60`,
    args: [id, somarDias(hojeSP(), 31)],
  });
  return { paciente: paraPaciente(rows[0]), cobrancas: historico.rows.map(paraCobranca) };
}
