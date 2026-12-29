/* ===== Lists: drag to reorder, swipe to delete, tap text to edit, collapsed checked items, quick add, modern look, smooth check-off, scroll position kept ===== */
(function(){
const st=document.createElement('style');
st.textContent='.gr{margin-left:auto;width:40px;height:44px;flex:none;display:grid;place-items:center;color:var(--mut);font-size:20px;font-style:normal;opacity:.55;touch-action:none;cursor:grab;-webkit-user-select:none;user-select:none}.it.drag{position:relative;z-index:5;transition:none;background:var(--card);border-radius:12px;box-shadow:0 10px 28px #0005}body.dragging{-webkit-user-select:none;user-select:none}'+
'.tabs{gap:8px;padding:2px 0 4px;flex:none}.tabs .btn{min-height:38px;padding:0 16px;font-size:15px;border-radius:99px}'+
'.items{flex:0 1 auto;min-height:0;gap:0;background:var(--card);border:1px solid var(--line);border-radius:16px;overflow:auto;overflow-x:hidden}'+
'.items .it{min-height:52px;background:none;border:0;border-bottom:1px solid var(--line);border-radius:0;padding:0 4px 0 16px;gap:14px;font-size:17px}'+
'.items>.it{position:relative;touch-action:pan-y}'+
'.items>.it:last-child{border-bottom:0}'+
'.items .it span{flex:1;min-width:0;text-align:left;cursor:text}'+
'.swd{position:absolute;left:100%;top:0;bottom:0;width:0;background:#e5484d;color:#fff;font-size:15px;font-weight:600;font-style:normal;display:flex;align-items:center;justify-content:center;overflow:hidden;white-space:nowrap;-webkit-user-select:none;user-select:none}'+
'.doneh{display:flex;align-items:center;justify-content:space-between;border-top:1px solid var(--line);border-bottom:1px solid var(--line);background:color-mix(in srgb,var(--bg) 60%,var(--card))}.items>.doneh:first-child{border-top:0}.items>.doneh:last-child{border-bottom:0}.doneh button{min-height:44px;padding:0 16px;color:var(--mut);font-size:15px;font-weight:600}.doneh button:first-child{flex:1;text-align:left}'+
'.alld{padding:22px 16px;color:var(--mut);text-align:center}'+
'.it .ck{position:relative;width:24px;height:24px;border-width:2px;font-size:14px;font-weight:700;transition:background .18s,transform .18s;cursor:pointer}'+
'.it .ck::after{content:"";position:absolute;inset:-11px}'+
'.it.tick .ck{background:var(--acc);transform:scale(1.12)}'+
'.it.done .ck{background:var(--acc)}'+
'.it.tick span,.it.done span{color:var(--mut);text-decoration:line-through}'+
'.it span{transition:color .18s}'+
'.it.editing{display:flex;align-items:center}.it.editing .ei{flex:1;min-width:0;min-height:44px;margin:4px 8px 4px 0;font-size:17px;padding:0 12px}'+
'.items .empty{padding:28px 16px}'+
'.add input,.add .btn{min-height:50px}'+
'.shop .items .it{min-height:64px;font-size:20px}.shop .ck{width:30px;height:30px;font-size:17px}';
document.head.appendChild(st);

let D=null,EDIT=null;
const items=box=>[...box.children].filter(x=>x.classList&&x.classList.contains('it'));
function scroller(el){let p=el.parentElement;while(p&&p!==document.body){const o=getComputedStyle(p).overflowY;if((o==='auto'||o==='scroll')&&p.scrollHeight>p.clientHeight+1)return p;p=p.parentElement}return null}
function place(y){
 const el=D.el,box=D.box;
 el.style.transform='none';
 let lt=el.getBoundingClientRect().top;const dt=y-D.off,center=dt+el.offsetHeight/2,done=el.classList.contains('done');
 const sibs=items(box).filter(x=>x!==el&&!x.hidden&&x.classList.contains('done')===done);
 let next=null;
 for(const s of sibs){const r=s.getBoundingClientRect();if(r.top+r.height/2>center){next=s;break}}
 const want=next||(sibs.length?sibs[sibs.length-1].nextSibling:el.nextSibling);
 if(want!==el.nextSibling&&want!==el){box.insertBefore(el,want);lt=el.getBoundingClientRect().top}
 el.style.transform='translateY('+(dt-lt)+'px)'}

document.addEventListener('pointerdown',e=>{
 const g=e.target.closest&&e.target.closest('.gr');if(!g||D||EDIT)return;
 const el=g.closest('.it');if(!el)return;
 e.preventDefault();
 try{g.setPointerCapture(e.pointerId)}catch(x){}
 D={el,box:el.parentElement,g,pid:e.pointerId,off:e.clientY-el.getBoundingClientRect().top,y:e.clientY,sc:scroller(el)};
 D.t=setInterval(()=>{
  if(!D)return;
  if(D.sc){if(D.y<90)D.sc.scrollTop-=12;else if(D.y>innerHeight-110)D.sc.scrollTop+=12}
  place(D.y)},30);
 el.classList.add('drag');document.body.classList.add('dragging')},true);
document.addEventListener('pointermove',e=>{if(D&&e.pointerId===D.pid){e.preventDefault();D.y=e.clientY;place(e.clientY)}},{passive:false});

function end(e){
 if(!D||e.pointerId!==D.pid)return;
 const el=D.el,box=D.box,g=D.g;clearInterval(D.t);D=null;
 try{g.releasePointerCapture(e.pointerId)}catch(x){}
 el.style.transform='';el.classList.remove('drag');document.body.classList.remove('dragging');
 if(e.type==='pointercancel'){render();return}
 const l=S.lists.find(x=>x.id===UI.list);if(!l)return;
 const arr=items(box).map(x=>l.items.find(i=>i.id===x.dataset.id)).filter(Boolean);
 if(arr.some(x=>typeof x.pos!=='number'))arr.forEach((x,i)=>{x.pos=i});
 const it=arr.find(x=>x.id===el.dataset.id);if(!it)return;
 const grp=arr.filter(x=>!!x.done===!!it.done),k=grp.indexOf(it),p=grp[k-1],n=grp[k+1];
 let pos;
 if(p&&n)pos=(p.pos+n.pos)/2;else if(p)pos=p.pos+1;else if(n)pos=n.pos-1;else return;
 if(pos===it.pos)return;
 it.pos=pos;l.items.sort((a,b)=>a.pos-b.pos);
 run(()=>api.moveItem(l,it,pos))}
document.addEventListener('pointerup',end);
document.addEventListener('pointercancel',end);
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('.gr')){e.stopImmediatePropagation();e.preventDefault()}},true);

