/* ===== Calendar redesign: Schedule, Day timeline, Week and Month views, person filter, swipe navigation, wall display ===== */
(function(){
const VIEWS=[['sched','Schedule'],['day','Day'],['week','Week'],['month','Month']];
let sv='';try{sv=localStorage.getItem('hubCv')||''}catch(e){}
UI.cv=VIEWS.some(v=>v[0]===sv)?sv:'sched';UI.cpf='all';UI.cn=14;UI.cwall=false;
const o2=(d,o)=>d.toLocaleDateString(undefined,o);
const mins=t=>+t.slice(0,2)*60+ +t.slice(3,5);
/* Hub events belong to whoever last edited them. Events from the shared Google calendar belong to everyone. */
const pidOf=e=>e.src==='google'?null:(e.by||e.own||null);
const srt=(a,b)=>(a.time?1:0)-(b.time?1:0)||String(a.time).localeCompare(String(b.time))||String(a.title).localeCompare(String(b.title));
const evs=k=>S.events.filter(e=>e.date===k&&(UI.cpf==='all'||!pidOf(e)||pidOf(e)===UI.cpf)).sort(srt);
const meals=k=>(S.plan||[]).filter(p=>p.date===k).sort((a,b)=>(a.meal==='lunch'?0:1)-(b.meal==='lunch'?0:1));
const mealHtml=k=>meals(k).map(p=>'<div class="cz-ml"><i>'+esc(p.meal||'meal')+'</i><span>'+esc(p.title)+'</span></div>').join('');
const wxDay=k=>{try{return W&&W.daily?W.daily.find(d=>d.date===k)||null:null}catch(e){return null}};
const wxChip=k=>{const d=wxDay(k);return d?'<span class="cz-wx">'+WX(d.code)[0]+'<b>'+deg(d.hi)+'</b></span>':''};
const dots=L=>{const c=[];L.forEach(e=>{const x=evCol(e);if(!c.includes(x))c.push(x)});return '<span class="cz-dots">'+c.slice(0,3).map(x=>'<i style="--pc:'+x+'"></i>').join('')+'</span>'};

function ecard(e){
 const pid=pidOf(e),pr=pid&&PROF.find(p=>p.id===pid);
 let sub='';
 if(e.s&&e.e&&e.e>e.s){
  const A=Date.parse(e.s+'T12:00:00Z'),i=Math.round((Date.parse(e.date+'T12:00:00Z')-A)/864e5)+1,n=Math.round((Date.parse(e.e+'T12:00:00Z')-A)/864e5)+1;
  sub='Day '+i+' of '+n}
 return '<button type="button" class="cz-ec" style="--pc:'+evCol(e)+'" data-act="editEv" data-id="'+esc(e.id)+'"><i></i><span class="cz-et">'+fmtT(e.time)+'</span><span class="cz-em"><b>'+esc(e.title)+'</b>'+(sub?'<small>'+sub+'</small>':'')+'</span>'+(pr?'<span class="cz-av" style="background:'+pcol(pid)+'">'+esc(initial(pr.name))+'</span>':'')+'</button>'}

/* ---------- Schedule: one row per day, starting from the chosen date ---------- */
function vSched(){
 const t=ymd(new Date()),tm=ymd(addD(new Date(),1));let h='<div class="cz-s">';
 for(let i=0;i<UI.cn;i++){
  const d=addD(UI.cur,i),k=ymd(d),L=evs(k),M=mealHtml(k),emp=!L.length&&!M;
  const lab=k===t?'Today':k===tm?'Tomorrow':o2(d,{weekday:'long'}),dt=o2(d,{month:'short',day:'numeric'});
  h+='<section class="cz-day'+(k===t?' today':'')+(emp?' emp':'')+'"><button type="button" class="cz-dh" data-act="day" data-d="'+k+'"><span class="cz-dn">'+d.getDate()+'</span><span class="cz-dl"><b>'+lab+'</b><small>'+dt+(emp?' · Nothing planned':'')+'</small></span>'+wxChip(k)+'</button>'+L.map(ecard).join('')+M+'</section>'}
 return h+'<button type="button" class="btn" data-act="cmore">Show more days</button></div>'}

/* ---------- Day: week strip, all-day items, hour timeline with a now line ---------- */
function vDay(){
 const k=ymd(UI.cur),t=ymd(new Date()),all=evs(k),timed=all.filter(e=>e.time),ad=all.filter(e=>!e.time),ws=wkStart(UI.cur);
 const strip='<div class="cz-ws">'+[...Array(7)].map((_,i)=>{const d=addD(ws,i),kk=ymd(d);return '<button type="button" class="cz-wd'+(kk===k?' sel':'')+(kk===t?' tod':'')+'" data-act="cgo" data-d="'+kk+'"><small>'+o2(d,{weekday:'narrow'})+'</small><b>'+d.getDate()+'</b>'+dots(evs(kk))+'</button>'}).join('')+'</div>';
 let lo=8,hi=20;timed.forEach(e=>{const hh=+e.time.slice(0,2);lo=Math.min(lo,hh);hi=Math.max(hi,hh+2)});
 const nowM=new Date().getHours()*60+new Date().getMinutes();
 if(k===t){lo=Math.min(lo,Math.floor(nowM/60));hi=Math.max(hi,Math.floor(nowM/60)+1)}
 lo=Math.max(0,lo);hi=Math.min(24,hi);
 const RH=56,items=timed.map(e=>({e,s:mins(e.time),f:mins(e.time)+60})).sort((a,b)=>a.s-b.s),groups=[];let g=null;
 items.forEach(it=>{
  if(!g||it.s>=g.end){g={end:it.f,its:[],cols:[]};groups.push(g)}
  let c=0;while(g.cols[c]!==undefined&&g.cols[c]>it.s)c++;
  g.cols[c]=it.f;it.c=c;g.end=Math.max(g.end,it.f);g.its.push(it)});
 groups.forEach(x=>x.its.forEach(it=>{it.n=x.cols.length}));
 let tl='';
 for(let hh=lo;hh<=hi;hh++)tl+='<div class="cz-hr" style="top:'+((hh-lo)*RH)+'px"><span>'+(hh%24===0?'12 AM':hh===12?'12 PM':hh<12?hh+' AM':(hh-12)+' PM')+'</span></div>';
 items.forEach(it=>{
  const top=(it.s-lo*60)/60*RH+1;
  tl+='<button type="button" class="cz-bk" style="--pc:'+evCol(it.e)+';top:'+top+'px;height:'+(RH-3)+'px;left:calc(52px + (100% - 52px) * '+(it.c/it.n)+');width:calc((100% - 52px) * '+(1/it.n)+' - 4px)" data-act="editEv" data-id="'+esc(it.e.id)+'"><b>'+esc(it.e.title)+'</b><small>'+fmtT(it.e.time)+'</small></button>'});
 if(k===t&&nowM>=lo*60&&nowM<=hi*60)tl+='<div class="cz-now" style="top:'+((nowM-lo*60)/60*RH)+'px"></div>';
 const top=(ad.length||meals(k).length)?'<div class="cz-s" style="gap:8px;margin-bottom:12px">'+ad.map(ecard).join('')+mealHtml(k)+'</div>':'';
 const body=timed.length||k===t?'<div class="cz-tl" style="height:'+((hi-lo)*RH+10)+'px">'+tl+'</div>':(all.length||meals(k).length?'':'<div class="cz-no">Nothing scheduled. Tap “+ Event” to add something.</div>');
 return strip+top+body}

/* ---------- Week: seven day cards (swipe sideways on a phone) ---------- */
function vWeek(){
 const ws=wkStart(UI.cur),t=ymd(new Date());
 return '<div class="cz-wk">'+[...Array(7)].map((_,i)=>{
  const d=addD(ws,i),k=ymd(d),L=evs(k),M=meals(k);
  return '<div class="cz-wc'+(k===t?' tod':'')+'"><button type="button" class="cz-wh" data-act="day" data-d="'+k+'"><small>'+o2(d,{weekday:'short'})+'</small><b>'+d.getDate()+'</b>'+wxChip(k)+'</button>'+
   L.map(e=>'<button type="button" class="cz-we" style="--pc:'+evCol(e)+'" data-act="editEv" data-id="'+esc(e.id)+'">'+(e.time?'<small>'+fmtT(e.time)+'</small>':'')+'<b>'+esc(e.title)+'</b></button>').join('')+
   M.map(p=>'<div class="cz-wm">'+esc(p.title)+'</div>').join('')+
   (!L.length&&!M.length?'<div class="cz-no" style="text-align:center">–</div>':'')+'</div>'}).join('')+'</div>'}

/* ---------- Month: dots in the grid, the chosen day opens below ---------- */
function vMonth(){
 const y=UI.cur.getFullYear(),m=UI.cur.getMonth(),start=new Date(y,m,1-new Date(y,m,1).getDay()),t=ymd(new Date()),sel=ymd(UI.cur);
 let g=['S','M','T','W','T','F','S'].map(d=>'<div class="cz-dw">'+d+'</div>').join('');
 for(let i=0;i<42;i++){
  const d=addD(start,i),k=ymd(d);
  g+='<button type="button" class="cz-md'+(d.getMonth()!==m?' off':'')+(k===t?' tod':'')+(k===sel?' sel':'')+'" data-act="msel" data-d="'+k+'" aria-label="'+o2(d,{weekday:'long',month:'long',day:'numeric'})+'"><b>'+d.getDate()+'</b>'+dots(evs(k))+'</button>'}
 const L=evs(sel),M=mealHtml(sel);
 return '<div class="cz-mg">'+g+'</div><div class="cz-p"><div class="cz-ph"><h3>'+o2(UI.cur,{weekday:'long',month:'long',day:'numeric'})+'</h3>'+wxChip(sel)+'<button type="button" class="btn" data-act="addEv">+ Add</button></div>'+(L.map(ecard).join('')||(M?'':'<div class="cz-no">Nothing planned</div>'))+M+'</div>'}

/* ---------- Wall display: big clock, today and the next days, dims at night ---------- */
function wallView(){
 const n=new Date(),hh=n.getHours(),dim=hh>=22||hh<6;
 let c='';try{if(W&&W.current)c='<span class="cz-wx">'+ico(W.current.code,hh)+'<b>'+deg(W.current.temp)+'</b></span>'}catch(e){}
 let days='';
 for(let i=0;i<7;i++){
  const d=addD(n,i),k=ymd(d),L=S.events.filter(e=>e.date===k).sort(srt),M=mealHtml(k);
  if(i>0&&!L.length&&!M)continue;
  days+='<section class="cz-day'+(i===0?' today':'')+'"><div class="cz-dh"><span class="cz-dn">'+d.getDate()+'</span><span class="cz-dl"><b>'+(i===0?'Today':i===1?'Tomorrow':o2(d,{weekday:'long'}))+'</b><small>'+o2(d,{month:'short',day:'numeric'})+'</small></span>'+wxChip(k)+'</div>'+(L.map(ecard).join('')||'<div class="cz-no">Nothing planned</div>')+M+'</section>'}
 return '<div class="cz cz-wall'+(dim?' dim':'')+'"><div class="cz-wt"><div><b>'+n.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})+'</b><span>'+o2(n,{weekday:'long',month:'long',day:'numeric'})+'</span></div>'+c+'<button type="button" class="btn" data-act="cwall">Exit</button></div><div class="cz-wdays">'+days+'</div></div>'}
