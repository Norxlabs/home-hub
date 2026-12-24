/* ===== Data layer additions: approved people only, chore due dates and repeats, offline snapshot ===== */
(function(){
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
 const r=await sb.from('chores').select('id,due,repeat_every');
 if(!r.error&&r.data){const m=new Map(r.data.map(x=>[x.id,x]));S.chores.forEach(c=>{const x=m.get(c.id);if(x){c.due=x.due||'';c.repeat=x.repeat_every||''}})}
 try{localStorage.setItem('hubSnap',JSON.stringify({uid:SESSION.user.id,S,PROF}))}catch(x){}};

const needsDb=m=>/due|repeat_every/.test(String(m||''));
const nextDue=(d,rule)=>{const t=ymd(new Date()),x=new Date(((d&&d>t)?d:t)+'T12:00');if(rule==='daily')x.setDate(x.getDate()+1);else if(rule==='weekly')x.setDate(x.getDate()+7);else if(rule==='monthly')x.setMonth(x.getMonth()+1);return ymd(x)};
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
