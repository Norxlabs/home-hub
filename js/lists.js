/* ===== Lists (groceries and more) ===== */
function viewLists(){
 const add='<button class="btn p" data-act="addList">+ List</button>';
 if(!S.lists.length)return head('Lists',add)+'<div class="empty">No lists yet. Tap “+ List” to start one.</div>';
 const l=S.lists.find(x=>x.id===UI.list)||S.lists[0];UI.list=l.id;
 return head('Lists','<button class="btn" data-act="editList">Edit</button>'+add)+`<div class="tabs">${S.lists.map(x=>`<button class="btn${x===l?' p':''}" data-act="pick" data-id="${x.id}">${esc(x.name)}</button>`).join('')}</div>
 <div class="items">${l.items.slice().sort((a,b)=>a.done-b.done).map(i=>`<button class="it${i.done?' done':''}" data-act="tog" data-id="${i.id}"><div class="ck">${i.done?'✓':''}</div><span>${esc(i.text)}</span></button>`).join('')||'<div class="empty">Nothing here yet.</div>'}</div>
 <div class="add"><input id="ni" placeholder="Add to ${esc(l.name)}" enterkeyhint="done"><button class="btn p" data-act="addItem">Add</button></div>`}
function addItem(){const i=$('#ni'),t=i&&i.value.trim(),l=S.lists.find(x=>x.id===UI.list);if(t&&l){i.value='';run(()=>api.addItem(l,t))}}
