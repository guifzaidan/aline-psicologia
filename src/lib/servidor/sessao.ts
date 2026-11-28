import 'server-only';
// Acesso por senha única (o sistema é só da psicóloga). A sessão é um cookie
// httpOnly assinado com HMAC, válido por 60 dias.
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

export const COOKIE_SESSAO = 'ap_sessao';
const DURACAO_SEG = 60 * 60 * 24 * 60;

/** Senha de desenvolvimento, só quando SENHA_ACESSO não está definida fora de produção. */
export const SENHA_DEV = '1234';

function segredo() {
  const s = process.env.SESSION_SECRET;
  if (s && s.length >= 32) return s;
  if (process.env.NODE_ENV !== 'production') return 'desenvolvimento-local-nao-usar-em-producao';
  throw new Error('SESSION_SECRET ausente ou curto (mínimo 32 caracteres)');
}

function assinar(corpo: string) {
  return createHmac('sha256', segredo()).update(corpo).digest('base64url');
}

function iguais(a: string, b: string) {
  // Compara os hashes: tamanho fixo, tempo constante.
  const ha = createHash('sha256').update(a).digest();
  const hb = createHash('sha256').update(b).digest();
  return timingSafeEqual(ha, hb);
}

export function senhaConfigurada(): string | null {
  if (process.env.SENHA_ACESSO) return process.env.SENHA_ACESSO;
  return process.env.NODE_ENV === 'production' ? null : SENHA_DEV;
}

export function senhaConfere(tentativa: string): boolean {
  const certa = senhaConfigurada();
  return !!certa && iguais(tentativa, certa);
}

function selar(): string {
  const corpo = Buffer.from(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + DURACAO_SEG })).toString('base64url');
  return `${corpo}.${assinar(corpo)}`;
}

function valida(valor: string | undefined): boolean {
  if (!valor) return false;
  const [corpo, ass] = valor.split('.');
  if (!corpo || !ass) return false;
  const esperado = Buffer.from(assinar(corpo));
  const recebido = Buffer.from(ass);
  if (esperado.length !== recebido.length || !timingSafeEqual(esperado, recebido)) return false;
  try {
    const { exp } = JSON.parse(Buffer.from(corpo, 'base64url').toString('utf8')) as { exp: number };
    return exp > Date.now() / 1000;
  } catch {
    return false;
  }
}

/**
 * Sessão válida? Sem `connection()`: o cookie é dado da sessão, então as telas que leem por
 * aqui (dentro de `'use cache: private'`, que também libera a hora atual da validade) entram
 * no pré-carregamento dos links.
 */
export async function logado(): Promise<boolean> {
  const jar = await cookies();
  return valida(jar.get(COOKIE_SESSAO)?.value);
}

/** Toda leitura e escrita de dado passa por aqui. Sem sessão, volta para /entrar. */
export async function exigirSessao(): Promise<void> {
  if (!(await logado())) redirect('/entrar');
}

export async function gravarSessao() {
  const jar = await cookies();
  jar.set(COOKIE_SESSAO, selar(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: DURACAO_SEG,
  });
}

export async function apagarSessao() {
  const jar = await cookies();
  jar.delete(COOKIE_SESSAO);
}
