import 'server-only';
import { createClient, type Client } from '@libsql/client';
import { aplicarSchema } from './schema';

let cliente: Client | null = null;
let pronto: Promise<void> | null = null;

/**
 * Banco do consultório. Em desenvolvimento, sem variável, usa o arquivo
 * local.db; em produção, o Turso (TURSO_DATABASE_URL + TURSO_AUTH_TOKEN).
 * O schema é aplicado uma vez por instância, antes da primeira consulta.
 */
export async function banco(): Promise<Client> {
  if (!cliente) {
    const url = process.env.TURSO_DATABASE_URL || (process.env.NODE_ENV === 'production' ? '' : 'file:local.db');
    if (!url) throw new Error('TURSO_DATABASE_URL não configurado');
    cliente = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN });
  }
  if (!pronto) {
    const c = cliente;
    pronto = (async () => {
      await aplicarSchema(c);
    })().catch(erro => {
      pronto = null;
      throw erro;
    });
  }
  await pronto;
  return cliente;
}

export function novoId(): string {
  return crypto.randomUUID();
}
