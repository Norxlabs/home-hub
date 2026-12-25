/* ===== Data layer additions: approved people only, chore due dates and repeats, events by date range, offline snapshot ===== */
(function(){
/* Events are loaded for a date window around today, widened when you browse further away. */
UI.evLo=ymd(addD(new Date(),-90));UI.evHi=ymd(addD(new Date(),400));
/* A hub event with an end date becomes one entry per day, all sharing the same id. */
const mapEv=e=>{
 const b={id:e.id,title:e.title,date:e.date,time:e.time||'',ts:Date.parse(e.updated_at||e.created_at)||0,by:e.updated_by,src:e.source,own:e.owner_id,editable:e.editable,multi:String(e.ext_id||'').includes(':'),ext:e.ext_id||'',cal:e.cal_id||''};
 if(e.source!=='google'&&e.end_date&&e.end_date>e.date&&!e.time){
  const out=[],n=Math.min(31,Math.round((Date.parse(e.end_date+'T12:00:00Z')-Date.parse(e.date+'T12:00:00Z'))/864e5)+1);
  for(let i=0;i<n;i++)out.push(Object.assign({},b,{date:ymd(addD(new Date(e.date+'T12:00:00'),i)),multi:true,s:e.date,e:e.end_date}));
  return out}
 return [b]};
async function fetchEvents(){
 const out=[];
 for(let f=0;f<20000;f+=1000){
  const r=await sb.from('events').select('*').gte('date',UI.evLo).lte('date',UI.evHi).order('date').order('id').range(f,f+999);
  chk(r);out.push(...r.data);if(r.data.length<1000)break}
 return out}

const _load=sbApi.load.bind(sbApi);
sbApi.load=async function(){
 try{await _load()}catch(e){
  const off=!navigator.onLine||/fetch|network|load failed/i.test(String(e&&e.message));
  let snap=null;try{snap=JSON.parse(localStorage.getItem('hubSnap'))}catch(x){}
  if(off&&snap&&SESSION&&snap.uid===SESSION.user.id){
   S=snap.S;PROF=snap.PROF;ME=PROF.find(p=>p.id===snap.uid)||ME;UI.stale=true;
   if(!UI.offToast){UI.offToast=true;toast('Offline: showing the last saved data',5000)}
   return}
  throw e}
 UI.stale=false;UI.offToast=false;
 PROF=PROF.filter(p=>p.approved!==false).sort((a,b)=>String(a.name).localeCompare(String(b.name)));
 ME=PROF.find(p=>p.id===SESSION.user.id)||ME;
 S.events=(await fetchEvents()).flatMap(mapEv);
 const r=await sb.from('chores').select('id,due,repeat_every');
 if(!r.error&&r.data){const m=new Map(r.data.map(x=>[x.id,x]));S.chores.forEach(c=>{const x=m.get(c.id);if(x){c.due=x.due||'';c.repeat=x.repeat_every||''}})}
 try{localStorage.setItem('hubSnap',JSON.stringify({uid:SESSION.user.id,S,PROF}))}catch(x){}};

const needsDb=m=>/due|repeat_every/.test(String(m||''));
const nextDue=(d,rule)=>{const t=ymd(new Date()),x=new Date(((d&&d>t)?d:t)+'T12:00:00');if(rule==='daily')x.setDate(x.getDate()+1);else if(rule==='weekly')x.setDate(x.getDate()+7);else if(rule==='monthly')x.setMonth(x.getMonth()+1);return ymd(x)};
const nice=d=>new Date(d+'T12:00').toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'});
sbApi.addChore=async function(c){
 const base={title:c.title,who:c.who||'',col:0};
 let r=await sb.from('chores').insert(Object.assign({},base,{due:c.due||null,repeat_every:c.repeat||''}));
 if(r.error&&needsDb(r.error.message)){if(c.due||c.repeat)toast('Due dates and repeats need a database update first',5000);r=await sb.from('chores').insert(base)}
 chk(r)};
sbApi.updateChore=async function(c,f){
 const base={title:f.title,who:f.who||''};
 let r=await sb.from('chores').update(Object.assign({},base,{due:f.due||null,repeat_every:f.repeat||''})).eq('id',c.id);
 if(r.error&&needsDb(r.error.message)){if(f.due||f.repeat)toast('Due dates and repeats need a database update first',5000);r=await sb.from('chores').update(base).eq('id',c.id)}
 chk(r)};
sbApi.moveChore=async function(c,col){
 chk(await sb.from('chores').update({col}).eq('id',c.id));
 if(col===2&&c.col!==2&&c.repeat){const nd=nextDue(c.due,c.repeat);
  chk(await sb.from('chores').insert({title:c.title,who:c.who||'',col:0,due:nd,repeat_every:c.repeat}));
  toast('Done! The next one is due '+nice(nd),5000)}};
sbApi.delChore=async function(c){chk(await sb.from('chores').delete().eq('id',c.id))};

mock.addChore=async function(c){c.id=uid();c.col=0;c.ts=Date.now();S.chores.push(c);this.save()};
mock.updateChore=async function(c,f){c.title=f.title;c.who=f.who||'';c.due=f.due||'';c.repeat=f.repeat||'';c.ts=Date.now();this.save()};
mock.moveChore=async function(c,col){
 const was=c.col;c.col=col;c.ts=Date.now();
 if(col===2&&was!==2&&c.repeat)S.chores.push({id:uid(),title:c.title,who:c.who,col:0,ts:Date.now(),due:nextDue(c.due,c.repeat),repeat:c.repeat});
 this.save()};
mock.delChore=async function(c){S.chores=S.chores.filter(x=>x!==c);this.save()};
})();
