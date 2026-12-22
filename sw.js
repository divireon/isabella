'use strict';
/* Keeps the app openable offline, and shows alerts. Never stores anything from the database. */
const NAME = 'isabella-2.6.0', OK = [self.location.origin, 'https://cdn.jsdelivr.net', 'https://fonts.googleapis.com', 'https://fonts.gstatic.com'];
const SDK = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/dist/umd/supabase.js';
self.addEventListener('install', e => e.waitUntil(caches.open(NAME).then(c => Promise.all([c.addAll(['./', 'index.html', 'look.js', 'cloud.js', 'app.js', 'manifest.webmanifest', 'icon-192.png'].map(u => new Request(u, {cache:'reload'}))), c.add(SDK).catch(() => {})])).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('isabella-') && n !== NAME).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
 const r = e.request; if (r.method !== 'GET' || !OK.includes(new URL(r.url).origin) || new URL(r.url).pathname.endsWith('/version.json')) return; // update checks always ask the internet
 e.respondWith((async () => {
  const c = await caches.open(NAME), old = await c.match(r, {ignoreSearch:true});
  const net = (new URL(r.url).origin === self.location.origin ? fetch(r.url, {cache:'no-cache'}) : fetch(r)).then(x => { if (x.ok) c.put(r, x.clone()); return x; });
  if (!old) return net;
  net.catch(() => {});
  return Promise.race([net.catch(() => old), new Promise(y => setTimeout(() => y(old), 2500))]);
 })());
});
self.addEventListener('push', e => { let d = {}; try { d = e.data.json(); } catch {} e.waitUntil(self.registration.showNotification(d.title || 'Isabella', {body:d.text || '', icon:'icon-192.png', badge:'icon-192.png'})); });
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(self.clients.matchAll({type:'window', includeUncontrolled:true}).then(w => w[0] ? w[0].focus() : self.clients.openWindow('./'))); });
