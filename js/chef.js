/* ===== Meals tab: AI helper (Gemini through the "ai" Supabase function), weekly plan and screenshot imports. Tastes live in Settings. ===== */
(function(){
const MEALS=['breakfast','lunch','dinner'],MN={breakfast:'Breakfast',lunch:'Lunch',dinner:'Dinner'};
const CATS=[['likes','Likes'],['dislikes','Dislikes'],['allergies','Allergies'],['cookbooks','Cookbooks']];
let busy=false,pend={},CHAT=[],chatUid=null,gl='';
UI.msub='plan';UI.pw=0;
const ok=()=>api===sbApi&&!!ME;
const need=()=>{if(ok())return true;toast('Sign in to use this');return false};
const arr=v=>Array.isArray(v)?v:[];
const mineRow=()=>(S.food||[]).find(x=>x.user_id===(ME&&ME.id))||{};
const dlab=d=>new Date(d+'T12:00').toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'});
const clean=t=>esc(String(t).replace(/\*\*/g,'')).replace(/\n/g,'<br>');
const toBottom=()=>setTimeout(()=>{const c=$('#aichat');if(c)c.scrollTop=c.scrollHeight},40);

const st=document.createElement('style');
st.textContent='[data-t=meals]{--c:#b4440f}'+
 'html[data-theme=dark] [data-t=meals]{--c:#ff9a6b}'+
 '@media(prefers-color-scheme:dark){html:not([data-theme=light]) [data-t=meals]{--c:#ff9a6b}}'+
 '.cwrap{flex:1;min-height:0;overflow-y:auto;display:flex;flex-direction:column;gap:12px}.cwrap>*{flex:none}'+
 '.cht{display:flex;flex-direction:column;gap:8px;flex:1 1 auto;min-height:220px;overflow-y:auto;padding:2px}.cht>*{flex:none}'+
 '.cm{max-width:92%;padding:10px 14px;border-radius:18px;background:var(--card);border:1px solid var(--line);align-self:flex-start;line-height:1.35;user-select:text}'+
 '.cm.user{align-self:flex-end;background:var(--acc);border-color:var(--acc);color:#fff}'+
 '.cm.err{border-color:var(--hi);color:var(--hi)}'+
 '.cm .row{margin-top:8px}.cm .btn{min-height:44px}'+
 '.cw{display:flex;flex-wrap:wrap;gap:8px}'+
 '.xchip{display:inline-flex;align-items:center;gap:4px;min-height:40px;padding:0 14px;border-radius:99px;background:var(--bg);border:1px solid var(--line)}'+
 '.xchip button{width:34px;height:34px;border-radius:50%;font-size:20px;color:var(--mut);margin-right:-8px}'+
 '.csub{color:var(--mut)}'+
 '@media(max-width:700px){.cwrap{flex:none;overflow:visible}.cht{flex:none;height:46dvh}}';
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
 }catch(e){}}
async function saveFood(o){
 const m=mineRow(),row={user_id:ME.id,updated_at:new Date().toISOString()};
 CATS.forEach(([k])=>{row[k]=o[k]||arr(m[k])});
 const r=await sb.from('food_profile').upsert(row,{onConflict:'user_id'});if(r.error)throw r.error}
async function setSlot(date,meal,title,rid){
 const r=await sb.from('meal_plan').upsert({date,meal,title,recipe_id:rid||null},{onConflict:'date,meal'});if(r.error)throw r.error}

async function ai(route,body){
 let r;
 try{r=await fetch(CONFIG.SUPABASE_URL+'/functions/v1/ai/'+route,{method:'POST',headers:{Authorization:'Bearer '+SESSION.access_token,apikey:CONFIG.SUPABASE_KEY,'Content-Type':'application/json'},body:JSON.stringify(body)})}
 catch(e){throw Object.assign(new Error('Could not reach the AI helper. Check your connection.'),{friendly:true})}
 const j=await r.json().catch(()=>({}));
 if(!r.ok)throw Object.assign(new Error(j.error||'The AI helper could not answer.'),{friendly:true});
 return j}

/* ---------- Views ---------- */
const _vr=viewRecipes;
viewRecipes=function(){return UI.tab==='meals'?viewMeals():_vr()};

