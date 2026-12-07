// Aviso diário (Vercel Cron, 8h de Brasília, vercel.json): gera as cobranças e as sessões
// que faltam e manda para os aparelhos inscritos quem cobrar hoje.
import { connection } from 'next/server';
import { hoje } from '@/lib/calendario';
import { banco } from '@/lib/servidor/banco';
import { cobrarAgoraSemSessao, horizontePadrao, sincronizarAgendas } from '@/lib/servidor/dados';
import { enviarParaTodos, montarAvisoDiario } from '@/lib/servidor/push';

export async function GET(req: Request) {
  // Sempre na hora do pedido (nunca pré-gerado no build).
  await connection();
  const segredo = process.env.CRON_SECRET;
  if (process.env.NODE_ENV === 'production' && !segredo) {
    return Response.json({ erro: 'CRON_SECRET não configurado' }, { status: 500 });
  }
  if (segredo && req.headers.get('authorization') !== `Bearer ${segredo}`) {
    return Response.json({ erro: 'não autorizado' }, { status: 401 });
  }

  const db = await banco();
  const hojeIso = hoje();
  await sincronizarAgendas(db, horizontePadrao(hojeIso));
  const cobrancas = await cobrarAgoraSemSessao(db, hojeIso);
  const aviso = montarAvisoDiario(cobrancas, hojeIso);
  if (!aviso) return Response.json({ hoje: hojeIso, cobrar: 0, enviados: 0 });
  const r = await enviarParaTodos(db, aviso);
  return Response.json({ hoje: hojeIso, cobrar: cobrancas.length, ...r });
}
