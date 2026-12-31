'use strict';
{
/* ---------- helpers ---------- */
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const MIN = 6e4, HR = 36e5, DAY = 864e5;
const p2 = n => String(n).padStart(2, '0');
const dkey = t => { const d = new Date(t); return `${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}`; };
const ym = t => dkey(t).slice(0, 7);
const prevYm = m => { const [y, n] = m.split('-').map(Number); return n === 1 ? `${y-1}-12` : `${y}-${p2(n-1)}`; };
const clock = t => new Date(t).toLocaleTimeString([], {hour:'numeric', minute:'2-digit'});
const dayName = t => { const k = dkey(t), n = Date.now(); return k === dkey(n) ? 'Today' : k === dkey(n - DAY) ? 'Yesterday' : new Date(t).toLocaleDateString([], {weekday:'short', month:'short', day:'numeric'}); };
const stamp = t => dkey(t) === dkey(Date.now()) ? clock(t) : `${dayName(t)}, ${clock(t)}`;
const localDT = t => `${dkey(t)}T${p2(new Date(t).getHours())}:${p2(new Date(t).getMinutes())}`;
const dur = ms => { const m = Math.max(0, Math.round(ms / MIN)); return m < 1 ? 'just now' : m < 60 ? `${m} min` : m < 1440 ? `${Math.floor(m/60)} h${m%60 ? ` ${m%60} min` : ''}` : `${Math.floor(m/1440)} day${m >= 2880 ? 's' : ''}`; };
const ago = t => { const d = dur(Date.now() - t); return d === 'just now' ? d : d + ' ago'; };
const len = ms => dur(ms).replace('just now', 'under a minute');
const mmss = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(s/60)}:${p2(s%60)}`; };
/* ---------- motion ---------- */
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const curve = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim() || 'ease-out';
const SPRING = curve('--spring'), SMOOTH = curve('--smooth');
function move(el, frames, ms, easing){ if (!el || calm()) return null; try { return el.animate(frames, {duration:ms, easing}); } catch { return null; } }
const POP = [{scale:.86}, {scale:1}];
let fx = null; const popNext = sel => { fx = {sel, t:performance.now()}; }; // plays once, on the next redraw
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const LS = { get(k){ try { return localStorage.getItem(k); } catch { return this['_'+k] ?? null; } }, set(k, v){ this['_'+k] = v; try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} } };

const P = {
 home:'M4 11l8-7 8 7v9h-5v-6H9v6H4z', timer:'M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 9v4l3 2M9 2h6', list:'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01',
 book:'M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2zM5 18a2 2 0 0 1 2-2h12M12 7.5c-1.500-1.500-3.500 0-2 1.700l2 1.800 2-1.800c1.500-1.700-.5-3.200-2-1.700z',
 heart:'M12 20S4 15 4 9a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 6-8 11-8 11z', bottle:'M9 9h6l1 3v8a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1v-8zM9.500 9V6h5v3M11 6V4a1 1 0 0 1 2 0v2M8 15h4',
 diaper:'M3 7h18v4c-4 0-6 3-6.500 7h-5C9 14 7 11 3 11zM3 9.500h4M17 9.500h4', pill:'M10.500 20a4.900 4.900 0 0 1-6.900-6.900l6.500-6.500a4.900 4.900 0 0 1 6.900 6.900zM7 10l7 7', gear:'M10.16 5.35L10.38 2.54L13.62 2.54L13.84 5.35L15.4 6L17.54 4.16L19.84 6.46L18 8.6L18.65 10.16L21.46 10.38L21.46 13.62L18.65 13.84L18 15.4L19.84 17.54L17.54 19.84L15.4 18L13.84 18.65L13.62 21.46L10.38 21.46L10.16 18.65L8.6 18L6.46 19.84L4.16 17.54L6 15.4L5.35 13.84L2.54 13.62L2.54 10.38L5.35 10.16L6 8.6L4.16 6.46L6.46 4.16L8.6 6zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', star:'M12 2.4L14.53 8.52L21.13 9.03L16.09 13.33L17.64 19.77L12 16.3L6.36 19.77L7.91 13.33L2.87 9.03L9.47 8.52z',
 alert:'M12 4l9 16H3zM12 10v4M12 17h.01', x:'M6 6l12 12M18 6L6 18', check:'M5 13l4 4L19 7', phone:'M6 3h4l1 5-2.500 1.500a12 12 0 0 0 6 6L16 13l5 1v4a3 3 0 0 1-3 3A15 15 0 0 1 3 6a3 3 0 0 1 3-3z',
 water:'M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z', snack:'M12 8c-3-3-8-1-8 4s4 9 6 9c1 0 1-.5 2-.5s1 .5 2 .5c2 0 6-4 6-9s-5-7-8-4zM12 8c0-3 1-5 3-5', nap:'M20 14A8 8 0 1 1 10 4a7 7 0 0 0 10 10z', pause:'M4 8h12v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM16 10h2a2.500 2.500 0 0 1 0 5h-2M8 3v2M12 3v2', hug:'M12 21s-8-5-8-11a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 6-8 11-8 11zM9 12c1 2 5 2 6 0', plus:'M12 5v14M5 12h14',
 bell:'M6 16v-6a6 6 0 0 1 12 0v6l2 2H4zM10 21h4',
 cal:'M5 6h14a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1zM4 11h16M8 3.500V7M16 3.500V7', play:'M8 5l11 7-11 7z', photo:'M5 5h14a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM4 16l5-5 4 4 2-2 5 5M15.500 9.500h.01', pen:'M4 20l1-4.500L16 4.500l3.500 3.500L8.500 19zM13.500 7l3.500 3.500', sun:'M12 16.500a4.500 4.500 0 1 0 0-9 4.500 4.500 0 0 0 0 9zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.400 1.400M17.600 17.600L19 19M5 19l1.400-1.400M17.600 6.400L19 5'
};
const ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n]}"/></svg>`;
const face = m => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.500"/><path d="M9 10h.01M15 10h.01" stroke-width="2.600"/><path d="${['M8 17c2-3 6-3 8 0','M8.500 16.300c2-1.500 5-1.500 7 0','M8.500 15.500h7','M8.500 14.800c2 1.800 5 1.800 7 0','M8 14c1 4.500 7 4.500 8 0z'][m]}"/></svg>`;

/* ---------- fixed words ---------- */
const MOODS = ['Rough','Low','Okay','Good','Lovely'], PAIN = ['None','Mild','Medium','Strong','Severe'],
 BLEED = ['None','Light','Medium','Heavy','Soaking a pad in an hour'], SLEEP = ['Under 2 h','2 to 4 h','4 to 6 h','Over 6 h'];
const NEEDS = {water:['Water','water'], snack:['A snack','snack'], nap:['A nap','nap'], break:['A break','pause'], hug:['A hug','hug'], other:['Something else','plus']};
const LOVE = {hug:['A hug','hug'], love:['I love you','heart'], text:['A note','pen']};
const ITEMS = {
 bag:['ID and insurance card','Hospital paperwork and birth plan','Phone and a long charger','Robe or comfy nightgown','Slippers and warm socks','Toiletries and lip balm','Comfy or nursing bra','Going-home outfit for Mom','Going-home outfit for Isabella','Soft blanket for Isabella','Snacks and a change of clothes for Dad'],
 todo:['Install the car seat and have it checked','Save the hospital and doctor numbers in this app','Choose a pediatrician','Wash the first tiny clothes','Put a few easy meals in the freezer','Arrange care for the house or pets'],
 plan:['Who can be in the room with me, and can they stay the whole time?','What are my choices for pain relief, and when can I ask for them?','Can I walk around, change positions, or use the shower or tub?','Can I eat and drink during labor?','How will you keep an eye on Isabella during labor?','When would you suggest starting or speeding up labor?','If I need a C-section, can Dad be there with me?','Can Isabella go straight onto my chest, skin to skin?','Can you wait a bit before cutting the cord, and can Dad cut it?','Can Isabella stay in our room, and who can help with her first feeding?'],
 ask:['What number do I call at night?']
};
// plan is the list before birth, ask takes its place afterwards
const LISTN = {bag:'Hospital bag', todo:'To do', plan:'Birth plan questions', ask:'Questions to ask'}, SHORT = {bag:'Bag', todo:'To do', plan:'Birth plan', ask:'Questions'}, isQ = l => l === 'plan' || l === 'ask';

/* ---------- data: real store and practice store share one shape ---------- */
const R = new Map(), DM = new Map();
let db = null, uid = null, state = 'loading', late = false, tab = 'today', demo = null, tour = null;
let daysShown = 2, seg = null, from = null, busyNeeds = new Set();
const ok = new Set(), months = new Set(), queue = {};
for (const k of ['mi-kicks', 'mi-rem']) LS.set(k, null); // left over from the old kick counter, and from when each phone had its own reminders
const D = () => demo ? DM : R;
const my = () => `data/users/${uid}/private`, me = () => demo ? `data/users/demo-${demo.role}/private` : my();
const get = p => D().get(p);
const all = (pre, depth) => { const n = pre.split('/').length + (depth || 1), o = []; for (const [k, v] of D()) if (k.startsWith(pre + '/') && k.split('/').length === n) o.push({...v, _p:k}); return o; };
const S = () => get('settings/main') || {};
const myRole = () => LS.get('mi-role') || R.get(my())?.role || null, role = () => demo ? demo.role : myRole();
const after = () => S().phase === 'after';
const mama = () => S().mama || 'Mom', mate = () => S().mate || 'Dad', Mate = mate;
const mom = () => role() !== 'partner', your = () => mom() ? 'your' : 'her';
const who = r => r === 'mama' ? mama() : Mate();
const log = k => all('log', 3).filter(e => !k || e.k === k).sort((a, b) => b.t - a.t);
const notes = () => all('notes').filter(e => e.t && LOVE[e.what]).sort((a, b) => b.t - a.t);
const asleep = () => get('live/sleep')?.s || 0;
/* time asleep between two moments; overlapping entries only count once */
const slept = (a, b) => { let n = 0, to = a; const s = asleep(); for (const [x, y] of [...log('slp').map(e => [e.t, e.end]), ...(s ? [[s, Date.now()]] : [])].sort((p, q) => p[0] - q[0])) { const f = Math.max(x, to), u = Math.min(y, b); if (u > f) { n += u - f; to = u; } } return n; };
/* appointments, read from the family's Apple calendar by the server */
const cal = () => get('live/cal') || {};
const midnight = d => new Date(d + 'T00:00').getTime();
const appts = () => (cal().ev || []).map(e => { const s = e.d ? midnight(e.d) : e.t || new Date(e.w).getTime(); return {...e, s, end:e.d ? (e.de ? midnight(e.de) : s + DAY) : s + Math.max(e.m || 0, 30) * MIN}; }).filter(e => e.s && e.end > Date.now()).sort((a, b) => a.s - b.s);
const apptWhen = e => { const k = dkey(e.s), x = new Date(); x.setDate(x.getDate() + 1); const day = k === dkey(Date.now()) ? 'Today' : k === dkey(x) ? 'Tomorrow' : new Date(e.s).toLocaleDateString([], {weekday:'long', month:'short', day:'numeric'}); return e.d ? day : `${day} at ${clock(e.s)}`; };
let calTry = 0;
function freshCal(){ const n = Date.now(); if (demo || !db || document.hidden || navigator.onLine === false || !cal().on || n - cal().at < 15 * MIN || n - calTry < 5 * MIN) return; calTry = n; cloud.calendar({action:'refresh'}); }
const CALERR = {link:'That isn’t an Apple calendar link. It should start with webcal:// and have icloud.com in it.', gone:'Apple says that calendar isn’t public. Check that Public Calendar is on, then copy the link again.', big:'That calendar is too big. Try one with only appointments in it.', busy:'Apple’s calendar isn’t answering right now. Try again in a minute.'};
const calErr = r => CALERR[r?.error] || 'Couldn’t reach the calendar. Check the connection and try again.';
const errText = e => ({quota_exceeded:'This phone’s storage is full.', invalid_argument:'This account can’t save here yet. Try signing out and in again.', resource_exhausted:'Too many taps at once. Try again in a moment.'}[e?.code] || 'That didn’t save. Check the connection and try again.');

function queued(p, fn){
 const run = (queue[p] || Promise.resolve()).catch(() => {}).then(fn);
 queue[p] = run; return run;
}
let failed = '';
async function write(p, fn, local){
 if (demo) { local(); render(); return true; }
 if (!db) { toast(failed = 'Not connected yet, so nothing was saved.'); return false; }
 try { await queued(p, fn); return true; } catch (e) { toast(failed = errText(e)); return false; }
}
const put = (p, d) => { const b = {...d}; delete b._p; return write(p, () => db.doc(p).set(b), () => DM.set(p, b)); };
const del = p => write(p, () => db.doc(p).delete(), () => DM.delete(p));
const patch = (p, d) => write(p, () => db.doc(p).merge(d), () => DM.set(p, {...DM.get(p), ...d}));
const addLog = (e, id) => put(`log/${ym(e.t)}/e/${id || newId()}`, {by:role(), ...e});

let painting = false, toldRole = null;
const soon = () => { if (!painting) { painting = true; setTimeout(() => { painting = false; render(); }, 0); } };
function sub(ref, pre, one){
 ref.onSnapshot(s => {
  if (one) {
   s.exists ? R.set(pre, s.data()) : R.delete(pre);
   if (pre === my() && myRole() !== toldRole) { toldRole = myRole(); cloud.remind(); } // the server goes by the time zone Mom’s phone is in
  }
  else {
   const n = pre.split('/').length + 1;
   for (const k of [...R.keys()]) if (k.startsWith(pre + '/') && k.split('/').length === n) R.delete(k);
   for (const d of s.docs) R.set(`${pre}/${d.id}`, d.data());
   if (!demo && ok.has(pre)) for (const c of s.docChanges()) {
    const e = c.type === 'added' && c.doc.data(); if (e && pre === 'journal' && e.u !== uid && Date.now() - e.t < DAY) toast(`${who(e.by)} added a little moment`);
    if (!e || e.s !== 0) continue;
    if (e.k === 'need' && e.by === 'mama' && role() === 'partner') toast(`${mama()} asked for: ${needText(e)}`);
    if (e.k === 'note' && role() === 'mama') toast(loveSays(e));
   }
  }
  if (!s.metadata.fromCache) ok.add(pre);
  soon();
 }, () => { late = true; soon(); });
}
function watchMonth(m){ if (months.has(m)) return; months.add(m); sub(db.collection(`log/${m}/e`), `log/${m}/e`); }
const cloud = window.cloud;
const VERSION = '3.5.1'; // keep in step with version.json and NAME in sw.js
let newest = '';
const isNewer = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };
let alertsAre = '';
const checkAlerts = async () => { if (cloud) { alertsAre = await cloud.alerts().catch(() => 'none'); render(); } };
let instant = false, lateT, signing = false;
async function connect(){
 if (!cloud) { state = 'offline'; return render(); }
 cloud.watch(soon, n => toast(`${n} change${n > 1 ? 's' : ''} made offline couldn’t be saved.`), () => !demo && !up && !dlg.open && !viewer.open && !document.activeElement?.matches('input,textarea,select'), phoneRow);
 if (instant = cloud.peek()) openUp();
 let r; try { r = await cloud.start(); } catch { r = 'offline'; }
 if (r === 'ok') { if (!instant) openUp(); return; }
 if (instant) { instant = false; clearTimeout(lateT); db = uid = null; late = false; [R, ok, months].forEach(x => x.clear()); if (!demo) { tab = 'today'; close(); } }
 state = r; render();
}
function openUp(){
 db = cloud.db; uid = cloud.uid(); state = 'open'; checkAlerts();
 lateT = setTimeout(() => { if (!ok.has('settings/main')) { late = true; render(); } }, navigator.onLine === false ? 50 : 10000);
 sub(db.doc('settings/main'), 'settings/main', true);
 sub(db.doc('live/now'), 'live/now', true);
 sub(db.doc('live/sleep'), 'live/sleep', true);
 sub(db.doc('live/cal'), 'live/cal', true);
 sub(db.doc(my()), my(), true);
 for (const n of ['items', 'meds', 'notes', 'journal', my() + '/moods']) sub(db.collection(n), n);
 watchMonth(ym(Date.now())); watchMonth(prevYm(ym(Date.now())));
 render();
}

