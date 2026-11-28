// Foto do paciente. Guardada no banco como data URL (reduzida no aparelho para
// 320px em WebP); aqui vira imagem de verdade, só para quem está logado. O
// endereço leva a versão (`?v=`, a data da última edição), então o navegador pode
// guardar em cache para sempre: foto nova, endereço novo.
import { banco } from '@/lib/servidor/banco';
import { logado } from '@/lib/servidor/sessao';

export async function GET(_req: Request, ctx: RouteContext<'/api/pacientes/[id]/foto'>) {
  if (!(await logado())) return new Response('não autorizado', { status: 401 });
  const { id } = await ctx.params;
  const db = await banco();
  const { rows } = await db.execute({ sql: 'SELECT foto FROM pacientes WHERE id = ?', args: [id] });
  const foto = rows[0]?.foto ? String(rows[0].foto) : null;
  const m = foto && /^data:(image\/(?:webp|png|jpeg));base64,(.+)$/.exec(foto);
  if (!m) return new Response('sem foto', { status: 404 });
  return new Response(Buffer.from(m[2], 'base64'), {
    headers: {
      'Content-Type': m[1],
      'Cache-Control': 'private, max-age=31536000, immutable',
    },
  });
}