let wt=0,wl=null;
async function wake(on){try{if(on&&navigator.wakeLock)wl=await navigator.wakeLock.request('screen');else if(wl){await wl.release();wl=null}}catch(e){}}
function wallTick(){
 clearInterval(wt);if(!UI.cwall)return;let n=0;
 wt=setInterval(()=>{if(!UI.cwall||UI.tab!=='cal'||$('#ov .ov'))return;n++;if(n%5===0)sync();else render()},60000)}

/* ---------- Page ---------- */
viewCal=function(){
 if(UI.cwall)return wallView();
 if(UI.cpf!=='all'&&!PROF.some(p=>p.id===UI.cpf))UI.cpf='all';
 const title=UI.cv==='day'?o2(UI.cur,{weekday:'long',month:'long',day:'numeric'}):calTitle();
 const seg=VIEWS.map(([k,t])=>'<button type="button" class="'+(UI.cv===k?'on':'')+'" data-act="cv" data-id="'+k+'">'+t+'</button>').join('');
 const chips=PROF.length>1?'<div class="cz-chips">'+[['all','Everyone']].concat(PROF.map(p=>[p.id,p.name])).map(([id,n])=>'<button type="button" class="cz-ch'+(UI.cpf===id?' on':'')+'" data-act="cpf" data-id="'+esc(id)+'">'+(id==='all'?'':'<i style="background:'+pcol(id)+'"></i>')+esc(n)+'</button>').join('')+'</div>':'<span></span>';
 const body=UI.cv==='day'?vDay():UI.cv==='week'?vWeek():UI.cv==='month'?vMonth():vSched();
 return '<div class="cz"><div class="hd"><h1><button type="button" class="ttl2" data-act="goto" aria-label="Pick a month or date">'+esc(title)+' ▾</button></h1><button class="btn sq" data-act="search" aria-label="Search events">🔍</button><button class="btn p" data-act="addEv">+ Event</button></div>'+
  '<div class="cz-seg">'+seg+'</div><div class="cz-row">'+chips+'<div class="cz-nv"><button class="btn sq" data-act="cnav" data-n="-1" aria-label="Previous">‹</button><button class="btn" data-act="today">Today</button><button class="btn sq" data-act="cnav" data-n="1" aria-label="Next">›</button></div></div>'+
  body+'<div class="cz-foot"><button class="btn" data-act="cwall">Wall display</button></div></div>'};

