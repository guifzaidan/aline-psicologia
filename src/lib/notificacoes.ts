'use client';

// Notificações neste aparelho: registra o service worker e inscreve no push.
// No iPhone só funciona com o app adicionado à Tela de Início (iOS 16.4+).

export type EstadoPush = 'sem-suporte' | 'precisa-instalar' | 'bloqueado' | 'desligado' | 'ligado';

function chaveParaBytes(base64: string): Uint8Array<ArrayBuffer> {
  const pad = '='.repeat((4 - (base64.length % 4)) % 4);
  const b = atob((base64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
  const bytes = new Uint8Array(new ArrayBuffer(b.length));
  for (let i = 0; i < b.length; i++) bytes[i] = b.charCodeAt(i);
  return bytes;
}

function ehIos() {
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

function instalado() {
  return matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

export async function registrarSW(): Promise<ServiceWorkerRegistration | null> {
  if (!('serviceWorker' in navigator)) return null;
  return navigator.serviceWorker.register('/sw.js', { scope: '/' });
}

export async function estadoPush(): Promise<EstadoPush> {
  if (typeof window === 'undefined') return 'sem-suporte';
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
    return ehIos() && !instalado() ? 'precisa-instalar' : 'sem-suporte';
  }
  if (Notification.permission === 'denied') return 'bloqueado';
  const reg = await navigator.serviceWorker.getRegistration('/');
  const inscricao = await reg?.pushManager.getSubscription();
  return inscricao ? 'ligado' : 'desligado';
}

/** Pede permissão e inscreve; devolve a inscrição para guardar no servidor. */
export async function ligarPush(chavePublica: string) {
  const permissao = await Notification.requestPermission();
  if (permissao !== 'granted') return null;
  const reg = (await registrarSW())!;
  await navigator.serviceWorker.ready;
  const existente = await reg.pushManager.getSubscription();
  const inscricao =
    existente ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chaveParaBytes(chavePublica) }));
  const json = inscricao.toJSON() as { endpoint: string; keys: { p256dh: string; auth: string } };
  return { ...json, aparelho: navigator.userAgent.slice(0, 120) };
}

export async function desligarPush(): Promise<string | null> {
  const reg = await navigator.serviceWorker.getRegistration('/');
  const inscricao = await reg?.pushManager.getSubscription();
  if (!inscricao) return null;
  await inscricao.unsubscribe();
  return inscricao.endpoint;
}
