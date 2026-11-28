// Schema do banco do consultório (SQLite/libsql: arquivo local.db em desenvolvimento,
// Turso em produção). Aplicado sozinho na primeira consulta de cada instância
// (banco.ts): tudo com IF NOT EXISTS, então rodar de novo não muda nada.
export const SCHEMA = `

CREATE TABLE IF NOT EXISTS pacientes (
  id TEXT PRIMARY KEY,
  nome TEXT NOT NULL,
  nascimento TEXT,
  cpf TEXT,
  telefone TEXT,
  cep TEXT,
  logradouro TEXT,
  numero TEXT,
  complemento TEXT,
  bairro TEXT,
  cidade TEXT,
  uf TEXT,
  sexo TEXT,
  foto TEXT,
  valor REAL NOT NULL,
  frequencia TEXT NOT NULL CHECK (frequencia IN ('semanal', 'quinzenal', 'mensal')),
  dia INTEGER,
  inicio TEXT NOT NULL,
  observacoes TEXT,
  ativo INTEGER NOT NULL DEFAULT 1,
  criado_em INTEGER NOT NULL,
  atualizado_em INTEGER NOT NULL
);

-- Uma cobrança por vencimento da agenda do paciente. A combinação paciente +
-- vencimento é única: gerar de novo nunca duplica.
CREATE TABLE IF NOT EXISTS cobrancas (
  id TEXT PRIMARY KEY,
  paciente_id TEXT NOT NULL REFERENCES pacientes(id) ON DELETE CASCADE,
  vencimento TEXT NOT NULL,
  valor REAL NOT NULL,
  pago_em TEXT,
  valor_pago REAL,
  forma TEXT,
  dispensada INTEGER NOT NULL DEFAULT 0,
  criado_em INTEGER NOT NULL,
  UNIQUE (paciente_id, vencimento)
);

CREATE INDEX IF NOT EXISTS cobrancas_vencimento ON cobrancas (vencimento);

-- Uma linha só (id = 1): nome da profissional, chave Pix, modelo da mensagem e
-- as chaves VAPID das notificações (geradas na primeira vez que alguém ativa).
CREATE TABLE IF NOT EXISTS configuracoes (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  nome TEXT,
  chave_pix TEXT,
  mensagem TEXT,
  vapid_publica TEXT,
  vapid_privada TEXT
);

-- Aparelhos que recebem o aviso diário de quem cobrar.
CREATE TABLE IF NOT EXISTS inscricoes_push (
  endpoint TEXT PRIMARY KEY,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  aparelho TEXT,
  criado_em INTEGER NOT NULL
);
`;

/**
 * Colunas que entraram depois da primeira versão. Bancos antigos (o local.db e o
 * Turso) as recebem por ALTER TABLE na primeira consulta; nos novos, o CREATE já
 * as traz. Coluna nova: acrescente aqui e no CREATE acima.
 */
export const COLUNAS_NOVAS: { tabela: string; coluna: string; definicao: string }[] = [
  { tabela: 'pacientes', coluna: 'sexo', definicao: 'TEXT' },
  { tabela: 'pacientes', coluna: 'foto', definicao: 'TEXT' },
];

/** Aplica o schema e acrescenta as colunas que faltarem. Idempotente. */
export async function aplicarSchema(db: {
  executeMultiple: (sql: string) => Promise<unknown>;
  execute: (sql: string) => Promise<{ rows: Record<string, unknown>[] }>;
}) {
  await db.executeMultiple(SCHEMA);
  const porTabela = new Map<string, Set<string>>();
  for (const { tabela, coluna, definicao } of COLUNAS_NOVAS) {
    if (!porTabela.has(tabela)) {
      const { rows } = await db.execute(`PRAGMA table_info(${tabela})`);
      porTabela.set(tabela, new Set(rows.map(r => String(r.name))));
    }
    const existentes = porTabela.get(tabela)!;
    if (!existentes.has(coluna)) {
      await db.execute(`ALTER TABLE ${tabela} ADD COLUMN ${coluna} ${definicao}`);
      existentes.add(coluna);
    }
  }
}
