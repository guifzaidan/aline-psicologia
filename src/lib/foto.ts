// Foto do paciente: recortada em quadrado no centro e reduzida no aparelho para
// 320px em WebP (de 10 a 40 KB), antes de ir para o servidor. Adaptado da logo do
// sheep-mapeamento.

export const LADO_FOTO = 320;
const LIMITE_ARQUIVO = 15 * 1024 * 1024;

export class ErroFoto extends Error {}

export async function reduzirFoto(arquivo: File, lado = LADO_FOTO): Promise<string> {
  if (!arquivo.type.startsWith('image/')) throw new ErroFoto('Escolha uma imagem (JPG, PNG ou WebP).');
  if (arquivo.size > LIMITE_ARQUIVO) throw new ErroFoto('A imagem passa de 15 MB. Escolha uma menor.');
  const url = URL.createObjectURL(arquivo);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const w = img.naturalWidth;
    const h = img.naturalHeight;
    if (!w || !h) throw new ErroFoto('Não foi possível ler a imagem.');
    // Recorte quadrado no centro: o avatar é redondo.
    const corte = Math.min(w, h);
    const destino = Math.min(lado, corte);
    const canvas = document.createElement('canvas');
    canvas.width = destino;
    canvas.height = destino;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new ErroFoto('Não foi possível ler a imagem.');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, (w - corte) / 2, (h - corte) / 2, corte, corte, 0, 0, destino, destino);
    const webp = canvas.toDataURL('image/webp', 0.86);
    // Safari antigo não gera WebP: cai para JPEG.
    return webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/jpeg', 0.86);
  } catch (e) {
    if (e instanceof ErroFoto) throw e;
    throw new ErroFoto('Não foi possível ler a imagem.');
  } finally {
    URL.revokeObjectURL(url);
  }
}
