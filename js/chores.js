/* ===== Chores board: due dates, repeats, complete, edit, delete ===== */
function dueBadge(c){
 if(!c.due||c.col===2)return '';
 const t=ymd(new Date()),tm=ymd(addD(new Date(),1)),f=new Date(c.due+'T12:00').toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'}),od=c.due<t;
 return `<span class="due${od?' od':''}">${od?'Overdue · '+f:c.due===t?'Due today':c.due===tm?'Due tomorrow':'Due '+f}</span>`}
function chorCard(x,i){
 return `<div class="card" style="--pc:${x.who?pcolN(x.who):'var(--line)'}"><div><span class="ttl">${esc(x.title)}</span><br>${x.who?`<span class="chip" style="background:${hue(x.who)}">${esc(x.who)}</span>`:''}${dueBadge(x)}${x.repeat?`<span class="due">↻ ${esc(x.repeat)}</span>`:''}</div>`
 +(i<2?`<button class="mv ok" data-act="doneChore" data-id="${x.id}" aria-label="Mark done">✓</button>`:'')
 +`<button class="mv ed" data-act="editChore" data-id="${x.id}" aria-label="Edit chore">✎</button>`
 +(i?`<button class="mv" data-act="mv" data-id="${x.id}" data-c="${i-1}" aria-label="Move back">←</button>`:'')
 +(i===0?`<button class="mv" data-act="mv" data-id="${x.id}" data-c="1" aria-label="Start">→</button>`:'')+`</div>`}
function viewChores(){
 const dk=c=>c.due||'9',col=i=>S.chores.filter(x=>x.col===i).sort((a,b)=>i===2?b.ts-a.ts:(dk(a)<dk(b)?-1:dk(a)>dk(b)?1:0));
 const none=['Nothing to do. Add a chore!','Nothing in progress.','Nothing finished yet.'],ico=['📋','🔨','✅'];
 return head('Chores','<button class="btn p" data-act="addChore">+ Chore</button>')+`<div class="cols">${COLS.map((c,i)=>`<div class="col"><h3>${ico[i]} ${c} (${col(i).length})</h3>${col(i).map(x=>chorCard(x,i)).join('')||`<div class="empty">${none[i]}</div>`}</div>`).join('')}</div>`}
const repSel=v=>`<select id="f3" aria-label="Repeat">${[['','Does not repeat'],['daily','Repeats daily'],['weekly','Repeats weekly'],['monthly','Repeats monthly']].map(([k,l])=>`<option value="${k}"${k===(v||'')?' selected':''}>${l}</option>`).join('')}</select>`;
const whoChips=s=>people().map(p=>`<button class="chip big${p===s?' sel':''}" type="button" style="background:${hue(p)}" data-act="who" data-w="${esc(p)}">${esc(p)}</button>`).join('');
function sheetChore(){pick='';
 sheet(`<h2>New chore</h2><input id="f1" placeholder="What needs doing?"><div class="row">${whoChips('')}</div><label class="lab" for="f2">Due date (optional)</label><input id="f2" type="date">${repSel('')}
 <div class="row"><button class="btn p" data-act="saveChore">Save chore</button><button class="btn" data-act="close">Cancel</button></div>`)}
function sheetChoreEdit(c){pick=c.who||'';
 sheet(`<h2>Edit chore</h2><input id="f1" value="${esc(c.title)}"><div class="row">${whoChips(pick)}</div><label class="lab" for="f2">Due date (optional)</label><input id="f2" type="date" value="${esc(c.due||'')}">${repSel(c.repeat)}
 <div class="row"><button class="btn p" data-act="saveChoreEdit" data-id="${c.id}">Save</button><button class="btn" data-act="delChoreAsk" data-id="${c.id}">Delete</button><button class="btn" data-act="close">Cancel</button></div>`)}
document.addEventListener('click',e=>{
 const b=e.target.closest&&e.target.closest('[data-act]');if(!b)return;
 const a=b.dataset.act,id=b.dataset.id;
 if(a==='saveChore'){e.stopImmediatePropagation();const t=$('#f1').value.trim();if(!t){toast('Give the chore a name');return}const c={title:t,who:pick,due:$('#f2').value,repeat:$('#f3').value};closeSheet();run(()=>api.addChore(c));return}
 const c=S.chores.find(x=>x.id===id);
 if(a==='editChore'){if(c)sheetChoreEdit(c)}
 else if(a==='saveChoreEdit'){const t=$('#f1').value.trim();if(t&&c){const f={title:t,who:pick,due:$('#f2').value,repeat:$('#f3').value};closeSheet();run(()=>api.updateChore(c,f))}}
 else if(a==='doneChore'){if(c){const card=b.closest('.card');if(card)card.classList.add('fin');setTimeout(()=>run(()=>api.moveChore(c,2)),card?280:0)}}
 else if(a==='delChoreAsk'){if(c)sheetConfirm('Delete “'+c.title+'”?','delChore',id)}
 else if(a==='delChore'){if(c){closeSheet();run(()=>api.delChore(c))}}},true);