/* ---------- Swipe left to delete (swipe far to delete at once, or stop halfway and tap Delete) ---------- */
let SW=null,open=null,swiped=0;
const OPENW=88,EASE='cubic-bezier(.2,.8,.2,1)';
function setX(el,dx,anim){
 el.style.transition=anim?'transform .22s '+EASE:'none';
 el.style.transform=dx?'translateX('+dx+'px)':'';
 const r=el.querySelector('.swd');
 if(r){r.style.transition=anim?'width .22s '+EASE:'none';r.style.width=Math.max(0,-dx)+'px'}}
function closeRow(el){if(!el)return;setX(el,0,true);if(open===el)open=null}
function delRow(el){
 const l=S.lists.find(x=>x.id===UI.list),it=l&&l.items.find(i=>i.id===el.dataset.id);
 if(!it){closeRow(el);return}
 open=null;
 el.style.transition='transform .2s ease,opacity .2s';el.style.transform='translateX(-110%)';el.style.opacity='0';
 setTimeout(()=>run(()=>api.delItem(l,it)),190)}
document.addEventListener('pointerdown',e=>{
 if(D)return;
 const t=e.target,el=t.closest&&t.closest('.items>.it');
 if(open&&open!==el&&!(t.closest&&t.closest('.swd')))closeRow(open);
 if(!el||el.classList.contains('editing')||t.closest('.gr')||t.closest('.swd'))return;
 if(e.pointerType==='mouse'&&e.button!==0)return;
 SW={el,id:e.pointerId,x:e.clientX,y:e.clientY,base:open===el?-OPENW:0,on:false,dx:0}},true);
document.addEventListener('pointermove',e=>{
 if(!SW||e.pointerId!==SW.id)return;
 const dx=e.clientX-SW.x,dy=e.clientY-SW.y;
 if(!SW.on){
  if(Math.abs(dy)>10&&Math.abs(dy)>Math.abs(dx)){SW=null;return}
  if(Math.abs(dx)<8||Math.abs(dx)<Math.abs(dy)*1.2)return;
  SW.on=true;try{SW.el.setPointerCapture(e.pointerId)}catch(x){}}
 e.preventDefault();
 const w=SW.el.offsetWidth,x=Math.min(0,Math.max(-w,SW.base+dx));
 SW.dx=x;setX(SW.el,x,false)},{passive:false});