function cnav(n){
 const c=UI.cur;let t;
 if(UI.cv==='month'){t=new Date(c.getFullYear(),c.getMonth()+n,1);t.setDate(Math.min(c.getDate(),new Date(t.getFullYear(),t.getMonth()+1,0).getDate()))}
 else t=addD(c,n*(UI.cv==='week'||UI.cv==='sched'?7:1));
 setCur(t);render();sync()}

document.addEventListener('click',e=>{
 const b=e.target.closest&&e.target.closest('[data-act]');if(!b)return;
 const a=b.dataset.act,id=b.dataset.id;
 if(a==='cv'){try{localStorage.setItem('hubCv',id)}catch(x){}}
 else if(a==='cpf'){UI.cpf=id;render()}
 else if(a==='cmore'){UI.cn+=14;render()}
 else if(a==='cnav')cnav(+b.dataset.n)
 else if(a==='cgo'||a==='msel'){const m=UI.cur.getMonth();setCur(new Date(b.dataset.d+'T12:00'));render();if(UI.cur.getMonth()!==m)sync()}
 else if(a==='cwall'){UI.cwall=!UI.cwall;wake(UI.cwall);wallTick();render();if(UI.cwall)sync()}},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&UI.cwall){UI.cwall=false;wake(false);wallTick();render()}});

