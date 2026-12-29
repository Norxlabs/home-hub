/* ===== Lists: rename items from the Edit list sheet ===== */
(function(){
const cur=()=>S.lists.find(x=>x.id===UI.list);

sheetManage=function(l){
 sheet(`<h2>Edit list</h2><div class="row"><input id="f1" value="${esc(l.name)}" aria-label="List name" style="flex:1;min-width:160px"><button class="btn p" data-act="renameList">Rename</button></div>
 ${l.items.map(i=>`<div class="ev row" style="align-items:center;flex-wrap:nowrap"><input class="ie" data-id="${i.id}" value="${esc(i.text)}" aria-label="Item" enterkeyhint="done" style="flex:1;min-width:0;min-height:48px"><button class="btn sq" data-act="delItem" data-id="${i.id}" aria-label="Remove">\u2715</button></div>`).join('')||'<div class="empty">No items.</div>'}
 <div class="row"><button class="btn" data-act="clearDone">Clear checked</button><button class="btn" data-act="delListAsk">Delete list</button><button class="btn p" data-act="saveItems">Done</button></div>`)};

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
})();
