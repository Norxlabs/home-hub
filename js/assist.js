/* ===== Ask AI everywhere: a sparkle button in the top bar, a chat panel, and confirm-before-change cards ===== */
(function(){
const arr=v=>Array.isArray(v)?v:[];
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const NL=String.fromCharCode(10);
let MSGS=[],loaded=false,busy=false,askClr=false;
const ok=()=>api===sbApi&&!!ME;
const dlab=d=>new Date(d+'T12:00').toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'});
const other=()=>ME&&PROF.find(p=>p.id!==ME.id);
const listOf=id=>S.lists.find(x=>x.id===id);
const QUICK=['What is on my calendar this week?','What is the weather tomorrow?','Add milk and eggs to groceries','Plan my dinners this week'];
const SPARK='<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M10 2l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/><path d="M19 14l1 2.5 2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1z"/></svg>';

/* ---------- What each proposed change looks like ---------- */
function sum(a){
 if(a.type==='add_event')return 'Add event: '+a.title+' · '+dlab(a.date)+' · '+(a.time?fmtT(a.time):'all day');
 if(a.type==='update_event'){
  const e=S.events.find(x=>x.id===a.event_id),b=[];
  if(a.title)b.push('"'+a.title+'"');if(a.date)b.push(dlab(a.date));if(a.time)b.push(fmtT(a.time));
  return 'Change '+(e?'"'+e.title+'" ('+dlab(e.date)+')':'event')+' to '+b.join(', ')}
 if(a.type==='add_items'){const l=listOf(a.list_id);return 'Add to '+(l?l.name:'list')+': '+a.items.join(', ')}
 if(a.type==='check_items'){const l=listOf(a.list_id);return 'Check off on '+(l?l.name:'list')+': '+a.items.join(', ')}
 if(a.type==='set_meal')return 'Plan '+a.meal+' on '+dlab(a.date)+': '+a.title;
 if(a.type==='save_recipe')return 'Save recipe: '+a.recipe.title+(a.recipe.time?' · '+a.recipe.time+' min':'');
 if(a.type==='send_note'){const o=other();return 'Send note to '+(o?o.name:'your partner')+': "'+a.text+'"'}
 if(a.type==='remember'){
  const r=a.remember,b=[];
  ['likes','dislikes','allergies','cookbooks'].forEach(k=>{if(arr(r[k]).length)b.push(k+': '+r[k].join(', '))});
  return 'Remember '+b.join(' · ')}
 return 'Change'}

/* ---------- Apply one confirmed change, using the signed-in person's own permissions ---------- */
async function apply(a){
 if(a.type==='add_event'){await api.addEvent({title:a.title,date:a.date,time:a.time||''});return}
 if(a.type==='update_event'){
  const e=S.events.find(x=>x.id===a.event_id);
  if(!e)throw new Error('That event is no longer there.');
  if(e.src==='google'&&e.editable===false)throw new Error('That Google Calendar event is read-only.');
  await api.updateEvent(e,{title:a.title||e.title,date:a.date||e.date,time:a.time||e.time||''});return}
 if(a.type==='add_items'){
  const L=listOf(a.list_id);if(!L)throw new Error('That list is no longer there.');
  const have=new Set(L.items.filter(i=>!i.done).map(i=>String(i.text).toLowerCase()));
  for(const t of a.items){if(!have.has(t.toLowerCase()))await api.addItem(L,t)}
  return}
 if(a.type==='check_items'){
  const L=listOf(a.list_id);if(!L)throw new Error('That list is no longer there.');
  let n=0;
  for(const t of a.items){
   const l=t.toLowerCase(),it=L.items.find(i=>!i.done&&(String(i.text).toLowerCase()===l||String(i.text).toLowerCase().includes(l)||l.includes(String(i.text).toLowerCase())));
   if(it){await api.toggleItem(L,it);it.done=true;n++}}
  if(!n)throw new Error('I could not find those items on the list.');
  return}
 if(a.type==='set_meal'){
  const r=await sb.from('meal_plan').upsert({date:a.date,meal:a.meal,title:a.title,recipe_id:a.recipe_id||null},{onConflict:'date,meal'});
  if(r.error)throw r.error;return}
 if(a.type==='save_recipe'){
  await api.addRecipe({title:a.recipe.title,ing:a.recipe.ing,steps:a.recipe.steps,src:'Ask AI',url:'',img:'',time:a.recipe.time||0,fav:false});return}
 if(a.type==='send_note'){
  const o=other();if(!o)throw new Error('There is nobody to send a note to.');
  await api.sendNote(o.id,a.text);return}
 if(a.type==='remember'){
  const m=(S.food||[]).find(x=>x.user_id===ME.id)||{},row={user_id:ME.id,updated_at:new Date().toISOString()};
  ['likes','dislikes','allergies','cookbooks'].forEach(k=>{row[k]=[...new Set(arr(m[k]).concat(arr(a.remember[k])))]});
  const r=await sb.from('food_profile').upsert(row,{onConflict:'user_id'});
  if(r.error)throw r.error;return}
 throw new Error('I do not know how to do that.')}

async function doIt(i){
 const m=MSGS[i];if(!m||m.applying)return;
 m.applying=true;m.err='';paint();
 for(const a of m.actions){
  if(a.ok)continue;
  try{await apply(a);a.ok=true}catch(e){m.err=(e&&e.message)||'That did not work.';break}}
 m.applying=false;m.state=m.actions.every(a=>a.ok)?'done':'error';
 try{await sync()}catch(e){}
 paint()}

/* ---------- What the AI can see: a compact snapshot of the household ---------- */
function snap(){
 const now=new Date(),t=ymd(now),end=ymd(addD(now,21));
 const events=S.events.filter(e=>e.date>=t&&e.date<=end).sort((a,b)=>a.date.localeCompare(b.date)||String(a.time).localeCompare(String(b.time))).slice(0,150)
  .map(e=>({id:e.id,title:e.title,date:e.date,end:e.e&&e.e>e.date?e.e:'',time:e.time||'',who:e.src==='google'?'Google Calendar':nm(e.own||e.by),readonly:e.src==='google'&&e.editable===false}));
 let weather=null;
 if(W&&W.current){
  const c=W.current;
  weather={unit:String(CONFIG.UNIT||''),now:{temp:Math.round(c.temp),feels:Math.round(c.feels),desc:WX(c.code)[1],humidity:Math.round(c.humidity),wind:Math.round(c.wind)},
   days:W.daily.map(d=>({date:d.date,desc:WX(d.code)[1],hi:Math.round(d.hi),lo:Math.round(d.lo),pop:d.pop,wind:Math.round(d.wind)})),
   hours:W.hourly.filter(x=>x.t>Date.now()-36e5).filter((x,i)=>i%2===0).slice(0,14).map(x=>({at:new Date(x.t).toLocaleString(undefined,{weekday:'short',hour:'numeric'}),temp:Math.round(x.temp),desc:WX(x.code)[1],pop:x.pop}))}}
 return{events,weather,
  lists:S.lists.map(l=>({id:l.id,name:l.name,items:l.items.filter(i=>!i.done).map(i=>i.text)})),
  plan:(S.plan||[]).filter(p=>p.date>=t).slice(0,40).map(p=>({date:p.date,meal:p.meal,title:p.title})),
  recipes:(S.recipes||[]).slice(0,80).map(r=>({id:r.id,title:r.title,time:r.time||0}))}}

/* ---------- Talking to the server ---------- */
async function post(body){
 let r;
 try{r=await fetch(CONFIG.SUPABASE_URL+'/functions/v1/assist/chat',{method:'POST',headers:{Authorization:'Bearer '+SESSION.access_token,apikey:CONFIG.SUPABASE_KEY,'Content-Type':'application/json'},body:JSON.stringify(body)})}
 catch(e){throw new Error('Could not reach the AI helper. Check your connection.')}
 const j=await r.json().catch(()=>null);
 if(!r.ok)throw new Error((j&&j.error)||'The AI helper could not start that (server code '+r.status+').');
 return j||{}}
async function jobRow(id){
 try{const x=await sb.from('ai_jobs').select('status,result,error,created_at').eq('id',id).maybeSingle();return x.error?null:x.data}catch(e){return null}}
async function waitJob(id){
 let miss=0;
 for(;;){
  const d=await jobRow(id);
  if(d){
   miss=0;
   if(d.status==='done')return d.result;
   if(d.status==='error')throw new Error(d.error||'The AI helper could not answer.');
   if(Date.now()-new Date(d.created_at).getTime()>240000)throw new Error('That took too long. Try again in a minute.')
  }else if(++miss>80)throw new Error('Lost contact with the server. Check your connection and try again.');
  await sleep(1000)}}
async function send(text){
 text=(text||'').trim();if(!text||busy)return;
 if(!ok()){toast('Sign in to use this');return}
 busy=true;MSGS.push({role:'user',text},{role:'assistant',text:'',wait:true});paint(true);
 try{
  const j=await post({message:text,today:ymd(new Date()),snapshot:snap()});
  const r=j.job?await waitJob(j.job):j;
  MSGS.pop();
  const acts=arr(r.actions).map(a=>{a.ok=false;a.s=sum(a);return a});
  MSGS.push({role:'assistant',text:r.reply||'',actions:acts,state:acts.length?'pending':''})
 }catch(e){MSGS.pop();MSGS.push({role:'assistant',text:e.message||'Something went wrong.',bad:true})}
 busy=false;paint(true)}
async function load(){
 try{
  const c=await sb.from('food_chat').select('role,body').order('created_at',{ascending:false}).limit(20);
  if(!c.error)MSGS=(c.data||[]).reverse().map(x=>({role:x.role,text:x.body}))
 }catch(e){}
 loaded=true}
async function clearChat(){
 try{
  const r=await sb.from('food_chat').delete().eq('user_id',ME.id);
  if(r.error)throw r.error;
  try{localStorage.removeItem('hh_job_'+ME.id)}catch(e){}
  MSGS=[];askClr=false;paint()
 }catch(e){askClr=false;paint();toast('Could not clear the chat. Try again.')}}

/* ---------- The panel ---------- */
const html=t=>esc(String(t).split('**').join('')).split(NL).join('<br>');
function bub(m,i){
 if(m.wait)return '<div class="mcm"><div class="mtrow"><span class="mdots"><i></i><i></i><i></i></span><span class="csub">Thinking</span></div></div>';
 let x='';
 const A=arr(m.actions);
 if(A.length){
  x='<div class="aic">'+A.map(a=>'<div class="al">'+(a.ok?'✓ ':'')+esc(a.s||sum(a))+'</div>').join('')+'</div>';
  if(m.state==='pending'||m.state==='error'){
   const left=A.filter(a=>!a.ok).length;
   x+='<div class="row"><button type="button" class="btn p" data-act="aido" data-i="'+i+'"'+(m.applying?' disabled':'')+'>'+(m.applying?'Working…':m.state==='error'?'Try again':'Do it'+(left>1?' ('+left+')':''))+'</button>'+(m.applying?'':'<button type="button" class="btn" data-act="aiskip" data-i="'+i+'">Skip</button>')+'</div>'}
  else if(m.state==='done'){
   x+='<div class="csub" style="margin-top:6px">Done</div>';
   const g=A.find(a=>a.type==='add_items'&&a.ok);
   if(g)x+='<div class="row"><button type="button" class="btn" data-act="aigo" data-l="'+esc(g.list_id)+'">View list</button></div>'}
  else if(m.state==='skipped')x+='<div class="csub" style="margin-top:6px">Skipped</div>';
  if(m.err)x+='<div class="warn" style="margin-top:6px">'+esc(m.err)+'</div>'}
 return '<div class="mcm '+(m.role==='user'?'user':m.bad?'err':'')+'">'+html(m.text)+x+'</div>'}
function paint(scroll){
 const aim=document.getElementById('aim');if(!aim)return;
 document.getElementById('aih').innerHTML=askClr
  ?'<b>Clear this chat?</b><button type="button" class="btn p" data-act="aiclryes">Clear</button><button type="button" class="btn" data-act="aiclrno">Cancel</button>'
  :'<b>Ask AI</b>'+(MSGS.length?'<button type="button" class="btn" data-act="aiclr">Clear chat</button>':'')+'<button type="button" class="btn sq" data-act="aiclose" aria-label="Close">✕</button>';
 aim.innerHTML=MSGS.length?MSGS.map(bub).join(''):'<div class="csub" style="padding:8px">Ask about your calendar, the weather, your lists and meals. I can also add events, add groceries and plan dinners. I always ask before changing anything.</div>';
 document.getElementById('aiq').innerHTML=MSGS.length?'':QUICK.map(q=>'<button type="button" class="btn" data-act="aiqk" data-q="'+esc(q)+'"'+(busy?' disabled':'')+'>'+esc(q)+'</button>').join('');
 const sbtn=document.getElementById('ais'),why=document.getElementById('aiw');
 if(sbtn){sbtn.disabled=busy;sbtn.textContent=busy?'Thinking…':'Send'}
 if(why)why.textContent=busy?'Ask AI is still working on your last message. You can send again when it finishes.':'';
 if(scroll)aim.scrollTop=aim.scrollHeight}
function fit(){
 const p=document.getElementById('aipanel');if(!p)return;
 const v=window.visualViewport;
 if(v){p.style.height=v.height+'px';p.style.top=v.offsetTop+'px'}}
if(window.visualViewport){visualViewport.addEventListener('resize',fit);visualViewport.addEventListener('scroll',fit)}
function openAI(q){
 if(!ok()){toast('Sign in to use this');return}
 if(!document.getElementById('aipanel')){
  const p=document.createElement('div');
  p.id='aipanel';p.setAttribute('role','dialog');p.setAttribute('aria-label','Ask AI');
  p.innerHTML='<div class="aih" id="aih"></div><div class="aim" id="aim"></div><div class="aiq" id="aiq"></div><div class="aiw" id="aiw" role="status" aria-live="polite"></div><div class="aif"><input id="aii" placeholder="Ask or tell me what to do" enterkeyhint="send" autocomplete="off"><button type="button" class="btn p" id="ais" data-act="aisend">Send</button></div>';
  document.body.appendChild(p);fit()}
 askClr=false;
 (loaded?Promise.resolve():load()).then(()=>{paint(true);if(q)send(q)})}
function closeAI(){const p=document.getElementById('aipanel');if(p)p.remove()}

/* ---------- Open a list from the panel or from the "items added" message ---------- */
function goList(id){
 let L=listOf(id);
 if(!L)L=S.lists.find(x=>/grocer/i.test(x.name))||S.lists[0];
 closeAI();closeSheet();
 UI.tab='lists';if(L)UI.list=L.id;render()}
let lastList='',lastAt=0;
document.addEventListener('click',e=>{
 const b=e.target.closest&&e.target.closest('[data-act=cfadd]');if(!b)return;
 const s=document.querySelector('#cgl .btn.p');
 lastList=s?s.dataset.id:'';lastAt=Date.now()},true);
const _toast=toast;
toast=function(t,ms){
 const hit=Date.now()-lastAt<10000&&/\d+\s+items?/i.test(String(t));
 _toast(hit?String(t)+' · Tap to view':t,hit?7000:ms);
 if(!hit)return;
 const els=document.querySelectorAll('#toast'),el=els[els.length-1];
 if(!el)return;
 el.style.cursor='pointer';
 el.onclick=()=>{el.remove();goList(lastList)}};

/* ---------- Top bar button, and Ask AI removed from Meals ---------- */
const _rr=render;
render=function(){
 _rr();
 if(!ok())return;
 const hd=document.querySelector('#main .hd');
 if(!hd||hd.querySelector('.aib'))return;
 const b=document.createElement('button');
 b.type='button';b.className='aib';b.dataset.act='aiopen';b.setAttribute('aria-label','Ask AI');b.innerHTML=SPARK;
 const av=hd.querySelector('.av');
 if(av)hd.insertBefore(b,av);else hd.appendChild(b)};
const _v3=viewRecipes;
viewRecipes=function(){
 if(UI.tab==='meals'&&UI.msub==='ask')UI.msub='plan';
 let h=_v3.apply(this,arguments);
 if(UI.tab==='meals')h=h.replace(/<button[^>]*data-id="ask"[^>]*>Ask AI<[/]button>/,'');
 return h};

document.addEventListener('click',e=>{
 const b=e.target.closest&&e.target.closest('[data-act]');if(!b)return;
 const a=b.dataset.act;
 if(a==='cfask'||a==='cfquick'){e.stopImmediatePropagation();e.preventDefault();openAI(b.dataset.q)}
 else if(a==='aiopen'){e.stopImmediatePropagation();openAI()}
 else if(a==='aiclose')closeAI()
 else if(a==='aisend'){if(busy)return;const i=document.getElementById('aii'),t=i?i.value:'';if(i)i.value='';send(t)}
 else if(a==='aiqk'){if(!busy)send(b.dataset.q)}
 else if(a==='aiclr'){askClr=true;paint()}
 else if(a==='aiclrno'){askClr=false;paint()}
 else if(a==='aiclryes')clearChat()
 else if(a==='aigo')goList(b.dataset.l)
 else if(a==='aido')doIt(+b.dataset.i)
 else if(a==='aiskip'){const m=MSGS[+b.dataset.i];if(m){m.state='skipped';paint()}}},true);
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&document.getElementById('aipanel')){closeAI();return}
 if(e.key==='Enter'&&e.target&&e.target.id==='aii'){e.preventDefault();const b=document.querySelector('#aipanel [data-act=aisend]');if(b&&!b.disabled)b.click()}});

