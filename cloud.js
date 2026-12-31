'use strict';
/* Talks to Supabase: sign-in, live sync, saving while offline, and phone alerts.
   The key below is the public one. It only opens what the database rules allow. */
window.cloud = (() => {
const URL_ = 'https://nkjoarivzbxzyihamlgd.supabase.co', KEY = 'sb_publishable_1ZR3pctJx7Py7O25ue4FSg_PLhkcIWh';
const sb = supabase.createClient(URL_, KEY, {auth:{persistSession:true, autoRefreshToken:true, detectSessionInUrl:false}});
const ls = {get:k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set:(k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } }};
let ready = false, quick = false, go, begun = new Promise(r => go = r); // quick: showing this phone's own copy while the sign-in is checked
let uid = null, C = new Map(), box = [], subs = [], loaded = new Set(), busy = new Map(), onChange = () => {}, onDrop = () => {}, idle = () => true, chan = null, flushing = false, ct;

const mineP = () => `data/users/${uid}/`;
const isMine = p => p.startsWith(mineP()), rel = p => p.slice(mineP().length);
const kids = pre => [...C].filter(([k]) => k.startsWith(pre + '/') && !k.slice(pre.length + 1).includes('/'));
const held = p => busy.has(p) || box.some(o => o.p === p);
const timed = q => q.abortSignal(AbortSignal.timeout(9000));
const keepCache = () => { clearTimeout(ct); ct = setTimeout(() => { if (uid) ls.set('mi-cache', {uid, full:quick || loaded.has('settings/main'), d:[...C]}); }, 400); };

const snap = (p, d, cached) => ({id:p.split('/').pop(), exists:!!d, data:() => d, metadata:{fromCache:!!cached}});
function tell(s){
 const cached = !loaded.has(s.pre);
 if (s.one) return s.next(snap(s.pre, C.get(s.pre), cached));
 const k = kids(s.pre), add = k.filter(([p]) => !s.seen.has(p)); s.seen = new Set(k.map(([p]) => p));
 s.next({docs:k.map(([p, d]) => snap(p, d)), docChanges:() => add.map(([p, d]) => ({type:'added', doc:snap(p, d)})), metadata:{fromCache:cached}});
}
const tellPath = p => { subs.forEach(s => { if (s.one ? s.pre === p : p.startsWith(s.pre + '/')) tell(s); }); keepCache(); onChange(); };

/* ---- reading ---- */
async function load(s){
 if (!ready) return false; // asking before the sign-in is confirmed would come back empty
 const own = isMine(s.pre + '/') || isMine(s.pre), base = own ? rel(s.pre) : s.pre, tab = own ? 'private_docs' : 'shared_docs', rows = [];
 for (let i = 0; ; i += 500) {
  let q = sb.from(tab).select('path,data'); if (own) q = q.eq('user_id', uid);
  q = s.one ? q.eq('path', base) : q.like('path', base + '/%').not('data', 'is', null);
  const {data, error} = await timed(q.order('path').range(i, i + 499));
  if (error) return false;
  rows.push(...data); if (data.length < 500) break;
 }
 const got = new Set();
 for (const r of rows) { const p = own ? mineP() + r.path : r.path; got.add(p); if (!held(p)) r.data ? C.set(p, r.data) : C.delete(p); }
 for (const p of s.one ? [s.pre] : kids(s.pre).map(([k]) => k)) if (!got.has(p) && !held(p)) C.delete(p);
 loaded.add(s.pre); tell(s); keepCache(); return true;
}
const reload = () => Promise.all(subs.map(s => load(s).catch(() => false)));
const subscribe = (pre, one, next) => { const s = {pre, one, next, seen:new Set()}; subs.push(s); if (one ? C.has(pre) : kids(pre).length) tell(s); load(s).catch(() => {}); return () => { subs = subs.filter(x => x !== s); }; };

/* ---- writing ---- */
async function send(o){
 let q; const own = isMine(o.p);
 if (own) q = o.kind === 'del' ? sb.from('private_docs').delete().eq('user_id', uid).eq('path', rel(o.p)) : sb.from('private_docs').upsert({user_id:uid, path:rel(o.p), data:o.d}, {onConflict:'user_id,path'});
 else q = o.kind === 'merge' ? sb.rpc('merge_shared', {p:o.p, d:o.d}) : sb.from('shared_docs').upsert({path:o.p, data:o.kind === 'del' ? null : o.d}, {onConflict:'path'});
 let r; try { r = await timed(q); } catch { return 'later'; }
 if (!r.error) return 'ok';
 return r.status >= 400 && r.status < 500 && ![401, 408, 429].includes(r.status) ? 'no' : 'later';
}
function wait(o){ box.push(o); if (!ls.set('mi-box', {uid, box})) { box.pop(); return false; } onChange(); return true; }
/* Tapped before the sign-in check has finished: keep it on the phone at once, then see how sending it goes. */
const early = new Map();
async function hold(o){
 if (!wait(o)) return 'later'; const sent = new Promise(r => early.set(o, r)); onChange();
 if (await begun) return sent;
 early.delete(o); const b = ls.get('mi-box')?.box.filter(x => x.p !== o.p || x.at !== o.at); ls.set('mi-box', b?.length ? {uid:ls.get('mi-uid'), box:b} : null); return 'out';
}
async function write(p, kind, d){
 const old = C.get(p), had = C.has(p);
 if (kind === 'merge' && isMine(p)) { d = {...old, ...d}; kind = 'set'; }
 kind === 'del' ? C.delete(p) : C.set(p, kind === 'merge' ? {...old, ...d} : d);
 const o = {p, kind, d, at:Date.now()}, back = () => { had ? C.set(p, old) : C.delete(p); tellPath(p); };
 busy.set(p, (busy.get(p) || 0) + 1); tellPath(p);
 try {
  const r = !ready ? await hold(o) : box.length || navigator.onLine === false ? 'later' : await send(o);
  if (r === 'out') { back(); throw {code:'unavailable'}; }
  if (r === 'no') { back(); throw {code:'invalid_argument'}; }
  if (r === 'later' && !box.includes(o) && !wait(o)) { back(); throw {code:'unavailable'}; }
 } finally { const n = busy.get(p) - 1; n ? busy.set(p, n) : busy.delete(p); }
}
async function flush(){
 if (flushing || !ready || !uid || !box.length) return; flushing = true; let lost = 0;
 try { while (box.length) {
  const o = box[0], r = await send(o); if (r === 'later') break;
  box.shift(); ls.set('mi-box', box.length ? {uid, box} : null);
  if (early.has(o)) { early.get(o)(r); early.delete(o); } // whoever tapped it is still waiting and takes it from here
  else if (r === 'no') lost++; else if ((o.d?.k === 'need' && o.d.s < 2 && Date.now() - o.at < 6e5) || ((o.d?.k === 'note' || (o.kind === 'set' && o.d && o.p.startsWith('journal/') && !o.d.ed && o.at - o.d.t < 36e5)) && Date.now() - o.at < 6048e5)) notify(o.p); // a late request is stale, a late hug isn’t
 } } finally { flushing = false; early.forEach(r => r('later')); early.clear(); onChange(); }
 if (lost) onDrop(lost);
}
const again = async () => { if (!uid || !ready) return; await flush(); await reload(); };
addEventListener('online', again);
document.addEventListener('visibilitychange', () => { if (!document.hidden) again(); });
setInterval(() => { sweep(); if (box.length) flush(); else if (uid && subs.some(s => !loaded.has(s.pre))) reload(); }, 12000);

const doc = p => ({
 async get(){
  if (C.has(p)) return snap(p, C.get(p));
  if (!ready && !await begun) return snap(p, null, true);
  const own = isMine(p); let q = sb.from(own ? 'private_docs' : 'shared_docs').select('data').eq('path', own ? rel(p) : p); if (own) q = q.eq('user_id', uid);
  try { const {data, error} = await timed(q.limit(1)); return error ? snap(p, null, true) : snap(p, data[0]?.data); } catch { return snap(p, null, true); }
 },
 set:d => write(p, 'set', d), merge:d => write(p, 'merge', d), delete:() => write(p, 'del'), onSnapshot:n => subscribe(p, true, n)
});
const db = {doc, collection:p => ({onSnapshot:n => subscribe(p, false, n)})};

function live(){
 let first = true;
 chan = sb.channel('family').on('postgres_changes', {event:'*', schema:'public', table:'shared_docs'}, m => {
  const r = m.new; if (!r?.path || held(r.path)) return;
  r.data ? C.set(r.path, r.data) : C.delete(r.path); tellPath(r.path);
 }).subscribe(st => { if (st === 'SUBSCRIBED') { if (!first) reload(); first = false; } });
}

/* ---- signing in ---- */
/* Opens straight away with what this phone saved last time. start() then checks the sign-in and fetches anything new. */
function peek(){
 const was = ls.get('mi-uid'), c = ls.get('mi-cache'), b = ls.get('mi-box');
 if (!was || ls.get('mi-member') !== was || c?.uid !== was || !(c.full || c.d.some(([k]) => k === 'settings/main'))) return false;
 uid = was; C = new Map(c.d); box = b?.uid === was ? b.box : []; return quick = true;
}
function stop(why){ go(false); begun = new Promise(r => go = r); clearTimeout(ct); ready = quick = false; uid = null; C = new Map(); box = []; subs = []; loaded.clear(); return why; }
async function start(){
 const was = ls.get('mi-uid'), slow = {error:{name:'AuthRetryableFetchError'}};
 const {data, error} = await Promise.race([sb.auth.getSession().catch(() => slow), new Promise(r => setTimeout(() => r(slow), 5000))]);
 const net = error?.name === 'AuthRetryableFetchError'; // weak or no connection: keep going with what this phone has
 uid = data?.session?.user?.id || (net ? was : null);
 if (!uid) return stop(net ? 'offline' : 'login');
 if (was && was !== uid) { ls.set('mi-cache', null); ls.set('mi-box', null); }
 let known = ls.get('mi-member') === uid;
 let failed = false;
 const ask = async () => { try { const m = await timed(sb.from('members').select('user_id').eq('user_id', uid)); if (m.error) failed = true; else { known = m.data.length > 0; ls.set('mi-member', known ? uid : null); } } catch { failed = true; } };
 if (!known) await ask();
 if (!known) return stop(failed ? 'offline' : 'notmember');
 ls.set('mi-uid', uid);
 if (!quick) { const c = ls.get('mi-cache'), b = ls.get('mi-box'); C = new Map(c?.uid === uid ? c.d : []); box = b?.uid === uid ? b.box : []; }
 ready = true; go(true); live(); quick ? again() : flush(); remind(); return 'ok';
}
async function login(email, password){
 const {data, error} = await sb.auth.signInWithPassword({email, password}), id = data?.user?.id;
 if (id && id !== ls.get('mi-uid')) for (const k of ['mi-cache', 'mi-box', 'mi-uid']) ls.set(k, null); // someone else’s saved copy
 return !error ? '' : error.status === 400 ? 'That email or password isn’t right.' : error.status === 429 ? 'Too many tries. Wait a minute, then try again.' : 'Can’t sign in right now. Check the connection.';
}
async function password(p){ const {error} = await sb.auth.updateUser({password:p}); return error ? error.message : ''; }
async function logout(){
 try { const s = await subNow(); if (s) { await timed(sb.from('push_subs').delete().eq('endpoint', s.endpoint)); await s.unsubscribe(); } } catch {}
 try { await caches.delete(SHELF); } catch {}
 await sb.auth.signOut({scope:'local'});
 for (const k of ['mi-cache', 'mi-box', 'mi-uid', 'mi-member', 'mi-role', 'mi-kicks', 'mi-note']) ls.set(k, null);
 location.reload();
}

/* ---- photos and videos: kept in private storage, with a copy of what was seen on this phone ---- */
const STORE = URL_ + '/storage/v1', PART = 6291456, SHELF = 'mi-media', shelfKey = p => `${location.origin}/moments/${p}`;
async function keepMedia(p, blob){ try { const c = await caches.open(SHELF); await c.put(shelfKey(p), new Response(blob)); const k = await c.keys(); for (const x of k.slice(0, Math.max(0, k.length - 400))) await c.delete(x); } catch {} }
async function media(p){
 try { const r = await (await caches.open(SHELF)).match(shelfKey(p)); if (r) return await r.blob(); } catch {}
 if (!ready && !await begun) return null;
 try { const {data, error} = await sb.storage.from('moments').download(p); if (error) return null; keepMedia(p, data); return data; } catch { return null; }
}
async function stream(p){ try { return (await sb.storage.from('moments').createSignedUrl(p, 21600)).data?.signedUrl || ''; } catch { return ''; } }
/* one request that reports progress, and gives up only when nothing has moved for a while */
const hit = (method, url, headers, body, tell, signal) => new Promise((yes, no) => {
 const x = new XMLHttpRequest(); let t; const still = () => { clearTimeout(t); t = setTimeout(() => x.abort(), 45000); }, end = f => { clearTimeout(t); signal.removeEventListener('abort', stop); f(); }, stop = () => x.abort();
 x.open(method, url); for (const k in headers) x.setRequestHeader(k, headers[k]);
 x.upload.onprogress = e => { still(); tell?.(e.loaded); }; x.onload = () => end(() => yes(x)); x.onerror = x.onabort = () => end(() => no({net:1}));
 signal.addEventListener('abort', stop); still(); x.send(body);
});
const b64 = s => btoa(unescape(encodeURIComponent(s)));
/* Small files go in one piece. Bigger ones go in parts, so a dropped connection carries on where it stopped. mem remembers the place. */
async function upload(p, blob, type, tell, signal, mem){
 for (let tries = 0;;) {
  try {
   const {data} = await sb.auth.getSession(); if (!data?.session) throw {net:1};
   const h = {authorization:`Bearer ${data.session.access_token}`, apikey:KEY}, tus = {...h, 'tus-resumable':'1.0.0'}; let r;
   if (blob.size <= PART) r = await hit('POST', `${STORE}/object/moments/${p}`, {...h, 'content-type':type, 'cache-control':'max-age=31536000'}, blob, tell, signal);
   else if (!mem.to) {
    r = await hit('POST', `${STORE}/upload/resumable`, {...tus, 'upload-length':String(blob.size), 'upload-metadata':`bucketName ${b64('moments')},objectName ${b64(p)},contentType ${b64(type)},cacheControl ${b64('31536000')}`}, null, null, signal);
    if (r.status === 201) { mem.to = STORE + '/upload/resumable/' + r.getResponseHeader('location').split('/upload/resumable/').pop(); mem.at = 0; continue; }
   } else {
    if (mem.lost) { r = await hit('HEAD', mem.to, tus, null, null, signal); if (r.status === 200) { mem.at = +r.getResponseHeader('upload-offset'); mem.lost = false; } }
    if (!mem.lost) {
     if (mem.at >= blob.size) return;
     r = await hit('PATCH', mem.to, {...tus, 'content-type':'application/offset+octet-stream', 'upload-offset':String(mem.at)}, blob.slice(mem.at, mem.at + PART), n => tell?.(mem.at + n), signal);
     if (r.status === 204) { mem.at = +r.getResponseHeader('upload-offset'); tries = 0; if (mem.at >= blob.size) return; continue; }
    }
    if ([404, 410].includes(r.status)) mem.to = ''; // that upload has expired, so begin again
   }
   if (r.status === 200 && blob.size <= PART) return;
   const why = r.responseText || '';
   if (/already exists|Duplicate/i.test(why)) return; // it did arrive, only the answer got lost
   if (r.status === 402) throw {full:1}; if (r.status === 413 || /"413"|maximum allowed size/i.test(why)) throw {big:1};
   if (r.status === 403 || r.status === 415 || /"40[13]"|"415"/.test(why)) throw {no:1};
   throw {net:1};
  } catch (e) {
   if (signal.aborted) throw {stop:1}; if (!e?.net || ++tries > 5) throw e; mem.lost = true;
   await new Promise(r => setTimeout(r, Math.min(1000 * 2 ** (tries - 1), 10000))); if (signal.aborted) throw {stop:1};
  }
 }
}
/* Files to delete later: leaves time for Undo, and tidies up after a share that never finished. */
const gone = () => ls.get('mi-gone') || [], bin = {out:ps => { const l = gone().filter(x => !ps.includes(x.p)); ls.set('mi-gone', l.length ? l : null); }, add:(ps, wait) => ls.set('mi-gone', [...gone().filter(x => !ps.includes(x.p)), ...ps.map(p => ({p, at:Date.now() + wait}))])};
let sweeping = false;
async function sweep(){
 if (!ready || sweeping || navigator.onLine === false || !loaded.has('journal')) return; const due = gone().filter(x => x.at < Date.now()).map(x => x.p); if (!due.length) return; sweeping = true;
 try {
  const now = JSON.stringify(kids('journal')), used = due.filter(p => now.includes(`"${p}"`)), ps = due.filter(p => !used.includes(p)); bin.out(used); // never delete something still on show
  if (ps.length) { const {error} = await sb.storage.from('moments').remove(ps); if (!error) { bin.out(ps); const c = await caches.open(SHELF); for (const p of ps) await c.delete(shelfKey(p)); } }
 } catch {} finally { sweeping = false; }
}

/* ---- phone alerts ---- */
const can = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const installed = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const reg = 'serviceWorker' in navigator ? navigator.serviceWorker.register('sw.js', {updateViaCache:'none'}).catch(() => null) : Promise.resolve(null);
let running = 'serviceWorker' in navigator && !!navigator.serviceWorker.controller, newer = false;
const freshen = () => { if (newer && !busy.size && idle()) location.reload(); };
if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('controllerchange', () => { if (running) { newer = true; freshen(); } running = true; });
document.addEventListener('visibilitychange', () => { if (!document.hidden) { freshen(); reg.then(r => r?.update()).catch(() => {}); } });
/* the Check for updates button in Settings */
async function latest(){ const r = await fetch('version.json?t=' + Date.now(), {cache:'no-store', signal:AbortSignal.timeout(9000)}); if (!r.ok) throw 0; return String((await r.json()).version); }
async function update(){
 const nap = ms => new Promise(y => setTimeout(y, ms));
 const r = await reg; if (r) {
  await Promise.race([r.update().catch(() => {}), nap(9000)]);
  const n = r.installing || r.waiting;
  if (n && n.state !== 'activated') await Promise.race([new Promise(y => n.addEventListener('statechange', () => { if (['activated', 'redundant'].includes(n.state)) y(); })), nap(15000)]);
 }
 for (let i = 0; busy.size && i < 100; i++) await nap(100); // let anything being saved finish first
 location.reload();
}
const subNow = async () => can ? (await reg)?.pushManager.getSubscription() : null;
const saveSub = async s => { const j = s.toJSON(); return (await timed(sb.from('push_subs').upsert({endpoint:s.endpoint, user_id:uid, p256dh:j.keys.p256dh, auth:j.keys.auth, ...mine()}, {onConflict:'endpoint'}))).error; };
let mine = () => ({}); // whose phone this is, and its time zone
/* tells the server about this phone. False only if it should have worked and didn’t */
let telling = Promise.resolve();
const remind = () => telling = telling.then(async () => { try { const s = await subNow(); return !s || !uid || Notification.permission !== 'granted' || !await saveSub(s); } catch { return false; } });
async function alerts(){ if (ios && !installed) return 'install'; if (!can) return 'none'; if (Notification.permission === 'denied') return 'blocked'; return Notification.permission === 'granted' && await subNow() ? 'on' : 'off'; }
async function alertsOn(){
 if (await Notification.requestPermission() !== 'granted') return 'Alerts are blocked for this app. You can allow them in the phone’s settings.';
 try {
  const r = await reg; if (!r) return 'Alerts can’t start on this phone.'; await navigator.serviceWorker.ready;
  const {data, error} = await sb.functions.invoke('notify', {body:{action:'key'}}); if (error || !data?.key) return 'Can’t reach the alert service. Try again.';
  const raw = Uint8Array.from(atob(data.key.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)), make = () => r.pushManager.subscribe({userVisibleOnly:true, applicationServerKey:raw});
  let s = await r.pushManager.getSubscription() || await make();
  if (await saveSub(s)) { await s.unsubscribe(); s = await make(); if (await saveSub(s)) return 'This phone couldn’t be saved. Try again.'; }
  const t = await sb.functions.invoke('notify', {body:{action:'test'}});
  return t.data?.sent ? '' : 'Alerts are set up, but the test didn’t arrive. Try again in a minute.';
 } catch { return 'Alerts couldn’t be turned on. Try again.'; }
}
async function calendar(body){ try { const {data, error} = await sb.functions.invoke('calendar', {body}); return error ? {error:'net'} : data; } catch { return {error:'net'}; } }
async function notify(path){ if (box.some(o => o.p === path)) return {waiting:true}; try { const {data, error} = await sb.functions.invoke('notify', {body:{path}}); return error ? {sent:0} : data; } catch { return {sent:0}; } }

return {db, media, keepMedia, stream, upload, bin, peek, start, login, logout, password, alerts, alertsOn, remind, notify, calendar, latest, update, uid:() => uid, pending:() => box.length - early.size, waiting:p => box.some(o => o.p === p), watch(a, b, c, d){ onChange = a; onDrop = b; idle = c; mine = d; }};
})();
