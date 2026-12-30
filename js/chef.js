/* ===== Meals tab: Plan, Ask AI and Recipes. The AI sets up plans and saves recipes with one tap. Tastes live in Settings. ===== */
(function(){
const SLOTS=['dinner','lunch'];
const CATS=[['likes','Likes'],['dislikes','Dislikes'],['allergies','Allergies'],['cookbooks','Cookbooks']];
let busy=false,pend={},CHAT=[],chatUid=null,gl='',tk=null,resumed=false;
UI.msub='plan';UI.pw=0;
const ok=()=>api===sbApi&&!!ME;
const need=()=>{if(ok())return true;toast('Sign in to use this');return false};
const arr=v=>Array.isArray(v)?v:[];
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const mineRow=()=>(S.food||[]).find(x=>x.user_id===(ME&&ME.id))||{};
const dlab=d=>new Date(d+'T12:00').toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'});
const dshort=d=>new Date(d+'T12:00').toLocaleDateString(undefined,{weekday:'short',day:'numeric'});
const clean=t=>esc(String(t).replace(/\*\*/g,'')).replace(/\n/g,'<br>');
const toBottom=()=>setTimeout(()=>{const c=$('#aichat');if(c)c.scrollTop=c.scrollHeight},40);
const hue=s=>{let h=0;for(const c of String(s))h=(h*31+c.charCodeAt(0))%360;return h};
const grad=t=>{const h=hue(t);return 'linear-gradient(135deg,hsl('+h+' 58% 46%),hsl('+((h+35)%360)+' 62% 36%))'};
const norm=s=>String(s||'').toLowerCase().replace(/[^a-z0-9 ]/g,'').trim();
function keepRender(){const q=$('#aiq'),v=q?q.value:'';render();const n=$('#aiq');if(n&&v)n.value=v}
const STAGES=[[0,'Reading your tastes and recipes'],[4,'Thinking it through'],[9,'Putting it together'],[16,'Still working, this one is taking a bit longer'],[30,'Almost there']];
const stage=e=>{let t=STAGES[0][1];STAGES.forEach(s=>{if(e>=s[0])t=s[1]});return t};
const waitHtml=(t,sub)=>'<div class="trow"><span class="orb"></span><span class="thk"'+(sub?'':' id="aistat"')+'>'+esc(t)+'</span><span class="dots"><i></i><i></i><i></i></span></div><div class="shb"></div>'+(sub?'<small class="csub">'+esc(sub)+'</small>':'');
const jobKey=()=>'hh_job_'+(ME&&ME.id);
const setJob=o=>{try{localStorage.setItem(jobKey(),JSON.stringify(o))}catch(e){}};
const clearJob=()=>{try{localStorage.removeItem(jobKey())}catch(e){}};
const friendly=m=>Object.assign(new Error(m),{friendly:true});

const st=document.createElement('style');
st.textContent='[data-t=meals]{--c:#b4440f}'+
 'html[data-theme=dark] [data-t=meals]{--c:#ff9a6b}'+
 '@media(prefers-color-scheme:dark){html:not([data-theme=light]) [data-t=meals]{--c:#ff9a6b}}'+
 '.cwrap{flex:1;min-height:0;overflow-y:auto;display:flex;flex-direction:column;gap:10px}.cwrap>*{flex:none}'+
 '.msg{display:flex;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:3px;gap:2px;flex:none}'+
 '.msg button{flex:1;min-height:44px;border-radius:11px;font-weight:600;color:var(--mut)}'+
 '.msg button.on{background:var(--acc);color:#fff}'+
 '.wkl{font-size:18px}'+
 '.pd{display:flex;gap:14px;align-items:flex-start;background:var(--card);border:1px solid var(--line);border-radius:18px;padding:12px 14px}'+
 '.pdd{width:44px;flex:none;text-align:center;line-height:1.1;padding-top:2px}'+
 '.pdd small{display:block;color:var(--mut);font-weight:700;font-size:12px;text-transform:uppercase;letter-spacing:.05em}'+
 '.pdd b{display:grid;place-items:center;width:38px;height:38px;margin:3px auto 0;border-radius:50%;font-size:19px}'+
 '.pd.today .pdd b{background:var(--acc);color:#fff}'+
 '.pdm{flex:1;min-width:0;display:flex;flex-direction:column;gap:6px}'+
 '.pm{display:flex;align-items:center;gap:8px;min-height:44px;padding:6px 12px;border-radius:12px;background:var(--bg);text-align:left;width:100%}'+
 '.pm.add{background:none;border:1px dashed var(--line);color:var(--mut)}'+
 '.pm .rl{color:var(--acc);font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.04em}'+
 '.cht{display:flex;flex-direction:column;gap:8px;flex:1 1 auto;min-height:220px;overflow-y:auto;padding:2px}.cht>*{flex:none}'+
 '.cm{max-width:92%;padding:10px 14px;border-radius:18px;background:var(--card);border:1px solid var(--line);align-self:flex-start;line-height:1.35;user-select:text}'+
 '.cm.user{align-self:flex-end;background:var(--acc);border-color:var(--acc);color:#fff}'+
 '.cm.err{border-color:var(--hi);color:var(--hi)}'+
 '.cm.think{min-width:240px;border-color:var(--acc)}'+
 '.cm .row{margin-top:8px}.cm .btn{min-height:44px}'+
 '.trow{display:flex;align-items:center;gap:10px}'+
 '.orb{width:20px;height:20px;border-radius:50%;flex:none;background:conic-gradient(from 0deg,#7c5cff,#2fc4ff,#ff6bd6,#7c5cff);box-shadow:0 0 14px rgba(124,92,255,.55);animation:orbs 1.6s linear infinite,orbp 1.6s ease-in-out infinite}'+
 '@keyframes orbs{to{transform:rotate(360deg)}}'+
 '@keyframes orbp{0%,100%{filter:brightness(1)}50%{filter:brightness(1.35)}}'+
 '.thk{font-weight:600;background:linear-gradient(90deg,var(--mut) 0%,var(--acc) 50%,var(--mut) 100%);background-size:200% 100%;-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;color:transparent;animation:shim 2s linear infinite}'+
 'h2.thk{margin:0}'+
 '@keyframes shim{0%{background-position:200% 0}100%{background-position:-200% 0}}'+
 '.dots{display:inline-flex;gap:4px}.dots i{width:6px;height:6px;border-radius:50%;background:var(--acc);animation:dotb 1.2s ease-in-out infinite}'+
 '.dots i:nth-child(2){animation-delay:.15s}.dots i:nth-child(3){animation-delay:.3s}'+
 '@keyframes dotb{0%,80%,100%{transform:translateY(0);opacity:.35}40%{transform:translateY(-5px);opacity:1}}'+
 '.shb{height:4px;border-radius:4px;margin:10px 0 2px;background-color:var(--line);background-image:linear-gradient(90deg,transparent,var(--acc),transparent);background-size:45% 100%;background-repeat:no-repeat;animation:shb 1.4s ease-in-out infinite}'+
 '@keyframes shb{0%{background-position:-60% 0}100%{background-position:160% 0}}'+
 '@media(prefers-reduced-motion:reduce){.orb,.thk,.dots i,.shb{animation:none}}'+
 '.cc{margin-top:8px;border:1px solid var(--line);border-radius:14px;background:var(--bg);overflow:hidden}'+
 '.cc .cl{display:flex;gap:10px;padding:9px 12px;font-size:15px}.cc .cl+.cl{border-top:1px solid var(--line)}'+
 '.cc .cl b{width:58px;flex:none;color:var(--mut);font-weight:600}'+
 '.cw{display:flex;flex-wrap:wrap;gap:8px}'+
 '.xchip{display:inline-flex;align-items:center;gap:4px;min-height:40px;padding:0 14px;border-radius:99px;background:var(--bg);border:1px solid var(--line)}'+
 '.xchip button{width:34px;height:34px;border-radius:50%;font-size:20px;color:var(--mut);margin-right:-8px}'+
 '.csub{color:var(--mut)}'+
 '.rcg{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:12px;align-content:start}'+
 '.rcc{position:relative;background:var(--card);border:1px solid var(--line);border-radius:18px;overflow:hidden;display:flex}'+
 '.rcb{display:flex;flex-direction:column;width:100%;text-align:left}'+
 '.rct{height:88px;display:grid;place-items:center;font-size:36px;font-weight:700;color:#fff;flex:none}'+
 '.rcn{padding:10px 12px 2px;font-weight:700;font-size:16px;line-height:1.25}'+
 '.rcm{padding:0 12px 12px;color:var(--mut);font-size:14px}'+
 '.rcf{position:absolute;top:8px;right:8px;width:40px;height:40px;border-radius:50%;background:rgba(0,0,0,.28);color:#fff;font-size:20px}'+
 '.rdh{position:relative;border-radius:22px;padding:70px 18px 16px;color:#fff;flex:none}'+
 '.rdh h1{margin:0 0 8px;font-size:28px;line-height:1.15}'+
 '.rdh .btn{position:absolute;top:12px;background:rgba(0,0,0,.28);border-color:transparent;color:#fff}'+
 '.rdb{left:12px}.rdf{right:12px;font-size:22px}'+
 '.rdm{display:flex;flex-wrap:wrap;gap:8px;font-size:14px}.rdm span{background:rgba(0,0,0,.25);padding:4px 10px;border-radius:99px}'+
 '.rdm a{color:#fff}'+
 '@media(max-width:700px){.cwrap{flex:none;overflow:visible}.cht{flex:none;height:46dvh}.rcg{grid-template-columns:repeat(2,1fr)}}';
document.head.appendChild(st);

const ICON='<svg class="ic" viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 3v8M4.5 3v5a2.5 2.5 0 0 0 5 0V3M7 11v10"/><path d="M17 3c-2 1.5-3 4-3 6.5 0 1.5 1 2.5 3 2.5V21"/></svg>';
document.querySelectorAll('.t[data-t=meals] span').forEach(s=>{s.innerHTML=ICON});

/* ---------- Data ---------- */
const _l=sbApi.load;
sbApi.load=async function(){await _l.call(this);await loadChef()};
async function loadChef(){
 try{
  if(chatUid!==ME.id){chatUid=ME.id;CHAT=[];
   const c=await sb.from('food_chat').select('role,body').order('created_at',{ascending:false}).limit(20);
   if(!c.error)CHAT=(c.data||[]).reverse().map(x=>({role:x.role,text:x.body}))}
  const a=ymd(addD(new Date(),-1)),z=ymd(addD(new Date(),60));
  const R=await Promise.all([sb.from('food_profile').select('*'),sb.from('meal_plan').select('*').gte('date',a).lte('date',z).order('date')]);
  if(!R[0].error)S.food=R[0].data||[];
  if(!R[1].error)S.plan=R[1].data||[]
 }catch(e){}
 if(!resumed){resumed=true;setTimeout(resume,400)}}
async function saveFood(o){
 const m=mineRow(),row={user_id:ME.id,updated_at:new Date().toISOString()};
 CATS.forEach(([k])=>{row[k]=o[k]||arr(m[k])});
 const r=await sb.from('food_profile').upsert(row,{onConflict:'user_id'});if(r.error)throw r.error}
async function setSlot(date,meal,title,rid){
 const r=await sb.from('meal_plan').upsert({date,meal,title,recipe_id:rid||null},{onConflict:'date,meal'});if(r.error)throw r.error}

/* ---------- AI requests run as background jobs on the server ---------- */
async function post(route,body){
 let r;
 try{r=await fetch(CONFIG.SUPABASE_URL+'/functions/v1/ai/'+route,{method:'POST',headers:{Authorization:'Bearer '+SESSION.access_token,apikey:CONFIG.SUPABASE_KEY,'Content-Type':'application/json'},body:JSON.stringify(body)})}
 catch(e){throw friendly('Could not reach the AI helper. Check your connection.')}
 const j=await r.json().catch(()=>null);
 if(!r.ok)throw friendly((j&&j.error)||'The AI helper could not start that (server code '+r.status+').');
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
   if(d.status==='error')throw friendly(d.error||'The AI helper could not answer.');
   if(Date.now()-new Date(d.created_at).getTime()>240000)throw friendly('That took too long. Try again in a minute.')
  }else if(++miss>40)throw friendly('Lost contact with the server while waiting. Check your connection and try again.');
  await sleep(2000)}}