/* ---------- describing entries ---------- */
const needText = e => e.what === 'other' ? (e.text || 'Something else') : (NEEDS[e.what] || NEEDS.other)[0];
const noteText = e => e.what === 'text' ? `“${e.text}”` : LOVE[e.what][0];
const loveSays = e => e.what === 'text' ? `A note from ${mate()}` : e.what === 'love' ? `${mate()} loves you` : `${mate()} sent you a hug`;
const FEED = {left:'Nursed, left side', right:'Nursed, right side', both:'Nursed, both sides', bottle:'Bottle', pump:'Pumped'};
const DIA = {wet:'Wet diaper', dirty:'Dirty diaper', both:'Wet and dirty diaper'};
const has = v => v !== undefined && v !== null && v !== '';
function desc(e){
 if (e.k === 'feed') return FEED[e.how] + (e.min ? `, ${e.min} min` : '') + (e.amt ? `, ${e.amt} ${e.unit}` : '');
 if (e.k === 'dia') return DIA[e.how];
 if (e.k === 'med') return e.name + (e.dose ? `, ${e.dose}` : '');
 if (e.k === 'slp') return `Slept ${len(e.end - e.t)}`;
 if (e.k === 'con') return `Contraction, ${mmss(e.end - e.t)}`;
 if (e.k === 'need') return `Asked for ${needText(e).toLowerCase()}`;
 if (e.k === 'in') { const a = [has(e.pain) && `pain ${PAIN[e.pain].toLowerCase()}`, has(e.bleed) && `bleeding ${BLEED[e.bleed].toLowerCase()}`, has(e.sleep) && `slept ${SLEEP[e.sleep].toLowerCase()}`, e.ate === 1 && 'ate', e.ate === 0 && 'hasn’t eaten', e.water === 1 && 'had water', e.water === 0 && 'needs water'].filter(Boolean); return 'Check-in' + (a.length ? ': ' + a.join(', ') : ''); }
 return '';
}
const SHEETOF = {feed:'feed', dia:'dia', med:'med', in:'checkin', con:'span', slp:'slp'};
const row = e => `<li><div class="g">${esc(desc(e))}<small>${esc(stamp(e.t))}${e.k === 'slp' ? ` to ${esc(clock(e.end))}` : ''} · ${esc(who(e.by))}</small></div>${SHEETOF[e.k] ? `<button class="e" data-a="sheet" data-v="${SHEETOF[e.k]}" data-arg="${esc(e._p)}" aria-label="Edit ${esc(desc(e))}">Edit</button>` : ''}</li>`;
const rows = (a, none) => a.length ? `<ul class="list">${a.map(row).join('')}</ul>` : `<p class="mute">${none}</p>`;
const tel = n => String(n || '').replace(/[^\d+*#,]/g, '');
const call = (label, n, blank) => tel(n) ? `<a class="btn full" href="tel:${esc(tel(n))}">${ic('phone')} ${label}: ${esc(n)}</a>` : blank ? `<button class="btn alt full" data-a="sheet" data-v="settings">${blank}</button>` : '';

/* ---------- reminders: one setup, and both phones get them together ---------- */
const REM = {remFeedOn:true, remFeed:3, remNight:false, remWakeOn:true, remWake:60, remAhead:10};
const remSet = k => typeof S()[k] === typeof REM[k] ? S()[k] : REM[k];
const remSay = (kind, v) => { const at = m => clock(new Date(2027, 0, 5, 13).getTime() + m * MIN); return kind === 'feed' ? `Example: she starts eating at ${at(0)}. Both phones buzz at ${at(v.remFeed * 60)}.` : `Example: she wakes up at ${at(0)}. Both phones buzz at ${at(v.remWake - v.remAhead)}.`; };
const phoneRow = () => { let tz = null; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || null; } catch {} return {who:myRole(), tz}; };
const hoursText = h => `${Math.floor(h)}${h % 1 ? '½' : ''} hour${h > 1 ? 's' : ''}`;
const minsText = m => m <= 90 ? `${m} min` : m % 60 && m % 60 !== 30 ? `${Math.floor(m / 60)} hr ${m % 60} min` : hoursText(m / 60);

/* ---------- views ---------- */
const hero = (title, sub, small) => `<div class="hero${small ? ' small' : ''}">${small ? '' : `<svg class="bow" viewBox="0 0 400 252" aria-hidden="true"><use href="#half" width="200" height="250"/><g transform="translate(400 0) scale(-1 1)"><use href="#half" width="200" height="250"/></g><rect x="180" y="48" width="40" height="46" rx="15" fill="url(#sat)"/><path d="M190 56C187 66 187 78 191 87M203 54C206 66 206 78 202 90" stroke="var(--b3)" stroke-width="2.500" fill="none" stroke-linecap="round" opacity=".6"/><use href="#rose" x="18" y="112" width="56" height="56"/><use href="#rose" x="326" y="112" width="56" height="56"/></svg>`}<div class="${small ? '' : 'txt'}"><h1>${esc(title)}</h1>${sub ? `<p>${esc(sub)}</p>` : ''}</div></div><div class="lace"></div>`;
const hello = n => { const h = new Date().getHours(); return h < 5 ? 'Hello, night owl' : `Good\u00a0${h < 12 ? 'morning' : h < 18 ? 'afternoon' : 'evening'}, ${n}`; };

function needsCard(){
 const open = log('need').filter(e => e.by === 'mama' && e.s < 2 && Date.now() - e.t < DAY);
 return `<section class="card rose wide" id="needs"><h2>I need…</h2><div class="three">${Object.entries(NEEDS).map(([k, [n, i]]) => { const e = open.find(o => o.what === k && k !== 'other'); return `<button class="tile${e ? ' on' : ''}" data-a="need" data-v="${k}">${ic(i)}${n}<small>${e ? (e.s ? 'On the way' : 'Asked') : ''}</small></button>`; }).join('')}</div>
 ${open.length ? `<ul class="list">${open.map(e => `<li><div class="g">${esc(needText(e))}<small>${e.s ? `${esc(Mate())} is on it` : `Waiting for ${esc(mate())}`} · <span data-ago="${e.t}"></span></small></div><button class="e" data-a="needdone" data-v="${esc(e._p)}">Got it</button></li>`).join('')}</ul>` : `<p class="mute">One tap puts it on ${esc(mate())}’s screen. If it’s urgent, call out or phone.</p>`}</section>`;
}
function quick(){
 const last = k => log(k)[0], t = e => e ? `<small data-ago="${e.t}"></small>` : '<small>None yet</small>';
 return `<section class="card wide" id="quick"><h2>Quick log</h2><div class="three">
 <button class="tile" id="t-feed" data-a="sheet" data-v="feed">${ic('bottle')}Feed${t(last('feed'))}</button>
 <button class="tile" id="t-dia" data-a="sheet" data-v="dia">${ic('diaper')}Diaper${t(last('dia'))}</button>
 <button class="tile" id="t-med" data-a="sheet" data-v="med">${ic('pill')}Medicine${t(last('med'))}</button></div>${sleepRow()}</section>`;
}
const apptRow = (e, map) => `<li><div class="g"><b>${esc(e.n)}</b><small>${esc(apptWhen(e))}${e.l ? `<br>${map ? `<a href="https://maps.apple.com/?q=${encodeURIComponent(e.l)}" target="_blank" rel="noopener">${esc(e.l)}</a>` : esc(e.l.split(', ')[0])}` : ''}</small></div></li>`;
function apptCard(){
 const c = cal(); if (!c.on) return ''; const l = appts();
 return `<section class="card wide" id="appts"><h2>Appointments</h2>${l.length ? `<ul class="list">${l.slice(0, 2).map(e => apptRow(e)).join('')}</ul>` : '<p class="mute">Nothing coming up on the calendar.</p>'}${c.bad ? '<p class="mute">The calendar can’t be read right now, so this may be out of date. You can reconnect it in Settings.</p>' : ''}<div class="row">${l.length ? '<button class="btn alt" style="flex:1" data-a="sheet" data-v="appts">See them all</button>' : ''}<button class="btn alt" style="flex:1" data-a="asks">${after() ? 'Our questions' : 'Birth plan questions'}</button></div></section>`;
}
function sleepRow(){
 const s = asleep(), woke = Math.max(0, ...log('slp').map(e => e.end)), up = Date.now() - woke < DAY / 2;
 return `<div class="slp${s ? ' on' : ''}" id="slp">${ic(s ? 'nap' : 'sun')}<div class="g"><b>${s ? 'Isabella’s asleep' : up ? 'Isabella’s awake' : 'Isabella’s sleep'}</b><small>${s ? `<span data-len="${s}"></span>, since ${esc(clock(s))}` : up ? `For <span data-len="${woke}"></span>` : 'Tap when she dozes off'}</small></div><button class="btn" data-a="slp">${s ? 'She’s up' : 'Fell asleep'}</button></div>`;
}
/* hugs and notes: Dad sends them, Mom finds them at the top of Today */
function fromDad(){
 const l = notes().filter(e => Date.now() - e.t < (e.s ? 1 : 7) * DAY).slice(0, 3);
 return l.length ? `<section class="card rose wide" id="fromdad"><h2>From ${esc(mate())}</h2><ul class="list">${l.map(e => `<li><div class="g"><p class="${e.what === 'text' ? 'entry' : 'script'}">${esc(e.what === 'text' ? e.text : e.what === 'hug' ? 'A great big hug' : 'I love you')}</p><small>${e.s ? 'You sent love back · ' : ''}<span data-ago="${e.t}"></span></small></div>${e.s ? `<span class="loved" data-v="${esc(e._p)}">${ic('heart')}</span>` : `<button class="btn" data-a="love" data-v="${esc(e._p)}">${ic('heart')} Love it</button>`}</li>`).join('')}</ul></section>` : '';
}
function loveCard(){
 const l = notes()[0];
 return `<section class="card wide" id="love"><h2>Send ${esc(mama())} some love</h2><div class="three">${Object.entries(LOVE).map(([k, [n, i]]) => `<button class="tile" data-a="sendlove" data-v="${k}">${ic(i)}${n}</button>`).join('')}</div>${l && Date.now() - l.t < 2 * DAY ? `<ul class="list">${noteRow(l)}</ul>` : '<p class="mute">One tap, and it’s waiting at the top of her screen.</p>'}</section>`;
}
const noteRow = e => `<li><div class="g">${esc(noteText(e))}<small>${role() === 'partner' ? (e.s ? 'She loved it · ' : 'Sent · ') : e.s ? 'You loved it · ' : ''}<span data-ago="${e.t}"></span></small></div>${role() === 'partner' ? `<button class="e" data-a="del" data-v="${esc(e._p)}" aria-label="Remove ${esc(noteText(e))}">Remove</button>` : ''}</li>`;
function heavy(){
 if (role() !== 'mama') return '';
 const m = all(me() + '/moods').filter(x => has(x.mood)).sort((a, b) => b.t - a.t).slice(0, 7);
 if (m.filter(x => x.mood < 2).length < 3) return '';
 return `<section class="card rose wide"><h2>It’s been a heavy stretch</h2><p>Several of your check-ins have felt low. That’s common and it’s not your fault. If it has lasted two weeks or more, or it’s getting harder, please call your provider. You can also talk to someone right now, day or night.</p><a class="btn full" href="tel:18338526262">${ic('phone')} Call or text 1-833-852-6262</a><p class="mute">National Maternal Mental Health Hotline, free and confidential. In a crisis, call or text 988.</p></section>`;
}
function today(){
 if (role() === 'partner') return partnerToday();
 if (!after()) {
  return hero(hello(mama()), 'One thing at a time. You’re doing beautifully.') + `<main>${fromDad()}${alertCard()}
  <section class="card wide" id="lists"><h2>Getting ready</h2>${nextUp()}<button class="btn alt full" data-a="tab" data-v="lists">Bag, to-dos and birth plan</button></section>
  ${needsCard()}${apptCard()}
  <section class="card soft wide"><h2>When Isabella arrives</h2><p>Tap here and the app changes to feeds, diapers and your recovery. No rush at all, and either of you can do it.</p><button class="btn full" id="t-born" data-a="sheet" data-v="born">${ic('heart')} Isabella’s here</button></section></main>`;
 }
 const ci = log('in').find(e => e.by === 'mama' && dkey(e.t) === dkey(Date.now()));
 return hero(hello(mama()), 'Isabella has you. This is where you get looked after.') + `<main>${fromDad()}
 <section class="card wide" id="ci"><h2>How are you doing?</h2>${ci ? `<p>You checked in at ${esc(clock(ci.t))}. That’s plenty for today.</p><button class="btn alt full" data-a="sheet" data-v="checkin">Check in again</button>` : `<p class="mute">About ten seconds. Skip anything you like.</p><button class="btn full" id="t-ci" data-a="sheet" data-v="checkin">${ic('heart')} Check in</button>`}</section>
 ${heavy()}${quick()}${needsCard()}${apptCard()}${alertCard()}${recent()}</main>`;
}
function alertCard(){
 if (demo || !alertsAre || ['on', 'none'].includes(alertsAre) || LS.get('mi-noalerts')) return '';
 const m = role() === 'mama';
 return `<section class="card soft wide"><h2>${m ? `Know when ${esc(mate())} is on the way` : `Get a buzz when ${esc(mama())} needs you`}</h2>${alertsAre === 'install' ? '<p>First put this on your Home Screen: tap Share in Safari, then Add to Home Screen. Open it from there and this button will be ready.</p>' : alertsAre === 'blocked' ? '<p>Alerts are turned off for this app. You can allow them in your phone’s notification settings.</p>' : `<button class="btn full" data-a="alerts">Turn on alerts</button>`}<button class="btn txt" data-a="noalerts">Not on this phone</button></section>`;
}
const nextUp = () => { const n = items('bag').find(i => !i.done) || items('todo').find(i => !i.done); return `<p class="mute">${n ? `Next, if you feel like it: ${esc(n.text)}` : 'Everything on your lists is ticked.'}</p>`; };
const recent = () => `<section class="card wide"><h2>Lately</h2>${rows(log().filter(e => ['feed','dia','med','in','slp'].includes(e.k)).slice(0, 5), 'What you both log shows up here.')}</section>`;

function partnerToday(){
 const a = after(), open = log('need').filter(e => e.by === 'mama' && e.s < 2 && Date.now() - e.t < DAY).sort((x, y) => x.t - y.t), ci = log('in').find(e => Date.now() - e.t < DAY), t = [];
 if (ci) {
  if (ci.bleed === 4) t.push('Her bleeding is heavy enough to need a call now. Open Warning signs.');
  if (ci.pain >= 3) t.push(`Her pain is ${PAIN[ci.pain].toLowerCase()}. Check the medicine log with her, and offer to call her provider.`);
  if (ci.ate === 0) t.push('She hasn’t eaten yet. Bring her something easy.');
  if (ci.water === 0) t.push('Refill her water and put it within reach.');
  if (has(ci.sleep) && ci.sleep <= 1) t.push('She slept under 4 hours. Take Isabella so she can lie down.');
  if (has(ci.mood) && ci.mood < 2) t.push('She shared that today feels hard. Sit with her and just listen.');
 }
 return hero(hello(mate()), `Here’s how to look after ${mama()} today.`) + `<main>${alertCard()}
 <section class="card rose wide" id="reqs"><h2>${esc(mama())} is asking for</h2>${open.length ? `<ul class="list">${open.map(e => `<li><div class="g"><b>${esc(needText(e))}</b><small data-ago="${e.t}"></small></div>${e.s ? '' : `<button class="btn alt" data-a="needgo" data-v="${esc(e._p)}">On it</button>`}<button class="btn" data-a="needdone" data-v="${esc(e._p)}">Done</button></li>`).join('')}</ul>` : '<p>Nothing right now.</p>'}</section>
 ${t.length ? `<section class="card wide" id="help"><h2>What she needs today</h2><ul class="steps">${t.map(x => `<li>${esc(x)}</li>`).join('')}</ul><p class="mute">From her check-in <span data-ago="${ci.t}"></span>.</p></section>` : ''}
 ${loveCard()}${apptCard()}
 ${a ? quick() + recent() : `<section class="card wide"><h2>Getting ready</h2>${nextUp()}<button class="btn alt full" data-a="tab" data-v="lists">Bag, to-dos and birth plan</button></section><section class="card soft wide"><h2>When Isabella arrives</h2><button class="btn full" data-a="sheet" data-v="born">${ic('heart')} Isabella’s here</button></section>`}</main>`;
}

function timer(){
 const c = get('live/now')?.c, l = log('con'), hr = l.filter(e => Date.now() - e.t < HR);
 const gaps = hr.slice(0, -1).map((e, i) => e.t - hr[i+1].t), avg = a => a.reduce((x, y) => x + y, 0) / a.length, sess = l.filter(e => Date.now() - e.t < DAY);
 return hero('Contractions', '', 1) + `<main><section class="card" id="ctimer"><button class="big${c ? ' run' : ''}" id="t-con" data-a="con">${c ? `<b data-el="${c}"></b>Tap when it ends` : 'Tap when<br>one starts'}</button>
 ${c ? '<button class="btn txt" data-a="conx">Cancel, it wasn’t one</button>' : ''}
 <div class="stats"><div><b>${hr.length}</b><span>in the last hour</span></div><div><b>${hr.length ? mmss(avg(hr.map(e => e.end - e.t))) : '–'}</b><span>usual length</span></div><div><b>${gaps.length ? dur(avg(gaps)).replace('just now', '<1 min') : '–'}</b><span>start to start</span></div></div></section>
 <section class="card rose" id="when"><h2>When to call</h2>${S().whenCall ? `<p class="entry">${esc(S().whenCall)}</p>` : `<p>Ask ${your()} provider when to call about contractions, then write it here in their words.</p>`}<button class="btn txt" data-a="sheet" data-v="settings">${S().whenCall ? 'Change this' : 'Write it down'}</button>${call('Labor and delivery', S().ldPhone)}<p class="mute">Call right away, whatever the timer says, if ${your()} water breaks, there’s bleeding like a period, Isabella is moving less than usual, or something feels wrong.</p></section>
 <section class="card"><h2>Last 24 hours</h2>${rows(sess.slice(0, 30), 'None timed yet.')}</section>
</main>`;
}

function items(l){
 const o = [];
 ITEMS[l].forEach((text, i) => { const s = get(`items/${l}-${i}`); if (!s?.gone) o.push({id:`${l}-${i}`, l, text:s?.text || text, done:!!s?.done, o:i}); });
 all('items').forEach(s => { const id = s._p.split('/')[1]; if (s.own && s.l === l && !s.gone) o.push({id, l, text:s.text, done:!!s.done, own:1, o:s.t}); });
 return o.sort((a, b) => a.o - b.o);
}
function lists(){
 const tabs = after() ? ['ask', 'todo'] : ['bag', 'todo', 'plan'], cur = tabs.includes(seg) ? seg : tabs[0];
 return hero('Little lists', '', 1) + `<main>${after() ? `<button class="btn alt wide" data-a="tab" data-v="recovery">Back to recovery</button>` : ''}<div class="seg wide"><i class="thumb" style="--i:${tabs.indexOf(cur)};--c:${tabs.length}"></i>${tabs.map(t => `<button data-a="seg" data-v="${t}" aria-pressed="${t === cur}">${SHORT[t]}</button>`).join('')}</div>
 <section class="card wide" id="listc"><h2>${LISTN[cur]}</h2><ul class="list">${items(cur).map(i => `<li><button class="tick" data-a="tick" data-v="${esc(i.id)}" data-arg="${cur}" aria-pressed="${i.done}"><i>${ic('check')}</i><span>${esc(i.text)}</span></button><button class="e" data-a="sheet" data-v="item" data-arg="${cur}/${esc(i.id)}" aria-label="Edit ${esc(i.text)}">Edit</button></li>`).join('')}</ul><button class="btn alt full" data-a="sheet" data-v="item" data-arg="${cur}/">${ic('plus')} Add ${isQ(cur) ? 'a question' : 'something'}</button></section></main>`;
}

const inDay = (e, i) => dkey(e.t) === dkey(Date.now() - i * DAY);
function week(){ const f = log('feed').filter(e => e.how !== 'pump'), d = log('dia'); const n = S().birthT ? Math.min(7, Math.max(1, Math.round((new Date(dkey(Date.now()) + 'T12:00') - new Date(dkey(S().birthT) + 'T12:00')) / DAY) + 1)) : 7; const day = i => { const x = new Date(); return new Date(x.getFullYear(), x.getMonth(), x.getDate() - i).getTime(); }, hrs = ms => ms ? `${(ms / HR).toFixed(1).replace('.0', '')} h` : '–'; return [...Array(n)].map((_, i) => ({s:hrs(slept(day(i), day(i - 1))), n:i ? new Date(Date.now() - i * DAY).toLocaleDateString([], {weekday:'short', day:'numeric'}) : 'Today', f:f.filter(e => inDay(e, i)).length, w:d.filter(e => e.how !== 'dirty' && inDay(e, i)).length, d:d.filter(e => e.how !== 'wet' && inDay(e, i)).length})); }
function isabella(){
 const d1 = Date.now() - DAY, L = log(), f = L.filter(e => e.k === 'feed' && e.how !== 'pump' && e.t > d1).length, w = L.filter(e => e.k === 'dia' && e.how !== 'dirty' && e.t > d1).length, d = L.filter(e => e.k === 'dia' && e.how !== 'wet' && e.t > d1).length;
 const nurse = L.find(e => e.k === 'feed' && ['left','right','both'].includes(e.how)), rest = slept(d1, Date.now()), hist = L.filter(e => ['feed','dia','slp'].includes(e.k) && e.t > new Date(new Date().setHours(0,0,0,0)).getTime() - (daysShown - 1) * DAY);
 return hero('Isabella', S().birthT ? `Born ${new Date(S().birthT).toLocaleDateString([], {month:'long', day:'numeric', year:'numeric'})} at ${clock(S().birthT)}` : '', 1) + `<main>
 <section class="card wide"><div class="stats"><div><b>${f}</b><span>${f === 1 ? 'feed' : 'feeds'}</span></div><div><b>${w}</b><span>wet</span></div><div><b>${d}</b><span>dirty</span></div></div><p class="mute" style="text-align:center">In the last 24 hours${nurse ? `. Last nursed on ${nurse.how === 'both' ? 'both sides' : `the ${nurse.how}`}` : ''}</p>
 <div class="row"><button class="btn" style="flex:1" data-a="sheet" data-v="feed">${ic('bottle')} Feed</button><button class="btn" style="flex:1" data-a="sheet" data-v="dia">${ic('diaper')} Diaper</button></div></section>
 <section class="card" id="sleepc"><h2>Sleep</h2>${sleepRow()}${rest ? `<p>Slept ${esc(len(rest))} in the last 24 hours.</p>` : ''}<button class="btn alt full" data-a="sheet" data-v="slp"${asleep() ? ' data-arg="now">Fix the time' : `>${ic('plus')} Add an earlier sleep`}</button><p class="mute">For every sleep: on her back, in her own bed, on a firm, flat mattress with nothing else in it.</p></section>
 <section class="card"><h2>For the pediatrician</h2><table><thead><tr><th>Day</th><th>Feeds</th><th>Wet</th><th>Dirty</th><th>Sleep</th></tr></thead><tbody>${week().map(x => `<tr><td>${esc(x.n)}</td><td>${x.f}</td><td>${x.w}</td><td>${x.d}</td><td>${x.s}</td></tr>`).join('')}</tbody></table><button class="btn alt full" data-a="copy">Copy this week</button>${call('Pediatrician', S().pedPhone, 'Add the pediatrician’s number')}</section>
 <section class="card"><h2>Feeds, diapers and sleep</h2>${rows(hist, 'Nothing logged in these days.')}<button class="btn alt full" data-a="more">Show earlier days</button></section></main>`;
}

const REC = {
 vaginal:['Bleeding starts red and heavier, then gets lighter and paler over several weeks.','For soreness, wrap an ice pack in a cloth for the first day or so. A squeeze bottle of warm water helps when you pee.','Cramping while you nurse is common in the first days. It’s your uterus shrinking.','Drink water and eat fiber. Ask your provider about a stool softener.','If you can’t pee, or it burns, call your provider.'],
 csection:['Keep the incision clean and dry, and look at it once a day. Ask for help if you can’t see it.','Spreading redness, warmth, pus or an opening means call your provider today.','Ask your provider when you can lift anything heavier than Isabella, and when you can drive.','Hold a pillow against your tummy when you cough, laugh or stand up. Roll to your side before you sit up.','Short, slow walks help prevent blood clots.','You’ll still have vaginal bleeding. It gets lighter over several weeks.']
};
function moodChart(list){
 const by = {}; list.filter(m => has(m.mood)).sort((a, b) => a.t - b.t).forEach(m => by[dkey(m.t)] = m.mood);
 const days = [...Array(14)].map((_, i) => Date.now() - (13 - i) * DAY);
 return `<div class="mood" role="img" aria-label="Mood over the last 14 days: ${days.filter(d => dkey(d) in by).map(d => `${dayName(d)} ${MOODS[by[dkey(d)]]}`).join(', ') || 'no entries'}"><div><span>Lovely</span><span>Okay</span><span>Rough</span></div>${days.map(d => `<div>${dkey(d) in by ? `<i style="top:${92 - by[dkey(d)] * 21}%"></i>` : ''}</div>`).join('')}</div><div class="row sp mute"><span style="padding-left:52px">${esc(new Date(days[0]).toLocaleDateString([], {month:'short', day:'numeric'}))}</span><span>Today</span></div>`;
}
function recovery(){
 const mine = role() === 'mama', moods = mine ? all(me() + '/moods') : log('in'), any = moods.some(m => has(m.mood)), ty = S().birthType, meds = all('meds').filter(m => !m.gone);
 return hero(mine ? 'Your recovery' : `${mama()}’s recovery`, '', 1) + `<main>
 <section class="card" id="moodc"><h2>Mood, last two weeks</h2>${any ? moodChart(moods) : `<p class="mute">${mine ? 'Your check-ins will show here. Days you skip just stay blank.' : `Moods are private unless ${esc(mama())} shares them.`}</p>`}${mine ? `<p class="mute">The app shows this only to you. A mood is shared only when you tick the box on that check-in.</p><button class="btn full" data-a="sheet" data-v="checkin">${ic('heart')} Check in</button>` : ''}</section>
 <section class="card" id="medc"><h2>Medicines</h2>${meds.length ? `<ul class="list">${meds.map(m => { const l = log('med').find(e => e.mid === m._p.split('/')[1]); return `<li><div class="g"><b>${esc(m.name)}</b>${m.dose ? `, ${esc(m.dose)}` : ''}<small>${l ? `Last taken ${esc(stamp(l.t))}` : 'Not taken yet'}${m.every && l ? `. Your spacing: ${esc(stamp(l.t + m.every * HR))} or later` : ''}</small></div><button class="e" data-a="sheet" data-v="medset" data-arg="${esc(m._p)}" aria-label="Edit ${esc(m.name)}">Edit</button></li>`; }).join('')}</ul>` : '<p class="mute">Add each medicine once, then log it with a tap.</p>'}<button class="btn full" data-a="sheet" data-v="med">${ic('pill')} Log medicine</button><p class="mute">Different medicines can share an ingredient, such as acetaminophen. Check labels, and ask a pharmacist if unsure.</p></section>
 <section class="card"><h2>${ty === 'csection' ? 'After a C-section' : ty === 'vaginal' ? 'After a vaginal birth' : 'Healing well'}</h2>${ty && !mine ? `<p class="mute">Written for ${esc(mama())}, so you know what to expect.</p>` : ''}${ty ? `<ul class="steps">${REC[ty].map(x => `<li>${x}</li>`).join('')}</ul>` : '<p>Choose the type of birth to see the right notes.</p>'}<button class="btn txt" data-a="sheet" data-v="born">${ty ? 'Change birth details' : 'Choose now'}</button></section>
 <section class="card rose"><h2>What ${your()} provider said</h2>${S().notes ? `<p class="entry">${esc(S().notes)}</p>` : '<p>Discharge instructions, follow-up dates, anything to remember. Theirs always beat general advice.</p>'}<button class="btn alt full" data-a="sheet" data-v="notes">${S().notes ? 'Change' : 'Write it down'}</button>${call('Provider', S().docPhone, 'Add the provider’s number')}<p class="mute">It’s usual to talk with a provider in the first 3 weeks and have a full checkup by 12 weeks.</p></section>
 <section class="card"><h2>Questions and to-dos</h2><p class="mute">${items('ask').filter(i => !i.done && i.own).slice(0, 2).map(i => esc(i.text)).join('<br>') || 'Jot things down before a visit.'}</p><button class="btn alt full" data-a="tab" data-v="lists">Open lists</button></section>
 <section class="card"><h2>Past check-ins</h2>${rows(log('in').slice(0, 7), 'None yet.')}</section></main>`;
}

let keptShown = 3;
function kept(){
 const l = notes().filter(e => e.what === 'text');
 return l.length ? `<section class="card wide" id="kept"><h2>${role() === 'partner' ? `Your notes to ${esc(mama())}` : `Notes from ${esc(mate())}`}</h2><ul class="list">${l.slice(0, keptShown).map(noteRow).join('')}</ul>${l.length > keptShown ? '<button class="btn alt full" data-a="morenotes">Show older notes</button>' : ''}</section>` : '';
}
let momentsShown = 12;
const files = e => (e.m || []).flatMap(x => [x.f, x.p]).filter(Boolean), other = () => role() === 'mama' ? mate() : mama();
const mineToo = e => demo ? e.by === role() : e.u === uid;
function grid(e){
 const m = e.m || [], n = m.length; if (!n) return '';
 return `<div class="grid g${Math.min(n, 4)}">${m.slice(0, 4).map((x, i) => `<button class="ph" data-a="view" data-v="${esc(e._p)}" data-arg="${i}" aria-label="Open ${x.v ? 'video' : 'photo'} ${i + 1} of ${n}"${n === 1 ? ` style="aspect-ratio:${Math.min(1.6, Math.max(.8, (+x.w || 1) / (+x.h || 1))).toFixed(3)}"` : ''}><img alt="" data-ph="${esc(x.p || '')}">${i === 3 && n > 4 ? `<b>+${n - 4}</b>` : x.v ? `<i class="go">${ic('play')}</i>` : ''}</button>`).join('')}</div>`;
}
function journal(){
 const l = all('journal').filter(e => e.t).sort((a, b) => b.t - a.t);
 return hero('Little moments', '', 1) + `<main><section class="card rose wide" id="jr"><p>Photos and videos of the little things. You both see everything you add here.</p><button class="btn full" data-a="sheet" data-v="entry">${ic('plus')} Add a moment</button></section>${upCard()}${kept()}
 ${l.slice(0, momentsShown).map(e => `<article class="card">${grid(e)}${e.text ? `<p class="entry">${esc(e.text)}</p>` : ''}<div class="row sp"><span class="mute">${esc(who(e.by))} · ${esc(dayName(e.t))}</span>${mineToo(e) ? `<button class="btn txt" data-a="sheet" data-v="entry" data-arg="${esc(e._p)}">Edit</button>` : ''}</div></article>`).join('') || '<p class="mute wide" style="text-align:center">Your first moment will go here.</p>'}${l.length > momentsShown ? '<button class="btn alt full wide" data-a="moremoments">Show older moments</button>' : ''}</main>`;
}

function signs(){
 const a = after(), ul = x => `<ul class="steps">${x.map(i => `<li>${i}</li>`).join('')}</ul>`;
 return hero('Warning signs', 'If something feels wrong, call. You never need to be sure.', 1) + `<main>
 <section class="card wide" style="background:var(--deep);color:var(--ondeep)"><h2>Call 911 now</h2>${ul(['Chest pain, or trouble breathing','A seizure','Fainting, or bleeding that won’t slow down','Thoughts of hurting yourself or Isabella, when you might act on them', ...(a ? ['Isabella is struggling to breathe, looks blue, or won’t wake up'] : [])])}<a class="btn full" style="background:var(--card);color:var(--ink)" href="tel:911">${ic('phone')} Call 911</a><p>Say: “${mom() ? (a ? 'I just had a baby.' : 'I’m pregnant.') : (a ? 'She just had a baby.' : 'She’s pregnant.')}” It changes how they help ${mom() ? 'you' : 'her'}.</p></section>
 <section class="card"><h2>Mom: get care right away</h2>${ul([...(a ? ['Soaking a pad in an hour, or clots bigger than an egg','Discharge that smells bad','An incision or tear that’s red, open, oozing or more painful'] : ['Isabella has stopped moving or is moving less than usual','Bleeding like a period, or fluid leaking']),'A headache that won’t go away or keeps getting worse','Blurry vision, flashes of light or blind spots','A temperature of 100.4°F (38°C) or higher','Very swollen hands or face','Swelling, redness or pain in one leg or arm','Dizziness that keeps coming back','A racing or pounding heart','Severe belly pain that doesn’t stop','Can’t keep fluids down, or nothing to drink for 8 hours','Tiredness so strong that sleep doesn’t help'])}<p class="mute">These can happen up to a year after birth.</p>${a ? call('Provider', S().docPhone, 'Add the provider’s number') : call('Labor and delivery', S().ldPhone)}</section>
 ${a ? `<section class="card"><h2>Isabella: call the pediatrician now</h2>${ul(['A temperature of 100.4°F (38°C) or higher, taken rectally. Under 3 months, this always needs a call right away','Hard to wake, or too sleepy to feed','Refusing several feeds in a row','Far fewer wet diapers than usual','Yellow skin or eyes','Forceful vomiting after more than one feed','Crying that nothing settles'])}<p class="mute">Don’t give fever medicine before talking to the doctor.</p>${call('Pediatrician', S().pedPhone, 'Add the pediatrician’s number')}</section>` : ''}
 <p class="mute wide">Based on the <a href="https://www.cdc.gov/hearher/maternal-warning-signs/">CDC’s urgent maternal warning signs</a> and <a href="https://www.healthychildren.org/English/health-issues/conditions/fever/Pages/when-to-call-the-pediatrician.aspx">American Academy of Pediatrics fever advice</a>. It can’t list everything, and your own provider’s advice comes first. This app doesn’t call for help.</p></main>`;
}

function gate(){
 if (state === 'loading' || (state === 'open' && !instant && !get('settings/main') && !ok.has('settings/main') && !(late && role()))) return `<div${signing ? '' : ' class="boot"'}>${hero('Isabella', late ? 'Your notes can’t be reached yet. Check the connection. It will keep trying.' : 'Opening your notes')}</div>`;
 if (state === 'login') return hero('Isabella', 'A soft little place for the three of us.') + `<main><form class="card wide" data-f="login"><h2>Sign in</h2><div><label class="f" for="f-email">Email</label><input type="email" id="f-email" name="email" autocomplete="username" autocapitalize="none" required></div><div><label class="f" for="f-pw">Password</label><input type="password" id="f-pw" name="pw" autocomplete="current-password" required></div><div class="err" role="alert"></div><button class="btn full" type="submit">Sign in</button><p class="mute">You only do this once on each phone.</p></form><button class="btn alt wide" data-a="tourmenu">Try practice mode first</button></main>`;
 if (state === 'notmember') return hero('Isabella', 'Almost there.') + `<main><section class="card wide"><h2>This account isn’t connected yet</h2><p>The sign-in worked, but this account hasn’t been added to the family.</p><button class="btn alt full" data-a="reload">Check again</button><button class="btn txt" data-a="signout">Sign out</button></section></main>`;
 if (state === 'offline') return hero('Isabella', 'No connection right now.') + `<main><section class="card wide"><h2>Can’t reach your notes</h2><p>Connect to the internet and try again. For anything urgent, call. Don’t wait for the app.</p><button class="btn full" data-a="reload">Try again</button><a class="btn alt full" href="tel:911">${ic('phone')} Call 911</a></section></main>`;
 if (!role()) { if (!ok.has(me()) && !late) return hero('Isabella', 'Opening your notes') + '<main></main>';
  return hero('Isabella', 'A soft little place for the three of us.') + `<main><section class="card wide"><h2>Who’s using this phone?</h2><button class="btn full" data-a="role" data-v="mama">${ic('heart')} I’m Mom</button><button class="btn alt full" data-a="role" data-v="partner">${ic('star')} I’m Dad</button></section></main>`; }
 return '';
}

/* ---------- render ---------- */
const TABS = () => after() ? [['today','Today','home'],['isabella','Isabella','bottle'],['recovery','Recovery','heart'],['journal','Journal','book']] : [['today','Today','home'],['timer','Timer','timer'],['lists','Lists','list'],['journal','Journal','book']];
const VIEWS = {today, timer, lists, isabella, recovery, journal, signs};
let lastHtml = '', lastView = '', lastBar = '', enterAt = -1e4, enterT;
/* The bar lives outside the redrawn page, so its highlight can glide between tabs. */
function drawBar(show){
 const bar = $('#nav'), was = bar.hidden; bar.hidden = !show; if (!show) return;
 const T = TABS(), i = T.findIndex(([k]) => k === tab || (k === 'recovery' && tab === 'lists')), html = `<i class="pill"></i>${T.map(([k, n, p]) => `<button data-a="tab" data-v="${k}" id="n-${k}">${ic(p)}${n}</button>`).join('')}`;
 const fresh = html !== lastBar; if (fresh) { bar.innerHTML = html; lastBar = html; }
 const pill = bar.firstChild, old = pill.style.getPropertyValue('--i'), hid = bar.classList.contains('off');
 bar.querySelectorAll('button').forEach((b, n) => n === i ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
 bar.classList.toggle('off', i < 0);
 if (i >= 0 && old !== String(i)) {
  if (fresh || hid || calm()) { pill.style.transition = 'none'; pill.style.setProperty('--i', i); pill.offsetWidth; pill.style.transition = ''; }
  else { pill.style.setProperty('--i', i); move(pill, [{scale:'1 1'}, {scale:'1.14 .9', offset:.3}, {scale:'1 1'}], 480, 'ease-out'); }
 }
 if (was) move(bar, [{translate:'0 130px'}, {translate:'0 0'}], 650, SPRING);
}
const rowKey = li => { const b = li.querySelector('[data-v]'); return b ? `${b.dataset.v} ${b.dataset.arg || ''}` : ''; };
function render(){
 const g = demo ? '' : gate();
 if (!g && !after() && ['isabella','recovery'].includes(tab)) tab = 'today';
 if (!g && after() && tab === 'timer') tab = 'today';
 const home = tab === 'today' || tab === 'signs'; // the only places the Warning signs button shows; on its own page it closes it
 const top = g ? '' : `${demo ? `<div class="prac"><span style="flex:1">Practice mode. Nothing here is saved.</span>${tour ? '' : `<button data-a="side">See ${esc(role() === 'mama' ? mate() : mama())}’s side</button>`}<button data-a="leave">Leave</button></div>` : ''}<header class="top">${home ? `<button class="warn" id="t-warn" data-a="warn" aria-expanded="${tab === 'signs'}">${ic(tab === 'signs' ? 'x' : 'alert')} Warning signs</button>` : ''}<div>${demo ? (tour ? '' : `<button data-a="flip">${after() ? 'See before birth' : 'See after birth'}</button>`) : `<button class="sq" data-a="sheet" data-v="settings" aria-label="Settings">${ic('gear')}</button>`}</div></header>`;
 const wait = db && !demo ? cloud.pending() : 0;
 const note = !g && wait ? `<div class="prac"><span>Saved on this phone. ${wait} change${wait > 1 ? 's' : ''} will sync when you’re back online.</span></div>` : !g && !demo && late && !ok.has('settings/main') ? '<div class="prac"><span>Can’t reach the latest notes. These may be out of date.</span></div>' : '';
 const html = top + note + (g || VIEWS[tab]());
 drawBar(!g);
 if (html !== lastHtml) {
  const f = document.activeElement, key = f?.dataset?.a && $('#app').contains(f) ? `[data-a="${f.dataset.a}"]${f.dataset.v ? `[data-v="${CSS.escape(f.dataset.v)}"]` : ''}` : null;
  const app = $('#app'), now = performance.now(), view = [demo ? role() : 0, g ? state + !!role() : tab, after()].join(), same = view === lastView, had = same && new Set([...app.querySelectorAll('.list li')].map(rowKey));
  if (!same) { lastView = view; enterAt = now; clearTimeout(enterT); enterT = setTimeout(() => app.classList.remove('in'), 950); }
  app.classList.toggle('in', now - enterAt < 900); app.style.setProperty('--off', Math.round(now - enterAt) + 'ms'); app.style.setProperty('--sync', -(Date.now() % 3600) + 'ms');
  app.innerHTML = html; lastHtml = html;
  if (same && now - enterAt > 900) { const add = [...app.querySelectorAll('.list li')].filter(li => !had.has(rowKey(li))); if (add.length < 4) add.forEach(li => move(li, [{opacity:0, translate:'0 -10px', scale:.97}, {opacity:1, translate:'0 0', scale:1}], 450, SMOOTH)); }
  if (fx) { if (now - fx.t < 1500) move($(fx.sel), POP, 500, SPRING); fx = null; }
  if (key) $('#app').querySelector(key)?.focus({preventScroll:true});
  loadPhotos();
 }
 const n = !demo && role() === 'partner' ? log('need').filter(e => e.by === 'mama' && e.s === 0 && Date.now() - e.t < DAY).length : 0;
 document.title = (n ? `(${n}) ` : '') + 'Isabella';
 tick(); spot(); newNote(); freshCal(); upBar();
}
/* a few hearts the first time she sees something from Dad */
function newNote(){
 const n = !demo && db && role() === 'mama' && tab === 'today' && !document.hidden && notes()[0]; if (!n || n.s || n.t <= +(LS.get('mi-note') || 0)) return;
 LS.set('mi-note', String(n.t)); if (!dlg.open && Date.now() - n.t < 7 * DAY) petals(12);
}
function tick(){
 const n = Date.now();
 document.querySelectorAll('[data-el]').forEach(e => { const t = mmss(n - e.dataset.el); if (e.textContent !== t) e.textContent = t; });
 document.querySelectorAll('[data-len]').forEach(e => { const t = len(n - e.dataset.len); if (e.textContent !== t) e.textContent = t; });
 document.querySelectorAll('[data-ago]').forEach(e => { const t = ago(+e.dataset.ago); if (e.textContent !== t) e.textContent = t; });
}
let lastMin = 0;
setInterval(() => { tick(); window.look?.(); const m = Math.floor(Date.now() / MIN); if (m !== lastMin) { lastMin = m; if (db) watchMonth(ym(Date.now())); render(); loadPhotos(); } }, 1000);

const pics = new Map(), pulling = new Map(); // small pictures already opened on this screen
function pic(p){
 if (pics.has(p) || demo || !p) return Promise.resolve(pics.get(p));
 if (!pulling.has(p)) pulling.set(p, cloud.media(p).then(b => { if (b) pics.set(p, URL.createObjectURL(b)); return pics.get(p); }).finally(() => pulling.delete(p)));
 return pulling.get(p);
}
function loadPhotos(){
 for (const i of document.querySelectorAll('img[data-ph]:not([src])')) {
  const p = i.dataset.ph, u = pics.get(p); if (u) { i.src = u; continue; }
  pic(p).then(x => { if (x && i.isConnected && !i.src) { i.src = x; move(i, [{opacity:0}, {opacity:1}], 400, 'ease-out'); } });
 }
}
const draw = (src, w, h, side, q) => { const k = Math.min(1, side / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); c.getContext('2d').drawImage(src, 0, 0, c.width, c.height); return new Promise(r => c.toBlob(b => { const o = b && {blob:b, w:c.width, h:c.height}; c.width = c.height = 0; r(o); }, 'image/jpeg', q)); };
async function shrink(file, side, q){
 const url = URL.createObjectURL(file);
 try { const im = await new Promise((r, j) => { const x = new Image(); x.onload = () => r(x); x.onerror = j; x.src = url; }); return await draw(im, im.naturalWidth, im.naturalHeight, side, q); }
 catch { return null; } finally { URL.revokeObjectURL(url); }
}
/* a still from the start of a video, for the page */
async function still(file){
 const url = URL.createObjectURL(file), v = document.createElement('video'), on = n => new Promise((r, j) => { v.addEventListener(n, r, {once:true}); v.addEventListener('error', j, {once:true}); setTimeout(j, 6000); });
 v.muted = true; v.playsInline = true; v.preload = 'auto';
 try { const a = on('loadeddata'); v.src = url; v.load(); v.play().catch(() => {}); await a; v.pause(); const b = on('seeked'); v.currentTime = Math.min(.1, (v.duration || 1) / 2); await b; return await draw(v, v.videoWidth, v.videoHeight, 900, .8); }
 catch { return v.videoWidth ? {w:v.videoWidth, h:v.videoHeight} : null; } finally { v.removeAttribute('src'); v.load(); URL.revokeObjectURL(url); }
}

/* ---------- little moments: choosing, sharing and looking ---------- */
const MOST = 20, VIDMAX = 50e6, ROOM = 9e8; // the free storage is 1 GB in all, so stop a little before it
let pick = null, up = null;
const isVid = f => /^video\//.test(f.type) || /\.(mov|mp4|m4v|webm)$/i.test(f.name);
function drawPicks(){
 const b = $('#picks'); if (!b || !pick) return;
 b.innerHTML = pick.list.map((x, i) => `<div class="pk${x.busy ? ' busy' : ''}"><img alt=""${x.url ? ` src="${x.url}"` : ` data-ph="${esc(x.p || '')}"`}>${x.v && !x.busy ? `<i class="go">${ic('play')}</i>` : ''}<button type="button" data-a="unpick" data-v="${i}" aria-label="Remove ${x.v ? 'video' : 'photo'} ${i + 1}">${ic('x')}</button></div>`).join('');
 const l = $('.pickbtn'); l.classList.toggle('hero2', !pick.list.length); l.querySelector('span').textContent = pick.list.length ? 'Add more' : 'Choose photos or videos'; loadPhotos();
}
function addFiles(fs){
 const p = pick, err = $('#sheet .err'); if (!p || !fs.length) return; cur.touched = true; err.textContent = '';
 const say = t => { if (pick === p) err.textContent = t; }, room = MOST - p.list.length; if (fs.length > room) { say(`A moment can hold up to ${MOST} photos and videos.`); fs = fs.slice(0, Math.max(0, room)); }
 const xs = fs.map(file => ({file, v:isVid(file) ? 1 : 0, busy:1, mem:{}})).filter(x => { if (x.v && x.file.size > VIDMAX) { say(`That video is ${Math.round(x.file.size / 1e6)} MB, and the most is ${VIDMAX / 1e6} MB. Trim it in Photos, then try again.`); return false; } return true; });
 p.list.push(...xs); drawPicks();
 p.job = p.job.then(async () => { for (const x of xs) { // one at a time, so big photos don’t overwhelm the phone
  if (pick !== p) return; if (!p.list.includes(x)) continue;
  const r = x.v ? await still(x.file) : await shrink(x.file, 900, .8);
  if (!x.v && !r) { p.list = p.list.filter(y => y !== x); say('One of those photos couldn’t be read, so it was left out.'); }
  else { Object.assign(x, {busy:0, w:r?.w || 1, h:r?.h || 1, blob:r?.blob, url:r?.blob ? URL.createObjectURL(r.blob) : ''}); p.urls.push(x.url); }
  if (pick === p) drawPicks();
 } });
}
const used = () => all('journal').reduce((n, e) => n + (e.m || []).reduce((a, x) => a + (+x.z || 0), 0), 0);
const plain = x => ({f:x.f, p:x.p || '', v:x.v ? 1 : 0, w:x.w, h:x.h, z:x.z || 0});
const upCard = () => demo || !up ? '' : `<section class="card wide" id="up" aria-live="polite">${up.err ? `<h2>That didn’t go through</h2><p>${esc(up.err)}</p><button class="btn full" data-a="upagain">Try again</button><button class="btn txt" data-a="updrop">Don’t share it</button>` : `<h2>Sharing with ${esc(other())}</h2><div class="bar" role="progressbar" aria-label="Sharing"><i></i></div><p class="mute">Keep the app open until this finishes.</p><button class="btn txt" data-a="updrop">Cancel</button>`}</section>`;
const upBar = () => { const i = $('#up .bar i'); if (i && up) i.style.scale = `${up.pct.toFixed(3)} 1`; };
async function share(){
 const u = up; if (!u || (u.ctl && !u.err)) return; u.err = ''; u.ctl = new AbortController(); render();
 let lock; try { lock = await navigator.wakeLock?.request('screen'); } catch {}
 try {
  const fresh = u.list.filter(x => x.file), sig = u.ctl.signal;
  for (const [i, x] of fresh.entries()) {
   if (x.ok) continue; const tell = n => { u.pct = (i + n) / fresh.length; if (up === u) upBar(); }; tell(.02);
   const full = x.v ? x.file : (await shrink(x.file, 2048, .86))?.blob; if (!full) throw {lost:1}; if (sig.aborted) return;
   const type = x.v ? /webm/.test(x.file.type) ? 'video/webm' : /mp4/.test(x.file.type) || /\.(mp4|m4v)$/i.test(x.file.name) ? 'video/mp4' : 'video/quicktime' : 'image/jpeg', key = x.key ||= newId();
   x.f = `${u.id}/${key}.${{'image/jpeg':'jpg', 'video/mp4':'mp4', 'video/webm':'webm'}[type] || 'mov'}`; x.p = x.blob ? `${u.id}/${key}-s.jpg` : ''; x.z = full.size + (x.blob?.size || 0);
   cloud.bin.add([x.f, x.p].filter(Boolean), DAY); // tidied up tomorrow if this never finishes
   if (x.blob) { await cloud.upload(x.p, x.blob, 'image/jpeg', null, sig, {}); cloud.keepMedia(x.p, x.blob); if (!pics.has(x.p)) pics.set(x.p, URL.createObjectURL(x.blob)); }
   await cloud.upload(x.f, full, type, n => tell(.05 + .95 * n / full.size), sig, x.mem); if (!x.v) cloud.keepMedia(x.f, full);
   x.ok = 1; tell(1);
  }
  if (up !== u) return;
  const doc = {t:u.t, by:u.by, u:uid, text:u.text, m:u.list.map(plain), ...(u.ed && {ed:1})};
  try { await queued(u.path, () => db.doc(u.path).set(doc)); } catch (e) { throw e?.code === 'invalid_argument' ? {no:1} : {net:1}; } // straight to the real notes, even if practice mode is open now
  if (up !== u) { if (u.isNew) await queued(u.path, () => db.doc(u.path).delete()); return; } // cancelled at the last moment
  cloud.bin.out(fresh.flatMap(x => [x.f, x.p]));
  if (!u.ed) cloud.notify(u.path); // edits stay quiet
  if (u.gone.length) cloud.bin.add(files({m:u.gone}), 0);
  if (up === u) up = null; toast(`Shared with ${other()}`); render();
 } catch (e) {
  if (e?.stop || up !== u) return;
  u.net = !!e?.net; u.err = e?.full ? 'The storage is full. Delete a few older videos, then try again.' : e?.big ? 'One of the videos is too big. Trim it in Photos and add it again.' : e?.no ? 'This account can’t share right now. Try signing out and in again.' : e?.lost ? 'The phone couldn’t open one of the photos again. Please add them once more.' : 'The connection dropped. It’s still here, as long as the app stays open.'; render();
 } finally { lock?.release?.().catch(() => {}); }
}
function dropUp(){ const u = up; up = null; u.ctl.abort(); cloud.bin.add(u.list.filter(x => x.file && x.f).flatMap(x => [x.f, x.p]).filter(Boolean), MIN); }
addEventListener('online', () => { if (up?.err && up.net) share(); loadPhotos(); });

/* full screen, swipe between them */
const viewer = $('#viewer'); let seen = null;
function openView(p, at){
 const e = get(p), m = e?.m; if (!m?.length) return; at = Math.min(at || 0, m.length - 1);
 viewer.innerHTML = `<div class="reel">${m.map((x, i) => `<div>${x.v ? `<video controls playsinline preload="none" aria-label="Video ${i + 1} of ${m.length}"></video>` : `<img alt="Photo ${i + 1} of ${m.length}">`}</div>`).join('')}</div><div class="vt"><span></span><button data-a="unview" aria-label="Close">${ic('x')}</button></div>`;
 const me = seen = {m, at:-1, urls:[], got:new Set()}, reel = viewer.firstChild; viewer.showModal(); viewer.focus(); reel.scrollLeft = at * reel.clientWidth;
 const load = async i => {
  const x = m[i], el = reel.children[i]?.firstChild; if (!x || me.got.has(i)) return; me.got.add(i);
  const small = await pic(x.p); if (seen !== me) return; if (small) x.v ? el.poster = small : el.src ||= small;
  if (x.v) { el.src = demo ? pics.get(x.f) || '' : await cloud.stream(x.f); return; }
  if (demo) { el.src = pics.get(x.f) || small; return; }
  const b = await cloud.media(x.f); if (seen !== me) return; if (!b) { me.got.delete(i); return; } const u = URL.createObjectURL(b); me.urls.push(u); el.src = u;
 };
 const land = () => { const i = Math.round(reel.scrollLeft / (reel.clientWidth || 1)); if (seen !== me || i === me.at) return; me.at = i; viewer.querySelector('.vt span').textContent = m.length > 1 ? `${i + 1} of ${m.length}` : ''; viewer.querySelectorAll('video').forEach((v, k) => { if (reel.children[i] !== v.parentNode) v.pause(); }); load(i).then(() => { load(i + 1); load(i - 1); }); };
 reel.addEventListener('scroll', land, {passive:true}); land();
}
function closeView(){ if (!viewer.open) return; viewer.querySelectorAll('video').forEach(v => { v.pause(); v.removeAttribute('src'); v.load(); }); const s = seen; seen = null; viewer.close(); viewer.innerHTML = ''; s?.urls.forEach(u => URL.revokeObjectURL(u)); }
viewer.addEventListener('cancel', e => { e.preventDefault(); closeView(); });

/* ---------- the day she arrives ---------- */
function petals(many = 26){
 if (calm()) return; const b = document.createElement('div'), r = n => Math.random() * n; b.className = 'petals'; b.setAttribute('aria-hidden', 'true');
 b.innerHTML = [...Array(many)].map((_, i) => `<i style="left:${(i * 101 / many + r(3)).toFixed(1)}%;--d:${r(1.8).toFixed(2)}s;--x:${Math.round(r(120) - 60)}px;--r:${Math.round(r(360) - 180)}deg;--s:${Math.round(16 + r(18))}px">${i % 3 ? ic('heart') : '<svg viewBox="0 0 60 60"><use href="#rose"/></svg>'}</i>`).join('');
 document.body.append(b); setTimeout(() => b.remove(), 6800);
}

/* ---------- toast ---------- */
let tt;
function toast(msg, label, fn){
 const t = $('#toast'); t.getAnimations().forEach(a => a.cancel()); try { t.popover = 'manual'; if (t.matches(':popover-open')) t.hidePopover(); t.showPopover(); } catch {} t.textContent = msg; clearTimeout(tt);
 if (label) { const b = document.createElement('button'); b.textContent = label; b.onclick = () => { t.textContent = ''; fn(); }; t.append(b); }
 move(t, [{opacity:0, scale:.8, translate:'-50% 14px'}, {opacity:1, scale:1, translate:'-50% 0'}], 500, SPRING);
 tt = setTimeout(() => { const a = move(t, [{opacity:1, scale:1}, {opacity:0, scale:.92}], 200, 'ease-in'); if (a) a.onfinish = () => { t.textContent = ''; }; else t.textContent = ''; }, label ? 7000 : 3500);
}

/* ---------- sheets ---------- */
const dlg = $('#sheet'); let cur = null; dlg.tabIndex = viewer.tabIndex = -1; // pop-ups take the focus themselves, or Safari draws a ring around the X
const head = t => `<div class="hd"><h2 id="sh">${esc(t)}</h2><button type="button" data-a="close" aria-label="Close">${ic('x')}</button></div>`;
const chips = (name, legend, opts, val, cls) => `<fieldset><legend>${legend}</legend><div class="chips ${cls || ''}">${opts.map(([v, l]) => `<label><input type="radio" name="${name}" value="${esc(v)}"${String(v) === String(val) ? ' checked' : ''}><span>${l}</span></label>`).join('')}</div></fieldset>`;
const field = (name, label, val, type, extra) => `<div><label class="f" for="f-${name}">${label}</label>${type === 'area' ? `<textarea id="f-${name}" name="${name}" ${extra || ''}>${esc(val)}</textarea>` : `<input id="f-${name}" name="${name}" type="${type || 'text'}" value="${esc(val)}" ${extra || ''}>`}</div>`;
const when = (t, label) => `<fieldset><legend>${label || 'When'}</legend><div class="chips">${[['0','Now'],['15','15 min ago'],['30','30 min ago'],['60','1 hour ago'],['pick','Pick a time']].map(([v, l]) => `<label><input type="radio" name="w" value="${v}"${(t ? 'pick' : '0') === v ? ' checked' : ''}><span>${l}</span></label>`).join('')}</div><div class="pick"><input type="datetime-local" name="wt" id="f-wt" aria-label="Date and time" value="${localDT(t || Date.now())}"></div></fieldset>`;
const getT = (v, old) => { if (v.w !== 'pick') return Date.now() - v.w * MIN; if (old && v.wt === localDT(old)) return old; const t = new Date(v.wt).getTime(); return t && t <= Date.now() + MIN ? t : NaN; };
const foot = (label, arg) => `<div class="err" role="alert"></div><button class="btn full" type="submit">${label}</button>${arg ? `<button class="btn txt" type="button" data-a="del" data-v="${esc(arg)}">Delete this</button>` : ''}`;
const hint = () => demo ? '<p class="mute">Practice: pick anything you like, then save.</p>' : '';
const num = v => has(v) ? Number(v) : null;
const FUT = 'That time is in the future. Pick an earlier one.';

const SH = {
 feed: a => { const e = a ? get(a) : {}, u = e.unit || S().unit || 'oz'; return `<form data-f="feed">${head(a ? 'Edit feed' : 'Log a feed')}${hint()}${chips('how', 'How', [['left','Left'],['right','Right'],['both','Both sides'],['bottle','Bottle'],['pump','Pumped']], e.how)}${chips('min', 'Minutes, if nursing', [5,10,15,20,30].map(x => [x, x]), e.min)}${field('amt', `Amount in ${u}, if bottle or pumped`, e.amt || '', 'number', 'min="0" step="any" inputmode="decimal"')}${when(e.t, 'When it started')}${foot('Save', a)}</form>`; },
 dia: a => { const e = a ? get(a) : {}; return `<form data-f="dia">${head(a ? 'Edit diaper' : 'Log a diaper')}${hint()}${chips('how', 'What was it?', [['wet','Wet'],['dirty','Dirty'],['both','Both']], e.how)}${when(e.t)}${foot('Save', a)}</form>`; },
 med: a => { const e = a ? get(a) : {}, m = all('meds').filter(x => !x.gone); return `<form data-f="med">${head(a ? 'Edit medicine' : 'Log medicine')}${hint()}${a ? `<p><b>${esc(desc(e))}</b></p>` : chips('mid', 'Which one?', [...m.map(x => { const id = x._p.split('/')[1], l = log('med').find(y => y.mid === id); return [id, `<span style="all:unset">${esc(x.name)}${x.dose ? `, ${esc(x.dose)}` : ''}${l ? `<br><small>last ${esc(stamp(l.t))}</small>` : ''}</span>`]; }), ['new', 'A new one']], m.length ? '' : 'new') + `<div class="newmed">${field('name', 'Name', '', 'text', 'maxlength="60" autocomplete="off"')}${field('dose', 'Dose, from the label', '', 'text', 'maxlength="40" autocomplete="off"')}${field('every', 'Hours to wait between doses, from the label or your provider', '', 'number', 'min="0" max="72" step="any" inputmode="decimal"')}</div>`}${when(e.t)}${foot('Save', a)}</form>`; },
 medset: a => { const m = get(a) || {}; return `<form data-f="medset">${head('Edit medicine')}${field('name', 'Name', m.name, 'text', 'maxlength="60" required')}${field('dose', 'Dose, from the label', m.dose, 'text', 'maxlength="40"')}${field('every', 'Hours to wait between doses, from the label or your provider', m.every || '', 'number', 'min="0" max="72" step="any" inputmode="decimal"')}${foot('Save')}<button class="btn txt" type="button" data-a="medgone" data-v="${esc(a)}">Remove from the list</button></form>`; },
 early: a => { const x = JSON.parse(a); return `<div class="in">${head('Check before taking it')}<p>The last ${esc(x.e.name)} was logged ${esc(stamp(x.last))}. You set ${esc(x.every)} hours between doses, which is ${esc(stamp(x.last + x.every * HR))} or later.</p><button class="btn full" data-a="close">Don’t log it</button><button class="btn txt" data-a="medforce" data-v="${esc(a)}">It was already taken, log it</button></div>`; },
 checkin: a => { const e = a ? get(a) : {}, id = a?.split('/').pop(), pm = a ? get(`${me()}/moods/${id}`) || {} : {}, mine = role() === 'mama', sh = a ? has(e.mood) : false; return `<form data-f="checkin">${head(a ? 'Edit check-in' : mine ? 'How are you doing?' : `How is ${mama()}?`)}${hint()}${mine ? chips('mood', 'Mood', MOODS.map((m, i) => [i, face(i) + m]), pm.mood, 'faces') : ''}${chips('pain', 'Pain', PAIN.map((x, i) => [i, x]), e.pain)}${chips('bleed', 'Bleeding', BLEED.map((x, i) => [i, x]), e.bleed)}${chips('sleep', 'Sleep in the last day', SLEEP.map((x, i) => [i, x]), e.sleep)}${chips('ate', mine ? 'Have you eaten?' : 'Has she eaten?', [[1,'Yes'],[0,'Not yet']], e.ate)}${chips('water', 'Had some water?', [[1,'Yes'],[0,'Not yet']], e.water)}${mine ? field('note', 'A private note, if you like', pm.note, 'area', 'maxlength="1000"') + `<label class="sw"><input type="checkbox" name="share" value="1"${sh ? ' checked' : ''}> Let ${esc(mate())} see my mood this time</label><p class="mute">Your note always stays private. ${esc(Mate())} can see the pain, bleeding, sleep, food and water answers.</p>` : ''}${foot('Save', a)}</form>`; },
 needother: () => `<form data-f="needother">${head('What would help?')}${hint()}${field('text', 'In a few words', '', 'text', 'maxlength="80" required autocomplete="off"')}${foot(`Ask ${esc(mate())}`)}</form>`,
 appts: () => `<div class="in">${head('Appointments')}${appts().length ? `<ul class="list">${appts().map(e => apptRow(e, 1)).join('')}</ul>` : '<p>Nothing coming up on the calendar.</p>'}<p class="mute">To add or change one, use Apple Calendar. It shows up here a little later.</p></div>`,
 cal: () => { const c = cal(); return c.on ? `<div class="in">${head('Apple Calendar')}<p>${c.bad ? 'This calendar can’t be read anymore. Its link may have changed.' : `Showing <b>${esc(c.name || 'your calendar')}</b>, checked <span data-ago="${c.at}"></span>.`}</p><p class="mute">It checks by itself while the app is open. Apple can take a while to pass changes along.</p><button class="btn full" type="button" data-a="calcheck">Check now</button><button class="btn txt" type="button" data-a="caloff">Disconnect this calendar</button></div>` : `<form data-f="cal">${head('Apple Calendar')}<p>Your appointments can show up here for both of you.</p><ol class="steps"><li>In Apple Calendar, tap Calendars, then Add Calendar. Make one just for appointments and move them into it.</li><li>Tap the ⓘ next to it and turn on Public Calendar.</li><li>Tap Share Link, then Copy.</li><li>Paste it here.</li></ol>${field('url', 'Calendar link', '', 'text', 'placeholder="webcal://…" required maxlength="500" inputmode="url" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"')}<p class="mute">Anyone who has the link can see everything in that calendar, so keep only appointments in it. The app stores the link privately and never shows it again.</p>${foot('Connect')}</form>`; },
 note: () => `<form data-f="note">${head(`A note for ${mama()}`)}${hint()}${field('text', 'A line or two is perfect', '', 'area', 'maxlength="280" required')}${foot('Send it')}</form>`,
 slp: a => { const now = a === 'now', e = now ? {t:asleep()} : a ? get(a) || {} : {}, n = Date.now(), at = (k, label, v) => `<div><label class="f" for="f-${k}">${label}</label><input type="datetime-local" id="f-${k}" name="${k}" value="${v ? localDT(v) : ''}"></div>`; return `<form data-f="slp">${head(now ? 'Fix the time' : !a ? 'Add a sleep' : e.end - e.t > 6 * HR ? 'Is this right?' : 'Edit sleep')}${hint()}${at('st', 'Fell asleep', e.t || n - HR)}${at('en', now ? 'Woke up. Leave this empty if she’s still asleep' : 'Woke up', now ? 0 : e.end || n)}${foot('Save', now ? '' : a)}</form>`; },
 item: a => { const [l, id] = a.split('/'), i = id && items(l).find(x => x.id === id); return `<form data-f="item">${head(i ? 'Edit' : isQ(l) ? 'Add a question' : `Add to ${LISTN[l].toLowerCase()}`)}${field('text', isQ(l) ? 'Your question' : 'What is it?', i?.text, 'text', 'maxlength="140" required autocomplete="off"')}<div class="err" role="alert"></div><button class="btn full" type="submit">Save</button>${i ? `<button class="btn txt" type="button" data-a="itemgone" data-v="${esc(a)}">Remove from the list</button>` : ''}</form>`; },
 span: a => { const e = get(a) || {}; return `<div class="in">${head('Contraction')}<p>${esc(desc(e))}, started ${esc(stamp(e.t))}</p><button class="btn alt full" data-a="del" data-v="${esc(a)}">Delete this</button></div>`; },
 born: () => { const s = S(); return `<form data-f="born">${head(s.phase === 'after' ? 'Birth details' : 'Isabella’s here!')}<p>${s.phase === 'after' ? 'Change anything that isn’t right.' : 'Congratulations, all of you. Fill in what you know. You can change it later.'}</p><div><label class="f" for="f-bt">Born on</label><input type="datetime-local" id="f-bt" name="bt" value="${localDT(s.birthT || Date.now())}"></div>${chips('type', 'Type of birth, for the right recovery notes', [['vaginal','Vaginal'],['csection','C-section']], s.birthType)}${foot(s.phase === 'after' ? 'Save' : 'Welcome, Isabella')}</form>`; },
 notes: () => `<form data-f="notes">${head(`What ${your()} provider said`)}${field('notes', 'Notes you both can see', S().notes, 'area', 'maxlength="4000" style="min-height:200px"')}${foot('Save')}</form>`,
 entry: a => { const e = a ? get(a) : {}; pick?.urls.forEach(u => u && URL.revokeObjectURL(u)); pick = {list:(e.m || []).map(x => ({...x})), gone:[], urls:[], job:Promise.resolve()}; return `<form data-f="entry">${head(a ? 'Edit moment' : 'A little moment')}${hint()}<div class="picks" id="picks"></div><label class="btn alt full pickbtn hero2">${ic('photo')}<span>Choose photos or videos</span><input type="file" id="f-ph" accept="image/*,video/*" multiple></label>${field('text', 'A few words, if you like', e.text, 'area', 'maxlength="3000"')}<p class="mute">${esc(other())} will see it too.</p>${foot(a ? 'Save' : `Share with ${esc(other())}`, a)}</form>`; },
 settings: () => { const s = S(); return `<form data-f="settings">${head('Settings')}
 ${demo ? hint() : `<button class="btn alt full" type="button" data-a="tourmenu">${ic('heart')} Practice mode</button>
 ${chips('look', 'Light or dark, on this phone', [['auto','Automatic'],['light','Light'],['dark','Dark']], window.lookIs)}<p class="mute">Automatic turns dark at 7 PM and light at 7 AM. Light and Dark stay that way.</p>`}
 ${field('mama', 'What should the app call Mom?', s.mama, 'text', 'placeholder="Mom" maxlength="30" autocomplete="off"')}${field('mate', 'And Dad?', s.mate, 'text', 'placeholder="Dad" maxlength="30" autocomplete="off"')}
 ${field('nick', 'Isabella’s nickname, for alerts', s.nick, 'text', 'placeholder="Isabella" maxlength="30" autocomplete="off"')}<p class="mute">Reminders on both phones will use it. The app itself still says Isabella.</p>
 ${field('ldPhone', 'Labor and delivery phone', s.ldPhone, 'tel', 'maxlength="30"')}${field('docPhone', mom() ? 'Your provider’s phone' : 'Her provider’s phone', s.docPhone, 'tel', 'maxlength="30"')}${field('pedPhone', 'Pediatrician’s phone', s.pedPhone, 'tel', 'maxlength="30"')}
 ${field('whenCall', `When to call about contractions, in ${your()} provider’s words`, s.whenCall, 'area', 'maxlength="1000"')}
 ${chips('unit', 'Bottle amounts', [['oz','oz'],['ml','ml']], s.unit || 'oz')}${foot('Save')}
 ${demo ? `<h3>Alerts</h3><button class="btn alt full" type="button" data-a="sheet" data-v="rem">${ic('bell')} Reminders</button>` : `<h3>This phone</h3><p class="mute">Set up for ${role() === 'mama' ? 'Mom' : 'Dad'}.</p><button class="btn alt full" type="button" data-a="role" data-v="${role() === 'mama' ? 'partner' : 'mama'}">Switch to ${role() === 'mama' ? 'Dad' : 'Mom'}</button>${s.phase === 'after' ? '<button class="btn txt" type="button" data-a="unborn">Go back to the before-birth screens</button>' : ''}
 <h3>Appointments</h3><p class="mute">${cal().on ? (cal().bad ? 'The calendar can’t be read right now.' : `Showing ${esc(cal().name || 'your calendar')} from Apple Calendar.`) : 'Show the visits from your Apple Calendar.'}</p><button class="btn alt full" type="button" data-a="sheet" data-v="cal">${ic('cal')} ${cal().on ? 'Calendar settings' : 'Connect Apple Calendar'}</button>
 <h3>Alerts</h3>${alertsAre === 'on' ? '<p class="mute">On for this phone.</p>' : alertsAre === 'off' ? '<button class="btn alt full" type="button" data-a="alerts">Turn on alerts</button>' : `<p class="mute">${alertsAre === 'install' ? 'Add this to your Home Screen first: Share, then Add to Home Screen.' : alertsAre === 'blocked' ? 'Turned off in your phone’s settings.' : 'Not available in this browser.'}</p>`}<button class="btn alt full" type="button" data-a="sheet" data-v="rem">${ic('bell')} Reminders</button>${alertsAre === 'on' ? '<button class="btn alt full" type="button" data-a="testalert">Send a test alert</button>' : ''}
 <h3>Your account</h3><button class="btn alt full" type="button" data-a="sheet" data-v="pw">Change my password</button><button class="btn txt" type="button" data-a="signout">Sign out of this phone</button>
 <h3>App version</h3><p class="mute" id="ver">You have version ${VERSION}.</p><button class="btn alt full" type="button" data-a="${newest ? 'getupdate' : 'checkupdate'}">${newest ? `Update to ${esc(newest)}` : 'Check for updates'}</button>`}</form>`; }, // the rest changes the real app, so practice leaves it out
 rem: () => {
  const v = Object.fromEntries(Object.keys(REM).map(k => [k, remSet(k)])), tick = (k, label) => `<label class="sw"><input type="checkbox" name="${k}" value="1"${v[k] ? ' checked' : ''}> ${label}</label>`;
  const pickOne = (k, label, opts, say) => `<label class="pickrow" for="f-${k}"><span>${label}</span><select id="f-${k}" name="${k}">${(opts.includes(v[k]) ? opts : [...opts, v[k]].sort((a, b) => a - b)).map(x => `<option value="${x}"${x === v[k] ? ' selected' : ''}>${say(x)}</option>`).join('')}</select></label>`;
  const off = {off:'<p>Alerts aren’t on for this phone yet, so reminders can’t reach it.</p><button class="btn full" type="button" data-a="alerts">Turn on alerts</button>', install:'<p>Reminders can’t reach this phone yet. First tap Share in Safari, then Add to Home Screen, and open the app from there.</p>', blocked:'<p>Alerts are turned off for this app, so reminders can’t reach this phone. You can allow them in your phone’s notification settings.</p>', none:'<p>This browser can’t show alerts, so reminders can’t reach it.</p>'}[demo ? '' : alertsAre] || '';
  return `<form data-f="rem">${head('Reminders')}${off}<p>You and ${esc(other())} get the same ones, at the same time.${after() ? '' : ' They start once Isabella’s here.'}</p>
  <div class="rbox">${tick('remFeedOn', 'Time to eat again')}<div class="more">${pickOne('remFeed', 'Remind us after', [1.5, 2, 2.5, 3, 3.5, 4, 5, 6], hoursText)}<p id="ex-feed">${remSay('feed', v)}</p><p class="mute">Counts from the last feed either of you logged.</p>${tick('remNight', 'At night too, 10 PM to 7 AM')}<p class="mute">Turn this on if her doctor wants her woken to eat.</p></div></div>
  <div class="rbox">${tick('remWakeOn', 'Wake window ending')}<div class="more">${pickOne('remWake', 'She can be awake for', [30, 40, 45, 50, 60, 75, 90, 105, 120, 150, 180, 240], minsText)}${pickOne('remAhead', 'Remind us', [0, 5, 10, 15, 20], m => m ? `${m} min before` : 'When it’s over')}<p id="ex-wake">${remSay('wake', v)}</p><p class="mute">Counts from when one of you taps “She’s up”. Always quiet at night.</p></div></div>
  <p class="mute">These aren’t alarms. Silent mode or a Focus can hide them.</p>${foot('Save for both of us')}</form>`;
 },
 pw: () => `<form data-f="pw">${head('Choose your own password')}<p>Only you should know it.</p>${field('p1', 'New password', '', 'password', 'autocomplete="new-password" required')}${field('p2', 'Type it again', '', 'password', 'autocomplete="new-password" required')}${foot('Change password')}</form>`,
 signout: () => `<div class="in">${head('Sign out of this phone?')}<p>${cloud?.pending() ? `<b>${cloud.pending()} change(s) haven’t synced yet and would be lost.</b> Reconnect first if you can.` : 'Your notes stay safe. You’ll need your email and password to get back in.'}</p><button class="btn full" data-a="close">Stay signed in</button><button class="btn txt" data-a="reallyout">Sign out</button></div>`,
 tourmenu: () => `<div class="in">${head('Practice mode')}${Object.entries(TOURS).filter(([, t]) => !role() || t.role === role()).map(([k, t]) => `<button class="btn ${LS.get('mi-t-' + k) ? 'alt' : ''} full" data-a="tour" data-v="${k}">${role() ? t.name : t.any || t.name}</button>`).join('')}<button class="btn alt full" data-a="play" data-v="before">Explore before birth</button><button class="btn alt full" data-a="play" data-v="after">Explore after birth</button></div>`,
 tourend: k => { const ks = Object.keys(TOURS).filter(x => TOURS[x].role === TOURS[k].role), n = ks[ks.indexOf(k) + 1]; return `<div class="in">${head('That’s all there is to it')}<p>${TOURS[k].end}</p>${n ? `<button class="btn full" data-a="tour" data-v="${n}">Next: ${TOURS[n].name}</button>` : ''}<button class="btn ${n ? 'alt' : ''} full" data-a="leave">Go to my real app</button><button class="btn txt" data-a="play">Keep practicing on my own</button></div>`; },
 hello: () => `<div class="in">${head('Want a little tour?')}<p>It takes about a minute and uses made-up entries. You can do it later from Settings too.</p><button class="btn full" data-a="tour" data-v="${role() === 'partner' ? 'mate' : 'basics'}">Show me around</button><button class="btn txt" data-a="close">Not now</button></div>`,
 care: a => `<div class="in">${head(a === 'bleed' ? 'Please get care now' : a === 'pain' ? 'That sounds like a lot of pain' : 'Thank you for being honest')}${a === 'bleed' ? `<p>Soaking a pad in an hour is an urgent warning sign. Call now and say “${mom() ? 'I' : 'She'} just had a baby.” If ${mom() ? 'you feel' : 'she feels'} faint or the bleeding won’t slow, call 911.</p><a class="btn full" href="tel:911">${ic('phone')} Call 911</a>${call('Provider', S().docPhone, 'Add the provider’s number')}` : a === 'pain' ? `<p>Severe pain is worth a call to ${your()} provider, even if you’re not sure. If it’s in ${your()} chest or ${mom() ? 'you' : 'she'} can’t breathe well, call 911.</p>${call('Provider', S().docPhone, 'Add the provider’s number')}` : `<p>Rough days happen, and you don’t have to carry one alone. If you’re having thoughts of hurting yourself or Isabella, call or text 988 now.</p><a class="btn full" href="tel:18338526262">${ic('phone')} Call or text 1-833-852-6262</a><p class="mute">Someone who understands new moms, day or night.</p><button class="btn alt full" data-a="need" data-v="hug">Ask ${esc(mate())} for a hug</button>`}<button class="btn txt" data-a="signs">See all warning signs</button></div>`
};
function open(name, arg){
 const was = dlg.open; cur = {name, arg: arg || ''}; dlg.innerHTML = SH[name](cur.arg); if (!was) dlg.showModal(); dlg.focus({preventScroll:true}); dlg.scrollTop = 0; tick(); if (name === 'entry') drawPicks();
 if (was) move(dlg.firstElementChild, [{opacity:0, translate:'28px 0'}, {opacity:1, translate:'0 0'}], 420, SMOOTH);
}
/* The real pop-up closes at once, so nothing waits on motion. A lifeless copy slides away. */
function close(){
 cur = null; if (!dlg.open) return;
 let g = null; const r = dlg.getBoundingClientRect(), y = dlg.scrollTop;
 if (!calm()) { g = dlg.cloneNode(true); g.className = 'ghost'; g.inert = true; g.removeAttribute('id'); g.removeAttribute('aria-labelledby'); g.setAttribute('aria-hidden', 'true'); g.querySelectorAll('[id]').forEach(e => e.removeAttribute('id')); g.style.cssText = `top:${r.top}px;left:${r.left}px;width:${r.width}px;height:${r.height}px`; }
 dlg.close(); dlg.style.translate = '';
 if (!g) return;
 const s = document.createElement('div'); s.className = 'shade'; document.body.append(s, g); g.scrollTop = y;
 move(s, [{opacity:1}, {opacity:0}], 300, 'ease-out'); s.style.opacity = 0;
 const out = innerWidth < 760 ? [{translate:'0 0'}, {translate:`0 ${innerHeight - r.top + 20}px`}] : [{opacity:1, scale:1}, {opacity:0, scale:.95}];
 move(g, out, 300, 'cubic-bezier(.4,0,.7,.4)'); Object.assign(g.style, out[1]); // rests where the motion ends
 setTimeout(() => { s.remove(); g.remove(); }, 320);
}
dlg.addEventListener('cancel', e => { e.preventDefault(); close(); });
/* pull a pop-up down by its title to close it, unless something was typed */
let pull = null;
dlg.addEventListener('pointerdown', e => { const h = e.target.closest('.hd'); if (!h || e.button || e.target.closest('button')) return; pull = {y:e.clientY, t:e.timeStamp, d:0, v:0}; try { h.setPointerCapture(e.pointerId); } catch {} });
dlg.addEventListener('pointermove', e => { if (!pull) return; const d = Math.max(0, e.clientY - pull.y); pull.v = (d - pull.d) / Math.max(1, e.timeStamp - pull.t); pull.t = e.timeStamp; pull.d = d; dlg.style.translate = `0 ${cur?.touched ? d / 5 : d}px`; });
const letGo = e => { if (!pull) return; const {d, v} = pull; pull = null; if (e.type === 'pointerup' && !cur?.touched && (d > 130 || (d > 24 && v > .5))) return close(); const at = dlg.style.translate; dlg.style.translate = ''; if (d) move(dlg, [{translate:at}, {translate:'0 0'}], 450, SPRING); };
dlg.addEventListener('pointerup', letGo); dlg.addEventListener('pointercancel', letGo);
dlg.addEventListener('input', () => { if (cur) cur.touched = true; });
dlg.addEventListener('click', e => { if (e.target === dlg && !cur?.touched) close(); });
dlg.addEventListener('close', () => { if (!dlg.open) cur = null; });

/* ---------- saving forms: return text to show an error ---------- */
const keep = (a, t) => a || `log/${ym(t)}/e/${newId()}`;
const F = {
 async login(v){ const e = await cloud.login(v.email.trim(), v.pw); if (e) return e; signing = true; state = 'loading'; connect(); render(); },
 async pw(v){ if (v.p1.length < 10) return 'Use at least 10 characters.'; if (v.p1 !== v.p2) return 'Those two don’t match.'; const e = await cloud.password(v.p1); if (e) return e; toast('Password changed'); },
 async feed(v, a){ if (!v.how) return 'Pick how she fed.'; const old = a && get(a), t = getT(v, old?.t); if (!t) return FUT; const nurse = ['left','right','both'].includes(v.how); await save(keep(a, t), {...(old || {by:role()}), k:'feed', t, how:v.how, min:nurse ? num(v.min) : null, amt:nurse ? null : num(v.amt), unit:old?.unit || S().unit || 'oz'}); },
 async dia(v, a){ if (!v.how) return 'Pick wet, dirty or both.'; const old = a && get(a), t = getT(v, old?.t); if (!t) return FUT; await save(keep(a, t), {...(old || {by:role()}), k:'dia', t, how:v.how}); },
 async med(v, a){
  const old = a && get(a), t = getT(v, old?.t); if (!t) return FUT;
  if (old) return void await save(a, {...old, t});
  let id = v.mid, m;
  if (!id) return 'Pick a medicine.';
  if (id === 'new') { if (!v.name.trim()) return 'Add the medicine’s name.'; id = newId(); m = {name:v.name.trim(), dose:v.dose.trim(), every:num(v.every)}; if (!await put(`meds/${id}`, m)) return 'That didn’t save. Try again.'; } else m = get(`meds/${id}`);
  const e = {k:'med', t, by:role(), mid:id, name:m.name, dose:m.dose || ''}, last = log('med').find(x => x.mid === id && x.t <= t);
  if (m.every && last && t - last.t < m.every * HR) { setTimeout(() => open('early', JSON.stringify({e, last:last.t, every:m.every})), 0); return; }
  await save(keep('', t), e);
 },
 async medset(v, a){ if (!v.name.trim()) return 'Add the medicine’s name.'; if (await patch(a, {name:v.name.trim(), dose:v.dose.trim(), every:num(v.every)})) toast('Saved'); },
 async checkin(v, a){
  const mine = role() === 'mama', old = a && get(a), t = old?.t || Date.now(), p = keep(a, t), id = p.split('/').pop();
  const b = {...(old || {by:role()}), k:'in', t, pain:num(v.pain), bleed:num(v.bleed), sleep:num(v.sleep), ate:num(v.ate), water:num(v.water)};
  if (![b.pain, b.bleed, b.sleep, b.ate, b.water, num(v.mood)].some(has) && !v.note?.trim()) return 'Pick at least one thing, or close this.';
  if (mine) { b.mood = v.share ? num(v.mood) : null; if (has(v.mood) || v.note.trim()) { if (!await put(`${me()}/moods/${id}`, {t, mood:num(v.mood), note:v.note.trim()})) return 'That didn’t save. Try again.'; } else if (a) await del(`${me()}/moods/${id}`); }
  await save(p, b);
  const c = b.bleed === 4 ? 'bleed' : b.pain === 4 ? 'pain' : num(v.mood) === 0 && mine ? 'mood' : '';
  if (c && !tour) setTimeout(() => open('care', c), 0);
 },
 async cal(v){ if (navigator.onLine === false) return 'You’re offline. Try again when you’re connected.'; const r = await cloud.calendar({action:'connect', url:v.url}); if (!r?.ok) return calErr(r); toast(r.count ? 'Your calendar is connected' : 'Connected. Nothing coming up yet'); },
 async note(v){ const t = v.text.trim(); if (!t) return 'Write something first.'; await sendLove('text', t); },
 async slp(v, a){
  const now = a === 'now', old = !now && a && get(a), n = Date.now(), at = (x, o) => o && x === localDT(o) ? o : new Date(x).getTime();
  const s = at(v.st, now ? asleep() : old?.t), e = v.en ? at(v.en, old?.end) : 0;
  if (!s) return 'Pick when she fell asleep.'; if (!e && !now) return 'Pick when she woke up.';
  if (s > n + MIN || e > n + MIN) return FUT;
  if (e && e <= s) return 'The wake-up time needs to be after she fell asleep.';
  if ((e || n) - s > DAY) return 'That’s more than a whole day. Check the dates.';
  if (!e) { if (await put('live/sleep', {s})) toast('Saved'); return; }
  await save(old ? a : `log/${ym(s)}/e/${newId()}`, {...(old || {by:role()}), k:'slp', t:s, end:e});
  if (now && !failed) await put('live/sleep', {s:null});
 },
 async rem(v){ if (await patch('settings/main', {remFeedOn:!!v.remFeedOn, remNight:!!v.remNight, remWakeOn:!!v.remWakeOn, remFeed:+v.remFeed, remWake:+v.remWake, remAhead:+v.remAhead})) toast(`Saved for you and ${other()}`); },
 async needother(v){ await ask('other', v.text.trim()); },
 async item(v, a){ const [l, id] = a.split('/'), text = v.text.trim(); if (!text) return 'Write something first.'; await (id ? patch(`items/${id}`, {text}) : put(`items/${newId()}`, {own:1, l, text, done:false, t:Date.now()})); },
 async born(v){ const t = new Date(v.bt).getTime(); if (!t || t > Date.now() + MIN) return FUT; const first = !after(); if (await patch('settings/main', {phase:'after', birthT:t, birthType:v.type || null})) { if (first) { if (get('live/now')?.c) put('live/now', {c:null}); tab = 'today'; scrollTo(0, 0); toast('Welcome to the world, Isabella'); petals(); } render(); } },
 async notes(v){ if (await patch('settings/main', {notes:v.notes.trim()})) toast('Saved'); },
 async settings(v){ const s = {}; for (const k of ['mama','mate','nick','ldPhone','docPhone','pedPhone','whenCall']) s[k] = v[k].trim(); if (await patch('settings/main', {...s, unit:v.unit})) toast('Saved'); },
 async entry(v, a){
  const p = pick, old = a && get(a), text = v.text.trim(), id = a ? a.split('/').pop() : newId(); await p.job; if (pick !== p) return;
  const edit = a && (demo || old?.ed || !cloud.waiting(a)); // fixing one that hasn’t gone out yet still counts as new
  const add = p.list.filter(x => x.file), e = {t:old?.t || Date.now(), by:old?.by || role(), u:uid, text, m:p.list.filter(x => !x.file).map(plain), ...(edit && {ed:1})};
  if (!text && !p.list.length) return $('#sheet .err').textContent || 'Choose a photo or video first.';
  if (demo) { for (const x of add) { x.f = `demo/${newId()}`; x.p = x.blob ? x.f + 's' : ''; if (x.p) pics.set(x.p, URL.createObjectURL(x.blob)); pics.set(x.f, URL.createObjectURL(x.file)); } await put(`journal/${id}`, {...e, m:p.list.map(plain)}); toast(`Shared with ${other()}`); return; }
  if (up?.path === `journal/${id}`) return 'Your last change to this one is still being shared. Wait for it to finish, then try again.';
  if (!add.length) { if (!await put(`journal/${id}`, e)) return 'That didn’t save. Try again.'; if (p.gone.length) cloud.bin.add(files({m:p.gone}), 0); if (!edit) cloud.notify(`journal/${id}`); toast(a ? 'Saved' : `Shared with ${other()}`); return; }
  if (up) return 'Your last moment is still being shared. Wait for it to finish, then try again.';
  if (used() + add.reduce((n, x) => n + (x.v ? x.file.size : 1.2e6), 0) > ROOM) return 'There isn’t room for that. Delete a few older videos first.';
  up = {id, path:`journal/${id}`, t:e.t, by:e.by, text, list:p.list, gone:p.gone, ed:!!edit, isNew:!a, pct:0, err:''}; share();
 }
};
async function save(p, d){ const isNew = !get(p); if (await put(p, d)) { toast('Saved', isNew ? 'Undo' : '', () => remove(p)); } }
async function remove(p){
 const old = get(p); if (!old) return; if (!demo && up?.path === p) dropUp(); const id = p.split('/').pop(), mp = `${me()}/moods/${id}`, extra = [];
 if (old.k === 'in' && get(mp)) extra.push([mp, get(mp)]);
 const fs = p.startsWith('journal/') ? files(old) : [];
 if (!await del(p)) return;
 for (const [k] of extra) await del(k);
 if (fs.length && !demo) cloud.bin.add(fs, 30000);
 toast('Deleted', 'Undo', async () => { if (fs.length && !demo) cloud.bin.out(fs); for (const [k, v] of extra) await put(k, v); await put(p, old); });
}
async function ask(what, text){
 const t = Date.now(), id = newId(); if (!await addLog({k:'need', t, what, text:text || '', s:0, by:'mama'}, id)) return;
 if (demo) return toast(`Asked ${mate()}`);
 toast('Asking…'); const r = await cloud.notify(`log/${ym(t)}/e/${id}`);
 toast(r?.waiting ? 'No connection, so it hasn’t been sent. Call out or phone.' : r?.sent ? `Sent to ${mate()}’s phone` : `It’s on ${mate()}’s screen, but the phone alert didn’t go out.`);
}

async function sendLove(what, text){
 const l = notes()[0], quick = what !== 'text';
 if (quick && (busyNeeds.has('love') || (l?.what === what && Date.now() - l.t < MIN))) return toast('Already sent. It’s on her screen.');
 const id = newId(); busyNeeds.add('love'); popNext(`#love [data-v=${what}]`);
 try { if (!await put(`notes/${id}`, {k:'note', by:'partner', t:Date.now(), what, text:text || '', s:0})) return; } finally { busyNeeds.delete('love'); }
 if (demo) return toast(`Sent to ${mama()}`);
 toast('Sending…'); cloud.notify(`notes/${id}`).then(r => toast(r?.waiting ? 'No connection. It’ll go out once you’re back online.' : r?.sent ? `Sent to ${mama()}’s phone` : `It’s waiting in ${mama()}’s app`));
}

/* ---------- taps ---------- */
const A = {
 tab(v){ const again = tab === v && !dlg.open; tab = v; close(); render(); again && !calm() ? scrollTo({top:0, behavior:'smooth'}) : scrollTo(0, 0); },
 warn(){ if (tab !== 'signs') return A.signs(); const f = from; A.tab(f?.tab || 'today'); scrollTo(0, f?.y || 0); },
 signs(){ if (tab !== 'signs') from = {tab, y:scrollY}; A.tab('signs'); }, sheet(v, a){ open(v, a); }, close,
 seg(v){
  const at = () => +($('.thumb')?.style.getPropertyValue('--i') || 0), a = at(); seg = v; render(); const b = at(); if (a === b) return;
  move($('.thumb'), [{translate:`${a * 100}% 0`}, {translate:`${b * 100}% 0`}], 500, SPRING); move($('.seg [aria-pressed=true]'), [{color:'var(--ink)'}, {color:'var(--on)'}], 260, 'ease-in'); move($('#listc'), [{opacity:0, translate:`${b > a ? 28 : -28}px 0`}, {opacity:1, translate:'0 0'}], 420, SMOOTH);
 },
 async need(v){
  close(); if (v === 'other') return open('needother');
  if (busyNeeds.has(v)) return; busyNeeds.add(v);
  try { const e = log('need').find(o => o.by === 'mama' && o.what === v && o.s < 2 && Date.now() - o.t < DAY); if (e) toast(`Already asked. Tap “Got it” when you have it.`); else { popNext(`#needs [data-v=${v}]`); await ask(v); } } finally { busyNeeds.delete(v); }
 },
 async needgo(p){ if (get(p) && await put(p, {...get(p), s:1})) { toast('She can see you’re on it'); if (!demo) cloud.notify(p); } },
 async needdone(p){ if (get(p) && await put(p, {...get(p), s:2, dt:Date.now()})) { toast('Done'); } },
 asks(){ seg = after() ? 'ask' : 'plan'; A.tab('lists'); },
 async calcheck(v, j, b){ b.disabled = true; b.textContent = 'Checking…'; const was = cal().at, r = await cloud.calendar({action:'refresh'}); for (let i = 0; i < 15 && cal().at === was; i++) await new Promise(y => setTimeout(y, 100)); if (cur?.name === 'cal') open('cal'); toast(r?.ok ? 'Up to date' : calErr(r)); },
 async caloff(v, j, b){ b.disabled = true; const r = await cloud.calendar({action:'disconnect'}); b.disabled = false; if (r?.ok) { close(); toast('Calendar disconnected'); } else toast(calErr(r)); },
 sendlove(v){ close(); return v === 'text' ? open('note') : sendLove(v); },
 async love(p){ const e = get(p); if (!e || e.s) return; popNext(`#fromdad .loved[data-v="${CSS.escape(p)}"]`); if (await put(p, {...e, s:1})) { petals(8); toast(`${mate()} can see you loved it`); if (!demo) cloud.notify(p); } },
 async slp(){
  const s = asleep(), n = Date.now();
  if (!s) { popNext('#slp'); if (await put('live/sleep', {s:n})) { toast('Sleep tight, Isabella', 'Undo', () => put('live/sleep', {s:null})); } return; }
  if (n - s < 2000) return; // a double tap, not a nap
  const p = `log/${ym(s)}/e/s${s}`; popNext('#slp'); if (!await put(p, {k:'slp', t:s, end:n, by:role()})) return;
  await put('live/sleep', {s:null});
  if (n - s > 6 * HR && !demo) return open('slp', p); // maybe nobody tapped when she woke
  toast(`She slept ${len(n - s)}`, 'Undo', async () => { await del(p); await put('live/sleep', {s}); });
 },
 view(p, i){ openView(p, +i); }, unview(){ closeView(); }, moremoments(){ momentsShown += 12; render(); },
 unpick(i){ if (!pick) return; const [x] = pick.list.splice(+i, 1); if (x?.f && !x.file) pick.gone.push(x); if (cur) cur.touched = true; drawPicks(); },
 upagain(){ share(); }, updrop(){ if (!up) return; dropUp(); render(); toast('Not shared'); },
 morenotes(){ keptShown += 10; render(); },
 async con(){
  const c = get('live/now')?.c;
  popNext('#t-con'); if (!c) { await put('live/now', {c:Date.now()}); return; }
  if (Date.now() - c < 2000) return; // a double tap, not a contraction
  const end = Date.now(); if (await addLog({k:'con', t:c, end}, 'c' + c)) { await put('live/now', {c:null}); }
 },
 async conx(){ await put('live/now', {c:null}); },
 async tick(id, l){ const i = items(l).find(x => x.id === id); if (i && !i.done) popNext(`[data-a=tick][data-v="${CSS.escape(id)}"] i`); if (i) await patch(`items/${id}`, {done:!i.done}); },
 async itemgone(a){ const id = a.split('/')[1]; close(); if (await patch(`items/${id}`, {gone:true})) toast('Removed', 'Undo', () => patch(`items/${id}`, {gone:false})); },
 async medgone(p){ close(); if (await patch(p, {gone:true})) toast('Removed', 'Undo', () => patch(p, {gone:false})); },
 async medforce(j){ const {e} = JSON.parse(j); close(); await save(`log/${ym(e.t)}/e/${newId()}`, e); },
 async del(p){ close(); await remove(p); },
 async unborn(){ close(); if (await patch('settings/main', {phase:'before'})) { tab = 'today'; render(); } },
 async role(v){ const first = !role(); LS.set('mi-role', v); close(); tab = 'today'; render(); scrollTo(0, 0); if (first) open('hello'); cloud?.remind(); await patch(me(), {role:v}); },
 async more(){ daysShown += 3; const m = ym(Date.now() - daysShown * DAY); if (db && !demo) { let x = ym(Date.now()); while (x > m) { x = prevYm(x); watchMonth(x); } } render(); },
 async copy(){ const t = 'Isabella, recent days\nDay: feeds, wet, dirty, sleep\n' + week().map(x => `${x.n}: ${x.f}, ${x.w}, ${x.d}, ${x.s}`).join('\n'); try { await navigator.clipboard.writeText(t); toast('Copied'); } catch { toast('Copying isn’t allowed here. Show them this screen.'); } },
 async alerts(){ toast('Turning on…'); const e = await cloud.alertsOn(); toast(e || 'Alerts are on'); LS.set('mi-noalerts', null); checkAlerts(); if (dlg.open) close(); },
 async testalert(v, j, b){ b.disabled = true; const e = await cloud.alertsOn(); b.disabled = false; toast(e || 'Test sent. It should pop up in a few seconds.'); },
 async checkupdate(x, j, b){
  b.disabled = true; b.textContent = 'Checking…'; let v = null; try { v = await cloud.latest(); } catch {}
  b.disabled = false; newest = v && isNewer(v, VERSION) ? v : '';
  b.dataset.a = newest ? 'getupdate' : 'checkupdate'; b.textContent = newest ? `Update to ${newest}` : 'Check for updates';
  const p = $('#ver'); if (p) p.textContent = !v ? `Couldn’t check. Are you online? You have version ${VERSION}.` : newest ? `Version ${newest} is ready. You have ${VERSION}.` : `You’re up to date with version ${VERSION}.`;
 },
 async getupdate(v, j, b){ if (up) return toast('Your moment is still being shared. Update after that.'); b.disabled = true; b.textContent = 'Updating…'; LS.set('mi-upd', newest); await cloud.update(); },
 noalerts(){ LS.set('mi-noalerts', '1'); render(); }, reload(){ location.reload(); }, signout(){ open('signout'); }, reallyout(){ cloud.logout(); },
 tourmenu(){ open('tourmenu'); }, tour(k){ startTour(k); },
 play(v){ close(); const r = role() || 'mama', ph = v ? v === 'after' : after(); seed(ph ? 'after' : 'before', r); tour = null; tab = 'today'; $('#toast').textContent = ''; render(); scrollTo(0, 0); },
 side(){ demo.role = role() === 'mama' ? 'partner' : 'mama'; sides(); $('#toast').textContent = ''; render(); scrollTo(0, 0); },
 flip(){ seed(after() ? 'before' : 'after', demo.role); tab = 'today'; render(); scrollTo(0, 0); },
 leave(){ demo = null; tour = null; DM.clear(); close(); tab = 'today'; $('#toast').textContent = ''; render(); scrollTo(0, 0); },
 next(){ step(1); }, back(){ step(-1); }
};
/* tapping another button in Settings or Reminders keeps what was typed there. Only the X leaves without saving */
function keepTyped(b){ const f = b.closest('#sheet form'); if (!cur?.touched || b.dataset.a === 'close' || !['settings', 'rem'].includes(f?.dataset.f)) return; cur.touched = false; F[f.dataset.f](Object.fromEntries(new FormData(f))); }
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; keepTyped(b); A[b.dataset.a]?.(b.dataset.v, b.dataset.arg, b); });
document.addEventListener('touchstart', () => {}, {passive:true}); // lets iPhones show the pressed look
document.addEventListener('change', e => { if (e.target.id === 'f-ph') { addFiles([...e.target.files]); e.target.value = ''; } if (e.target.name === 'look') look(e.target.value); const f = e.target.form; if (f?.dataset.f === 'rem') for (const k of ['feed', 'wake']) f.querySelector('#ex-' + k).textContent = remSay(k, Object.fromEntries(new FormData(f))); });
document.addEventListener('submit', async e => {
 e.preventDefault(); const f = e.target, n = f.dataset.f, b = f.querySelector('[type=submit]'); if (!F[n] || f.busy) return;
 f.busy = true; b.disabled = true; const mineCur = cur, arg = cur?.arg || '', v = Object.fromEntries(new FormData(f)); let er; failed = '';
 const slow = setTimeout(() => { if (f.isConnected) f.querySelector('.err').textContent = 'Still saving. Check the connection.'; }, 6000);
 try { er = await F[n](v, arg) || failed; } catch (x) { er = errText(x); }
 clearTimeout(slow); f.busy = false; b.disabled = false;
 if (er) { const x = f.querySelector('.err'); x.textContent = er; x.scrollIntoView({block:'nearest'}); } else if (cur === mineCur) close();
});

