/* ===== Recipe tools: edit a recipe, tags with filter chips, swipe to delete, and clean HTML codes out of saved text ===== */
(function(){
const arr=v=>Array.isArray(v)?v:[];
const NL=String.fromCharCode(10);
let pendingTags=[];

/* ---------- Clean up codes like &nbsp; and <br> that came from web pages ---------- */
const ENT={nbsp:' ',amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",deg:'°',frac12:'½',frac14:'¼',frac34:'¾',ndash:'–',mdash:'—',rsquo:'’',lsquo:'‘',rdquo:'”',ldquo:'“',hellip:'…'};
const dec=s=>s.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi,(m,n)=>{
 if(n[0]==='#'){const c=(n[1]==='x'||n[1]==='X')?parseInt(n.slice(2),16):parseInt(n.slice(1),10);return c>0&&c<65536?String.fromCharCode(c):m}
 const v=ENT[n.toLowerCase()];return v!==undefined?v:m});
const cl=v=>{
 let s=String(v==null?'':v);
 if(s.indexOf('&')<0&&s.indexOf('<')<0)return s;
 s=dec(dec(s)).replace(/<br[^>]*>/gi,' ').replace(/<[^>]+>/g,' ');
 return s.split(String.fromCharCode(160)).join(' ').split(/ +/).filter(Boolean).join(' ')};

/* ---------- Data: tags are loaded with the recipes, and saving writes every field ---------- */
const _l=sbApi.load;
sbApi.load=async function(){
 await _l.apply(this,arguments);
 try{
  const t=await sb.from('recipes').select('id,tags');
  const m=new Map(((t.error?[]:t.data)||[]).map(x=>[x.id,arr(x.tags)]));
  S.recipes.forEach(r=>{r.tags=m.get(r.id)||[];r.title=cl(r.title);r.ing=arr(r.ing).map(cl);r.steps=arr(r.steps).map(cl)})
 }catch(e){}};
sbApi.updateRecipe=async function(r){
 const row={title:r.title,ing:arr(r.ing),steps:arr(r.steps),src:r.src||'Mine',time:r.time||0,fav:!!r.fav};
 if(Array.isArray(r.tags))row.tags=r.tags;
 chk(await sb.from('recipes').update(row).eq('id',r.id))};
sbApi.addRecipe=async function(r){
 const tags=Array.isArray(r.tags)?r.tags:pendingTags;pendingTags=[];
 chk(await sb.from('recipes').insert({title:r.title,ing:r.ing,steps:r.steps,src:r.src||'Mine',url:r.url||'',img:r.img||'',time:r.time||0,fav:!!r.fav,tags:arr(tags)}))};

/* ---------- Tags ---------- */
const parseTags=s=>{
 const seen=new Set(),out=[];
 String(s).split(',').forEach(x=>{const t=x.trim().slice(0,24),k=t.toLowerCase();if(t&&!seen.has(k)){seen.add(k);out.push(t)}});
 return out.slice(0,10)};
const allTags=()=>{
 const c={},name={};
 (S.recipes||[]).forEach(r=>arr(r.tags).forEach(t=>{const k=t.toLowerCase();c[k]=(c[k]||0)+1;if(!name[k])name[k]=t}));
 return Object.keys(c).sort((a,b)=>c[b]-c[a]||a.localeCompare(b)).map(k=>name[k])};
const hasTag=(r,t)=>arr(r.tags).some(x=>x.toLowerCase()===t.toLowerCase());

/* ---------- The recipe list: plain rows, tag filter chips, sort menu ---------- */
const SORTS=[['new','Newest'],['az','A–Z'],['time','Quickest'],['fav','Favorites first']];
const srcNow=()=>{const s=UI.src;return(s==='fav'||(typeof s==='string'&&s.indexOf('t:')===0))?s:'all'};
function list(){
 const R=S.recipes||[],q=(UI.q||'').toLowerCase(),sk=SORTS.some(s=>s[0]===UI.sort)?UI.sort:'new',sf=srcNow();
 const L=R.filter(x=>(sf==='all'||(sf==='fav'?x.fav:hasTag(x,sf.slice(2))))&&(!q||(x.title+' '+arr(x.ing).join(' ')+' '+arr(x.tags).join(' ')).toLowerCase().includes(q)));
 const byT=(a,b)=>String(a.title).localeCompare(String(b.title));
 L.sort(sk==='az'?byT:sk==='time'?(a,b)=>((a.time||9e9)-(b.time||9e9))||byT(a,b):sk==='fav'?(a,b)=>(b.fav?1:0)-(a.fav?1:0)||byT(a,b):(a,b)=>(b.ts||0)-(a.ts||0));
 const n=L.length+(L.length===1?' recipe':' recipes');
 if(!L.length)return{n,html:'<div class="rl-e">'+(R.length?'No matches.':'No recipes yet.<div class="row" style="justify-content:center;margin-top:12px"><button class="btn p" data-act="cfask" data-q="Suggest 5 easy dinner recipes and save them">Ask AI for recipes</button><button class="btn" data-act="samples">Load samples</button></div>')+'</div>'};
 const meta=x=>[x.time?x.time+' min':''].concat(arr(x.tags)).filter(Boolean).join(' · ');
 return{n,html:L.map(x=>'<div class="rl-w"><button type="button" class="rl-d" data-act="rcdel" data-id="'+x.id+'" aria-label="Delete '+esc(x.title)+'">Delete</button><div class="rl-r"><button type="button" class="rl-b" data-act="rec" data-id="'+x.id+'"><span class="rl-t">'+esc(x.title)+'</span>'+(meta(x)?'<span class="rl-m">'+esc(meta(x))+'</span>':'')+'</button><button type="button" class="rl-f'+(x.fav?' on':'')+'" data-act="fav" data-id="'+x.id+'" aria-label="Favorite">'+(x.fav?'♥':'♡')+'</button></div></div>').join('')}}
function controls(){
 const sf=srcNow(),sk=SORTS.some(s=>s[0]===UI.sort)?UI.sort:'new',r=list();
 const F=[['all','All'],['fav','♥ Favorites']].concat(allTags().map(t=>['t:'+t,t]));
 return '<input id="rq" placeholder="Search recipes or ingredients" value="'+esc(UI.q||'')+'" autocomplete="off"><div class="rl-chips">'+F.map(([k,t])=>'<button type="button" class="btn'+(sf===k?' p':'')+'" data-act="srcf" data-id="'+esc(k)+'">'+esc(t)+'</button>').join('')+'</div><div class="rl-bar"><span id="rcnt" class="csub">'+r.n+'</span><label class="rl-sort"><span class="csub">Sort</span><select id="rsort" aria-label="Sort recipes">'+SORTS.map(([k,t])=>'<option value="'+k+'"'+(sk===k?' selected':'')+'>'+t+'</option>').join('')+'</select></label></div><div class="rl" id="rg">'+r.html+'</div>'}
recipeGrid=function(){const r=list(),c=document.getElementById('rcnt');if(c)c.textContent=r.n;return r.html};

const _v4=viewRecipes;
viewRecipes=function(){
 let h=_v4.apply(this,arguments);
 if(UI.tab!=='meals'||UI.msub!=='recipes')return h;
 if(!UI.recipe){
  const i=h.indexOf('<input id="rq"');
  if(i>=0)h=h.slice(0,i)+controls();
  return h}
 const r=(S.recipes||[]).find(x=>x.id===UI.recipe);
 if(r){
  const tg=arr(r.tags).length?'<div class="rtags">'+arr(r.tags).map(t=>'<span class="rtag">'+esc(t)+'</span>').join('')+'</div>':'';
  h=h.replace('<div class="row"><button class="btn p" data-act="toList">Add ingredients to a list</button></div>',()=>tg+'<div class="row"><button class="btn p" data-act="toList">Add ingredients to a list</button><button class="btn" data-act="rcedit">Edit</button></div>')}
 return h};

/* ---------- Edit a recipe ---------- */
function editSheet(r){
 const tags=arr(r.tags),all=allTags();
 sheet('<h2>Edit recipe</h2><input id="re1" placeholder="Recipe name" aria-label="Recipe name" value="'+esc(r.title)+'"><div class="add"><input id="re2" inputmode="numeric" placeholder="Minutes" value="'+(r.time||'')+'"><input id="re3" placeholder="Source" value="'+esc(r.src||'')+'"></div><input id="re4" placeholder="Tags, separated by commas" autocomplete="off" value="'+esc(tags.join(', '))+'">'+(all.length?'<div class="row">'+all.map(t=>'<button type="button" class="btn" data-act="rctag" data-t="'+esc(t)+'">'+esc(t)+'</button>').join('')+'</div>':'')+'<div class="lab">Ingredients (one per line)</div><textarea id="re5" rows="8">'+esc(arr(r.ing).join(NL))+'</textarea><div class="lab">Steps (one per line)</div><textarea id="re6" rows="10">'+esc(arr(r.steps).join(NL))+'</textarea><div class="row"><button class="btn p" data-act="rcsave">Save</button><button class="btn" data-act="close">Cancel</button></div>')}

/* ---------- New recipe sheet gets a Tags box ---------- */
const _sr=sheetRecipe;
sheetRecipe=function(){
 pendingTags=[];
 _sr.apply(this,arguments);
 const f=document.getElementById('cfs');
 if(f&&f.parentElement&&!document.getElementById('cftg')){
  const i=document.createElement('input');
  i.id='cftg';i.placeholder='Tags, separated by commas';i.autocomplete='off';
  f.parentElement.after(i)}};

/* ---------- Swipe a recipe row left to reveal Delete ---------- */
const OPEN=96;
let sw=null,movedAt=0;
const rowOf=t=>t&&t.closest?t.closest('.rl-w'):null;
const setX=(w,x)=>{const r=w.querySelector('.rl-r');if(r)r.style.transform=x?'translateX('+x+'px)':''};
const closeAll=except=>document.querySelectorAll('.rl-w.open').forEach(w=>{if(w!==except){w.classList.remove('open');setX(w,0)}});
document.addEventListener('touchstart',e=>{
 const w=rowOf(e.target);
 if(!w||e.touches.length!==1){sw=null;if(!w)closeAll();return}
 closeAll(w);
 const t=e.touches[0];
 sw={w,x:t.clientX,y:t.clientY,base:w.classList.contains('open')?-OPEN:0,on:false,cur:null}},{passive:true});
document.addEventListener('touchmove',e=>{
 if(!sw)return;
 const t=e.touches[0],dx=t.clientX-sw.x,dy=t.clientY-sw.y;
 if(!sw.on){
  if(Math.abs(dy)>10&&Math.abs(dy)>Math.abs(dx)){sw=null;return}
  if(Math.abs(dx)>8&&Math.abs(dx)>Math.abs(dy)){sw.on=true;sw.w.classList.add('drag')}else return}
 sw.cur=Math.max(-OPEN,Math.min(0,sw.base+dx));
 setX(sw.w,sw.cur)},{passive:true});
const endSwipe=()=>{
 if(!sw)return;
 const s=sw;sw=null;
 if(!s.on)return;
 s.w.classList.remove('drag');
 const x=s.cur===null?s.base:s.cur,open=x<-OPEN/2;
 s.w.classList.toggle('open',open);setX(s.w,open?-OPEN:0);movedAt=Date.now()};
document.addEventListener('touchend',endSwipe,{passive:true});
document.addEventListener('touchcancel',endSwipe,{passive:true});
document.addEventListener('click',e=>{
 if(!rowOf(e.target))return;
 if(Date.now()-movedAt<400){e.stopImmediatePropagation();e.preventDefault();return}
 if(e.target.closest('.rl-w.open .rl-r')){e.stopImmediatePropagation();e.preventDefault();closeAll()}},true);

document.addEventListener('click',e=>{
 const b=e.target.closest&&e.target.closest('[data-act]');if(!b)return;
 const a=b.dataset.act;
 if(a==='cfnrsave'){const t=document.getElementById('cftg');pendingTags=parseTags(t?t.value:'')}
 else if(a==='rcedit'){const r=(S.recipes||[]).find(x=>x.id===UI.recipe);if(r)editSheet(r)}
 else if(a==='rcdel'){
  const r=(S.recipes||[]).find(x=>x.id===b.dataset.id);if(!r)return;
  sheet('<h2>Delete this recipe?</h2><div class="csub">"'+esc(r.title)+'" will be removed for everyone in your home. This cannot be undone.</div><div class="row"><button type="button" class="btn" style="background:#c62828;border-color:#c62828;color:#fff" data-act="rcdelyes" data-id="'+esc(r.id)+'">Delete</button><button type="button" class="btn" data-act="close">Cancel</button></div>')}
 else if(a==='rcdelyes'){
  const id=b.dataset.id;
  closeSheet();
  run(async()=>{chk(await sb.from('recipes').delete().eq('id',id))});
  toast('Recipe deleted')}
 else if(a==='rctag'){
  const i=document.getElementById('re4');if(!i)return;
  const cur=parseTags(i.value),t=b.dataset.t,k=t.toLowerCase();
  i.value=(cur.some(x=>x.toLowerCase()===k)?cur.filter(x=>x.toLowerCase()!==k):cur.concat([t])).join(', ')}
 else if(a==='rcsave'){
  const r=(S.recipes||[]).find(x=>x.id===UI.recipe);if(!r)return;
  const g=id=>{const x=document.getElementById(id);return x?x.value:''};
  const lines=id=>g(id).split(NL).map(x=>x.trim()).filter(Boolean);
  const title=g('re1').trim(),steps=lines('re6');
  if(!title){toast('Add a recipe name');return}
  if(!steps.length){toast('Add at least one step');return}
  r.title=title;r.time=Math.max(0,Math.min(1440,parseInt(g('re2'),10)||0));r.src=g('re3').trim()||'Mine';
  r.tags=parseTags(g('re4'));r.ing=lines('re5');r.steps=steps;
  closeSheet();run(()=>api.updateRecipe(r));toast('Recipe saved')}
 else if(a==='close')pendingTags=[]},true);

const css=[
 '.rtags{display:flex;gap:6px;flex-wrap:wrap;flex:none}',
 '.rtag{padding:4px 12px;border-radius:99px;background:var(--card);border:1px solid var(--line);font-size:14px;color:var(--ink)}',
 '.rl-w{position:relative;overflow:hidden}',
 '.rl-w+.rl-w{border-top:1px solid var(--line)}',
 '.rl-w .rl-r{position:relative;z-index:1;background:var(--card);transition:transform .2s ease;touch-action:pan-y}',
 '.rl-w.drag .rl-r{transition:none}',
 '.rl-d{position:absolute;top:0;right:0;bottom:0;width:96px;background:#c62828;color:#fff;border:0;font:inherit;font-weight:700;cursor:pointer}'
].join('');
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
})();
