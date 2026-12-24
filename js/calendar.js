/* ===== Calendar: month, week and day views, colored by person ===== */
const wkStart=d=>addD(d,-d.getDay());
function setCur(d){UI.cur=d;UI.month=new Date(d.getFullYear(),d.getMonth(),1)}
function calTitle(){
 const c=UI.cur;
 if(UI.cv==='day')return c.toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'});
 if(UI.cv==='week'){const a=wkStart(c),b=addD(a,6),o={month:'short',day:'numeric'};return a.toLocaleDateString(undefined,o)+' – '+b.toLocaleDateString(undefined,a.getMonth()===b.getMonth()?{day:'numeric'}:o)+', '+b.getFullYear()}
 return c.toLocaleDateString(undefined,{month:'long',year:'numeric'})}
function viewMonth(){
 const y=UI.cur.getFullYear(),m=UI.cur.getMonth(),start=new Date(y,m,1-new Date(y,m,1).getDay()),today=ymd(new Date());
 let cells=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d=>`<div class="dow">${d}</div>`).join('');
 for(let i=0;i<42;i++){
  const d=new Date(start);d.setDate(start.getDate()+i);const k=ymd(d),ev=S.events.filter(e=>e.date===k).sort(byTime);
  cells+=`<button class="day${d.getMonth()!==m?' off':''}${k===today?' today':''}" data-act="day" data-d="${k}"><b>${d.getDate()}</b>${ev.slice(0,3).map(e=>`<i style="--pc:${pcol(e.own||e.by)}">${esc(e.title)}</i>`).join('')}${ev.length>3?`<em>+${ev.length-3} more</em>`:''}</button>`}
 return `<div class="grid">${cells}</div>${agendaHtml()}`}
function viewWeek(){
 const a=wkStart(UI.cur),today=ymd(new Date());
 return `<div class="wk">${[...Array(7)].map((_,i)=>{const d=addD(a,i),k=ymd(d),ev=S.events.filter(e=>e.date===k).sort(byTime);
  return `<div class="wd${k===today?' today':''}"><button class="wh" data-act="day" data-d="${k}"><small>${d.toLocaleDateString(undefined,{weekday:'short'})}</small><b>${d.getDate()}</b></button><div class="we">${ev.map(e=>evRow(e)).join('')||'<div class="empty" style="padding:4px 0">Nothing</div>'}</div></div>`}).join('')}</div>`}
function viewDay(){
 const ev=S.events.filter(e=>e.date===ymd(UI.cur)).sort((a,b)=>(a.time?1:0)-(b.time?1:0)||byTime(a,b));
 return `<div class="dayv">${ev.map(e=>`<button class="dr" style="--pc:${pcol(e.own||e.by)}" data-act="editEv" data-id="${e.id}"><b>${fmtT(e.time)}</b><span>${esc(e.title)}${e.src==='google'?`<small style="color:var(--mut)"> · ${esc(nm(e.own))}</small>`:''}</span></button>`).join('')||'<div class="empty">Nothing scheduled. Tap “+ Event” to add something.</div>'}</div>`}
function viewCal(){
 const seg=[['day','Day'],['week','Week'],['month','Month']].map(([k,t])=>`<button class="btn${UI.cv===k?' p':''}" data-act="cv" data-id="${k}">${t}</button>`).join('');
 const legend=PROF.length>1?`<div class="legend">${PROF.map(p=>`<span><b style="background:${pcol(p.id)}"></b>${esc(p.name)}</span>`).join('')}</div>`:'';
 return `<div class="hd"><h1>${esc(calTitle())}</h1><button class="btn p" data-act="addEv">+ Event</button></div>
 <div class="cbar"><div class="seg">${seg}</div><span class="gap"></span><button class="btn sq" data-act="nav" data-n="-1" aria-label="Previous">‹</button><button class="btn" data-act="today">Today</button><button class="btn sq" data-act="nav" data-n="1" aria-label="Next">›</button></div>${legend}`
 +(UI.cv==='day'?viewDay():UI.cv==='week'?viewWeek():viewMonth())}