/* Swipe left or right to move between days, weeks and months */
let sx=0,sy=0,sok=false;
document.addEventListener('touchstart',e=>{
 const w=e.target.closest&&e.target.closest('.cz-wk');
 sok=UI.tab==='cal'&&!UI.cwall&&e.touches.length===1&&!(e.target.closest&&e.target.closest('#ov,input,textarea'))&&!(w&&w.scrollWidth>w.clientWidth+2);
 if(sok){sx=e.touches[0].clientX;sy=e.touches[0].clientY}},{passive:true});
document.addEventListener('touchend',e=>{
 if(!sok)return;sok=false;
 const t=e.changedTouches[0],dx=t.clientX-sx,dy=t.clientY-sy;
 if(Math.abs(dx)>70&&Math.abs(dy)<45&&Math.abs(dx)>Math.abs(dy)*2)cnav(dx<0?1:-1)},{passive:true});

const css=[
 ':where(.cz button:not(.btn)){font:inherit;color:inherit;background:none;border:0;padding:0;text-align:left;cursor:pointer;-webkit-tap-highlight-color:transparent}',
 '.cz-seg{display:flex;background:var(--line);border-radius:12px;padding:3px;gap:2px}',
 '.cz-seg button{flex:1;min-height:40px;border-radius:10px;font-weight:600;color:var(--mut);text-align:center}',
 '.cz-seg button.on{background:var(--card);color:var(--ink);box-shadow:0 1px 3px rgba(0,0,0,.14)}',
 '.cz-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;margin:10px 0 12px}',
 '.cz-chips{display:flex;gap:8px;flex-wrap:wrap}',
 '.cz-ch{display:inline-flex;align-items:center;gap:8px;min-height:40px;padding:0 14px;border-radius:99px;background:var(--card);border:1px solid var(--line);font-weight:600}',
 '.cz-ch i{width:12px;height:12px;border-radius:50%}',
 '.cz-ch.on{background:var(--acc);border-color:var(--acc);color:#fff}',
 '.cz-nv{display:flex;gap:6px}',
 '.cz-s{display:flex;flex-direction:column;gap:12px}',
 '.cz-day{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:12px;display:flex;flex-direction:column;gap:8px}',
 '.cz-day.emp{padding:8px 12px;background:transparent;border-style:dashed}',
 '.cz-dh{display:flex;align-items:center;gap:12px;width:100%}',
 '.cz-dn{width:38px;height:38px;border-radius:50%;display:grid;place-items:center;font-weight:700;font-size:18px;flex:none}',
 '.cz-day.today .cz-dn{background:var(--acc);color:#fff}',
 '.cz-dl{flex:1;min-width:0;display:flex;flex-direction:column;line-height:1.2}',
 '.cz-dl b{font-size:16px}.cz-dl small{color:var(--mut);font-size:13px}',
 '.cz-wx{display:inline-flex;align-items:center;gap:6px;font-size:22px}.cz-wx b{font-size:15px}',
 '.cz-no{color:var(--mut);font-size:14px;padding:6px 0}',
 '.cz-ec{display:flex;align-items:center;gap:10px;width:100%;min-height:52px;padding:8px 10px 8px 0;border-radius:12px;background:color-mix(in srgb,var(--pc) 14%,var(--card));overflow:hidden}',
 '.cz-ec>i{width:5px;align-self:stretch;border-radius:3px;background:var(--pc);flex:none;margin-left:6px}',
 '.cz-et{width:68px;flex:none;font-size:13px;color:var(--mut);font-weight:600;line-height:1.2}',
 '.cz-em{flex:1;min-width:0;display:flex;flex-direction:column;line-height:1.25}',
 '.cz-em b{font-weight:600;font-size:16px}.cz-em small{color:var(--mut);font-size:13px}',
 '.cz-av{width:26px;height:26px;border-radius:50%;display:grid;place-items:center;font-size:12px;font-weight:700;color:#1c2b36;flex:none}',
 '.cz-ml{display:flex;gap:8px;align-items:baseline;padding:8px 12px;border-radius:12px;background:color-mix(in srgb,var(--acc) 12%,var(--card));font-size:14px}',
 '.cz-ml i{font-style:normal;font-weight:700;font-size:12px;text-transform:uppercase;letter-spacing:.05em;color:var(--acc)}',
 '.cz-ws{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;margin-bottom:12px}',
 '.cz-wd{display:flex;flex-direction:column;align-items:center;gap:2px;padding:6px 0;border-radius:14px;min-height:64px;text-align:center}',
 '.cz-wd small{color:var(--mut);font-size:12px;font-weight:600}',
 '.cz-wd b{font-size:17px;width:32px;height:32px;display:grid;place-items:center;border-radius:50%}',
 '.cz-wd.tod b{color:var(--acc)}.cz-wd.sel b{background:var(--acc);color:#fff}',
 '.cz-dots{display:flex;gap:3px;height:6px;justify-content:center}.cz-dots i{width:6px;height:6px;border-radius:50%;background:var(--pc)}',
 '.cz-tl{position:relative;margin-top:6px}',
 '.cz-hr{position:absolute;left:0;right:0;border-top:1px solid var(--line)}',
 '.cz-hr span{position:absolute;left:0;top:-9px;width:46px;font-size:12px;color:var(--mut);background:var(--bg);padding-right:4px}',
 '.cz-bk{position:absolute;border-radius:10px;padding:6px 8px 6px 10px;overflow:hidden;background:color-mix(in srgb,var(--pc) 30%,var(--card));border-left:4px solid var(--pc);line-height:1.2}',
 '.cz-bk b{display:block;font-size:14.5px;font-weight:600}.cz-bk small{color:var(--mut);font-size:12.5px}',
 '.cz-now{position:absolute;left:44px;right:0;height:2px;background:#e0392b;z-index:2}',
 '.cz-now::before{content:"";position:absolute;left:-5px;top:-4px;width:10px;height:10px;border-radius:50%;background:#e0392b}',
 '.cz-wk{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:8px;align-items:start}',
 '.cz-wc{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:8px;display:flex;flex-direction:column;gap:6px;min-height:200px}',
 '.cz-wc.tod{border-color:var(--acc);box-shadow:0 0 0 1px var(--acc)}',
 '.cz-wh{display:flex;flex-direction:column;align-items:center;gap:2px;width:100%;text-align:center}',
 '.cz-wh small{color:var(--mut);font-weight:700;font-size:12px;text-transform:uppercase}.cz-wh b{font-size:20px}',
 '.cz-we{display:flex;flex-direction:column;width:100%;padding:6px 8px;border-radius:10px;border-left:4px solid var(--pc);background:color-mix(in srgb,var(--pc) 22%,var(--card));line-height:1.2}',
 '.cz-we small{color:var(--mut);font-size:11.5px;font-weight:600}.cz-we b{font-size:13.5px;font-weight:600;overflow-wrap:anywhere}',
 '.cz-wm{font-size:12px;padding:4px 6px;border-radius:8px;background:color-mix(in srgb,var(--acc) 12%,var(--card))}',
 '@media(max-width:700px){.cz-wk{grid-template-columns:repeat(7,44vw);overflow-x:auto;scroll-snap-type:x mandatory;-webkit-overflow-scrolling:touch;padding-bottom:8px}.cz-wc{scroll-snap-align:start}}',
 '.cz-mg{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:2px}',
 '.cz-dw{text-align:center;color:var(--mut);font-size:12px;font-weight:700;padding:4px 0}',
 '.cz-md{display:flex;flex-direction:column;align-items:center;gap:4px;min-height:52px;padding:6px 0;border-radius:14px}',
 '.cz-md b{width:30px;height:30px;display:grid;place-items:center;border-radius:50%;font-size:16px;font-weight:600}',
 '.cz-md.off{opacity:.4}.cz-md.tod b{color:var(--acc);font-weight:800}.cz-md.sel b{background:var(--acc);color:#fff}',
 '.cz-p{margin-top:12px;display:flex;flex-direction:column;gap:8px}',
 '.cz-ph{display:flex;align-items:center;gap:10px}.cz-ph h3{flex:1;margin:0;font-size:18px}',
 '.cz-foot{display:flex;justify-content:center;margin:18px 0 6px}',
 '.cz-wall{position:fixed;left:0;top:0;right:0;bottom:0;z-index:30;background:var(--bg);padding:max(20px,env(safe-area-inset-top)) 28px 28px;overflow:auto;-webkit-overflow-scrolling:touch;font-size:1.3em}',
 '.cz-wall.dim{filter:brightness(.6)}',
 '.cz-wt{display:flex;align-items:center;gap:20px;margin-bottom:18px}',
 '.cz-wt>div{flex:1;display:flex;flex-direction:column;line-height:1.1}.cz-wt b{font-size:52px}.cz-wt span{color:var(--mut)}',
 '.cz-wdays{display:grid;grid-template-columns:repeat(auto-fit,minmax(340px,1fr));gap:16px;align-items:start}'
].join('');
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
})();