/* ---------- practice mode ---------- */
function seed(phase, r){
 DM.clear(); demo = {role:r, seen:{}}; const n = Date.now(), a = phase === 'after';
 DM.set('settings/main', {phase, unit:'oz', birthT:a ? n - 5 * DAY : null, birthType:a ? 'vaginal' : null});
 const L = (id, e) => DM.set(`log/${ym(e.t)}/e/${id}`, {by:'mama', ...e});
 if (a) {
  DM.set('meds/m1', {name:'Sample medicine', dose:'1 tablet', every:6});
  for (let i = 0; i < 30; i++) { L('f' + i, {k:'feed', t:n - (1.500 + i * 2.800) * HR, how:['left','right','both','bottle'][i % 4], min:i % 4 === 3 ? null : 15, amt:i % 4 === 3 ? 2 : null, unit:'oz', by:i % 4 === 3 ? 'partner' : 'mama'}); if (i < 24) L('d' + i, {k:'dia', t:n - (.8 + i * 3.500) * HR, how:['wet','both','wet','dirty'][i % 4], by:i % 2 ? 'partner' : 'mama'}); }
  for (let i = 0; i < 12; i++) { const t = n - (2.600 + i * 3.100) * HR; L('z' + i, {k:'slp', t, end:t + (1.300 + (i % 3) * .4) * HR, by:i % 2 ? 'partner' : 'mama'}); }
  L('m', {k:'med', t:n - 7 * HR, mid:'m1', name:'Sample medicine', dose:'1 tablet'});
  [...Array(5)].forEach((_, i) => { const t = n - (i + 1) * DAY; L('i' + i, {k:'in', t, pain:1, bleed:2, sleep:1, ate:1, water:i % 2, mood:null}); });
 } else [52, 40, 29, 17].forEach((m, i) => L('c' + i, {k:'con', t:n - m * MIN, end:n - m * MIN + (45 + i * 4) * 1000}));
 { const x = new Date(n + 3 * DAY); x.setHours(10, 30, 0, 0); DM.set('live/cal', {on:true, at:n, name:'Practice', ev:[{n:a ? 'Practice visit for Isabella' : 'Practice checkup', l:'Sample Clinic, 1 Example Street', t:x.getTime(), m:30}]}); }
 sides();
}
/* what each side starts with, added the first time it's opened. Everything else carries over, so an ask from Mom shows up for Dad */
function sides(){
 const r = demo.role, n = Date.now(), a = after(); if (demo.seen[r]) return; demo.seen[r] = 1;
 const L = (id, e) => DM.set(`log/${ym(e.t)}/e/${id}`, {by:'mama', ...e});
 if (r === 'mama') {
  if (a) for (const e of log('in')) { const i = e._p.split('/').pop(), m = {i0:2, i1:1, i2:3, i3:2, i4:3}[i]; if (m) DM.set(`${me()}/moods/${i}`, {t:e.t, mood:m, note:''}); }
  DM.set('notes/p1', {k:'note', by:'partner', t:n - 12 * MIN, what:'text', text:'This is a practice note. Dad’s real ones will land right here.', s:0});
 } else {
  if (a && !log('in').some(e => n - e.t < DAY / 2)) L('i9', {k:'in', t:n - 2 * HR, pain:2, bleed:1, sleep:1, ate:0, water:0, mood:null});
  L('n1', {k:'need', t:n - 4 * MIN, what:'water', s:0}); L('n2', {k:'need', t:n - 2 * MIN, what:'nap', s:0});
 }
}
const demoCon = c => DM.set('live/now', {c}); // the timer tour shows a contraction running, then finished
const demoNeed = s => { const p = [...DM.keys()].find(k => k.endsWith('/e/n1')); DM.set(p, {...DM.get(p), s}); };
const TOURS = {
 basics:{role:'mama', phase:'before', name:'The basics', end:'You know the important part now. The rest can wait until you need it.', s:[
  {tab:'today', x:'Hi! I’ll show you around, one thing at a time. You don’t have to do anything but tap Next.'},
  {tab:'today', at:'#fromdad', x:'When Dad sends you a hug or a note, it shows up here. “Love it” sends some back.'},
  {tab:'today', at:'#needs', x:'When you need something, one tap here asks Dad. It goes straight to his phone.'},
  {tab:'today', at:'#t-warn', x:'If something ever feels wrong, this button shows you when to call. It’s on your Today page.'},
  {tab:'signs', x:'This is the page it opens. Calls are one tap from here, and you never need to be sure before you call.'},
  {tab:'today', at:'nav', x:'These four buttons take you around. Today always brings you home.'}]},
 labor:{role:'mama', phase:'before', name:'When labor starts', end:'Start, stop, and it does the counting. Dad can run it for you too.', s:[
  {tab:'timer', at:'#t-con', x:'When you feel a contraction start, you’ll tap this big circle.', show:() => demoCon(null)},
  {tab:'timer', at:'#t-con', x:'It counts while you breathe, like this. When it ends, you’ll tap it again.', show:() => demoCon(Date.now() - 24000)},
  {tab:'timer', at:'.stats', x:'It works out how long they last and how far apart they are. No math for you.', show:() => demoCon(null)},
  {tab:'timer', at:'#when', x:'Your own provider’s instructions go here. You can add their phone numbers in Settings.'}]},
 home:{role:'mama', phase:'after', name:'After Isabella arrives', end:'If you skip a day, or a week, nothing happens. It’s here to help you, not to grade you.', s:[
  {tab:'today', at:'#t-ci', x:'This part is about you. Check in asks how you’re feeling, and you can skip whatever you like.'},
  {tab:'today', at:'#t-feed', x:'Feed saves which side or a bottle, and when it was.'},
  {tab:'today', at:'#slp', x:'When Isabella dozes off, this button starts her nap. Tap it again when she wakes and it adds up the time.'},
  {tab:'today', at:'#slp', x:'You and Dad both get a gentle reminder when it’s time to eat or nap again. You can change them in Settings, under Reminders.'},
  {tab:'today', at:'#t-med', x:'Medicine keeps track of what you took and when, so nobody has to remember at 3am.'},
  {tab:'recovery', at:'#moodc', x:'Your moods show up here. The app keeps them to you unless you choose to share one.'},
  {tab:'journal', at:'#jr', x:'And this is for the sweet bits. Photos and videos you add show up for Dad too, and his for you.'}]},
 mate:{role:'partner', phase:'after', name:'Show me around', any:'Show Dad around', end:'Turn on alerts so your phone buzzes when she asks. Alerts can be late, so for anything urgent she should still call.', s:[
  {tab:'today', at:'#reqs', x:'When she asks for something, it lands here. “On it” lets her know you saw it.', show:() => demoNeed(0)},
  {tab:'today', at:'#reqs', x:'Once she has it, “Done” clears it from your list.', show:() => demoNeed(1)},
  {tab:'today', at:'#help', x:'This list comes from her check-in, so you can help without asking.'},
  {tab:'today', at:'#love', x:'You can send her something sweet from here, any time.'},
  {tab:'today', at:'#t-dia', x:'You can log things for her too, like a diaper. She’ll see it on her phone.'},
  {tab:'today', at:'#t-feed', x:'You and Mom both get a gentle reminder when it’s time to eat or nap again. You can change them in Settings, under Reminders.'},
  {tab:'today', at:'#t-warn', x:'Learn this page now, before you need it. You may notice a sign before she does.'}]}
};
function startTour(k){ close(); seed(TOURS[k].phase, TOURS[k].role); tour = {k, i:0}; $('#toast').textContent = ''; showStep(); }
function showStep(){ const s = TOURS[tour.k].s[tour.i]; s.show?.(); tab = s.tab; tour.fresh = true; render(); }
function step(d){ if (!tour) return; const n = tour.i + d, s = TOURS[tour.k].s; if (n < 0) return; if (n >= s.length) { const k = tour.k; LS.set('mi-t-' + k, '1'); tour = null; render(); return open('tourend', k); } tour.i = n; showStep(); }
function spot(){
 const c = $('#coach'); document.querySelectorAll('.spot').forEach(e => e.classList.remove('spot')); document.body.classList.toggle('coach', !!tour);
 document.querySelectorAll('main,.top,#nav').forEach(e => { e.inert = !!tour; }); // look, don’t tap: only Next moves it on
 if (!tour) { c.innerHTML = ''; return; }
 const T = TOURS[tour.k], s = T.s[tour.i], t = s.at && $(s.at); t?.classList.add('spot');
 if (!tour.fresh) return; tour.fresh = false;
 c.innerHTML = `<p>${s.x}</p><div class="row sp"><span class="row">${tour.i ? '<button class="q" data-a="back">Back</button>' : ''}<button class="q" data-a="leave">Stop here</button></span><button data-a="next">${tour.i === T.s.length - 1 ? 'Finish' : 'Next'}</button></div>`;
 if (!t || t.closest('nav,.top')) return scrollTo(0, 0);
 const r = t.getBoundingClientRect(), up = $('.top').offsetHeight + 16, room = c.getBoundingClientRect().top;
 scrollTo(0, Math.max(0, scrollY + r.top - Math.max(up, (up + room - r.height) / 2)));
 move(c, [{opacity:0, scale:.95}, {opacity:1, scale:1}], 420, SMOOTH);
}

/* ---------- start ---------- */
connect(); render();
{ const up = LS.get('mi-upd'); if (up) { LS.set('mi-upd', null); toast(isNewer(up, VERSION) ? 'The update isn’t ready yet. Try again in a minute.' : `Updated to version ${VERSION}`); } }
}
