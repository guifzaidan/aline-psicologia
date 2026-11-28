// Service worker: recebe o aviso diário de cobrança e abre o app ao tocar.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', evento => evento.waitUntil(self.clients.claim()));

self.addEventListener('push', evento => {
  let aviso = { titulo: 'Cobranças', corpo: 'Abra o app para ver quem cobrar hoje.', url: '/' };
  try {
    aviso = { ...aviso, ...evento.data.json() };
  } catch {}
  evento.waitUntil(
    self.registration.showNotification(aviso.titulo, {
      body: aviso.corpo,
      icon: '/icones/192',
      badge: '/icones/192',
      tag: 'cobrancas-do-dia',
      renotify: true,
      data: { url: aviso.url },
    }),
  );
});

self.addEventListener('notificationclick', evento => {
  evento.notification.close();
  const url = new URL(evento.notification.data?.url || '/', self.location.origin).href;
  evento.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(janelas => {
      const aberta = janelas.find(j => j.url.startsWith(self.location.origin));
      if (aberta) {
        aberta.navigate(url);
        return aberta.focus();
      }
      return self.clients.openWindow(url);
    }),
  );
});