function swEnd(e){
 if(!SW||e.pointerId!==SW.id)return;
 const s=SW;SW=null;if(!s.on)return;
 swiped=Date.now();
 try{s.el.releasePointerCapture(e.pointerId)}catch(x){}
 const w=s.el.offsetWidth,x=s.dx;
 if(e.type==='pointercancel'){closeRow(s.el);return}
 if(x<-w*0.55)delRow(s.el);
 else if(x<-44){setX(s.el,-OPENW,true);open=s.el}
 else closeRow(s.el)}
document.addEventListener('pointerup',swEnd);
document.addEventListener('pointercancel',swEnd);
document.addEventListener('click',e=>{
 const t=e.target,r=t.closest&&t.closest('.swd');
 if(r){e.stopImmediatePropagation();e.preventDefault();delRow(r.parentElement);return}
 const el=t.closest&&t.closest('.items>.it');
 if(el&&Date.now()-swiped<350){e.stopImmediatePropagation();e.preventDefault();return}
 if(open&&el===open){e.stopImmediatePropagation();e.preventDefault();closeRow(open)}},true);

/* ---------- Tap the circle to check an item; tap the text to edit its name ---------- */
function editRow(b){
 if(EDIT)return;
 const l=S.lists.find(x=>x.id===UI.list),it=l&&l.items.find(i=>i.id===b.dataset.id);if(!it)return;
 EDIT={id:it.id};
 const row=document.createElement('div');row.className='it editing'+(it.done?' done':'');row.dataset.id=it.id;
 row.innerHTML='<div class="ck">'+(it.done?'\u2713':'')+'</div><input class="ei" aria-label="Item name" enterkeyhint="done">';
 const inp=row.querySelector('input');inp.value=it.text;
 b.replaceWith(row);
 inp.focus();try{inp.setSelectionRange(inp.value.length,inp.value.length)}catch(x){}
 let fin=false;
 const done=save=>{
  if(fin)return;fin=true;EDIT=null;
  const v=inp.value.trim();
  if(save&&v&&v!==it.text){it.text=v;run(()=>api.updateItem(l,it,v))}else render()};
 inp.addEventListener('blur',()=>done(true));
 inp.addEventListener('keydown',e=>{
  if(e.key==='Enter'){e.preventDefault();inp.blur()}
  else if(e.key==='Escape'){inp.value=it.text;inp.blur()}})}
document.addEventListener('click',e=>{
 const b=e.target.closest&&e.target.closest('[data-act=tog]');if(!b)return;
 if(b.dataset.go){delete b.dataset.go;return}
 e.stopImmediatePropagation();e.preventDefault();
 if(!e.target.closest('.ck')){editRow(b);return}
 if(b.dataset.pend)return;
 b.dataset.pend='1';
 const on=!b.classList.contains('done');
 b.classList.toggle('tick',on);b.classList.toggle('done',on);
 b.setAttribute('aria-checked',String(on));
 setTimeout(()=>{delete b.dataset.pend;b.dataset.go='1';b.click()},220)},true);

/* Checked items stay tucked away until you open the Checked row. */
document.addEventListener('click',e=>{
 const b=e.target.closest&&e.target.closest('[data-act=doneTog]');if(!b)return;
 UI.doneOpen=UI.doneOpen||{};UI.doneOpen[UI.list]=!UI.doneOpen[UI.list];render()});
function doneGroup(m){
 const box=m.querySelector('.items');if(!box||UI.tab!=='lists')return;
 const dn=[...box.querySelectorAll(':scope>.it.done')];if(!dn.length)return;
 const isOpen=!!(UI.doneOpen&&UI.doneOpen[UI.list]);
 if(!box.querySelector(':scope>.it:not(.done)')){const a=document.createElement('div');a.className='alld';a.textContent='All done';box.insertBefore(a,dn[0])}
 const h=document.createElement('div');h.className='doneh';
 h.innerHTML='<button type="button" data-act="doneTog" aria-expanded="'+isOpen+'">'+(isOpen?'\u25be':'\u25b8')+' Checked ('+dn.length+')</button>'+(isOpen?'<button type="button" data-act="clearDone">Clear</button>':'');
 box.insertBefore(h,dn[0]);
 if(!isOpen)dn.forEach(x=>{x.hidden=true})}

