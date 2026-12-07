'use server';

// Ações do servidor (Server Functions). Todas conferem a sessão e, depois de
// gravar, pedem ao roteador para buscar as telas de novo (`refresh`).
import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { partes, hoje as hojeSP } from '@/lib/calendario';
import { cpfValido, horaValida, soDigitos } from '@/lib/formato';
import { banco, novoId } from '@/lib/servidor/banco';
import { gerarCobrancas, gerarSessoes, horizontePadrao, inicioSessoes, lerAvisos, lerConfig, lerFichaPaciente } from '@/lib/servidor/dados';
import { chavesVapid, enviarParaTodos, montarAvisoDiario } from '@/lib/servidor/push';
import { apagarSessao, exigirSessao, gravarSessao, senhaConfere, senhaConfigurada } from '@/lib/servidor/sessao';

export type Resultado<T = undefined> =
  | { ok: true; dados?: T }
  /** `campos`: erro de cada campo, para o formulário destacar em vermelho. */
  | { ok: false; erro: string; campos?: Record<string, string> };

/** Erros do zod por campo (o primeiro de cada um): `{ valor: 'Informe o valor.' }`. */
function errosPorCampo(issues: z.core.$ZodIssue[]): Record<string, string> {
  const campos: Record<string, string> = {};
  for (const i of issues) {
    const campo = String(i.path[0] ?? '');
    if (campo && !campos[campo]) campos[campo] = i.message;
  }
  return campos;
}

// ─── Acesso ─────────────────────────────────────────────────────────────

export interface EstadoEntrar {
  erro: string | null;
  /** Conta as tentativas erradas: o campo balança de novo a cada uma. */
  tentativa: number;
}

export async function entrar(anterior: EstadoEntrar, form: FormData): Promise<EstadoEntrar> {
  const tentativa = anterior.tentativa + 1;
  if (!senhaConfigurada()) return { erro: 'Defina a variável SENHA_ACESSO no servidor para liberar o acesso.', tentativa };
  const senha = String(form.get('senha') ?? '');
  if (!senhaConfere(senha)) {
    // Uma pausa curta deixa tentativa em massa lenta.
    await new Promise(r => setTimeout(r, 700));
    return { erro: 'Senha incorreta.', tentativa };
  }
  await gravarSessao();
  const voltar = String(form.get('voltar') ?? '/');
  redirect(voltar.startsWith('/') && !voltar.startsWith('//') ? voltar : '/');
}

export async function sair() {
  await apagarSessao();
  redirect('/entrar');
}

// ─── Pacientes ──────────────────────────────────────────────────────────

const data = z.string().refine(v => !!partes(v), 'Data inválida.');
const opcional = z
  .string()
  .nullish()
  .transform(v => (v && v.trim() ? v.trim() : null));

const frequencia = z.enum(['semanal', 'quinzenal', 'mensal'], { error: 'Escolha a frequência.' });

const esquemaPaciente = z
  .object({
    id: z.string().nullish(),
    nome: z.string().trim().min(2, 'Informe o nome do paciente.'),
    nascimento: data.nullish(),
    cpf: opcional.refine(v => !v || cpfValido(v), 'CPF inválido. Confira os números.'),
    telefone: opcional,
    sexo: z.enum(['F', 'M']).nullish(),
    /** undefined: não mexe; null: remove; data URL: foto nova (já reduzida no aparelho). */
    foto: z
      .string()
      .regex(/^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/, 'Foto inválida.')
      .max(400_000, 'A foto ficou grande demais. Escolha outra imagem.')
      .nullish(),
    cep: opcional,
    logradouro: opcional,
    numero: opcional,
    complemento: opcional,
    bairro: opcional,
    cidade: opcional,
    uf: opcional,
    valor: z.number({ error: 'Informe o valor.' }).positive('O valor precisa ser maior que zero.'),
    frequencia,
    dia: z.number().int().nullable(),
    inicio: data,
    /** Agenda de atendimento (as sessões): mesma regra da de cobrança. */
    sessaoFrequencia: frequencia,
    sessaoDia: z.number().int().nullable(),
    sessaoInicio: data,
    sessaoHora: opcional.refine(v => !v || horaValida(v), 'Horário inválido. Use HH:MM.'),
    observacoes: opcional,
    ativo: z.boolean(),
  })
  .superRefine((p, ctx) => {
    if (p.frequencia === 'mensal' && (p.dia == null || p.dia < 1 || p.dia > 31))
      ctx.addIssue({ code: 'custom', message: 'Escolha o dia do vencimento.', path: ['dia'] });
    if (p.frequencia === 'semanal' && (p.dia == null || p.dia < 0 || p.dia > 6))
      ctx.addIssue({ code: 'custom', message: 'Escolha o dia da semana.', path: ['dia'] });
    if (p.sessaoFrequencia === 'mensal' && (p.sessaoDia == null || p.sessaoDia < 1 || p.sessaoDia > 31))
      ctx.addIssue({ code: 'custom', message: 'Escolha o dia da sessão.', path: ['sessaoDia'] });
    if (p.sessaoFrequencia === 'semanal' && (p.sessaoDia == null || p.sessaoDia < 0 || p.sessaoDia > 6))
      ctx.addIssue({ code: 'custom', message: 'Escolha o dia da semana da sessão.', path: ['sessaoDia'] });
  });

