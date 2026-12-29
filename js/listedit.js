/* ===== Lists: rename items from the Edit list sheet, and a checkmark to finish editing a row ===== */
(function(){
const cur=()=>S.lists.find(x=>x.id===UI.list);
const st=document.createElement('style');
st.textContent='.mlist{display:flex;flex-direction:column;gap:8px;overflow-y:auto;-webkit-overflow-scrolling:touch;max-height:46dvh;min-height:0;padding:2px 0}.mhead{display:flex;align-items:center;gap:10px}.mhead h2{flex:1;min-width:0}'+
'.edone{flex:none;width:40px;height:40px;margin-right:6px;border-radius:50%;background:var(--acc);color:#fff;font-size:20px;font-weight:700;display:grid;place-items:center}';
document.head.appendChild(st);

sheetManage=function(l){
 sheet(`<div class="mhead"><h2>Edit list</h2><button class="btn p" data-act="saveItems">Done</button></div><div class="row"><input id="f1" value="${esc(l.name)}" aria-label="List name" style="flex:1;min-width:160px"><button class="btn" data-act="renameList">Rename</button></div>
 <div class="mlist">${l.items.map(i=>`<div class="ev row" style="align-items:center;flex-wrap:nowrap"><input class="ie" data-id="${i.id}" value="${esc(i.text)}" aria-label="Item" enterkeyhint="done" style="flex:1;min-width:0;min-height:48px"><button class="btn sq" data-act="delItem" data-id="${i.id}" aria-label="Remove">\u2715</button></div>`).join('')||'<div class="empty">No items.</div>'}</div>
 <div class="row"><button class="btn" data-act="clearDone">Clear checked</button><button class="btn" data-act="delListAsk">Delete list</button></div>`)};

sbApi.updateItem=async function(l,i,t){chk(await sb.from('list_items').update({text:t}).eq('id',i.id))};
mock.updateItem=async function(l,i,t){i.text=t;if(this.save)this.save()};

/* Each edit saves as soon as you leave the field. */
document.addEventListener('change',e=>{
 const inp=e.target;if(!inp.classList||!inp.classList.contains('ie'))return;
 const l=cur(),i=l&&l.items.find(x=>x.id===inp.dataset.id),t=inp.value.trim();
 if(!i)return;
 if(!t){inp.value=i.text;return}
 if(t!==i.text){i.text=t;Promise.resolve(api.updateItem(l,i,t)).catch(()=>toast('Could not save that change'))}});

/* Return on the keyboard finishes the edit. */
document.addEventListener('keydown',e=>{
 if(e.key==='Enter'&&e.target.classList&&e.target.classList.contains('ie')){e.preventDefault();e.target.blur()}});

/* Done saves anything left over and closes. */
document.addEventListener('click',e=>{
 const b=e.target.closest&&e.target.closest('[data-act=saveItems]');if(!b)return;
 const l=cur(),ch=[];
 document.querySelectorAll('#ov .ie').forEach(inp=>{
  const i=l&&l.items.find(x=>x.id===inp.dataset.id),t=inp.value.trim();
  if(i&&t&&t!==i.text)ch.push([i,t])});
 closeSheet();
 if(ch.length)run(async()=>{for(const [i,t] of ch){i.text=t;await api.updateItem(l,i,t)}});
 else render()});

/* A checkmark on the right of a row being edited saves it. */
new MutationObserver(()=>{
 document.querySelectorAll('.it.editing:not([data-x])').forEach(row=>{
  row.dataset.x='1';
  const inp=row.querySelector('input');if(!inp)return;
  const b=document.createElement('button');b.type='button';b.className='edone';b.setAttribute('aria-label','Save');b.textContent='\u2713';
  b.addEventListener('mousedown',e=>e.preventDefault());
  b.addEventListener('click',()=>inp.blur());
  row.appendChild(b)})}).observe(document.body,{childList:true,subtree:true});
})();
