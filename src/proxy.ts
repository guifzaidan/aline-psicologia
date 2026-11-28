import { NextResponse, type NextRequest } from 'next/server';

// Checagem otimista: sem cookie de sessão, as telas mandam para /entrar. A
// assinatura do cookie é conferida no servidor antes de qualquer leitura ou
// escrita de dado (exigirSessao).
export function proxy(req: NextRequest) {
  if (!req.cookies.has('ap_sessao')) {
    const url = new URL('/entrar', req.url);
    if (req.nextUrl.pathname !== '/') url.searchParams.set('voltar', req.nextUrl.pathname + req.nextUrl.search);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!entrar|api|_next|favicon.ico|icon|apple-icon|icones|manifest.webmanifest|sw.js).*)'],
};