async function ai(route,body,onJob){
 const j=await post(route,body);
 if(!j.job)return j;
 if(onJob)onJob(j.job);
 return waitJob(j.job)}

/* ---------- Views ---------- */
const _vr=viewRecipes;
viewRecipes=function(){return UI.tab==='meals'?viewMeals():_vr()};
recipeGrid=function(){return gridHtml()};

function viewMeals(){
 if(!ok())return head('Meals','')+'<div class="csub" style="padding:24px">Sign in to use meal planning and the AI helper.</div>';
 if(UI.msub==='prefs')UI.msub='plan';
 const s=UI.msub;
 if(s==='recipes'&&UI.recipe){const d=recipeDetail();if(d)return d}
 const seg='<div class="msg">'+[['plan','Plan'],['ask','Ask AI'],['recipes','Recipes']].map(([k,n])=>'<button type="button" class="'+(s===k?'on':'')+'" data-act="cfsub" data-id="'+k+'">'+n+'</button>').join('')+'</div>';
 if(s==='recipes')return head('Recipes','<button class="btn p" data-act="addRecipe">+ Recipe</button>')+seg+recipeList();
 return head('Meals','')+seg+(s==='ask'?askHtml():planHtml())}

function planHtml(){
 const by={};(S.plan||[]).forEach(p=>{(by[p.date]=by[p.date]||[]).push(p)});
 const base=addD(new Date(),UI.pw*7),end=addD(base,6),today=ymd(new Date()),f=d=>d.toLocaleDateString(undefined,{month:'short',day:'numeric'});
 let rows='';
 for(let i=0;i<7;i++){
  const dt=addD(base,i),d=ymd(dt),L=(by[d]||[]).slice().sort((a,b)=>SLOTS.indexOf(a.meal)-SLOTS.indexOf(b.meal)),free=SLOTS.find(s=>!L.some(p=>p.meal===s));
  rows+='<div class="pd'+(d===today?' today':'')+'"><div class="pdd"><small>'+dt.toLocaleDateString(undefined,{weekday:'short'})+'</small><b>'+dt.getDate()+'</b></div><div class="pdm">'+
   L.map(p=>'<button class="pm" data-act="cfpick" data-d="'+d+'" data-m="'+p.meal+'"><span style="flex:1">'+esc(p.title)+'</span>'+(p.recipe_id?'<span class="rl">Recipe</span>':'')+'</button>').join('')+
   (L.length<2&&free?'<button class="pm add" data-act="cfpick" data-d="'+d+'" data-m="'+free+'">+ Add a meal</button>':'')+'</div></div>'}
 const q=UI.pw===0?'Plan my dinners for this week':'Plan my dinners for the week starting '+dlab(ymd(base));
 return '<div class="cbar"><button class="btn sq" data-act="cfnav" data-n="-1" aria-label="Previous week">\u2039</button><b class="wkl">'+f(base)+' \u2013 '+f(end)+'</b><button class="btn sq" data-act="cfnav" data-n="1" aria-label="Next week">\u203a</button><span class="gap"></span><button class="btn p" data-act="cfask" data-q="'+esc(q)+'">Ask AI</button></div><div class="cwrap">'+rows+'<button class="btn" data-act="cfgro">Grocery list for this week</button></div>'}

