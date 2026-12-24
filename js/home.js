/* ===== Home screen: greeting, this week, your chores, what's new, notes ===== */
function news(){
 const N=[],by=id=>ME&&id?nm(id)+': ':'',fresh=x=>x.ts>SEEN&&x.by!==(ME&&ME.id);
 S.events.forEach(e=>fresh(e)&&N.push({ts:e.ts,i:'📅',t:`${by(e.by)}${e.title} · ${new Date(e.date+'T12:00').toLocaleDateString(undefined,{month:'short',day:'numeric'})}`}));
 S.chores.forEach(c=>fresh(c)&&N.push({ts:c.ts,i:'✅',t:`${by(c.by)}${c.title}${c.who?' ('+c.who+')':''} → ${COLS[c.col]}`}));
 S.lists.forEach(l=>l.items.forEach(x=>!x.done&&fresh(x)&&N.push({ts:x.ts,i:'🛒',t:`${by(x.by)}${x.text} on ${l.name}`})));
 S.recipes.forEach(r=>fresh(r)&&r.src!=='Sample'&&N.push({ts:r.ts,i:'🍳',t:`${by(r.by)}${r.title}`}));
 return N.sort((a,b)=>b.ts-a.ts)}
const evRow=(e,wd)=>`<button class="ev evb" style="--pc:${pcol(e.own||e.by)}" data-act="editEv" data-id="${e.id}">${esc(e.title)} <small>${wd?new Date(e.date+'T12:00').toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'})+' · ':''}${fmtT(e.time)}${e.src==='google'?' · '+esc(nm(e.own)):''}</small></button>`;
function cardToday(){
 const t=new Date(),days=[...Array(7)].map((_,i)=>{const d=addD(t,i);return{d,ev:S.events.filter(e=>e.date===ymd(d)).sort(byTime)}});
 const lab=(x,i)=>i===0?'Today':i===1?'Tomorrow':x.d.toLocaleDateString(undefined,{weekday:'long',month:'short',day:'numeric'});
 const any=days.some(x=>x.ev.length);
 const body=any?days.map((x,i)=>x.ev.length||i===0?`<small class="lab">${lab(x,i)}</small>`+(x.ev.map(e=>evRow(e)).join('')||'<div class="empty" style="padding:6px 0">Nothing scheduled</div>'):'').join(''):'<div class="empty" style="padding:6px 0">Nothing scheduled this week.</div><div><button class="btn p" data-act="addEv">+ Add an event</button></div>';
 return `<div class="hc"><div class="row" style="align-items:center"><h3 style="flex:1">This week</h3><button class="btn" data-act="tab" data-t="cal">Calendar</button></div>${body}</div>`}
function cardMine(){
 if(!ME)return '';
 const L=S.chores.filter(c=>c.col<2&&c.who===ME.name).sort((a,b)=>(a.due||'9')<(b.due||'9')?-1:(a.due||'9')>(b.due||'9')?1:0);
 return `<div class="hc"><div class="row" style="align-items:center"><h3 style="flex:1">Your chores</h3><button class="btn" data-act="tab" data-t="chores">All chores</button></div>${L.slice(0,6).map(c=>`<div class="ev row" style="align-items:center;flex-wrap:nowrap;border-left:5px solid ${pcol(ME.id)}"><span style="flex:1;min-width:0">${esc(c.title)}${dueBadge(c)}</span><button class="mv ok" data-act="doneChore" data-id="${c.id}" aria-label="Mark done">✓</button></div>`).join('')||'<div class="empty" style="padding:6px 0">Nothing assigned to you. Nice!</div>'}${L.length>6?`<small>+${L.length-6} more</small>`:''}</div>`}
function cardNew(){
 const N=news();
 return `<div class="hc"><div class="row" style="align-items:center"><h3 style="flex:1">What’s new${N.length?` (${N.length})`:''}</h3>${N.length?'<button class="btn" data-act="seen">Mark seen</button>':''}</div>${N.slice(0,8).map(n=>`<div class="ev">${n.i} ${esc(n.t)} <small>${ago(n.ts)}</small></div>`).join('')||'<div class="empty" style="padding:6px 0">You’re all caught up</div>'}${N.length>8?`<small>+${N.length-8} more</small>`:''}</div>`}
function cardNotes(){
 if(!ME)return '';
 const others=PROF.filter(p=>p.id!==ME.id),o=others[0],mine=(S.notes||[]).filter(n=>n.to===ME.id&&!n.read),sent=(S.notes||[]).filter(n=>n.from===ME.id).slice(0,3);
 const pickTo=others.length>1?`<select id="nt" aria-label="Send to">${others.map(p=>`<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select>`:'';
 return `<div class="hc wide"><h3>Notes</h3>${mine.map(n=>`<div class="ev">💬 <b>${esc(nm(n.from))}</b>: ${esc(n.body)} <small>${ago(n.ts)}</small> <button class="btn" data-act="noteok" data-id="${n.id}">Got it</button></div>`).join('')}${o?`<div class="add">${pickTo}<input id="nn" data-to="${o.id}" placeholder="${others.length>1?'Send a note':'Send '+esc(o.name)+' a note'}" enterkeyhint="send"><button class="btn p" data-act="sendNote">Send</button></div>`:'<small>Your partner has not signed in yet.</small>'}${sent.map(n=>`<small style="color:var(--mut)">You to ${esc(nm(n.to))}: ${esc(n.body)} · ${n.read?'seen':'not seen yet'} · ${ago(n.ts)}</small>`).join('')}</div>`}
function showNews(){
 const N=news();if(!N.length)return;
 sheet(`<h2>Since you were last here</h2>${N.slice(0,12).map(n=>`<div class="ev">${n.i} ${esc(n.t)} <small>${ago(n.ts)}</small></div>`).join('')}<div class="row"><button class="btn p" data-act="seen">Got it</button><button class="btn" data-act="close">Later</button></div>`)}
function noteToast(){
 if(!ME)return;const u=(S.notes||[]).filter(n=>n.to===ME.id&&!n.read);
 if(seenNotes===null){seenNotes=new Set(u.map(n=>n.id));return}
 u.forEach(n=>{if(!seenNotes.has(n.id)){seenNotes.add(n.id);toast(`Note from ${nm(n.from)}: ${n.body}`,9000)}})}
const foot=()=>`<div class="foot"><small>${UI.online?(ME?'Signed in as '+esc(ME.name):'Synced with Google'):'Demo data'}</small>${ME?'<button class="btn" data-act="settings">Settings</button><button class="btn" data-act="signout">Sign out</button>':(sb?'<button class="btn p" data-act="showlogin">Sign in</button>':'')}</div>`;
const greet=()=>{const h=new Date().getHours();return h<12?'Good morning':h<18?'Good afternoon':'Good evening'};
function viewHome(){
 return `<div class="hd"><div style="flex:1;min-width:0"><h1>${new Date().toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'})}</h1>${ME?`<div class="sub">${greet()}, ${esc(ME.name)}</div>`:''}</div>${ME?`<span class="av" style="background:${pcol(ME.id)}" aria-hidden="true">${esc(initial(ME.name))}</span>`:''}</div><div class="home">${cardWx()}${cardToday()}${cardMine()}${cardNew()}${cardNotes()}${cardPush()}${foot()}</div>`}
function agendaHtml(){
 const t=ymd(new Date()),L=S.events.filter(e=>e.date>=t).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time)).slice(0,10);
 return `<div class="agenda"><h3 class="lab" style="margin:4px 0">Coming up</h3>${L.map(e=>evRow(e,true)).join('')||'<div class="empty">Nothing coming up</div>'}</div>`}
