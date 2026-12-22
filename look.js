/* Look for this phone: auto is dark from 7 PM to 7 AM. */
function look(set){
 try { if (set) localStorage.setItem('mi-look', set); window.lookIs = localStorage.getItem('mi-look') || 'auto'; } catch { window.lookIs = set || window.lookIs || 'auto'; }
 const h = new Date().getHours(), v = lookIs === 'auto' ? (h >= 19 || h < 7 ? 'dark' : 'light') : lookIs, r = document.documentElement.style;
 if (r.colorScheme !== v) { r.colorScheme = v; document.querySelector('meta[name=theme-color]')?.setAttribute('content', v === 'dark' ? '#4c303c' : '#fcdbe5'); }
}
look();