function viewMeals(){
 if(!ok())return head('Meals','')+'<div class="csub" style="padding:24px">Sign in to use meal planning and the AI helper.</div>';
 if(UI.msub==='prefs')UI.msub='plan';
 const s=UI.msub,tabs='<div class="tabs">'+[['plan','Plan'],['ask','Ask'],['recipes','Recipes']].map(([k,n])=>'<button class="btn'+(s===k?' p':'')+'" data-act="cfsub" data-id="'+k+'">'+n+'</button>').join('')+'</div>';
 if(s==='recipes')return tabs+_vr();
 return head('Meals','')+tabs+(s==='ask'?askHtml():planHtml())}

function planHtml(){
 const by={};(S.plan||[]).forEach(p=>{by[p.date+'|'+p.meal]=p});
 const base=addD(new Date(),UI.pw*7),today=ymd(new Date());let days='';
 for(let i=0;i<7;i++){
  const d=ymd(addD(base,i));
  days+='<div class="hc"><h3>'+(d===today?'Today \u00b7 ':'')+dlab(d)+'</h3>'+MEALS.map(m=>{
   const p=by[d+'|'+m];
   return '<button class="it" data-act="cfpick" data-d="'+d+'" data-m="'+m+'"><small class="lab" style="width:84px;margin:0">'+MN[m]+'</small><span style="flex:1'+(p?'':';color:var(--mut)')+'">'+(p?esc(p.title):'Add')+'</span></button>'}).join('')+'</div>'}
 return '<div class="cbar"><button class="btn sq" data-act="cfnav" data-n="-1" aria-label="Previous week">\u2039</button><button class="btn sq" data-act="cfnav" data-n="1" aria-label="Next week">\u203a</button><span class="gap"></span><button class="btn p" data-act="cfplan">Plan with AI</button></div><div class="cwrap">'+days+'<button class="btn" data-act="cfgro">Grocery list for this week</button></div>'}

function bubble(m,i){
 let x='';
 if(!m.err&&!m.wait){
  if(arr(m.groceries).length)x+='<button class="btn" data-act="cfgrochat" data-i="'+i+'">Add '+m.groceries.length+' items to a list</button>';
  if(arr(m.plan).length)x+='<button class="btn" data-act="cfplanchat" data-i="'+i+'">Review meal plan</button>';
  const r=m.remember||{},bits=CATS.filter(([k])=>arr(r[k]).length).map(([k,n])=>n.toLowerCase()+': '+r[k].join(', '));
  if(bits.length)x+='<button class="btn" data-act="cfremchat" data-i="'+i+'">Remember '+esc(bits.join(' \u00b7 '))+'</button>'}
 return '<div class="cm '+(m.role==='user'?'user':m.err?'err':'')+'">'+clean(m.text)+(x?'<div class="row">'+x+'</div>':'')+'</div>'}

function askHtml(){
 const quick=CHAT.length?'':'<div class="row">'+['What should we eat this week?','What groceries do I need for tacos?'].map(q=>'<button class="btn" data-act="cfquick" data-q="'+esc(q)+'">'+esc(q)+'</button>').join('')+'</div>';
 return '<div class="cht" id="aichat">'+(CHAT.length?CHAT.map(bubble).join(''):'<div class="csub" style="padding:8px">Ask what to eat or what to buy for a meal. Tap + to send a screenshot of a recipe or a grocery list.</div>')+'</div>'+quick+
  '<div class="add"><button class="btn sq" data-act="cfattach" aria-label="Add a screenshot">+</button><input id="aiq" placeholder="Ask about meals and groceries" enterkeyhint="send" autocomplete="off"><button class="btn p" data-act="cfsend">Send</button></div>'}

/* ---------- Settings card: tastes and chat history ---------- */
function chips(c,list,own){
 return list.length?'<div class="cw">'+list.map((t,i)=>'<span class="xchip">'+esc(t)+(own?'<button data-act="cfpdel" data-c="'+c+'" data-i="'+i+'" aria-label="Remove '+esc(t)+'">\u00d7</button>':'')+'</span>').join('')+'</div>':'<small class="csub">None yet</small>'}