function cardsHtml(m,i){
 let h='';const pl=arr(m.plan),rc=arr(m.recipes);
 if(pl.length||rc.length){
  if(m.done){h+='<div class="cc"><div class="cl"><span>\u2713 '+esc(m.done)+'</span></div></div>'+(pl.length?'<div class="row"><button class="btn" data-act="cfviewplan" data-i="'+i+'">View plan</button></div>':'')}
  else{
   const lines=pl.length?pl.slice().sort((a,b)=>a.date.localeCompare(b.date)).map(p=>'<div class="cl"><b>'+dshort(p.date)+'</b><span>'+esc(p.title)+'</span></div>').join(''):rc.map(r=>'<div class="cl"><span>'+esc(r.title)+(r.time?' \u00b7 '+r.time+' min':'')+'</span></div>').join('');
   const extra=pl.length&&rc.length?'<div class="cl"><span class="csub">+ '+rc.length+' recipe'+(rc.length>1?'s':'')+' to save</span></div>':'';
   const label=pl.length&&rc.length?'Add plan and save recipes':pl.length?'Add to my plan':'Save '+rc.length+' recipe'+(rc.length>1?'s':'');
   h+='<div class="cc">'+lines+extra+'</div><div class="row"><button class="btn p" data-act="cfapply" data-i="'+i+'">'+label+'</button></div>'}}
 if(arr(m.groceries).length)h+='<div class="row"><button class="btn" data-act="cfgrochat" data-i="'+i+'">Add '+m.groceries.length+' items to a list</button></div>';
 const r=m.remember||{},bits=CATS.filter(([k])=>arr(r[k]).length).map(([k,n])=>n.toLowerCase()+': '+r[k].join(', '));
 if(bits.length)h+='<div class="row"><button class="btn" data-act="cfremchat" data-i="'+i+'">Remember '+esc(bits.join(' \u00b7 '))+'</button></div>';
 return h}

