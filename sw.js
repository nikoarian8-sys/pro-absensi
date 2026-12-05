/* Absensi PRO — service worker: shows the reminder notifications (app can be closed). */
const API_URL = 'https://script.google.com/macros/s/AKfycbxDOFtTZwgIEgOqG-BFWv_G4BxnbJRwz4a5JgOJHb3ANWLWezs2RCh_owsAiC6zUm-Xag/exec';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

function fallbackText() {
  const h = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jakarta', hour: 'numeric', hourCycle: 'h23' }).format(new Date()));
  return h < 13
    ? { title: 'Belum absen Masuk', body: 'Anda belum absen Masuk hari ini. Ketuk untuk absen sekarang.', type: 'Masuk' }
    : { title: 'Jangan lupa absen Pulang', body: 'Anda belum absen Pulang. Absen sebelum meninggalkan lokasi kerja.', type: 'Pulang' };
}

async function textFor() {
  try {
    const sub = await self.registration.pushManager.getSubscription();
    if (!sub) return fallbackText();
    const ctl = new AbortController(); setTimeout(() => ctl.abort(), 8000);
    const r = await fetch(API_URL, { method: 'POST', body: JSON.stringify({ action: 'getPushMsg', args: [sub.endpoint] }), signal: ctl.signal });
    const j = await r.json();
    return (j && j.ok && j.data) || fallbackText();
  } catch (e) { return fallbackText(); }
}

self.addEventListener('push', e => {
  e.waitUntil(textFor().then(t => self.registration.showNotification(t.title, {
    body: t.body, icon: 'icon-192.png', badge: 'icon-192.png',
    tag: 'absen-' + (t.type || 'x'), renotify: true, requireInteraction: true,
    vibrate: [300, 150, 300, 150, 300], data: { url: self.registration.scope },
  })));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || self.registration.scope;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const w of list) if (w.url.indexOf(self.registration.scope) === 0 && 'focus' in w) return w.focus();
    return self.clients.openWindow(url);
  }));
});
