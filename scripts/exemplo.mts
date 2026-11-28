// Popula o banco LOCAL (local.db) com pacientes e cobranças fictícios para ver
// o sistema funcionando:   npm run db:exemplo   (ou com --limpar para recomeçar)
// Nunca roda no Turso: recusa quando TURSO_DATABASE_URL está definido.
import { createClient } from '@libsql/client';
import { vencimentosEntre } from '../src/lib/agenda';
import { hoje, horizonte } from './exemplo-datas';
import { aplicarSchema } from '../src/lib/servidor/schema';

if (process.env.TURSO_DATABASE_URL) {
  console.error('Recusado: o exemplo só vai para o banco local (tire TURSO_DATABASE_URL do ambiente).');
  process.exit(1);
}

const db = createClient({ url: 'file:local.db' });
await aplicarSchema(db);

const { rows } = await db.execute('SELECT COUNT(*) AS n FROM pacientes');
if (Number(rows[0].n) > 0) {
  if (!process.argv.includes('--limpar')) {
    console.error('O banco local já tem pacientes. Rode com --limpar para apagar tudo e recriar o exemplo.');
    process.exit(1);
  }
  await db.executeMultiple('DELETE FROM cobrancas; DELETE FROM pacientes; DELETE FROM configuracoes;');
}

/** CPF fictício com dígitos verificadores válidos. */
function cpf(base: string) {
  const d = base.split('').map(Number);
  for (const n of [9, 10]) {
    let soma = 0;
    for (let i = 0; i < n; i++) soma += d[i] * (n + 1 - i);
    const resto = (soma * 10) % 11;
    d.push(resto === 10 ? 0 : resto);
  }
  return d.join('');
}

type Freq = 'semanal' | 'quinzenal' | 'mensal';
const pacientes: {
  nome: string;
  sexo: 'F' | 'M';
  nascimento: string;
  cpfBase: string;
  telefone: string;
  endereco: [string, string, string, string, string, string, string | null];
  valor: number;
  frequencia: Freq;
  dia: number | null;
  inicio: string;
  ativo?: boolean;
  /** Vencimentos que ficam sem pagar (viram "atrasadas"). */
  emAberto?: string[];
  observacoes?: string;
}[] = [
  {
    nome: 'Marina Costa Ribeiro',
    sexo: 'F',
    nascimento: '1991-03-14',
    cpfBase: '529982247',
    telefone: '44998124410',
    endereco: ['87020025', 'Avenida Brasil', '1820', 'Zona 01', 'Maringá', 'PR', 'Apto 702'],
    valor: 220,
    frequencia: 'semanal',
    dia: 3,
    inicio: '2026-08-05',
    observacoes: 'Paga sempre por Pix no mesmo dia da sessão.',
  },
  {
    nome: 'Rafael Nogueira',
    sexo: 'M',
    nascimento: '1987-11-02',
    cpfBase: '381245770',
    telefone: '44991337820',
    endereco: ['87013230', 'Rua Santos Dumont', '455', 'Zona 03', 'Maringá', 'PR', null],
    valor: 180,
    frequencia: 'semanal',
    dia: 1,
    inicio: '2026-09-07',
    emAberto: ['2026-11-09', '2026-11-16'],
  },
  {
    nome: 'Beatriz Albuquerque',
    sexo: 'F',
    nascimento: '1979-06-27',
    cpfBase: '214578903',
    telefone: '44999812233',
    endereco: ['87050390', 'Rua Pioneiro José Teixeira', '98', 'Jardim Alvorada', 'Maringá', 'PR', 'Casa 2'],
    valor: 800,
    frequencia: 'mensal',
    dia: 10,
    inicio: '2026-07-10',
  },
  {
    nome: 'Lucas Fernandes Lima',
    sexo: 'M',
    nascimento: '2004-01-19',
    cpfBase: '702331458',
    telefone: '44988451290',
    endereco: ['87083100', 'Avenida Colombo', '5790', 'Zona 07', 'Maringá', 'PR', 'Bloco B'],
    valor: 250,
    frequencia: 'quinzenal',
    dia: null,
    inicio: '2026-09-04',
    observacoes: 'Os pais pagam por transferência.',
  },
  {
    nome: 'Helena Duarte',
    sexo: 'F',
    nascimento: '1995-09-08',
    cpfBase: '845120367',
    telefone: '44997030155',
    endereco: ['87030121', 'Rua Néo Alves Martins', '2210', 'Zona 03', 'Maringá', 'PR', null],
    valor: 650,
    frequencia: 'mensal',
    dia: 22,
    inicio: '2026-08-22',
  },
  {
    nome: 'João Pedro Martins',
    sexo: 'M',
    nascimento: '1999-12-30',
    cpfBase: '137904625',
    telefone: '44996612784',
    endereco: ['87015000', 'Avenida Herval', '1033', 'Zona 01', 'Maringá', 'PR', 'Sala 3'],
    valor: 200,
    frequencia: 'semanal',
    dia: 5,
    inicio: '2026-10-02',
  },
  {
    nome: 'Camila Rocha Prado',
    sexo: 'F',
    nascimento: '1984-04-11',
    cpfBase: '963258014',
    telefone: '44991285566',
    endereco: ['87060420', 'Rua das Azaleias', '67', 'Jardim Botânico', 'Maringá', 'PR', null],
    valor: 720,
    frequencia: 'mensal',
    dia: 20,
    inicio: '2026-06-20',
    emAberto: ['2026-11-20'],
  },
  {
    nome: 'Thiago Barbosa',
    sexo: 'M',
    nascimento: '1990-07-23',
    cpfBase: '456789123',
    telefone: '44998870021',
    endereco: ['87043000', 'Avenida Mandacaru', '1450', 'Parque das Grevíleas', 'Maringá', 'PR', null],
    valor: 230,
    frequencia: 'quinzenal',
    dia: null,
    inicio: '2026-09-15',
  },
  {
    nome: 'Patrícia Gomes',
    sexo: 'F',
    nascimento: '1976-02-05',
    cpfBase: '258147369',
    telefone: '44999104477',
    endereco: ['87005010', 'Rua Joubert de Carvalho', '320', 'Zona 01', 'Maringá', 'PR', null],
    valor: 200,
    frequencia: 'semanal',
    dia: 2,
    inicio: '2026-05-05',
    ativo: false,
  },
];

