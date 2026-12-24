/* ===== Person colors and light/dark theme ===== */
const pcol=id=>{const i=PROF.findIndex(p=>p.id===id);return i<0?'var(--acc)':PAL[i%PAL.length]};
const pcolN=n=>{const i=people().indexOf(n);return i<0?'var(--acc)':PAL[i%PAL.length]};
/* Events from the shared Google calendar use the neutral accent; events made in the hub use the creator's color. */
const evCol=e=>e.src==='google'?'var(--acc)':pcol(e.by||e.own);
const initial=n=>String(n||'?').trim().charAt(0).toUpperCase();
function applyTheme(){
 let t='auto';try{t=localStorage.getItem('hubTheme')||'auto'}catch(e){}
 if(t==='auto')document.documentElement.removeAttribute('data-theme');else document.documentElement.setAttribute('data-theme',t);
 const dark=t==='dark'||(t==='auto'&&matchMedia('(prefers-color-scheme: dark)').matches),m=document.querySelector('meta[name=theme-color]');
 if(m)m.content=dark?'#0f161b':'#e9eff2'}
function setTheme(t){try{localStorage.setItem('hubTheme',t)}catch(e){}applyTheme()}
applyTheme();
