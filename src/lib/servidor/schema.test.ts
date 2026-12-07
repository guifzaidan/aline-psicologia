import { createClient, type Client } from '@libsql/client';
import { describe, expect, it } from 'vitest';
import { aplicarSchema } from './schema';

/** Conta as idas ao banco que o `aplicarSchema` faz. */
function contando(db: Client) {
  const chamadas: string[] = [];
  return {
    chamadas,
    executeMultiple: (sql: string) => {
      chamadas.push('executeMultiple');
      return db.executeMultiple(sql);
    },
    execute: (sql: string) => {
      chamadas.push(sql.trim().split(/\s+/).slice(0, 2).join(' '));
      return db.execute(sql);
    },
  };
}

async function colunas(db: Client, tabela: string) {
  const { rows } = await db.execute(`PRAGMA table_info(${tabela})`);
  return rows.map(r => String(r.name));
}

describe('aplicarSchema', () => {
  it('cria tudo num banco vazio', async () => {
    const db = createClient({ url: ':memory:' });
    await aplicarSchema(db);
    const { rows } = await db.execute(`SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name`);
    expect(rows.map(r => String(r.name))).toEqual(['cobrancas', 'configuracoes', 'inscricoes_push', 'pacientes', 'sessoes']);
    expect(await colunas(db, 'pacientes')).toEqual(expect.arrayContaining(['sexo', 'foto', 'sessao_frequencia', 'sessao_hora']));
  });

  it('com o banco em dia, faz uma consulta só', async () => {
    const db = createClient({ url: ':memory:' });
    await aplicarSchema(db);
    const espiao = contando(db);
    await aplicarSchema(espiao);
    expect(espiao.chamadas).toHaveLength(1);
  });

  it('acrescenta a coluna que falta num banco antigo', async () => {
    const db = createClient({ url: ':memory:' });
    await aplicarSchema(db);
    await db.execute('ALTER TABLE pacientes DROP COLUMN foto');
    const espiao = contando(db);
    await aplicarSchema(espiao);
    expect(espiao.chamadas).toEqual(['SELECT m.name', 'ALTER TABLE']);
    expect(await colunas(db, 'pacientes')).toContain('foto');
  });
});
