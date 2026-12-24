/* ===== Supabase backend: shared household data, logins, realtime ===== */
const chk=r=>{if(r.error)throw new Error(/JWT/.test(r.error.message)?'auth':r.error.message)};
const sbApi={
 async load(){
  const q=t=>sb.from(t).select('*'),R=await Promise.all([q('events'),q('chores'),q('lists').order('created_at'),q('list_items').order('created_at'),q('recipes'),q('notes').order('created_at',{ascending:false}).limit(30),q('profiles'),sb.from('google_accounts').select('id,email,last_sync,last_error,can_push'),q('google_calendars').order('name')]);
  R.forEach(chk);const [ev,ch,ls,it,rc,nt,pr,ga,gc]=R.map(r=>r.data),t=x=>Date.parse(x.updated_at||x.created_at)||0;
  PROF=pr;ME=pr.find(p=>p.id===SESSION.user.id)||{id:SESSION.user.id,name:'Me'};SEEN=Date.parse(ME.last_seen)||0;
  S.events=ev.map(e=>({id:e.id,title:e.title,date:e.date,time:e.time||'',ts:t(e),by:e.updated_by,src:e.source,own:e.owner_id,editable:e.editable,multi:String(e.ext_id||'').includes(':')}));
  S.chores=ch.map(c=>({id:c.id,title:c.title,who:c.who||'',col:c.col,ts:t(c),by:c.updated_by}));
  S.lists=ls.map(l=>({id:l.id,name:l.name,items:it.filter(i=>i.list_id===l.id).map(i=>({id:i.id,text:i.text,done:i.done,ts:t(i),by:i.updated_by}))}));
  S.recipes=rc.map(r=>({id:r.id,title:r.title,ing:r.ing||[],steps:r.steps||[],url:r.url||'',img:r.img||'',time:r.time||0,src:r.src||'Mine',fav:r.fav,ts:Date.parse(r.created_at)||0,by:r.created_by}));
  S.notes=nt.map(n=>({id:n.id,from:n.from_user,to:n.to_user,body:n.body,ts:Date.parse(n.created_at)||0,read:!!n.read_at}));S.gAccounts=ga;S.gCals=gc},
 async addEvent(e){chk(await sb.from('events').insert({title:e.title,date:e.date,time:e.time||''}))},
 async addChore(c){chk(await sb.from('chores').insert({title:c.title,who:c.who||'',col:0}))},
 async moveChore(c,col){chk(await sb.from('chores').update({col}).eq('id',c.id))},
 async addList(n){chk(await sb.from('lists').insert({name:n}))},
 async addItem(l,t){chk(await sb.from('list_items').insert({list_id:l.id,text:t}))},
 async toggleItem(l,i){chk(await sb.from('list_items').update({done:!i.done}).eq('id',i.id))},
 async addRecipe(r){chk(await sb.from('recipes').insert({title:r.title,ing:r.ing,steps:r.steps,src:r.src||'Mine',url:r.url||'',img:r.img||'',time:r.time||0,fav:!!r.fav}))},
 async updateRecipe(r){chk(await sb.from('recipes').update({fav:!!r.fav}).eq('id',r.id))},
 async delRecipe(r){chk(await sb.from('recipes').delete().eq('id',r.id))},
 async sendNote(to,body){chk(await sb.from('notes').insert({to_user:to,body}))},
 async readNote(n){chk(await sb.from('notes').update({read_at:new Date().toISOString()}).eq('id',n.id))},
 async markSeen(){chk(await sb.from('profiles').update({last_seen:new Date().toISOString()}).eq('id',ME.id))},
 async gCall(path,body){const r=await fetch(CONFIG.SUPABASE_URL+'/functions/v1/google/'+path,{method:'POST',headers:{Authorization:'Bearer '+SESSION.access_token,apikey:CONFIG.SUPABASE_KEY,'Content-Type':'application/json'},body:JSON.stringify(body||{})});const j=await r.json().catch(()=>({}));if(!r.ok)throw Object.assign(new Error(j.error||'Request failed'),{friendly:true});return j},
 async gSync(){await this.gCall('sync')},
 async gToggle(c){chk(await sb.from('google_calendars').update({enabled:!c.enabled}).eq('id',c.id))},
 async gPick(c){const a=(S.gAccounts||[]).find(x=>x.id===c.account_id);const others=(S.gCals||[]).filter(x=>x.account_id===c.account_id&&x.id!==c.id&&(x.enabled||x.write_target));
  for(const o of others)chk(await sb.from('google_calendars').update({enabled:false,write_target:false}).eq('id',o.id));
  if(c.enabled)chk(await sb.from('google_calendars').update({enabled:false,write_target:false}).eq('id',c.id));
  else chk(await sb.from('google_calendars').update({enabled:true,write_target:!!(c.can_write&&a&&a.can_push)}).eq('id',c.id))},
 async gSend(c){const others=(S.gCals||[]).filter(x=>x.account_id===c.account_id&&x.write_target&&x.id!==c.id);for(const o of others)chk(await sb.from('google_calendars').update({write_target:false}).eq('id',o.id));chk(await sb.from('google_calendars').update({write_target:!c.write_target}).eq('id',c.id))},
 async gDisconnect(id){await this.gCall('disconnect',{account_id:id})},
 async updateEvent(e,f){if(e.src==='google'){await this.gCall('update-event',{event_id:e.id,title:f.title,date:f.date,time:f.time||''});return}chk(await sb.from('events').update({title:f.title,date:f.date,time:f.time||''}).eq('id',e.id))},
 async delEvent(e){if(e.src==='google'){await this.gCall('delete-event',{event_id:e.id});return}chk(await sb.from('events').delete().eq('id',e.id))},
 async renameList(l,n){chk(await sb.from('lists').update({name:n}).eq('id',l.id))},
 async delList(l){chk(await sb.from('lists').delete().eq('id',l.id))},
 async delItem(l,i){chk(await sb.from('list_items').delete().eq('id',i.id))}};
