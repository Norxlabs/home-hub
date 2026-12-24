/* ===== Chores board ===== */
function viewChores(){
 const col=i=>S.chores.filter(x=>x.col===i);
 return head('Chores','<button class="btn p" data-act="addChore">+ Chore</button>')+`<div class="cols">${COLS.map((c,i)=>`<div class="col"><h3>${c} (${col(i).length})</h3>${col(i).map(x=>`<div class="card"><div>${esc(x.title)}<br>${x.who?`<span class="chip" style="background:${hue(x.who)}">${esc(x.who)}</span>`:''}</div>${i?`<button class="mv" data-act="mv" data-id="${x.id}" data-c="${i-1}">←</button>`:''}${i<2?`<button class="mv" data-act="mv" data-id="${x.id}" data-c="${i+1}">→</button>`:''}</div>`).join('')}</div>`).join('')}</div>`}
