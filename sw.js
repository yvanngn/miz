// Pour nous — service worker : reçoit les notifications et ouvre le bon onglet au toucher.
// Pas de cache hors ligne : le site reste toujours à jour.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { texte: e.data && e.data.text() }; }
  const base = self.registration.scope;
  e.waitUntil(self.registration.showNotification(d.titre || 'Pour nous', {
    body: d.texte || '', icon: base + 'icons/icon-192.png', badge: base + 'icons/badge-96.png',
    tag: d.type || 'pour-nous', renotify: true, data: { url: base + '#' + (d.onglet || 'jour') },
  }));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = e.notification.data && e.notification.data.url || self.registration.scope;
  e.waitUntil((async () => {
    const fenetres = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const f of fenetres) if (f.url.startsWith(self.registration.scope)) { await f.navigate(url).catch(() => {}); return f.focus(); }
    return self.clients.openWindow(url);
  })());
});