function tastesCard(){
 const me=mineRow();
 let h='<div class="hc"><h3>Food tastes</h3><small class="csub">The AI avoids everything on both of your dislikes and never suggests an allergy. You can also say "I hate cilantro" in Meals, then Ask, and it will offer to save it.</small>'+
  CATS.map(([k,n])=>'<div class="lab">'+n+'</div>'+chips(k,arr(me[k]),true)).join('')+
  '<div class="add" style="margin-top:8px"><select id="cfcat" style="width:auto;flex:none;min-height:56px">'+CATS.map(([k,n])=>'<option value="'+k+'">'+n+'</option>').join('')+'</select><input id="aip" placeholder="Add one" enterkeyhint="done" autocomplete="off"><button class="btn p" data-act="cfpadd">Add</button></div></div>';
 PROF.filter(p=>p.id!==ME.id).forEach(p=>{
  const f=(S.food||[]).find(x=>x.user_id===p.id)||{};
  h+='<div class="hc"><h3>'+esc(p.name)+'\u2019s tastes</h3>'+CATS.map(([k,n])=>'<div class="lab">'+n+'</div>'+chips(k,arr(f[k]),false)).join('')+'</div>'});
 h+='<div class="hc"><h3>AI helper</h3><small class="csub">Questions, recipes and grocery screenshots you send are processed by Google Gemini on its free tier. Chat history is saved so it can remember context.</small><div class="row"><button class="btn" data-act="cfwipe">Clear my AI chat history</button></div></div>';
 return h}
const _vs=viewSettings;
viewSettings=function(){
 const h=_vs();if(!ME||!ok())return h;
 return h.slice(0,h.lastIndexOf('</div>'))+tastesCard()+'</div>'};

/* ---------- Sheets ---------- */
function groSheet(items,title,note){
 if(!items.length){toast('Nothing to add');return}
 const Ls=S.lists.length?S.lists:[{id:'__new',name:'Groceries (new list)'}],def=Ls.find(l=>/grocer/i.test(l.name))||Ls[0];
 gl=def.id;
 sheet('<h2>'+esc(title)+'</h2>'+(note?'<small class="csub">'+esc(note)+'</small>':'')+'<small class="csub">Edit or delete lines, then pick a list.</small><textarea id="cg1" rows="10">'+esc(items.join('\n'))+'</textarea><div class="row" id="cgl">'+Ls.map(l=>'<button class="btn'+(l.id===gl?' p':'')+'" data-act="cflist" data-id="'+l.id+'">'+esc(l.name)+'</button>').join('')+'</div><div class="row"><button class="btn p" data-act="cfadd">Add to list</button><button class="btn" data-act="close">Cancel</button></div>')}

function planSheet(plan,reply){
 if(!plan.length){closeSheet();toast(reply?String(reply).slice(0,140):'No plan came back. Try again.',8000);return}
 pend.plan=plan;
 sheet('<h2>Review the plan</h2>'+(reply?'<small class="csub">'+clean(reply)+'</small>':'')+'<div class="items" style="flex:none;max-height:44dvh">'+plan.slice().sort((a,b)=>(a.date+a.meal).localeCompare(b.date+b.meal)).map(p=>'<div class="it"><small class="lab" style="width:96px;margin:0">'+dlab(p.date)+'<br>'+(MN[p.meal]||p.meal)+'</small><span style="flex:1">'+esc(p.title)+'</span></div>').join('')+'</div><small class="csub">Saving replaces anything already planned in those slots.</small><div class="row"><button class="btn p" data-act="cfplanok">Save to plan</button><button class="btn" data-act="close">Cancel</button></div>')}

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
 sheet('<h2>Reading your screenshot\u2026</h2><small class="csub">This takes a few seconds.</small>');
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
async function send(text){
 text=(text||'').trim();if(!text||busy||!need())return;
 busy=true;CHAT.push({role:'user',text},{role:'assistant',text:'Thinking\u2026',wait:true});render();toBottom();
 try{
  const j=await ai('chat',{message:text,today:ymd(new Date())});
  CHAT.pop();CHAT.push({role:'assistant',text:j.reply||'',groceries:arr(j.groceries),plan:arr(j.plan),remember:j.remember||{}})
 }catch(e){CHAT.pop();CHAT.push({role:'assistant',text:e.message||'Something went wrong.',err:true})}
 busy=false;render();toBottom();const q=$('#aiq');if(q)q.focus()}