function bubble(m,i){
 if(m.wait)return '<div class="cm think">'+waitHtml(stage((Date.now()-m.t0)/1000))+'</div>';
 const x=!m.err&&m.role==='assistant'?cardsHtml(m,i):'';
 return '<div class="cm '+(m.role==='user'?'user':m.err?'err':'')+'">'+clean(m.text)+x+'</div>'}

function askHtml(){
 const quick=CHAT.length?'':'<div class="row">'+['Plan my dinners for this week','What can I make tonight?','Suggest 5 easy recipes and save them'].map(q=>'<button class="btn" data-act="cfquick" data-q="'+esc(q)+'">'+esc(q)+'</button>').join('')+'</div>';
 return '<div class="cht" id="aichat">'+(CHAT.length?CHAT.map(bubble).join(''):'<div class="csub" style="padding:8px">Tell me what you want to eat. I can set up your meal plan, write and save recipes, answer meal questions and build a grocery list. Tap + to send a screenshot of a recipe or a grocery list.</div>')+'</div>'+quick+
  '<div class="add"><button class="btn sq" data-act="cfattach" aria-label="Add a screenshot">+</button><input id="aiq" placeholder="Ask or tell me what to plan" enterkeyhint="send" autocomplete="off"><button class="btn p" data-act="cfsend">Send</button></div>'}

