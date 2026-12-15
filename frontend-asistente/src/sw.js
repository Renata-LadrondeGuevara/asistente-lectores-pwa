import { precacheAndRoute } from 'workbox-precaching';

// Inyección automática de assets de Vite PWA
precacheAndRoute(self.__WB_MANIFEST);

// Escucha notificaciones Push incluso con la app cerrada
self.addEventListener('push', (event) => {
  let payload = {
    title: 'Guido • Recordatorio de Lectura',
    body: 'Es hora de avanzar en tu lectura diaria para cumplir tu meta semanal.',
    url: '/'
  };

  if (event.data) {
    try {
      payload = { ...payload, ...event.data.json() };
    } catch {
      payload.body = event.data.text();
    }
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: '/images/Guido_app.png',
      badge: '/images/Guido_app.png',
      data: { url: payload.url || '/' }
    })
  );
});

// Al tocar la notificación en el celular, abre la PWA en la ruta indicada
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = event.notification.data?.url || '/';

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if ('focus' in client) {
          client.navigate(targetUrl);
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(targetUrl);
      }
    })
  );
});