/* ---------- Quick add: Return / Done on the keyboard adds the item and keeps the keyboard open ---------- */
const uuid=()=>crypto.randomUUID?crypto.randomUUID():'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,c=>{const r=Math.random()*16|0;return(c==='x'?r:(r&3|8)).toString(16)});
function decorateRow(b){
 b.dataset.g='1';
 const g=document.createElement('i');g.className='gr';g.setAttribute('role','img');g.setAttribute('aria-label','Drag to reorder');g.textContent='\u2261';
 const d=document.createElement('b');d.className='swd';d.setAttribute('aria-hidden','true');d.textContent='Delete';
 b.appendChild(g);b.appendChild(d)}
function addRow(l,id,t){
 const box=$('#main .items');if(!box||UI.list!==l.id)return;
 box.querySelectorAll(':scope>.empty,:scope>.alld').forEach(x=>x.remove());
 const b=document.createElement('button');b.className='it';b.dataset.act='tog';b.dataset.id=id;
 b.innerHTML='<div class="ck"></div><span></span>';b.querySelector('span').textContent=t;
 decorateRow(b);
 box.insertBefore(b,box.querySelector(':scope>.doneh')||null);
 try{b.scrollIntoView({block:'nearest'})}catch(x){}}
sbApi.addItem=async function(l,t){
 const id=uuid(),pos=Date.now()/1000;
 l.items.push({id,text:t,done:false,ts:Date.now(),by:ME&&ME.id,pos});
 addRow(l,id,t);
 chk(await sb.from('list_items').insert({id,list_id:l.id,text:t,pos}))};
addItem=function(){
 const i=$('#ni'),t=i&&i.value.trim(),l=S.lists.find(x=>x.id===UI.list);
 if(!t||!l)return;
 i.value='';
 run(()=>api.addItem(l,t))};
function formify(m){
 const ad=m.querySelector('.add');
 if(!ad||ad.tagName==='FORM'||!ad.querySelector('#ni'))return;
 const f=document.createElement('form');f.className=ad.className;f.setAttribute('action','#');f.noValidate=true;
 f.addEventListener('submit',ev=>{ev.preventDefault();addItem()});
 while(ad.firstChild)f.appendChild(ad.firstChild);
 const bt=f.querySelector('button');if(bt)bt.type='button';
 ad.replaceWith(f)}

/* Saving the new order */
sbApi.moveItem=async function(l,i,pos){chk(await sb.from('list_items').update({pos}).eq('id',i.id))};
mock.moveItem=async function(l,i,pos){i.pos=pos;l.items.sort((a,b)=>a.pos-b.pos);if(this.save)this.save()};
const _ld=sbApi.load.bind(sbApi);
sbApi.load=async function(){
 await _ld();
 try{const r=await sb.from('list_items').select('id,pos');
  if(!r.error&&r.data){const m=new Map(r.data.map(x=>[x.id,x.pos]));
   S.lists.forEach(l=>{l.items.forEach(i=>{const p=m.get(i.id);i.pos=typeof p==='number'?p:i.ts/1000});l.items.sort((a,b)=>a.pos-b.pos)})}}catch(e){}};

/* Handles and Delete tabs, kept scroll position, and items sliding to their new place. */
let last='';
const key=()=>UI.tab+':'+(UI.list||'');
const _r=render;
render=function(){
 if(D||EDIT||(SW&&SW.on))return;
 const m=$('#main'),same=!!m&&key()===last,ms=same?m.scrollTop:0;
 const bx=same?m.querySelector('.items'):null,is=bx?bx.scrollTop:0;
 const old=new Map();
 if(same&&UI.tab==='lists')m.querySelectorAll('.items>.it').forEach(x=>old.set(x.dataset.id,x.getBoundingClientRect().top));
 open=null;
 _r();
 last=key();
 const m2=$('#main');if(!m2)return;
 m2.querySelectorAll('.items>button.it:not([data-g])').forEach(decorateRow);
 doneGroup(m2);
 formify(m2);
 if(same){m2.scrollTop=ms;const b2=m2.querySelector('.items');if(b2)b2.scrollTop=is}
 if(old.size)m2.querySelectorAll('.items>.it').forEach(x=>{
  const o=old.get(x.dataset.id);if(o==null||x.hidden)return;
  const dy=o-x.getBoundingClientRect().top;if(Math.abs(dy)<1)return;
  x.style.transition='none';x.style.transform='translateY('+dy+'px)';x.getBoundingClientRect();
  x.style.transition='transform .25s ease';x.style.transform='';
  setTimeout(()=>{x.style.transition=''},300)})};
})();