function gridHtml(){
 const q=(UI.q||'').toLowerCase();
 const L=(S.recipes||[]).filter(x=>(UI.src==='all'||(UI.src==='fav'?x.fav:(x.src||'Mine')===UI.src))&&(!q||(x.title+' '+arr(x.ing).join(' ')).toLowerCase().includes(q)));
 L.sort((a,b)=>(b.ts||0)-(a.ts||0));
 if(!L.length)return '<div class="csub" style="grid-column:1/-1;padding:18px;text-align:center">'+((S.recipes||[]).length?'No matches.':'No recipes yet.<div class="row" style="justify-content:center;margin-top:12px"><button class="btn p" data-act="cfask" data-q="Suggest 5 easy dinner recipes and save them">Ask AI for recipes</button><button class="btn" data-act="samples">Load samples</button></div>')+'</div>';
 return L.map(x=>'<div class="rcc"><button class="rcb" data-act="rec" data-id="'+x.id+'"><span class="rct" style="background:'+grad(x.title)+'">'+esc(initial(x.title))+'</span><span class="rcn">'+esc(x.title)+'</span><span class="rcm">'+(x.time?x.time+' min \u00b7 ':'')+esc(x.src||'Mine')+'</span></button><button class="rcf" data-act="fav" data-id="'+x.id+'" aria-label="Favorite">'+(x.fav?'\u2665':'\u2661')+'</button></div>').join('')}

function recipeList(){
 const srcs=[...new Set((S.recipes||[]).map(x=>x.src||'Mine'))];
 const F=[['all','All'],['fav','\u2665 Favorites']].concat(srcs.map(x=>[x,x]));
 return '<input id="rq" placeholder="Search recipes or ingredients" value="'+esc(UI.q||'')+'" autocomplete="off"><div class="chips">'+F.map(([k,t])=>'<button class="btn'+(UI.src===k?' p':'')+'" data-act="srcf" data-id="'+esc(k)+'">'+esc(t)+'</button>').join('')+'</div><div class="rcg" id="rg">'+gridHtml()+'</div>'}

function recipeDetail(){
 const r=(S.recipes||[]).find(x=>x.id===UI.recipe);
 if(!r){UI.recipe=null;return ''}
 const src=/^https:\/\//.test(r.url||'')?'<a href="'+esc(r.url)+'" target="_blank" rel="noopener">'+esc(r.src||'Source')+' \u2197</a>':esc(r.src||'Mine');
 return '<div class="rdh" style="background:'+grad(r.title)+'"><button class="btn sq rdb" data-act="rback" aria-label="Back to recipes">\u2039</button><button class="btn sq rdf" data-act="fav" data-id="'+r.id+'" aria-label="Favorite">'+(r.fav?'\u2665':'\u2661')+'</button><h1>'+esc(r.title)+'</h1><div class="rdm">'+(r.time?'<span>'+r.time+' min</span>':'')+'<span>'+src+'</span><span>'+arr(r.ing).length+' ingredients</span></div></div>'+
  '<div class="row"><button class="btn p" data-act="toList">Add ingredients to a list</button></div>'+
  '<div class="tmr"><b>Timer</b>'+[5,10,15,30].map(m=>'<button class="btn" data-act="tm" data-id="'+m+'">'+m+' min</button>').join('')+'<button class="btn" data-act="tmx">Clear</button><span id="tm"></span></div>'+
  '<div class="cook"><div class="ings"><h3 class="lab">Ingredients</h3>'+arr(r.ing).map((t,i)=>'<button class="it'+(UI.got[i]?' done':'')+'" data-act="ing" data-id="'+i+'"><div class="ck">'+(UI.got[i]?'\u2713':'')+'</div><span>'+esc(t)+'</span></button>').join('')+'</div>'+
  '<div class="steps"><h3 class="lab">Steps</h3>'+arr(r.steps).map((t,i)=>'<button class="st'+(UI.did[i]?' done':'')+'" data-act="did" data-id="'+i+'"><span class="n">'+(i+1)+'</span><span class="tx">'+esc(t)+'</span></button>').join('')+'</div></div>'+
  '<div class="row"><button class="btn" data-act="delRecipe">Delete this recipe</button></div>'}

/* ---------- Sheets ---------- */
function groSheet(items,title,note){
 if(!items.length){toast('Nothing to add');return}
 const Ls=S.lists.length?S.lists:[{id:'__new',name:'Groceries (new list)'}],def=Ls.find(l=>/grocer/i.test(l.name))||Ls[0];
 gl=def.id;
 sheet('<h2>'+esc(title)+'</h2>'+(note?'<small class="csub">'+esc(note)+'</small>':'')+'<small class="csub">Edit or delete lines, then pick a list.</small><textarea id="cg1" rows="10">'+esc(items.join('\n'))+'</textarea><div class="row" id="cgl">'+Ls.map(l=>'<button class="btn'+(l.id===gl?' p':'')+'" data-act="cflist" data-id="'+l.id+'">'+esc(l.name)+'</button>').join('')+'</div><div class="row"><button class="btn p" data-act="cfadd">Add to list</button><button class="btn" data-act="close">Cancel</button></div>')}

