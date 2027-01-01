// Pour nous — service worker : reçoit les notifications et ouvre le bon onglet au toucher.
// Pas de cache : le site reste toujours à jour. Sans réseau, une petite page « hors ligne » s'affiche (utile une fois installé).
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

const HORS_LIGNE = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Pour nous</title>
<body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#0d0b0a;color:#ece0c6;font:17px Georgia,serif;text-align:center;padding:24px">
<div><div style="font-size:56px;color:#c9a24a">⚜</div><h1 style="color:#f0d48a;font-weight:normal">Pas de réseau</h1><p>Pour nous a besoin d’internet.<br>Réessaie dans un instant.</p>
<button onclick="location.reload()" style="font:inherit;padding:12px 20px;border-radius:4px;border:1px solid #d9b45f;background:#8e1f22;color:#f6e7c1">Réessayer</button></div>`;
self.addEventListener('fetch', e => {
  if (e.request.mode !== 'navigate') return;   // seules les pages : le reste passe sans intermédiaire
  e.respondWith(fetch(e.request).catch(() => new Response(HORS_LIGNE, { headers: { 'content-type': 'text/html; charset=utf-8' } })));
});

self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { texte: e.data && e.data.text() }; }
  const base = self.registration.scope;
  e.waitUntil(self.registration.showNotification(d.titre || 'Pour nous', {
    body: d.texte || '', icon: base + 'icons/icon-192.png', badge: base + 'icons/badge-96.png',
    tag: d.type || 'pour-nous', renotify: true, data: { url: base + '#' + (d.onglet || 'jour') },
  }).then(async () => {   // pastille sur l'icône : nombre de nouveautés pas encore vues
    const n = (await self.registration.getNotifications()).length;
    if (self.navigator.setAppBadge) await self.navigator.setAppBadge(n || 1).catch(() => {});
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
