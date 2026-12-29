/* ===== Modern layer: instant updates, undo, today summary, editable home cards, note reactions, fast start, accessibility ===== */
(function(){
let loaded=false,preloaded=false,lastTab=UI.tab,ut=0;
const EMPTY_KEYS=['ni','rq','nn','wxc','np','np2','f1','f2','f3'];
const soft=()=>{if($('#ov .ov'))return;const a=document.activeElement;if(a&&EMPTY_KEYS.includes(a.id))return;render()};

/* ---------- What's new: grouped by list, no chores (hidden for now) ---------- */
news=function(){
 const N=[],me=ME&&ME.id,by=id=>ME&&id?nm(id)+': ':'',fresh=x=>x.ts>SEEN&&x.by!==me;
 S.events.forEach(e=>fresh(e)&&N.push({ts:e.ts,d:e.date,id:e.id+':'+e.ts,i:'\ud83d\udcc5',t:`${by(e.by)}${e.title} \u00b7 ${new Date(e.date+'T12:00').toLocaleDateString(undefined,{month:'short',day:'numeric'})}`}));
 S.lists.forEach(l=>{
  const g={};
  l.items.forEach(x=>{if(!x.done&&fresh(x))(g[x.by||'']=g[x.by||'']||[]).push(x)});
  Object.keys(g).forEach(k=>{
   const a=g[k],ts=Math.max(...a.map(x=>x.ts)),who=k?nm(k)+': ':'';
   const t=a.length===1?`${a[0].text} on ${l.name}`:`added ${a.length} items to ${l.name} (${a.slice(0,3).map(x=>x.text).join(', ')}${a.length>3?' +'+(a.length-3):''})`;
   N.push({ts,i:'\ud83d\uded2',t:who+t})})});
 S.recipes.forEach(r=>fresh(r)&&r.src!=='Sample'&&N.push({ts:r.ts,i:'\ud83c\udf73',t:`${by(r.by)}${r.title}`}));
 return N.sort((a,b)=>b.ts-a.ts)};

/* The popup is only for events coming up in the next 2 days, and only once per event or edit. Everything else waits in the What's new card. */
showNews=function(){
 if(!ME)return;
 let seen=[];try{seen=JSON.parse(localStorage.getItem('hubPop')||'[]')}catch(e){}
 const t=ymd(new Date()),lim=ymd(addD(new Date(),2)),N=news().filter(n=>n.d&&n.d>=t&&n.d<=lim&&!seen.includes(n.id));
 if(!N.length)return;
 try{localStorage.setItem('hubPop',JSON.stringify(seen.concat(N.map(n=>n.id)).slice(-200)))}catch(e){}
 sheet(`<h2>Heads up</h2>${N.slice(0,6).map(n=>`<div class="ev">${n.i} ${esc(n.t)} <small>${ago(n.ts)}</small></div>`).join('')}<div class="row"><button class="btn p" data-act="close">Got it</button></div>`)};

/* Small dot on the Home tab when there is something new */
const dst=document.createElement('style');
dst.textContent='.t.dot span{position:relative}.t.dot span::after{content:"";position:absolute;top:0;left:calc(50% + 10px);width:10px;height:10px;border-radius:50%;background:var(--hi);border:2px solid var(--card)}';
document.head.appendChild(dst);

/* ---------- Undo bar ---------- */
function undo(msg,fn){
 const old=$('#utoast');if(old)old.remove();clearTimeout(ut);
 const d=document.createElement('div');d.id='utoast';d.setAttribute('role','status');
 d.innerHTML='<span></span><button type="button">Undo</button>';d.firstChild.textContent=msg;
 d.lastChild.onclick=()=>{clearTimeout(ut);d.remove();run(fn)};
 document.body.appendChild(d);ut=setTimeout(()=>d.remove(),6000)}

/* ---------- Instant (optimistic) updates ---------- */
const O=sbApi;
function wrap(n,f){const o=O[n]&&O[n].bind(O);if(!o)return;O[n]=function(...a){let b;try{b=f(...a)}catch(e){}return o(...(b||a))}}
wrap('toggleItem',(l,i)=>{const p=i.done;i.done=!p;soft();return[l,{id:i.id,text:i.text,done:p}]});
wrap('moveChore',(c,col)=>{const o=Object.assign({},c);c.col=col;c.ts=Date.now();soft();return[o,col]});
wrap('addItem',(l,t)=>{l.items.push({id:'t'+uid(),text:t,done:false,ts:Date.now(),by:ME&&ME.id});soft()});
wrap('delItem',(l,i)=>{l.items=l.items.filter(x=>x.id!==i.id);soft();undo('Removed \u201c'+i.text+'\u201d',()=>api.addItem(l,i.text))});
wrap('delChore',c=>{S.chores=S.chores.filter(x=>x.id!==c.id);soft();undo('Chore deleted',()=>api.addChore({title:c.title,who:c.who,due:c.due,repeat:c.repeat}))});
wrap('addChore',c=>{S.chores.push({id:'t'+uid(),title:c.title,who:c.who||'',col:0,due:c.due||'',repeat:c.repeat||'',ts:Date.now(),by:ME&&ME.id});soft()});
wrap('addEvent',e=>{S.events.push({id:'t'+uid(),title:e.title,date:e.date,time:e.time||'',ts:Date.now(),by:ME&&ME.id});soft()});
wrap('delEvent',e=>{if(e.src==='google')return;S.events=S.events.filter(x=>x.id!==e.id);soft();undo('Event deleted',()=>api.addEvent({title:e.title,date:e.date,time:e.time}))});
wrap('readNote',n=>{n.read=true;soft()});

/* Deleting a chore or a non-Google event no longer asks first; the Undo bar covers mistakes. */
const _sc=sheetConfirm;
sheetConfirm=function(q,a,id,lab){
 if(a==='delChore'){const c=S.chores.find(x=>x.id===id);if(c){closeSheet();run(()=>api.delChore(c));return}}
 if(a==='delEv'){const e=S.events.find(x=>x.id===id);if(e&&e.src!=='google'){closeSheet();run(()=>api.delEvent(e));return}}
 return _sc(q,a,id,lab)};

/* ---------- Note reactions ---------- */
sbApi.reactNote=async function(n,e){
 n.reaction=e;n.read=true;soft();
 chk(await sb.from('notes').update({reaction:e,read_at:new Date().toISOString()}).eq('id',n.id))};
mock.reactNote=async function(n,e){n.reaction=e;n.read=true;if(this.save)this.save()};
const _ld=sbApi.load.bind(sbApi);
sbApi.load=async function(){
 await _ld();
 try{const r=await sb.from('notes').select('id,reaction');
  if(!r.error&&r.data){const m=new Map(r.data.map(x=>[x.id,x.reaction]));(S.notes||[]).forEach(n=>{n.reaction=m.get(n.id)||''})}}catch(e){}};
for(const o of [sbApi,mock]){const f=o.load&&o.load.bind(o);if(f)o.load=async function(){try{return await f()}finally{loaded=true}}}

cardNotes=function(){
 if(!ME)return '';
 const others=PROF.filter(p=>p.id!==ME.id),o=others[0],notes=S.notes||[],mine=notes.filter(n=>n.to===ME.id&&!n.read),sent=notes.filter(n=>n.from===ME.id).slice(0,3);
 const pickTo=others.length>1?`<select id="nt" aria-label="Send to">${others.map(p=>`<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select>`:'';
 const R=['\u2764\ufe0f','\ud83d\udc4d','\ud83d\ude02'];
 return `<div class="hc wide"><h3>Notes</h3>${mine.map(n=>`<div class="ev">\ud83d\udcac <b>${esc(nm(n.from))}</b>: ${esc(n.body)} <small>${ago(n.ts)}</small><div class="row rx">${R.map(e=>`<button class="btn rxb" type="button" data-act="react" data-id="${n.id}" data-e="${e}" aria-label="React ${e}">${e}</button>`).join('')}<button class="btn" data-act="noteok" data-id="${n.id}">Got it</button></div></div>`).join('')}${o?`<div class="add">${pickTo}<input id="nn" data-to="${o.id}" placeholder="${others.length>1?'Send a note':'Send '+esc(o.name)+' a note'}" enterkeyhint="send"><button class="btn p" data-act="sendNote">Send</button></div>`:'<small>Your partner has not signed in yet.</small>'}${sent.map(n=>`<small style="color:var(--mut)">You to ${esc(nm(n.to))}: ${esc(n.body)} \u00b7 ${n.reaction?esc(n.reaction)+' from '+esc(nm(n.to)):n.read?'seen':'not seen yet'} \u00b7 ${ago(n.ts)}</small>`).join('')}</div>`};

/* ---------- Today summary ---------- */
function cardSum(){
 const now=new Date(),t=ymd(now),hm=pad(now.getHours())+':'+pad(now.getMinutes());
 const ev=S.events.filter(e=>e.date===t).sort(byTime),nx=ev.find(e=>!e.time||e.time>=hm);
 const T=[];
 T.push(['cal','\ud83d\udcc5',nx?(nx.time?fmtT(nx.time)+' \u00b7 ':'')+esc(nx.title):(ev.length?'Done for today':'Free day'),ev.length?ev.length+(ev.length===1?' event today':' events today'):'No events today']);
 if(typeof W!=='undefined'&&W&&W.current)T.push(['weather',WX(W.current.code)[0],deg(W.current.temp),'H '+deg(W.daily[0].hi)+' \u00b7 L '+deg(W.daily[0].lo)]);
 else T.push(['weather','\ud83c\udf24\ufe0f','Weather','Tap to set up']);
 const L=S.lists.find(x=>/grocer/i.test(x.name))||S.lists[0];
 if(L){const n=L.items.filter(i=>!i.done).length;T.push(['lists','\ud83d\uded2',n?n+' to buy':'Nothing to buy',esc(L.name)])}
 return `<div class="hc wide sumcard"><h3>Today</h3><div class="sumg">${T.map(x=>`<button class="sumt" type="button" data-act="tab" data-t="${x[0]}"><span class="ti" aria-hidden="true">${x[1]}</span><b>${x[2]}</b><small>${x[3]}</small></button>`).join('')}</div></div>`}

/* ---------- Editable home cards (saved per person on this device) ---------- */
const KEYS=['sum','wx','week','news','notes'];
const NAMES={sum:'Today',wx:'Weather',week:'This week',news:'What\u2019s new',notes:'Notes'};
const FN={sum:()=>cardSum(),wx:()=>cardWx(),week:()=>cardToday(),news:()=>cardNew(),notes:()=>cardNotes()};
const ckey=()=>'hubCards_'+(ME?ME.id:'x');
function cfg(){let c={};try{c=JSON.parse(localStorage.getItem(ckey()))||{}}catch(e){}const ord=(c.order||[]).filter(k=>KEYS.includes(k));KEYS.forEach(k=>{if(!ord.includes(k))ord.push(k)});return{order:ord,hide:c.hide||{}}}
const saveCfg=c=>{try{localStorage.setItem(ckey(),JSON.stringify(c))}catch(e){}};
viewHome=function(){
 const c=cfg(),ed=!!UI.hedit,n=c.order.length;
 const hd=`<div class="hd"><div style="flex:1;min-width:0"><h1>${new Date().toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'})}</h1>${ME?`<div class="sub">${greet()}, ${esc(ME.name)}</div>`:''}</div>${ME?`<button class="btn sq${ed?' p':''}" type="button" data-act="homeEdit" aria-label="${ed?'Done editing':'Edit home screen'}">${ed?'\u2713':'\u270e'}</button>`:''}</div>`;
 const cards=c.order.map((k,i)=>{
  const hid=!!c.hide[k];if(hid&&!ed)return '';
  let h=FN[k]();if(!h)return '';
  if(!ed)return h;
  const bar=`<div class="ebar"><b>${NAMES[k]}</b><span><button class="btn sq" type="button" data-act="cardUp" data-id="${k}" aria-label="Move ${NAMES[k]} up"${i?'':' disabled'}>\u2191</button><button class="btn sq" type="button" data-act="cardDn" data-id="${k}" aria-label="Move ${NAMES[k]} down"${i===n-1?' disabled':''}>\u2193</button><button class="btn" type="button" data-act="cardHide" data-id="${k}">${hid?'Show':'Hide'}</button></span></div>`;
  h=h.replace(/^(<div[^>]*>)/,(m,g)=>g+bar);
  return hid?h.replace(/^<div/,'<div data-off="1"'):h}).join('');
 return hd+`<div class="home${ed?' editing':''}">${cards}</div>`};

/* ---------- Clicks ---------- */
document.addEventListener('click',e=>{
 const b=e.target.closest&&e.target.closest('[data-act]');if(!b)return;
 const a=b.dataset.act,id=b.dataset.id;
 if(a==='homeEdit'){UI.hedit=!UI.hedit;render()}
 else if(a==='cardUp'||a==='cardDn'){const c=cfg(),i=c.order.indexOf(id),j=i+(a==='cardUp'?-1:1);if(i>=0&&j>=0&&j<c.order.length){[c.order[i],c.order[j]]=[c.order[j],c.order[i]];saveCfg(c);render()}}
 else if(a==='cardHide'){const c=cfg();c.hide[id]=!c.hide[id];saveCfg(c);render()}
 else if(a==='react'){const n=(S.notes||[]).find(x=>x.id===id);if(n)run(()=>api.reactNote(n,b.dataset.e))}});
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('[data-act=signout]')){try{localStorage.removeItem('hubSnap')}catch(x){}}},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#ov .ov'))closeSheet()});

/* ---------- Loading placeholders, motion, empty states, accessibility ---------- */
const skel=()=>'<div class="hd"><div style="flex:1"><div class="sk" style="height:30px;width:60%"></div></div></div><div class="home" aria-busy="true">'+[1,2,3,4].map(()=>'<div class="hc"><div class="sk" style="height:16px;width:40%"></div><div class="sk" style="height:46px"></div><div class="sk" style="height:46px"></div></div>').join('')+'</div>';
const EI={cal:'\ud83d\udcc5',chores:'\ud83e\uddf9',lists:'\ud83d\uded2',weather:'\ud83c\udf24\ufe0f',home:'\u2728'};
function decorate(){
 document.querySelectorAll('.sh:not([data-a])').forEach(s=>{s.dataset.a='1';s.setAttribute('role','dialog');s.setAttribute('aria-modal','true');const h=s.querySelector('h2');if(h){h.id='dlgt';s.setAttribute('aria-labelledby','dlgt')}});
 document.querySelectorAll('.t span').forEach(s=>s.setAttribute('aria-hidden','true'));
 document.querySelectorAll('.t').forEach(b=>b.classList.contains('on')?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
 document.querySelectorAll('button.it').forEach(b=>{b.setAttribute('role','checkbox');b.setAttribute('aria-checked',String(b.classList.contains('done')))});
 document.querySelectorAll('#main .empty:not([style])').forEach(x=>x.style.setProperty('--ei',"'"+(EI[UI.tab]||EI.home)+"'"));
 const hb=document.querySelector('.t[data-t=home]');
 if(hb){let n=false;try{n=!!ME&&UI.tab!=='home'&&(news().length>0||(S.notes||[]).some(x=>x.to===ME.id&&!x.read))}catch(e){}hb.classList.toggle('dot',n)}}
const _r=render;
render=function(){
 if(UI.tab==='chores')UI.tab='home';
 if(UI.tab!=='home')UI.hedit=false;
 _r();
 const m=$('#main');
 if(!loaded&&!preloaded)m.innerHTML=skel();
 if(UI.tab!==lastTab){lastTab=UI.tab;m.classList.remove('enter');void m.offsetWidth;m.classList.add('enter');setTimeout(()=>m.classList.remove('enter'),450)}
 decorate()};
new MutationObserver(decorate).observe($('#ov'),{childList:true});
const _t=toast;
toast=function(t,ms){_t(t,ms);const d=$('#toast');if(d){d.setAttribute('role','status');d.setAttribute('aria-live','polite')}};

/* ---------- Fast start: show the last saved data right away, then refresh ---------- */
const hideSplash=()=>{const s=$('#splash');if(!s)return;s.style.opacity='0';setTimeout(()=>s.remove(),350)};
const _sy=sync;
sync=async function(){try{await _sy()}finally{hideSplash()}};
const _st=startSb;
startSb=async function(){
 try{await _st()}finally{
  if(!SESSION&&!$('#lg').hidden){if(preloaded){preloaded=false;S={events:[],chores:[],lists:[],recipes:[],notes:[]};ME=null;PROF=[];try{localStorage.removeItem('hubSnap')}catch(e){}}loaded=true;render()}
  hideSplash()}};
(function preload(){
 try{
  const has=Object.keys(localStorage).some(k=>/^sb-.*-auth-token$/.test(k));
  const snap=JSON.parse(localStorage.getItem('hubSnap')||'null');
  if(!has||!snap||!snap.S||!snap.PROF)return;
  const me=snap.PROF.find(p=>p.id===snap.uid);if(!me)return;
  S=snap.S;PROF=snap.PROF;ME=me;UI.online=true;preloaded=true;
  render();hideSplash()}catch(e){}})();
setTimeout(hideSplash,3500);
})();