const formas = ['pix', 'pix', 'pix', 'transferencia', 'dinheiro', 'cartao'];
let sorte = 7;
const acaso = (n: number) => {
  sorte = (sorte * 9301 + 49297) % 233280;
  return Math.floor((sorte / 233280) * n);
};

const agora = Date.now();
let cobrancas = 0;
for (const [i, p] of pacientes.entries()) {
  const id = crypto.randomUUID();
  const [cep, logradouro, numero, bairro, cidade, uf, complemento] = p.endereco;
  const ativo = p.ativo ?? true;
  await db.execute({
    sql: `INSERT INTO pacientes (id, nome, sexo, nascimento, cpf, telefone, cep, logradouro, numero, complemento, bairro, cidade, uf,
            valor, frequencia, dia, inicio, observacoes, ativo, criado_em, atualizado_em)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      id, p.nome, p.sexo, p.nascimento, cpf(p.cpfBase), p.telefone, cep, logradouro, numero, complemento, bairro, cidade, uf,
      p.valor, p.frequencia, p.dia, p.inicio, p.observacoes ?? null, ativo ? 1 : 0, agora - (pacientes.length - i) * 86_400_000, agora,
    ],
  });
  // Inativa: parou de vir em setembro.
  const ate = ativo ? horizonte : '2026-09-30';
  for (const v of vencimentosEntre(p, p.inicio, ate)) {
    const passado = v < hoje;
    const pago = passado && !(p.emAberto ?? []).includes(v);
    const pagoEm = pago ? v : null;
    await db.execute({
      sql: `INSERT INTO cobrancas (id, paciente_id, vencimento, valor, pago_em, valor_pago, forma, criado_em) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [crypto.randomUUID(), id, v, p.valor, pagoEm, pago ? p.valor : null, pago ? formas[acaso(formas.length)] : null, agora],
    });
    cobrancas++;
  }
}

await db.execute({
  sql: `INSERT INTO configuracoes (id, nome, chave_pix, mensagem) VALUES (1, 'Aline', 'aline.psicologa@exemplo.com', NULL)
        ON CONFLICT (id) DO UPDATE SET nome = excluded.nome, chave_pix = excluded.chave_pix`,
  args: [],
});

console.log(`Exemplo criado em local.db: ${pacientes.length} pacientes e ${cobrancas} cobranças (hoje = ${hoje}).`);