const css=[
 '.aib{width:44px;height:44px;border-radius:50%;flex:none;margin-left:auto;display:grid;place-items:center;background:var(--card);border:1px solid var(--line);color:var(--acc);cursor:pointer}',
 '.aib+.av{margin-left:8px}',
 '#aipanel{position:fixed;left:0;right:0;top:0;height:100dvh;z-index:40;background:var(--bg);color:var(--ink);display:flex;flex-direction:column;padding:env(safe-area-inset-top) 14px env(safe-area-inset-bottom);box-sizing:border-box}',
 '.aih{display:flex;align-items:center;gap:8px;min-height:56px;flex:none}',
 '.aih b{flex:1;font-size:20px}',
 '.aim{flex:1;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;display:flex;flex-direction:column;gap:8px;padding:2px}',
 '.aim>*{flex:none}',
 '.aiq{display:flex;gap:8px;overflow-x:auto;flex:none;padding:8px 0;scrollbar-width:none}',
 '.aiq:empty{display:none}',
 '.aiq .btn{flex:none;white-space:nowrap}',
 '.aiw{flex:none;font-size:14px;line-height:1.3;color:var(--ink);padding:6px 2px 0}',
 '.aiw:empty{display:none}',
 '.aif{display:flex;gap:8px;flex:none;padding:8px 0}',
 '.aif input{flex:1;min-width:0}',
 '.aif .btn:disabled,.aiq .btn:disabled{opacity:.55}',
 '.aic{margin-top:8px;border:1px solid var(--line);border-radius:14px;background:var(--bg);overflow:hidden;color:var(--ink)}',
 '.aic .al{padding:9px 12px;font-size:15px;line-height:1.35}',
 '.aic .al+.al{border-top:1px solid var(--line)}',
 '.mcm.user .aic{color:var(--ink)}'
].join('');
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
})();
