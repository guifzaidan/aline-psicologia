import 'server-only';
// Notificações no celular (Web Push). As chaves VAPID vêm das variáveis de
// ambiente; sem elas, são geradas na primeira vez e guardadas no banco, então o
// aviso funciona sem configurar nada.
import type { Client } from '@libsql/client';
import { generateVAPIDKeys, sendNotification, WebPushError } from 'web-push';
import type { Cobranca } from '@/lib/dominio';
import { primeiroNome, reais } from '@/lib/formato';

export interface ChavesVapid {
  publica: string;
  privada: string;
}

export async function chavesVapid(db: Client): Promise<ChavesVapid> {
  if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
    return { publica: process.env.VAPID_PUBLIC_KEY, privada: process.env.VAPID_PRIVATE_KEY };
  }
  const { rows } = await db.execute('SELECT vapid_publica, vapid_privada FROM configuracoes WHERE id = 1');
  if (rows[0]?.vapid_publica && rows[0]?.vapid_privada) {
    return { publica: String(rows[0].vapid_publica), privada: String(rows[0].vapid_privada) };
  }
  const novas = generateVAPIDKeys();
  await db.execute({
    sql: `INSERT INTO configuracoes (id, vapid_publica, vapid_privada) VALUES (1, ?, ?)
          ON CONFLICT (id) DO UPDATE SET vapid_publica = COALESCE(vapid_publica, excluded.vapid_publica),
                                         vapid_privada = COALESCE(vapid_privada, excluded.vapid_privada)`,
    args: [novas.publicKey, novas.privateKey],
  });
  // Outra instância pode ter gravado antes: vale o que ficou no banco.
  const depois = await db.execute('SELECT vapid_publica, vapid_privada FROM configuracoes WHERE id = 1');
  return { publica: String(depois.rows[0].vapid_publica), privada: String(depois.rows[0].vapid_privada) };
}

export interface AvisoPush {
  titulo: string;
  corpo: string;
  url: string;
}

/** Manda para todos os aparelhos inscritos; tira da lista os que o navegador já descartou. */
export async function enviarParaTodos(db: Client, aviso: AvisoPush): Promise<{ enviados: number; falhas: number }> {
  const chaves = await chavesVapid(db);
  const { rows } = await db.execute('SELECT endpoint, p256dh, auth FROM inscricoes_push');
  let enviados = 0;
  let falhas = 0;
  const assunto = process.env.VAPID_SUBJECT || 'mailto:avisos@consultorio.app';
  await Promise.all(
    rows.map(async r => {
      try {
        await sendNotification(
          { endpoint: String(r.endpoint), keys: { p256dh: String(r.p256dh), auth: String(r.auth) } },
          JSON.stringify(aviso),
          { vapidDetails: { subject: assunto, publicKey: chaves.publica, privateKey: chaves.privada }, TTL: 60 * 60 * 12 },
        );
        enviados++;
      } catch (erro) {
        falhas++;
        if (erro instanceof WebPushError && (erro.statusCode === 404 || erro.statusCode === 410)) {
          await db.execute({ sql: 'DELETE FROM inscricoes_push WHERE endpoint = ?', args: [String(r.endpoint)] });
        } else {
          console.error('Falha ao enviar notificação', erro);
        }
      }
    }),
  );
  return { enviados, falhas };
}

/** Texto do aviso diário: quem cobrar hoje e quanto está em atraso. */
export function montarAvisoDiario(cobrancas: Cobranca[], hojeIso: string): AvisoPush | null {
  if (!cobrancas.length) return null;
  const deHoje = cobrancas.filter(c => c.vencimento === hojeIso);
  const atrasadas = cobrancas.filter(c => c.vencimento < hojeIso);
  const nomes = [...new Set(cobrancas.map(c => primeiroNome(c.pacienteNome)))];
  const listaNomes = nomes.length <= 3 ? nomes.join(', ') : `${nomes.slice(0, 3).join(', ')} e mais ${nomes.length - 3}`;
  const total = cobrancas.reduce((s, c) => s + c.valor, 0);

  const partesTitulo: string[] = [];
  if (deHoje.length) partesTitulo.push(deHoje.length === 1 ? '1 cobrança vence hoje' : `${deHoje.length} cobranças vencem hoje`);
  if (atrasadas.length) partesTitulo.push(atrasadas.length === 1 ? '1 em atraso' : `${atrasadas.length} em atraso`);

  return {
    titulo: partesTitulo.join(' e '),
    corpo: `Cobrar ${listaNomes}. Total de ${reais(total)}.`,
    url: '/',
  };
}
