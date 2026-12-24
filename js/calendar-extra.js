/* ===== Calendar extras: search, jump to any month or date ===== */
(function(){
const st=document.createElement('style');
st.textContent='.ttl2{font:inherit;color:inherit;font-weight:inherit;text-align:left;padding:0;max-width:100%}'+
 '.mgrid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}'+
 '.mgrid .btn{padding:0;min-height:52px}'+
 '.sres{display:flex;flex-direction:column;gap:8px;max-height:52dvh;overflow:auto;min-height:60px}'+
 '#sq{-webkit-appearance:none;appearance:none}';
document.head.appendChild(st);

/* Keep the loaded event range around whatever month is being viewed. */
const _sc=setCur;
setCur=function(d){
 _sc(d);
 const a=ymd(new Date(d.getFullYear(),d.getMonth()-1,1)),b=ymd(new Date(d.getFullYear(),d.getMonth()+2,0));
 if(a<UI.evLo)UI.evLo=ymd(new Date(d.getFullYear(),d.getMonth()-3,1));
 if(b>UI.evHi)UI.evHi=ymd(new Date(d.getFullYear(),d.getMonth()+4,0))};

/* Tap the title to jump; magnifier opens search. */
const _vc=viewCal;
viewCal=function(){
 return _vc()
  .replace(/<h1>(.*?)<\/h1>/,'<h1><button class="ttl2" data-act="goto" aria-label="Pick a month or date">$1 \u25be</button></h1>')
  .replace('<button class="btn p" data-act="addEv">','<button class="btn sq" data-act="search" aria-label="Search events">\ud83d\udd0d</button><button class="btn p" data-act="addEv">')};

const MS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
function sheetGoto(){
 const y=UI.gy;
 sheet(`<h2>Go to</h2><div class="row" style="align-items:center;justify-content:space-between;flex-wrap:nowrap"><button class="btn sq" data-act="gyear" data-n="-1" aria-label="Previous year">\u2039</button><b style="font-size:24px">${y}</b><button class="btn sq" data-act="gyear" data-n="1" aria-label="Next year">\u203a</button></div>
 <div class="mgrid">${MS.map((m,i)=>`<button class="btn${y===UI.cur.getFullYear()&&i===UI.cur.getMonth()?' p':''}" data-act="gmonth" data-m="${i}">${m}</button>`).join('')}</div>
 <label class="lab" for="gd">Or pick an exact date</label><div class="row"><input id="gd" type="date" value="${ymd(UI.cur)}" style="flex:1"><button class="btn p" data-act="gdate">Go</button></div>
 <div class="row"><button class="btn" data-act="gtoday">Today</button><button class="btn" data-act="close">Cancel</button></div>`)}
function sheetSearch(){
 sheet(`<h2>Search events</h2><input id="sq" type="search" placeholder="Search past and upcoming events" enterkeyhint="search" autocomplete="off" autocapitalize="none"><div id="sres" class="sres"><div class="empty" style="padding:6px 0">Type at least 2 letters to search every event.</div></div><div class="row"><button class="btn" data-act="close">Close</button></div>`);
 setTimeout(()=>{const i=$('#sq');i&&i.focus()},60)}

const fmt=(d,y)=>new Date(d+'T12:00').toLocaleDateString(undefined,y?{month:'short',day:'numeric',year:'numeric'}:{month:'short',day:'numeric'});
let timer=0,tok=0;
document.addEventListener('input',e=>{if(e.target.id!=='sq')return;clearTimeout(timer);const v=e.target.value.trim();timer=setTimeout(()=>runSearch(v),250)});
async function runSearch(q){
 const box=$('#sres');if(!box)return;
 if(q.length<2){box.innerHTML='<div class="empty" style="padding:6px 0">Type at least 2 letters to search every event.</div>';return}
 const my=++tok;box.innerHTML='<div class="empty" style="padding:6px 0">Searching\u2026</div>';
 let rows=[];
 try{
  if(sb&&UI.online){
   const pat='%'+q.replace(/[\\%_]/g,'\\$&')+'%';
   const r=await sb.from('events').select('id,title,date,time,ext_id').ilike('title',pat).order('date').limit(400);
   if(my!==tok)return;
   if(r.error)throw r.error;
   rows=r.data}
  else rows=S.events.filter(e=>e.title.toLowerCase().includes(q.toLowerCase())).map(e=>({id:e.id,title:e.title,date:e.date,time:e.time,ext_id:''}))
 }catch(x){if(my===tok)box.innerHTML='<div class="empty" style="padding:6px 0">Search failed. Try again.</div>';return}
 const g=new Map();
 rows.forEach(r=>{const p=String(r.ext_id||''),k=p.includes(':')?p.split(':')[0]:r.id,x=g.get(k);
  if(x){if(r.date<x.a)x.a=r.date;if(r.date>x.b)x.b=r.date}else g.set(k,{t:r.title,a:r.date,b:r.date,time:r.time||''})});
 const list=[...g.values()],today=ymd(new Date());
 const up=list.filter(x=>x.b>=today).sort((a,b)=>a.a<b.a?-1:a.a>b.a?1:0),past=list.filter(x=>x.b<today).sort((a,b)=>a.a<b.a?1:a.a>b.a?-1:0);
 const item=x=>`<button class="ev evb" style="--pc:var(--acc)" data-act="sgo" data-d="${x.a}">${esc(x.t)} <small>${x.a===x.b?fmt(x.a,1):fmt(x.a,1)+' \u2013 '+fmt(x.b,1)}${x.time?' \u00b7 '+fmtT(x.time):x.a===x.b?' \u00b7 All day':''}</small></button>`;
 const sec=(t,a)=>a.length?`<small class="lab">${t} (${a.length})</small>`+a.map(item).join(''):'';
 box.innerHTML=(sec('Upcoming',up)+sec('Past',past))||'<div class="empty" style="padding:6px 0">No events found.</div>'+(rows.length>=400?'<small style="color:var(--mut)">Showing the first 400 matches. Try a more specific search.</small>':'')}

function go(d,view){setCur(d);if(view)UI.cv=view;closeSheet();render();sync()}
document.addEventListener('click',e=>{
 const b=e.target.closest&&e.target.closest('[data-act]');if(!b)return;
 const a=b.dataset.act;
 if(a==='goto'){UI.gy=UI.cur.getFullYear();sheetGoto()}
 else if(a==='search')sheetSearch();
 else if(a==='gyear'){UI.gy+=+b.dataset.n;sheetGoto()}
 else if(a==='gmonth'){const m=+b.dataset.m,y=UI.gy;go(new Date(y,m,Math.min(UI.cur.getDate(),new Date(y,m+1,0).getDate())))}
 else if(a==='gdate'){const v=$('#gd').value;if(v)go(new Date(v+'T12:00'))}
 else if(a==='gtoday')go(new Date())
 else if(a==='sgo')go(new Date(b.dataset.d+'T12:00'),'day')},true);
})();