function recipeSheet(j){
 sheet('<h2>Save this recipe?</h2><input id="cr1" placeholder="Title" value="'+esc(j.title)+'"><div class="add"><input id="cr2" type="number" inputmode="numeric" placeholder="Minutes" value="'+(j.time||'')+'"><input id="cr3" placeholder="Source" value="'+esc(j.source||'Screenshot')+'"></div><div class="lab">Ingredients (one per line)</div><textarea id="cr4" rows="6">'+esc(arr(j.ing).join('\n'))+'</textarea><div class="lab">Steps (one per line)</div><textarea id="cr5" rows="8">'+esc(arr(j.steps).join('\n'))+'</textarea><div class="row"><button class="btn p" data-act="cfrecsave">Save recipe</button><button class="btn" data-act="close">Cancel</button></div>')}

/* ---------- Screenshots ---------- */
function shrink(file){
 return new Promise((res,rej)=>{
  const u=URL.createObjectURL(file),im=new Image();
  im.onload=()=>{
   const s=Math.min(1,1600/Math.max(im.width,im.height)),c=document.createElement('canvas');
   c.width=Math.max(1,Math.round(im.width*s));c.height=Math.max(1,Math.round(im.height*s));
   c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);
   res({mime:'image/jpeg',data:c.toDataURL('image/jpeg',.82).split(',')[1]})};
  im.onerror=()=>{URL.revokeObjectURL(u);rej(new Error('Could not open that image.'))};
  im.src=u})}
function pickImage(kind){
 if(!need())return;
 pend.kind=kind;
 let f=$('#aif');
 if(!f){f=document.createElement('input');f.type='file';f.accept='image/*';f.id='aif';f.hidden=true;f.addEventListener('change',onFile);document.body.appendChild(f)}
 f.value='';f.click()}
async function onFile(e){
 const f=e.target.files&&e.target.files[0],kind=pend.kind;if(!f||!kind)return;
 sheet(waitHtml('Reading your screenshot','This takes a few seconds.'));
 try{
  const im=await shrink(f);
  if(kind==='recipe'){
   const j=await ai('recipe-image',{image:im.data,mime:im.mime});closeSheet();
   if(!j.found)toast('I could not find a recipe in that image.',6000);else recipeSheet(j)}
  else{
   const j=await ai('list-image',{image:im.data,mime:im.mime});closeSheet();
   if(!arr(j.items).length)toast('I could not read any items in that image.',6000);else groSheet(j.items,'Grocery list from screenshot')}
 }catch(err){closeSheet();toast(err.message||'Could not read that image.',7000)}}

/* ---------- Chat ---------- */
function startTick(t0){
 clearInterval(tk);
 tk=setInterval(()=>{const s=$('#aistat');if(s)s.textContent=stage((Date.now()-t0)/1000)},1000)}
async function settle(p){
 try{
  const j=await p;
  CHAT.pop();CHAT.push({role:'assistant',text:j.reply||'',groceries:arr(j.groceries),plan:arr(j.plan),recipes:arr(j.recipes),remember:j.remember||{}})
 }catch(e){CHAT.pop();CHAT.push({role:'assistant',text:e.message||'Something went wrong.',err:true})}
 clearJob();clearInterval(tk);busy=false;render();toBottom()}
async function send(text){
 text=(text||'').trim();if(!text||busy||!need())return;
 const t0=Date.now();
 busy=true;CHAT.push({role:'user',text},{role:'assistant',text:'',wait:true,t0});render();toBottom();startTick(t0);
 await settle(ai('chat',{message:text,today:ymd(new Date())},id=>setJob({id,text,t0})));
 const q=$('#aiq');if(q)q.focus()}
async function resume(){
 if(busy||!ME)return;
 let j=null;try{j=JSON.parse(localStorage.getItem(jobKey())||'null')}catch(e){}
 if(!j||!j.id||Date.now()-j.t0>20*60000){clearJob();return}
 const row=await jobRow(j.id);
 if(!row){clearJob();return}
 if(busy)return;
 const n=CHAT.length;
 if(n>=2&&CHAT[n-2].role==='user'&&CHAT[n-2].text===j.text&&CHAT[n-1].role==='assistant'&&!CHAT[n-1].wait)CHAT.splice(n-2,2);
 busy=true;CHAT.push({role:'user',text:j.text},{role:'assistant',text:'',wait:true,t0:j.t0});
 try{render();toBottom()}catch(e){}
 startTick(j.t0);
 await settle(waitJob(j.id))}

