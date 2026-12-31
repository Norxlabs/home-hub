/* ===== Home screen redesign: quick actions, Today hero, slim weather, Coming up, groceries, notes, collapsible What's new ===== */
(function(){
/* After Clear chat the app reloads. Come back to the Ask AI screen instead of Home. */
try{if(localStorage.getItem('hhAfter')==='ask'){localStorage.removeItem('hhAfter');UI.tab='meals';UI.msub='ask'}}catch(e){}
const KEYS=['quick','hero','wx','week','lists','notes','news'];
const NAMES={quick:'Quick actions',hero:'Today',wx:'Weather',week:'Coming up',lists:'Groceries',notes:'Notes',news:'What’s new'};
const o2=(d,o)=>d.toLocaleDateString(undefined,o);
const pidOf=e=>e.src==='google'?null:(e.by||e.own||null);
const srt=(a,b)=>(a.time?1:0)-(b.time?1:0)||String(a.time).localeCompare(String(b.time))||String(a.title).localeCompare(String(b.title));
const dayEv=k=>S.events.filter(e=>e.date===k).sort(srt);
const mealHtml=k=>(S.plan||[]).filter(p=>p.date===k).sort((a,b)=>(a.meal==='lunch'?0:1)-(b.meal==='lunch'?0:1)).map(p=>'<div class="cz-ml"><i>'+esc(p.meal||'meal')+'</i><span>'+esc(p.title)+'</span></div>').join('');
const wxDay=k=>{try{return W&&W.daily?W.daily.find(d=>d.date===k)||null:null}catch(e){return null}};
const wxChip=k=>{const d=wxDay(k);return d?'<span class="cz-wx">'+WX(d.code)[0]+'<b>'+deg(d.hi)+'</b></span>':''};
const gro=()=>S.lists.find(x=>/grocer/i.test(x.name))||S.lists[0];

function ecard(e){
 const pid=pidOf(e),pr=pid&&PROF.find(p=>p.id===pid);
 let sub='';
 if(e.s&&e.e&&e.e>e.s){
  const A=Date.parse(e.s+'T12:00:00Z'),i=Math.round((Date.parse(e.date+'T12:00:00Z')-A)/864e5)+1,n=Math.round((Date.parse(e.e+'T12:00:00Z')-A)/864e5)+1;
  sub='Day '+i+' of '+n}
 return '<button type="button" class="cz-ec" style="--pc:'+evCol(e)+'" data-act="editEv" data-id="'+esc(e.id)+'"><i></i><span class="cz-et">'+fmtT(e.time)+'</span><span class="cz-em"><b>'+esc(e.title)+'</b>'+(sub?'<small>'+sub+'</small>':'')+'</span>'+(pr?'<span class="cz-av" style="background:'+pcol(pid)+'">'+esc(initial(pr.name))+'</span>':'')+'</button>'}

/* ---------- Cards ---------- */
function cardQuick(){
 const o=ME&&PROF.find(p=>p.id!==ME.id);
 return '<div class="hv-q"><button type="button" class="hv-qb" data-act="addEv">+ Event</button>'+(gro()?'<button type="button" class="hv-qb" data-act="hvgro">+ Grocery</button>':'')+(o?'<button type="button" class="hv-qb" data-act="hvnote">+ Note</button>':'')+'</div>'}

function cardHero(){
 const now=new Date(),t=ymd(now),hm=pad(now.getHours())+':'+pad(now.getMinutes()),all=dayEv(t);
 const nx=all.find(e=>e.time&&e.time>=hm)||all.find(e=>!e.time);
 let lab='Today',big,sub='';
 if(nx){lab=nx.time?'Next up':'Today';big=nx.title;sub=fmtT(nx.time)}
 else{
  big=all.length?'Done for today':'Free day';
  const tm=dayEv(ymd(addD(now,1)))[0];
  sub=tm?'Tomorrow: '+tm.title+(tm.time?' · '+fmtT(tm.time):''):''}
 const dn=(S.plan||[]).filter(p=>p.date===t).sort((a,b)=>(a.meal==='dinner'?0:1)-(b.meal==='dinner'?0:1))[0];
 const L=gro(),n=L?L.items.filter(i=>!i.done).length:0;
 const meal=dn?'<button type="button" class="hv-din" data-act="tab" data-t="meals"><i>'+(dn.meal==='dinner'?'Tonight':'Lunch')+'</i><span>'+esc(dn.title)+'</span></button>':'';
 const lnk=ME&&!dn?' · <button type="button" class="hv-lnk" data-act="cfpick" data-d="'+t+'" data-m="dinner">+ Dinner</button>':'';
 const cnt=all.length+' event'+(all.length===1?'':'s')+' today'+(L?' · '+n+' to buy':'')+lnk;
 return '<div class="hc wide hv-hero"><button type="button" class="hv-nx" data-act="tab" data-t="cal"><small>'+lab+'</small><b>'+esc(big)+'</b>'+(sub?'<span>'+esc(sub)+'</span>':'')+'</button>'+meal+'<div class="hv-cnt">'+cnt+'</div></div>'}

function cardWxSlim(){
 if(!W||!W.current)return cardWx();
 const c=W.current,w=WX(c.code),d0=W.daily[0];
 const days=W.daily.slice(1,4).map(d=>'<div><small>'+new Date(d.date+'T12:00').toLocaleDateString(undefined,{weekday:'short'})+'</small><span>'+WX(d.code)[0]+'</span><b>'+deg(d.hi)+'</b></div>').join('');
 return '<div class="hc wide hv-wxr" data-act="tab" data-t="weather"><div class="hv-wl"><span class="hv-wi">'+ico(c.code,new Date().getHours())+'</span><div><b>'+deg(c.temp)+'</b><small>'+w[1]+' · H '+deg(d0.hi)+' L '+deg(d0.lo)+'</small></div></div><div class="hv-wd">'+days+'</div></div>'}

function cardWeek(){
 const now=new Date();let h='',any=false;
 for(let i=0;i<4;i++){
  const d=addD(now,i),k=ymd(d),L=dayEv(k),M=mealHtml(k);
  if(i>0&&!L.length&&!M)continue;
  if(L.length||M)any=true;
  h+='<div class="hv-d"><button type="button" class="cz-dh" data-act="day" data-d="'+k+'"><span class="cz-dn'+(i===0?' hv-t':'')+'">'+d.getDate()+'</span><span class="cz-dl"><b>'+(i===0?'Today':i===1?'Tomorrow':o2(d,{weekday:'long'}))+'</b><small>'+o2(d,{month:'short',day:'numeric'})+'</small></span>'+wxChip(k)+'</button>'+L.map(ecard).join('')+M+'</div>'}
 return '<div class="hc wide"><div class="hv-h"><h3>Coming up</h3><button class="btn" data-act="tab" data-t="cal">Calendar</button></div><div class="cz hv-in">'+h+(any?'':'<div class="cz-no">No events</div>')+'</div></div>'}

function cardLists(){
 const L=gro();if(!L)return '';
 const open=L.items.filter(i=>!i.done),show=open.slice(0,5);
 return '<div class="hc wide"><div class="hv-h"><h3>'+esc(L.name)+(open.length?' · '+open.length:'')+'</h3><button class="btn" data-act="hvgro">+ Add</button><button class="btn" data-act="tab" data-t="lists">Open</button></div>'+(show.map(i=>'<button type="button" class="hv-it" data-act="hvtog" data-l="'+esc(L.id)+'" data-id="'+esc(i.id)+'"><span class="hv-ck"></span><span>'+esc(i.text)+'</span></button>').join('')||'<div class="cz-no">Nothing to buy</div>')+(open.length>5?'<small class="cz-no">+'+(open.length-5)+' more</small>':'')+'</div>'}

function cardNews(){
 const N=news();if(!N.length)return '';
 const open=!!UI.hvn;
 return '<div class="hc wide"><div class="hv-h"><button type="button" class="hv-nw" data-act="hvnews">What’s new ('+N.length+') '+(open?'▴':'▾')+'</button>'+(open?'<button class="btn" data-act="seen">Mark seen</button>':'')+'</div>'+(open?N.slice(0,8).map(n=>'<div class="ev">'+n.i+' '+esc(n.t)+' <small>'+ago(n.ts)+'</small></div>').join('')+(N.length>8?'<small>+'+(N.length-8)+' more</small>':''):'')+'</div>'}

const FN={quick:cardQuick,hero:cardHero,wx:cardWxSlim,week:cardWeek,lists:cardLists,notes:()=>cardNotes(),news:cardNews};

/* ---------- Saved order and hidden cards (per person, on this device) ---------- */
const ckey=()=>'hubHome2_'+(ME?ME.id:'x');
function cfg(){
 let c={};try{c=JSON.parse(localStorage.getItem(ckey()))||{}}catch(e){}
 if(!c.hide){
  c.hide={};
  try{
   const o=JSON.parse(localStorage.getItem('hubCards_'+(ME?ME.id:'x')))||{},m={sum:'hero',wx:'wx',week:'week',news:'news',notes:'notes'};
   Object.keys(o.hide||{}).forEach(k=>{if(m[k]&&o.hide[k])c.hide[m[k]]=true})}catch(e){}}
 const ord=(c.order||[]).filter(k=>KEYS.includes(k));KEYS.forEach(k=>{if(!ord.includes(k))ord.push(k)});
 return{order:ord,hide:c.hide}}
const saveCfg=c=>{try{localStorage.setItem(ckey(),JSON.stringify(c))}catch(e){}};

viewHome=function(){
 const c=cfg(),ed=!!UI.hedit,n=c.order.length;
 const hd='<div class="hd"><div style="flex:1;min-width:0"><h1>'+new Date().toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'})+'</h1>'+(ME?'<div class="sub">'+greet()+', '+esc(ME.name)+'</div>':'')+'</div>'+(ME?'<button class="btn sq'+(ed?' p':'')+'" type="button" data-act="homeEdit" aria-label="'+(ed?'Done editing':'Edit home screen')+'">'+(ed?'✓':'✎')+'</button>':'')+'</div>';
 const cards=c.order.map((k,i)=>{
  const hid=!!c.hide[k];if(hid&&!ed)return '';
  let h=FN[k]();if(!h)return '';
  if(!ed)return h;
  const bar='<div class="ebar"><b>'+NAMES[k]+'</b><span><button class="btn sq" type="button" data-act="cardUp" data-id="'+k+'" aria-label="Move '+NAMES[k]+' up"'+(i?'':' disabled')+'>↑</button><button class="btn sq" type="button" data-act="cardDn" data-id="'+k+'" aria-label="Move '+NAMES[k]+' down"'+(i===n-1?' disabled':'')+'>↓</button><button class="btn" type="button" data-act="cardHide" data-id="'+k+'">'+(hid?'Show':'Hide')+'</button></span></div>';
  h=h.replace(/^(<div[^>]*>)/,(m,g)=>g+bar);
  return hid?h.replace(/^<div/,'<div data-off="1"'):h}).join('');
 return hd+'<div class="home'+(ed?' editing':'')+'">'+cards+(ed?'':cardPush())+foot()+'</div>'};

/* ---------- Recipes: a plain list with search, filter chips and a Sort menu ---------- */
const SORTS=[['new','Newest'],['az','A–Z'],['time','Quickest'],['fav','Favorites first']];
const arr2=v=>Array.isArray(v)?v:[];
function recList(){
 const R=S.recipes||[],q=(UI.q||'').toLowerCase(),sk=SORTS.some(s=>s[0]===UI.sort)?UI.sort:'new';
 const L=R.filter(x=>(!UI.src||UI.src==='all'||(UI.src==='fav'?x.fav:(x.src||'Mine')===UI.src))&&(!q||(x.title+' '+arr2(x.ing).join(' ')).toLowerCase().includes(q)));
 const byT=(a,b)=>String(a.title).localeCompare(String(b.title));
 L.sort(sk==='az'?byT:sk==='time'?(a,b)=>((a.time||9e9)-(b.time||9e9))||byT(a,b):sk==='fav'?(a,b)=>(b.fav?1:0)-(a.fav?1:0)||byT(a,b):(a,b)=>(b.ts||0)-(a.ts||0));
 const n=L.length+(L.length===1?' recipe':' recipes');
 if(!L.length)return{n,html:'<div class="rl-e">'+(R.length?'No matches.':'No recipes yet.<div class="row" style="justify-content:center;margin-top:12px"><button class="btn p" data-act="cfask" data-q="Suggest 5 easy dinner recipes and save them">Ask AI for recipes</button><button class="btn" data-act="samples">Load samples</button></div>')+'</div>'};
 return{n,html:L.map(x=>'<div class="rl-r"><button type="button" class="rl-b" data-act="rec" data-id="'+x.id+'"><span class="rl-t">'+esc(x.title)+'</span><span class="rl-m">'+(x.time?x.time+' min · ':'')+esc(x.src||'Mine')+'</span></button><button type="button" class="rl-f'+(x.fav?' on':'')+'" data-act="fav" data-id="'+x.id+'" aria-label="Favorite">'+(x.fav?'♥':'♡')+'</button></div>').join('')}}
function recControls(){
 const srcs=[...new Set((S.recipes||[]).map(x=>x.src||'Mine'))],F=[['all','All'],['fav','♥ Favorites']].concat(srcs.map(x=>[x,x])),r=recList(),sk=SORTS.some(s=>s[0]===UI.sort)?UI.sort:'new';
 return '<input id="rq" placeholder="Search recipes or ingredients" value="'+esc(UI.q||'')+'" autocomplete="off"><div class="rl-chips">'+F.map(([k,t])=>'<button type="button" class="btn'+((UI.src||'all')===k?' p':'')+'" data-act="srcf" data-id="'+esc(k)+'">'+esc(t)+'</button>').join('')+'</div><div class="rl-bar"><span id="rcnt" class="csub">'+r.n+'</span><label class="rl-sort"><span class="csub">Sort</span><select id="rsort" aria-label="Sort recipes">'+SORTS.map(([k,t])=>'<option value="'+k+'"'+(sk===k?' selected':'')+'>'+t+'</option>').join('')+'</select></label></div><div class="rl" id="rg">'+r.html+'</div>'}
recipeGrid=function(){const r=recList(),c=document.getElementById('rcnt');if(c)c.textContent=r.n;return r.html};
document.addEventListener('change',e=>{if(e.target&&e.target.id==='rsort'){UI.sort=e.target.value;render()}});
const _sy=sync;
sync=async function(){
 const a=document.activeElement;
 if(a&&a.id==='rsort'){try{await api.load()}catch(e){}return}
 return _sy()};

/* ---------- Ask AI: a Clear chat link above the conversation ---------- */
const _vr2=viewRecipes;
viewRecipes=function(){
 let h=_vr2.apply(this,arguments);
 if(UI.tab==='meals'&&UI.msub==='recipes'&&!UI.recipe){
  const i=h.indexOf('<input id="rq"');
  if(i>=0)h=h.slice(0,i)+recControls()}
 if(UI.tab==='meals'&&UI.msub==='ask'&&h.indexOf('class="mcm')>=0)
  h=h.replace('<div class="mcht" id="aichat">','<div class="hv-clr"><button type="button" class="hv-lnk" data-act="aiclear">Clear chat</button></div><div class="mcht" id="aichat">');
 return h};
async function clearChat(){
 if(!sb||!ME)return;
 closeSheet();
 try{
  const r=await sb.from('food_chat').delete().eq('user_id',ME.id);
  if(r.error)throw r.error;
  try{localStorage.removeItem('hh_job_'+ME.id);localStorage.setItem('hhAfter','ask')}catch(e){}
  location.reload()}
 catch(e){toast('Could not clear the chat. Try again.')}}

/* ---------- Actions ---------- */
function groSheet(){
 const L=gro();if(!L){toast('Make a list first');return}
 sheet('<h2>Add to '+esc(L.name)+'</h2><input id="hg1" placeholder="Item, for example milk" enterkeyhint="done" autocomplete="off"><div class="row"><button class="btn p" data-act="hvgrosave">Add</button><button class="btn" data-act="close">Done</button></div>');
 setTimeout(()=>{const i=$('#hg1');i&&i.focus()},60)}
function noteSheet(){
 const o=ME&&PROF.find(p=>p.id!==ME.id);if(!o){toast('Sign in to send notes');return}
 sheet('<h2>Note for '+esc(o.name)+'</h2><input id="hn1" placeholder="What should '+esc(o.name)+' know?" enterkeyhint="send" autocomplete="off"><div class="row"><button class="btn p" data-act="hvnotesend">Send</button><button class="btn" data-act="close">Cancel</button></div>');
 setTimeout(()=>{const i=$('#hn1');i&&i.focus()},60)}

document.addEventListener('click',e=>{
 const b=e.target.closest&&e.target.closest('[data-act]');if(!b)return;
 const a=b.dataset.act,id=b.dataset.id;
 if(a==='hvgro')groSheet()
 else if(a==='hvnote')noteSheet()
 else if(a==='aiclear')sheet('<h2>Clear this chat?</h2><small class="csub">This removes your Ask AI messages. Your saved recipes and meal plan stay.</small><div class="row"><button class="btn p" data-act="aiclearyes">Clear chat</button><button class="btn" data-act="close">Cancel</button></div>')
 else if(a==='aiclearyes')clearChat()
 else if(a==='hvgrosave'){
  const i=$('#hg1'),t=i?i.value.trim():'',L=gro();
  if(t&&L){run(()=>api.addItem(L,t));toast('Added '+t,1800);i.value='';i.focus();render()}}
 else if(a==='hvnotesend'){
  const i=$('#hn1'),t=i?i.value.trim():'',o=ME&&PROF.find(p=>p.id!==ME.id);
  if(t&&o){closeSheet();run(()=>api.sendNote(o.id,t));toast('Sent to '+o.name)}}
 else if(a==='hvtog'){
  const L=S.lists.find(x=>x.id===b.dataset.l),i=L&&L.items.find(q=>q.id===id);
  if(i)run(()=>api.toggleItem(L,i))}
 else if(a==='hvnews'){UI.hvn=!UI.hvn;render()}
 else if(a==='cardUp'||a==='cardDn'){
  e.stopImmediatePropagation();
  const c=cfg(),i=c.order.indexOf(id),j=i+(a==='cardUp'?-1:1);
  if(i>=0&&j>=0&&j<c.order.length){[c.order[i],c.order[j]]=[c.order[j],c.order[i]];saveCfg(c);render()}}
 else if(a==='cardHide'){e.stopImmediatePropagation();const c=cfg();c.hide[id]=!c.hide[id];saveCfg(c);render()}},true);
document.addEventListener('keydown',e=>{
 if(e.key!=='Enter')return;
 if(e.target.id==='hg1'){const b=$('[data-act=hvgrosave]');b&&b.click()}
 else if(e.target.id==='hn1'){const b=$('[data-act=hvnotesend]');b&&b.click()}});

const css=[
 '.hv-q{grid-column:1/-1;display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:10px}',
 '.hv-qb{display:flex;align-items:center;justify-content:center;min-height:52px;border-radius:16px;background:var(--card);border:1px solid var(--line);font:inherit;font-weight:600;color:var(--ink);cursor:pointer}',
 '.hv-hero{display:flex;flex-direction:column;gap:12px}',
 '.hv-nx{display:flex;flex-direction:column;gap:2px;text-align:left;width:100%;font:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer}',
 '.hv-nx small{color:var(--mut);font-weight:700;text-transform:uppercase;letter-spacing:.06em;font-size:12px}',
 '.hv-nx b{font-size:26px;line-height:1.15;font-weight:700}',
 '.hv-nx span{color:var(--mut);font-size:16px}',
 '.hv-din{display:flex;align-items:baseline;gap:10px;width:100%;text-align:left;font:inherit;color:var(--ink);padding:12px 14px;border:0;border-radius:14px;background:color-mix(in srgb,var(--acc) 12%,var(--card));cursor:pointer}',
 '.hv-din i{font-style:normal;font-weight:700;font-size:12px;text-transform:uppercase;letter-spacing:.05em;color:var(--acc);flex:none}',
 '.hv-din span{font-weight:600;min-width:0}',
 '.hv-cnt{color:var(--mut);font-size:14px}',
 '.hv-lnk{font:inherit;font-weight:600;color:var(--acc);background:none;border:0;padding:0;cursor:pointer}',
 '.hv-clr{display:flex;justify-content:flex-end;flex:none}',
 '.hv-clr .hv-lnk{min-height:40px;padding:0 4px}',
 '.hv-wxr{display:flex;flex-direction:row;align-items:center;justify-content:space-between;gap:12px;min-height:84px;cursor:pointer}',
 '.hv-wl{display:flex;align-items:center;gap:10px;min-width:0}',
 '.hv-wi{font-size:44px;line-height:1;flex:none}',
 '.hv-wl b{font-size:30px;display:block;line-height:1.1}',
 '.hv-wl small{display:block}',
 '.hv-wd{display:flex;gap:14px}',
 '.hv-wd>div{display:flex;flex-direction:column;align-items:center;gap:2px}',
 '.hv-wd span{font-size:24px;line-height:1}',
 '@media(max-width:420px){.hv-wd>div:nth-child(3){display:none}}',
 '.hv-h{display:flex;align-items:center;gap:10px}.hv-h h3{flex:1;margin:0}',
 '.hv-in{display:flex;flex-direction:column;gap:14px}',
 '.hv-d{display:flex;flex-direction:column;gap:8px}',
 '.hv-d .hv-t{background:var(--acc);color:#fff}',
 '.hv-it{display:flex;align-items:center;gap:12px;min-height:48px;width:100%;text-align:left;font:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer}',
 '.hv-it+.hv-it{border-top:1px solid var(--line)}',
 '.hv-ck{width:24px;height:24px;border-radius:50%;border:2px solid var(--mut);flex:none}',
 '.hv-nw{flex:1;text-align:left;font:inherit;font-weight:700;color:inherit;background:none;border:0;padding:0;min-height:44px;cursor:pointer}',
 /* Recipe list */
 '.rl-chips{display:flex;gap:8px;overflow-x:auto;flex:none;-webkit-overflow-scrolling:touch;scrollbar-width:none}',
 '.rl-chips::-webkit-scrollbar{display:none}',
 '.rl-chips .btn{flex:none;white-space:nowrap;min-height:40px}',
 '.rl-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex:none}',
 '.rl-sort{display:flex;align-items:center;gap:8px}',
 '.rl-sort select{min-height:44px;border-radius:12px;border:1px solid var(--line);background:var(--card);color:var(--ink);font:inherit;font-weight:600;padding:0 10px}',
 '.rl{background:var(--card);border:1px solid var(--line);border-radius:18px;overflow:hidden;flex:1;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch}',
 '.rl-r{display:flex;align-items:center}',
 '.rl-r+.rl-r{border-top:1px solid var(--line)}',
 '.rl-b{flex:1;min-width:0;display:flex;flex-direction:column;justify-content:center;gap:2px;text-align:left;padding:12px 4px 12px 16px;min-height:60px;font:inherit;color:inherit;background:none;border:0;cursor:pointer}',
 '.rl-t{font-weight:600;line-height:1.25}',
 '.rl-m{color:var(--mut);font-size:14px}',
 '.rl-f{width:48px;height:48px;flex:none;font-size:22px;color:var(--mut);background:none;border:0;cursor:pointer}',
 '.rl-f.on{color:var(--acc)}',
 '.rl-e{padding:20px;text-align:center;color:var(--mut)}',
 '@media(max-width:700px){.rl{flex:none;overflow:visible}}',
 /* No letter tiles in the recipe picker either */
 '.mrsw{display:none}',
 /* Meals tab: the shared empty-state style stacked a big sparkle emoji and 28px of padding into every empty day. Make empty days a normal one-line row. */
 '.mmeal.empty{flex-direction:row;align-items:center;text-align:left;gap:8px;padding:0 6px}',
 '.mmeal.empty::before{content:none!important;display:none!important}',
 '.mmeal.empty .mt{font-size:0}',
 '.mmeal.empty .mt::after{content:"Add meal";font-size:15px;font-weight:400;color:var(--mut)}',
 '.mhero.idle{display:none}'
].join('');
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
})();
