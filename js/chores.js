/* ===== Chores board ===== */
function viewChores(){
 const col=i=>S.chores.filter(x=>x.col===i);
 return head('Chores','<button class="btn p" data-act="addChore">+ Chore</button>')+`<div class="cols">${COLS.map((c,i)=>`<div class="col"><h3>${c} (${col(i).length})</h3>${col(i).map(x=>`<div class="card"><div>${esc(x.title)}<br>${x.who?`<span class="chip" style="background:${hue(x.who)}">${esc(x.who)}</span>`:''}</div><button class="mv ed" data-act="editChore" data-id="${x.id}" aria-label="Edit chore">\u270e</button>${i?`<button class="mv" data-act="mv" data-id="${x.id}" data-c="${i-1}">\u2190</button>`:''}${i<2?`<button class="mv" data-act="mv" data-id="${x.id}" data-c="${i+1}">\u2192</button>`:''}</div>`).join('')}</div>`).join('')}</div>`}
function sheetChoreEdit(c){pick=c.who||'';
 sheet(`<h2>Edit chore</h2><input id="f1" value="${esc(c.title)}"><div class="row">${people().map(p=>`<button class="chip big${p===pick?' sel':''}" style="background:${hue(p)}" data-act="who" data-w="${esc(p)}">${esc(p)}</button>`).join('')}</div>
 <div class="row"><button class="btn p" data-act="saveChoreEdit" data-id="${c.id}">Save</button><button class="btn" data-act="delChoreAsk" data-id="${c.id}">Delete</button><button class="btn" data-act="close">Cancel</button></div>`)}