/* ---------- Actions ---------- */
const H={};
H.cfsub=b=>{UI.msub=b.dataset.id;UI.recipe=null;render();if(UI.msub==='ask')toBottom()};
H.cfnav=b=>{UI.pw=Math.max(0,Math.min(7,UI.pw+(+b.dataset.n)));render()};
H.cfask=b=>{UI.msub='ask';UI.recipe=null;render();send(b.dataset.q)};
H.cfpick=b=>{
 const d=b.dataset.d,m=b.dataset.m,p=(S.plan||[]).find(x=>x.date===d&&x.meal===m);
 sheet('<h2>'+(p?'Edit meal':'Add a meal')+' \u00b7 '+dlab(d)+'</h2><input id="cf1" placeholder="What are you having?" value="'+esc(p?p.title:'')+'"><select id="cf2"><option value="">Or pick a saved recipe</option>'+(S.recipes||[]).slice().sort((x,y)=>x.title.localeCompare(y.title)).map(r=>'<option value="'+r.id+'"'+(p&&p.recipe_id===r.id?' selected':'')+'>'+esc(r.title)+'</option>').join('')+'</select><div class="row"><button class="btn p" data-act="cfset" data-d="'+d+'" data-m="'+m+'">Save</button>'+(p&&p.recipe_id?'<button class="btn" data-act="cfopenrec" data-id="'+p.recipe_id+'">Open recipe</button>':'')+(p?'<button class="btn" data-act="cfclr" data-d="'+d+'" data-m="'+m+'">Remove</button>':'')+'<button class="btn" data-act="close">Cancel</button></div>')};
H.cfopenrec=b=>{closeSheet();UI.msub='recipes';UI.recipe=b.dataset.id;UI.got={};UI.did={};render()};
H.cfset=b=>{
 const t=$('#cf1').value.trim(),rid=$('#cf2').value,r=(S.recipes||[]).find(x=>x.id===rid),title=t||(r&&r.title);
 if(!title)return toast('Type a meal or pick a recipe');
 const d=b.dataset.d,m=b.dataset.m;closeSheet();run(()=>setSlot(d,m,title,rid))};
H.cfclr=b=>{
 const d=b.dataset.d,m=b.dataset.m;closeSheet();
 run(async()=>{const r=await sb.from('meal_plan').delete().eq('date',d).eq('meal',m);if(r.error)throw r.error})};
H.cfapply=b=>{
 const m=CHAT[+b.dataset.i];if(!m||m.done||!need())return;
 const pl=arr(m.plan),rc=arr(m.recipes);
 toast('Setting that up\u2026');
 run(async()=>{
  let made=0;
  const have=new Set((S.recipes||[]).map(r=>norm(r.title)));
  for(const r of rc){if(have.has(norm(r.title)))continue;await api.addRecipe({title:r.title,ing:arr(r.ing),steps:arr(r.steps),src:'AI',url:'',img:'',time:r.time||0,fav:false,ts:Date.now()});have.add(norm(r.title));made++}
  if(made)await api.load();
  if(pl.length){
   const by={};pl.forEach(p=>{const l=by[p.date]=by[p.date]||[];if(l.length<2)l.push(p)});
   const idOf=t=>{const x=(S.recipes||[]).find(r=>norm(r.title)===norm(t));return x?x.id:null};
   const dates=Object.keys(by),rows=[];
   dates.forEach(d=>by[d].forEach((p,k)=>rows.push({date:d,meal:SLOTS[k],title:p.title,recipe_id:p.recipe_id||idOf(p.title)})));
   const d=await sb.from('meal_plan').delete().in('date',dates);if(d.error)throw d.error;
   const r=await sb.from('meal_plan').insert(rows);if(r.error)throw r.error}
  const parts=[];
  if(pl.length)parts.push('Added '+pl.length+' meal'+(pl.length>1?'s':'')+' to your plan');
  if(rc.length)parts.push((pl.length?'saved ':'Saved ')+(made||rc.length)+' recipe'+((made||rc.length)>1?'s':''));
  m.done=parts.join(' and ');
  keepRender()})};
H.cfviewplan=b=>{
 const m=CHAT[+b.dataset.i],ds=arr(m&&m.plan).map(p=>p.date).sort();
 if(ds.length){const diff=Math.floor((new Date(ds[0]+'T12:00')-new Date(ymd(new Date())+'T12:00'))/864e5/7);UI.pw=Math.max(0,Math.min(7,diff))}
 UI.msub='plan';render()};
H.cfgro=async()=>{
 if(!need())return;
 const base=addD(new Date(),UI.pw*7),from=ymd(base),to=ymd(addD(base,6)),ms=(S.plan||[]).filter(p=>p.date>=from&&p.date<=to);
 if(!ms.length)return toast('Plan some meals first');
 sheet(waitHtml('Building your list','This takes a few seconds.'));
 try{
  const j=await ai('groceries',{today:ymd(new Date()),meals:ms.map(p=>{const r=(S.recipes||[]).find(x=>x.id===p.recipe_id);return{title:p.title,ing:r?arr(r.ing):[]}})});
  closeSheet();groSheet(arr(j.items),'Groceries for this week')
 }catch(e){closeSheet();toast(e.message,7000)}};