/* ---------- Actions ---------- */
const H={};
H.cfsub=b=>{UI.msub=b.dataset.id;UI.recipe=null;render();if(UI.msub==='ask')toBottom()};
H.cfnav=b=>{UI.pw=Math.max(0,Math.min(7,UI.pw+(+b.dataset.n)));render()};
H.cfpick=b=>{
 const d=b.dataset.d,m=b.dataset.m,p=(S.plan||[]).find(x=>x.date===d&&x.meal===m);
 sheet('<h2>'+MN[m]+' \u00b7 '+dlab(d)+'</h2><input id="cf1" placeholder="What are you having?" value="'+esc(p?p.title:'')+'"><select id="cf2"><option value="">Or pick a saved recipe</option>'+(S.recipes||[]).slice().sort((x,y)=>x.title.localeCompare(y.title)).map(r=>'<option value="'+r.id+'"'+(p&&p.recipe_id===r.id?' selected':'')+'>'+esc(r.title)+'</option>').join('')+'</select><div class="row"><button class="btn p" data-act="cfset" data-d="'+d+'" data-m="'+m+'">Save</button>'+(p?'<button class="btn" data-act="cfclr" data-d="'+d+'" data-m="'+m+'">Clear</button>':'')+'<button class="btn" data-act="close">Cancel</button></div>')};
H.cfset=b=>{
 const t=$('#cf1').value.trim(),rid=$('#cf2').value,r=(S.recipes||[]).find(x=>x.id===rid),title=t||(r&&r.title);
 if(!title)return toast('Type a meal or pick a recipe');
 const d=b.dataset.d,m=b.dataset.m;closeSheet();run(()=>setSlot(d,m,title,rid))};
H.cfclr=b=>{
 const d=b.dataset.d,m=b.dataset.m;closeSheet();
 run(async()=>{const r=await sb.from('meal_plan').delete().eq('date',d).eq('meal',m);if(r.error)throw r.error})};
H.cfplan=()=>{
 if(!need())return;
 pend.meals='dinner';
 sheet('<h2>Plan with AI</h2><small class="csub">It uses your saved recipes and both of your tastes. You review it before anything is saved.</small><div class="row" id="cfm">'+[['dinner','Dinners'],['lunch,dinner','Lunch + dinner'],['breakfast,lunch,dinner','All meals']].map(([k,n])=>'<button class="btn'+(k===pend.meals?' p':'')+'" data-act="cfmeals" data-id="'+k+'">'+n+'</button>').join('')+'</div><textarea id="cfp" rows="3">Quick weeknights, a bit more time on the weekend. Use my saved recipes when they fit.</textarea><div class="row"><button class="btn p" data-act="cfplango">Make a plan</button><button class="btn" data-act="close">Cancel</button></div>')};
H.cfmeals=b=>{pend.meals=b.dataset.id;document.querySelectorAll('#cfm .btn').forEach(x=>x.classList.toggle('p',x===b))};
H.cfplango=async()=>{
 const note=($('#cfp')||{value:''}).value.trim(),start=ymd(addD(new Date(),UI.pw*7)),meals=pend.meals||'dinner';
 sheet('<h2>Planning your week\u2026</h2><small class="csub">This takes a few seconds.</small>');
 try{
  const j=await ai('chat',{today:ymd(new Date()),message:'Plan '+meals.split(',').join(' and ')+' for 7 days, starting '+start+'. '+note});
  planSheet(arr(j.plan).filter(p=>MEALS.includes(p.meal)),j.reply)
 }catch(e){closeSheet();toast(e.message,7000)}};
H.cfplanok=()=>{
 const rows=arr(pend.plan).filter(p=>MEALS.includes(p.meal)).map(p=>({date:p.date,meal:p.meal,title:p.title,recipe_id:p.recipe_id||null}));
 closeSheet();if(!rows.length)return;
 UI.tab='meals';UI.msub='plan';
 run(async()=>{const r=await sb.from('meal_plan').upsert(rows,{onConflict:'date,meal'});if(r.error)throw r.error;toast('Plan saved')})};
H.cfgro=async()=>{
 if(!need())return;
 const base=addD(new Date(),UI.pw*7),from=ymd(base),to=ymd(addD(base,6)),ms=(S.plan||[]).filter(p=>p.date>=from&&p.date<=to);
 if(!ms.length)return toast('Plan some meals first');
 sheet('<h2>Building your list\u2026</h2><small class="csub">This takes a few seconds.</small>');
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
H.cfplanchat=b=>{const m=CHAT[+b.dataset.i];if(m)planSheet(arr(m.plan).filter(p=>MEALS.includes(p.meal)),'')};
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