async function startSb(){
 if(!SESSION){let k=0;try{k=localStorage.getItem('hubSkip')}catch(e){}if(k&&CONFIG.ALLOW_DEMO){$('#lg').hidden=true;api=mock;UI.online=false;await sync();return}$('#lg').hidden=false;return}
 $('#lg').hidden=true;api=sbApi;UI.online=true;await sync();pushSync();showNews();
 if(!sbLive){sbLive=true;sb.channel('hub').on('postgres_changes',{event:'*',schema:'public'},()=>{clearTimeout(rt);rt=setTimeout(sync,300)}).subscribe()}}
function initSb(){
 sb=supabase.createClient(CONFIG.SUPABASE_URL,CONFIG.SUPABASE_KEY);
 if(!CONFIG.ALLOW_SIGNUP){$('#nmi').hidden=true;$('[data-act=signup]').hidden=true}
 if(!CONFIG.ALLOW_DEMO)$('[data-act=skip]').hidden=true
 sb.auth.onAuthStateChange((ev,s)=>{
  const was=!!SESSION;SESSION=s;
  if(ev==='INITIAL_SESSION'||(ev==='SIGNED_IN'&&!was))setTimeout(startSb,0);
  else if(ev==='SIGNED_OUT'){api=mock;UI.online=false;ME=null;PROF=[];seenNotes=null;mock.ready=false;try{localStorage.removeItem('hubSkip')}catch(e){}S={events:[],chores:[],lists:[],recipes:[],notes:[]};$('#lg').hidden=false;render()}})}
async function signUp(){
 const n=$('#nmi').value.trim(),r=await sb.auth.signUp({email:$('#em').value.trim(),password:$('#pw').value,options:{data:n?{name:n}:{},emailRedirectTo:location.origin+location.pathname}});
 $('#lge').textContent=r.error?r.error.message:(r.data.session?'':'Account created. Check your email to confirm it, then sign in.')}
async function signIn(){
 const m=$('#lge');m.textContent='Signing in…';
 try{const r=await sb.auth.signInWithPassword({email:$('#em').value.trim().toLowerCase(),password:$('#pw').value});
  m.textContent=r.error?(r.error.message+(r.error.status?' ('+r.error.status+')':'')):''}
 catch(e){m.textContent='Could not reach the sign-in service: '+(e.message||e)}}