H.cflist=b=>{gl=b.dataset.id;document.querySelectorAll('#cgl .btn').forEach(x=>x.classList.toggle('p',x===b))};
H.cfadd=()=>{
 const lines=$('#cg1').value.split('\n').map(x=>x.replace(/^[-\u2022*]\s*/,'').trim()).filter(Boolean);
 if(!lines.length)return toast('Nothing to add');
 const id=gl;closeSheet();
 run(async()=>{
  let L=S.lists.find(x=>x.id===id);
  if(!L){await api.addList('Groceries');await api.load();L=S.lists.find(x=>x.name==='Groceries')}
  if(!L)throw new Error('list');
  const have=new Set(L.items.filter(i=>!i.done).map(i=>i.text.trim().toLowerCase()));
  let n=0,skip=0;
  for(const t of lines){if(have.has(t.toLowerCase())){skip++;continue}have.add(t.toLowerCase());await api.addItem(L,t);n++}
  UI.list=L.id;
  toast('Added '+n+' to '+L.name+(skip?' ('+skip+' already there)':''))})};
H.cfattach=()=>{
 if(!need())return;
 sheet('<h2>Send a screenshot</h2><small class="csub">What is in it?</small><div class="row"><button class="btn p" data-act="cfscan" data-id="recipe">A recipe</button><button class="btn p" data-act="cfscan" data-id="list">A grocery list</button><button class="btn" data-act="close">Cancel</button></div>')};
H.cfscan=b=>{const k=b.dataset.id;closeSheet();pickImage(k)};
H.cfrecsave=()=>{
 const ln=q=>$(q).value.split('\n').map(x=>x.trim()).filter(Boolean),t=$('#cr1').value.trim();
 if(!t)return toast('Add a title');
 const r={title:t,ing:ln('#cr4'),steps:ln('#cr5'),src:$('#cr3').value.trim()||'Screenshot',url:'',img:'',time:Math.max(0,parseInt($('#cr2').value,10)||0),fav:false,ts:Date.now()};
 closeSheet();UI.tab='meals';UI.msub='recipes';UI.recipe=null;
 run(async()=>{await api.addRecipe(r);toast('Recipe saved')})};
H.cfsend=()=>{const i=$('#aiq');if(i){const t=i.value;i.value='';send(t)}};
H.cfquick=b=>send(b.dataset.q);
H.cfwipe=()=>{CHAT=[];run(async()=>{await sb.from('food_chat').delete().eq('user_id',ME.id);toast('Chat history cleared')})};
H.cfgrochat=b=>{const m=CHAT[+b.dataset.i];if(m)groSheet(arr(m.groceries),'Groceries from chat')};
H.cfremchat=b=>{
 const m=CHAT[+b.dataset.i];if(!m)return;
 const me=mineRow(),r=m.remember||{},o={};
 CATS.forEach(([k])=>{o[k]=[...new Set(arr(me[k]).concat(arr(r[k]).map(String)))]});
 m.remember={};render();run(async()=>{await saveFood(o);toast('Saved to your tastes')})};
H.cfpadd=()=>{
 const i=$('#aip'),c=$('#cfcat').value,raw=i.value.trim().slice(0,40),t=c==='cookbooks'?raw:raw.toLowerCase();
 if(!t)return;
 const l=arr(mineRow()[c]);i.value='';if(l.includes(t))return;
 const o={};o[c]=l.concat(t);run(()=>saveFood(o))};
H.cfpdel=b=>{
 const c=b.dataset.c,o={};o[c]=arr(mineRow()[c]).filter((_,i)=>i!==+b.dataset.i);run(()=>saveFood(o))};

document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-act]');if(!b)return;const f=H[b.dataset.act];if(f)f(b,e)});
document.addEventListener('keydown',e=>{
 if(e.key!=='Enter'||e.shiftKey)return;
 if(e.target.id==='aiq'){e.preventDefault();H.cfsend()}
 else if(e.target.id==='aip'){e.preventDefault();H.cfpadd()}});
document.addEventListener('change',e=>{
 if(e.target.id==='cf2'){const r=(S.recipes||[]).find(x=>x.id===e.target.value),t=$('#cf1');if(r&&t&&!t.value.trim())t.value=r.title}});

/* Do not redraw the screen while someone is typing in the Meals or taste boxes. */
const _sync=sync;
sync=async function(){
 const a=document.activeElement;
 if(a&&(a.id==='aiq'||a.id==='aip')){try{await api.load()}catch(e){}return}
 return _sync()};
})();
