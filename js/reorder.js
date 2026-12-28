/* ===== Lists: drag the handle on an item to reorder it ===== */
(function(){
const st=document.createElement('style');
st.textContent='.gr{margin-left:auto;width:44px;height:44px;flex:none;display:grid;place-items:center;color:var(--mut);font-size:26px;font-style:normal;touch-action:none;cursor:grab;-webkit-user-select:none;user-select:none}.it.drag{position:relative;z-index:5;transition:none;box-shadow:0 10px 28px #0005}body.dragging{-webkit-user-select:none;user-select:none}';
document.head.appendChild(st);
let D=null;
const items=box=>[...box.children].filter(x=>x.classList&&x.classList.contains('it'));
function scroller(el){let p=el.parentElement;while(p&&p!==document.body){const o=getComputedStyle(p).overflowY;if((o==='auto'||o==='scroll')&&p.scrollHeight>p.clientHeight+1)return p;p=p.parentElement}return null}
function place(y){
 const el=D.el,box=D.box;
 el.style.transform='none';
 let lt=el.getBoundingClientRect().top;const dt=y-D.off,center=dt+el.offsetHeight/2,done=el.classList.contains('done');
 const sibs=items(box).filter(x=>x!==el&&x.classList.contains('done')===done);
 let next=null;
 for(const s of sibs){const r=s.getBoundingClientRect();if(r.top+r.height/2>center){next=s;break}}
 const want=next||(sibs.length?sibs[sibs.length-1].nextSibling:el.nextSibling);
 if(want!==el.nextSibling&&want!==el){box.insertBefore(el,want);lt=el.getBoundingClientRect().top}
 el.style.transform='translateY('+(dt-lt)+'px)'}

document.addEventListener('pointerdown',e=>{
 const g=e.target.closest&&e.target.closest('.gr');if(!g||D)return;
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
/* Letting go over the handle should not tick the item. */
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('.gr')){e.stopImmediatePropagation();e.preventDefault()}},true);

/* Saving the new order */
sbApi.moveItem=async function(l,i,pos){chk(await sb.from('list_items').update({pos}).eq('id',i.id))};
mock.moveItem=async function(l,i,pos){i.pos=pos;l.items.sort((a,b)=>a.pos-b.pos);if(this.save)this.save()};
const _ld=sbApi.load.bind(sbApi);
sbApi.load=async function(){
 await _ld();
 try{const r=await sb.from('list_items').select('id,pos');
  if(!r.error&&r.data){const m=new Map(r.data.map(x=>[x.id,x.pos]));
   S.lists.forEach(l=>{l.items.forEach(i=>{const p=m.get(i.id);i.pos=typeof p==='number'?p:i.ts/1000});l.items.sort((a,b)=>a.pos-b.pos)})}}catch(e){}};

/* Add a handle to every item after each draw (and never redraw in the middle of a drag). */
const _r=render;
render=function(){
 if(D)return;
 _r();
 document.querySelectorAll('#main .items>button.it:not([data-g])').forEach(b=>{
  b.dataset.g='1';
  const g=document.createElement('i');g.className='gr';g.setAttribute('role','img');g.setAttribute('aria-label','Drag to reorder');g.textContent='\u2261';
  b.appendChild(g)})};
})();