export type DadosPaciente = z.input<typeof esquemaPaciente>;

export async function salvarPaciente(entrada: DadosPaciente): Promise<Resultado<{ id: string }>> {
  await exigirSessao();
  const lido = esquemaPaciente.safeParse(entrada);
  if (!lido.success)
    return { ok: false, erro: lido.error.issues[0]?.message ?? 'Confira os dados.', campos: errosPorCampo(lido.error.issues) };
  const p = {
    ...lido.data,
    dia: lido.data.frequencia === 'quinzenal' ? null : lido.data.dia,
    sessaoDia: lido.data.sessaoFrequencia === 'quinzenal' ? null : lido.data.sessaoDia,
  };
  const cpf = p.cpf ? soDigitos(p.cpf) : null;
  const db = await banco();
  const hojeIso = hojeSP();
  const agora = Date.now();
  const id = p.id || novoId();

  if (p.id) {
    const antes = await db.execute({ sql: 'SELECT id FROM pacientes WHERE id = ?', args: [p.id] });
    if (!antes.rows[0]) return { ok: false, erro: 'Paciente não encontrado.' };
    await db.execute({
      sql: `UPDATE pacientes SET nome = ?, nascimento = ?, cpf = ?, telefone = ?, sexo = ?, cep = ?, logradouro = ?, numero = ?,
              complemento = ?, bairro = ?, cidade = ?, uf = ?, valor = ?, frequencia = ?, dia = ?, inicio = ?,
              sessao_frequencia = ?, sessao_dia = ?, sessao_inicio = ?, sessao_hora = ?,
              observacoes = ?, ativo = ?, atualizado_em = ? WHERE id = ?`,
      args: [
        p.nome, p.nascimento ?? null, cpf, p.telefone, p.sexo ?? null, p.cep, p.logradouro, p.numero, p.complemento, p.bairro,
        p.cidade, p.uf, p.valor, p.frequencia, p.dia, p.inicio, p.sessaoFrequencia, p.sessaoDia, p.sessaoInicio, p.sessaoHora,
        p.observacoes, p.ativo ? 1 : 0, agora, p.id,
      ],
    });
    // Foto só muda quando veio no pedido (null remove).
    if (p.foto !== undefined) await db.execute({ sql: 'UPDATE pacientes SET foto = ? WHERE id = ?', args: [p.foto, p.id] });
  } else {
    await db.execute({
      sql: `INSERT INTO pacientes (id, nome, nascimento, cpf, telefone, sexo, foto, cep, logradouro, numero, complemento, bairro,
              cidade, uf, valor, frequencia, dia, inicio, sessao_frequencia, sessao_dia, sessao_inicio, sessao_hora,
              observacoes, ativo, criado_em, atualizado_em)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        id, p.nome, p.nascimento ?? null, cpf, p.telefone, p.sexo ?? null, p.foto ?? null, p.cep, p.logradouro, p.numero,
        p.complemento, p.bairro, p.cidade, p.uf, p.valor, p.frequencia, p.dia, p.inicio, p.sessaoFrequencia, p.sessaoDia,
        p.sessaoInicio, p.sessaoHora, p.observacoes, p.ativo ? 1 : 0, agora, agora,
      ],
    });
  }

  // Agenda, valor ou situação podem ter mudado: as cobranças em aberto de hoje em
  // diante são refeitas. As vencidas e não pagas continuam (são dívida), e as
  // pagas ou dispensadas nunca são tocadas.
  await db.execute({
    sql: 'DELETE FROM cobrancas WHERE paciente_id = ? AND pago_em IS NULL AND dispensada = 0 AND vencimento >= ?',
    args: [id, hojeIso],
  });
  if (p.ativo) {
    await gerarCobrancas(db, { id, valor: p.valor, frequencia: p.frequencia, dia: p.dia, inicio: p.inicio }, p.inicio > hojeIso ? p.inicio : hojeIso, horizontePadrao(hojeIso));
    // Paciente novo com início no passado: as cobranças desde o início também entram.
    if (!p.id && p.inicio < hojeIso)
      await gerarCobrancas(db, { id, valor: p.valor, frequencia: p.frequencia, dia: p.dia, inicio: p.inicio }, p.inicio, hojeIso);
  }

  // Sessões: o mesmo para a agenda de atendimento. As de hoje em diante ainda sem presença
  // são refeitas; as marcadas (e as passadas, que podem ser marcadas depois) ficam.
  const { rows: tinha } = await db.execute({ sql: 'SELECT COUNT(*) AS n FROM sessoes WHERE paciente_id = ?', args: [id] });
  await db.execute({ sql: 'DELETE FROM sessoes WHERE paciente_id = ? AND presenca IS NULL AND data >= ?', args: [id, hojeIso] });
  if (p.ativo) {
    const agenda = { id, frequencia: p.sessaoFrequencia, dia: p.sessaoDia, inicio: p.sessaoInicio };
    // Quem ainda não tinha sessão começa na semana atual; quem tinha, de hoje em diante.
    const de = Number(tinha[0].n) ? (p.sessaoInicio > hojeIso ? p.sessaoInicio : hojeIso) : inicioSessoes(p.sessaoInicio, hojeIso);
    await gerarSessoes(db, agenda, de, horizontePadrao(hojeIso));
  }
  refresh();
  return { ok: true, dados: { id } };
}

export async function excluirPaciente(id: string): Promise<Resultado> {
  await exigirSessao();
  const db = await banco();
  await db.batch(
    [
      { sql: 'DELETE FROM cobrancas WHERE paciente_id = ?', args: [id] },
      { sql: 'DELETE FROM sessoes WHERE paciente_id = ?', args: [id] },
      { sql: 'DELETE FROM pacientes WHERE id = ?', args: [id] },
    ],
    'write',
  );
  refresh();
  return { ok: true };
}

export async function abrirFichaPaciente(id: string) {
  return lerFichaPaciente(id);
}

// ─── Cobranças ──────────────────────────────────────────────────────────

const esquemaPagamento = z.object({
  id: z.string(),
  data,
  valor: z.number().positive('Informe o valor recebido.'),
  forma: z.enum(['pix', 'dinheiro', 'cartao', 'transferencia']).nullable(),
});

export async function registrarPagamento(entrada: z.input<typeof esquemaPagamento>): Promise<Resultado> {
  await exigirSessao();
  const lido = esquemaPagamento.safeParse(entrada);
  if (!lido.success) return { ok: false, erro: lido.error.issues[0]?.message ?? 'Confira os dados.' };
  const db = await banco();
  await db.execute({
    sql: 'UPDATE cobrancas SET pago_em = ?, valor_pago = ?, forma = ?, dispensada = 0 WHERE id = ?',
    args: [lido.data.data, lido.data.valor, lido.data.forma, lido.data.id],
  });
  refresh();
  return { ok: true };
}

export async function desfazerPagamento(id: string): Promise<Resultado> {
  await exigirSessao();
  const db = await banco();
  await db.execute({ sql: 'UPDATE cobrancas SET pago_em = NULL, valor_pago = NULL, forma = NULL WHERE id = ?', args: [id] });
  refresh();
  return { ok: true };
}

/** Sem sessão nesse período (falta combinada, férias): a cobrança sai da lista, sem apagar. */
export async function dispensarCobranca(id: string, dispensada: boolean): Promise<Resultado> {
  await exigirSessao();
  const db = await banco();
  await db.execute({ sql: 'UPDATE cobrancas SET dispensada = ? WHERE id = ? AND pago_em IS NULL', args: [dispensada ? 1 : 0, id] });
  refresh();
  return { ok: true };
}

// ─── Sessões ────────────────────────────────────────────────────────────

const esquemaPresenca = z.object({
  id: z.string(),
  /** null: tira a marcação. */
  presenca: z.enum(['compareceu', 'faltou', 'desmarcou']).nullable(),
});

/** Marca (ou desmarca) a presença numa sessão. Compareceu e faltou só a partir do dia da sessão. */
export async function marcarPresenca(entrada: z.input<typeof esquemaPresenca>): Promise<Resultado> {
  await exigirSessao();
  const lido = esquemaPresenca.safeParse(entrada);
  if (!lido.success) return { ok: false, erro: 'Presença inválida.' };
  const { id, presenca } = lido.data;
  const db = await banco();
  const { rows } = await db.execute({ sql: 'SELECT data FROM sessoes WHERE id = ?', args: [id] });
  if (!rows[0]) return { ok: false, erro: 'Sessão não encontrada.' };
  if ((presenca === 'compareceu' || presenca === 'faltou') && String(rows[0].data) > hojeSP())
    return { ok: false, erro: 'A sessão ainda não aconteceu.' };
  await db.execute({ sql: 'UPDATE sessoes SET presenca = ? WHERE id = ?', args: [presenca, id] });
  refresh();
  return { ok: true };
}

// ─── Ajustes ────────────────────────────────────────────────────────────

const esquemaAjustes = z.object({
  nome: z.string().trim().min(1, 'Informe o seu nome.'),
  chavePix: opcional,
  mensagem: z.string().trim().min(10, 'Escreva a mensagem de cobrança.'),
});

export async function lerAjustes() {
  return lerConfig();
}

export async function salvarAjustes(entrada: z.input<typeof esquemaAjustes>): Promise<Resultado> {
  await exigirSessao();
  const lido = esquemaAjustes.safeParse(entrada);
  if (!lido.success) return { ok: false, erro: lido.error.issues[0]?.message ?? 'Confira os dados.' };
  const db = await banco();
  await db.execute({
    sql: `INSERT INTO configuracoes (id, nome, chave_pix, mensagem) VALUES (1, ?, ?, ?)
          ON CONFLICT (id) DO UPDATE SET nome = excluded.nome, chave_pix = excluded.chave_pix, mensagem = excluded.mensagem`,
    args: [lido.data.nome, lido.data.chavePix, lido.data.mensagem],
  });
  refresh();
  return { ok: true };
}

// ─── Notificações ───────────────────────────────────────────────────────

export async function chavePublicaPush(): Promise<string> {
  await exigirSessao();
  return (await chavesVapid(await banco())).publica;
}

const esquemaInscricao = z.object({
  endpoint: z.url(),
  keys: z.object({ p256dh: z.string().min(1), auth: z.string().min(1) }),
  aparelho: z.string().max(120).nullish(),
});

export async function inscreverPush(entrada: z.input<typeof esquemaInscricao>): Promise<Resultado> {
  await exigirSessao();
  const lido = esquemaInscricao.safeParse(entrada);
  if (!lido.success) return { ok: false, erro: 'Inscrição inválida.' };
  const db = await banco();
  await db.execute({
    sql: `INSERT INTO inscricoes_push (endpoint, p256dh, auth, aparelho, criado_em) VALUES (?, ?, ?, ?, ?)
          ON CONFLICT (endpoint) DO UPDATE SET p256dh = excluded.p256dh, auth = excluded.auth, aparelho = excluded.aparelho`,
    args: [lido.data.endpoint, lido.data.keys.p256dh, lido.data.keys.auth, lido.data.aparelho ?? null, Date.now()],
  });
  return { ok: true };
}

export async function removerPush(endpoint: string): Promise<Resultado> {
  await exigirSessao();
  const db = await banco();
  await db.execute({ sql: 'DELETE FROM inscricoes_push WHERE endpoint = ?', args: [endpoint] });
  return { ok: true };
}

/** Manda agora o mesmo aviso do cron (ou um de teste, se não houver nada a cobrar). */
export async function testarPush(): Promise<Resultado<{ enviados: number }>> {
  const { hoje, cobrancas } = await lerAvisos();
  const db = await banco();
  const aviso = montarAvisoDiario(cobrancas, hoje) ?? {
    titulo: 'Notificações ligadas',
    corpo: 'Tudo em dia por hoje. Quando houver cobrança, o aviso chega aqui às 8h.',
    url: '/',
  };
  const r = await enviarParaTodos(db, aviso);
  if (!r.enviados) return { ok: false, erro: 'Nenhum aparelho recebeu. Ative as notificações neste aparelho primeiro.' };
  return { ok: true, dados: { enviados: r.enviados } };
}
