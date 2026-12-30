/* ===== Line icons with a color per section (replaces emoji in the tab bar, Today tiles, chore columns, notes, empty states, search and location) ===== */
(function(){
const P={
 home:'<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v9a1 1 0 0 0 1 1H10v-5h4v5h3.5a1 1 0 0 0 1-1v-9"/>',
 cal:'<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
 chores:'<circle cx="12" cy="12" r="9"/><path d="m8 12.5 2.7 2.7L16 9.8"/>',
 lists:'<path d="M9.5 6.5H20M9.5 12H20M9.5 17.5H20"/><circle cx="4.8" cy="6.5" r="1.1"/><circle cx="4.8" cy="12" r="1.1"/><circle cx="4.8" cy="17.5" r="1.1"/>',
 weather:'<circle cx="8.5" cy="8.5" r="3"/><path d="M8.5 2.6v1.2M2.6 8.5h1.2M4.3 4.3l.9.9M12.7 4.3l-.9.9"/><path d="M8 20h9.5a3.5 3.5 0 0 0 .4-6.97A5 5 0 0 0 8.3 12.4 3.8 3.8 0 0 0 8 20Z"/>',
 recipes:'<path d="M5 11h14v6a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3v-6Z"/><path d="M8 11V9a4 4 0 0 1 8 0v2M12 5V3"/>',
 todo:'<circle cx="12" cy="12" r="9"/>',
 doing:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 note:'<path d="M5 5h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-8l-5 4v-4H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z"/>',
 search:'<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
 pin:'<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z"/><circle cx="12" cy="10" r="2.4"/>',
 gear:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/>'};
const svg=(n,s,c)=>'<svg class="ic" viewBox="0 0 24 24" width="'+(s||24)+'" height="'+(s||24)+'" fill="none" stroke="'+(c||'currentColor')+'" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(P[n]||'')+'</svg>';
const mask=n=>'url("data:image/svg+xml,'+encodeURIComponent(svg(n,48,'#000'))+'")';
const EM={'\ud83d\udcc5':'cal','\u2705':'chores','\ud83d\uded2':'lists','\ud83c\udf73':'recipes','\ud83d\udcac':'note','\ud83d\udccb':'todo','\ud83d\udd28':'doing','\ud83d\udd0d':'search','\ud83d\udccd':'pin'};
const TAB={home:'home',cal:'cal',chores:'chores',lists:'lists',weather:'weather',settings:'gear',recipes:'recipes'};

const st=document.createElement('style');
st.textContent='[data-t=home]{--c:#0f8b8d}[data-t=cal]{--c:#e4572e}[data-t=chores]{--c:#3da56b}[data-t=lists]{--c:#3b82f6}[data-t=weather]{--c:#e59a1f}[data-t=recipes]{--c:#a070d8}'+
 '.t span{display:flex;align-items:center;justify-content:center;height:28px;font-size:0}'+
 '.t.on{background:color-mix(in srgb,var(--c,var(--acc)) 16%,transparent);color:var(--c,var(--acc))}'+
 '.t.on span{color:var(--c,var(--acc))}'+
 '.ic{display:block;flex:none}'+
 '.btn.sq .ic{margin:0 auto}'+
 '.sumt .ti{color:var(--c);display:flex;height:26px}'+
 '.col h3 .ic,.ev .ic{display:inline-block;vertical-align:-4px;margin-right:6px}'+
 '.col h3 .ic{color:var(--cc,var(--mut))}.ev .ic{color:var(--mut)}'+
 '.empty.ico::before{content:"";display:block;width:44px;height:44px;background:var(--mut);opacity:.5;-webkit-mask:var(--ic) center/contain no-repeat;mask:var(--ic) center/contain no-repeat}'+
 '#gs .ic{display:inline-block;vertical-align:-4px;margin-right:6px}';
document.head.appendChild(st);

/* Tab bar and Settings button */
document.querySelectorAll('.t').forEach(b=>{const s=b.querySelector('span'),n=TAB[b.dataset.t];if(s&&n)s.innerHTML=svg(n,26)});
const gs=$('#gs');if(gs)gs.innerHTML=svg('gear',18)+'Settings';

function lead(el){
 const n=el.firstChild;if(!n||n.nodeType!==3)return;
 const m=n.nodeValue.match(/^(\S+)\s/),k=m&&EM[m[1]];if(!k)return;
 n.nodeValue=n.nodeValue.slice(m[0].length);
 el.insertAdjacentHTML('afterbegin',svg(k,18))}
function dec(){
 const m=$('#main');
 if(m){const n=TAB[UI.tab]||'home';if(m.dataset.ic!==n){m.dataset.ic=n;m.style.setProperty('--ic',mask(n))}}
 document.querySelectorAll('#main .empty:not([style]):not(.ico)').forEach(x=>x.classList.add('ico'));
 document.querySelectorAll('.sumt:not([data-i])').forEach(b=>{b.dataset.i='1';const i=b.querySelector('.ti');if(i)i.innerHTML=b.dataset.t==='weather'&&typeof W!=='undefined'&&W&&W.current?ico(W.current.code,new Date().getHours()):svg(b.dataset.t,26)});
 document.querySelectorAll('.col h3:not([data-i]),.ev:not([data-i])').forEach(h=>{h.dataset.i='1';lead(h)});
 /* Buttons that are just a search or location emoji */
 document.querySelectorAll('button:not([data-i])').forEach(b=>{
  const t=b.textContent.trim(),k=t==='\ud83d\udd0d'?'search':t==='\ud83d\udccd'?'pin':'';
  if(k){b.dataset.i='1';b.innerHTML=svg(k,22)}})}
let raf=0;
new MutationObserver(()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(dec)}).observe(document.body,{childList:true,subtree:true});
dec();
})();
