/* ===== Rendering, syncing and all button/keyboard actions ===== */
function render(){
 document.querySelectorAll('.t').forEach(b=>b.classList.toggle('on',b.dataset.t===UI.tab));
 $('#st').textContent=UI.online?(ME?'Signed in as '+ME.name:'Signed in'):'Demo data';$('#so').hidden=!ME;$('#gs').hidden=!ME;$('#si').hidden=!(sb&&!ME);
 $('#main').innerHTML=UI.tab==='home'?viewHome():UI.tab==='settings'?viewSettings():UI.tab==='cal'?viewCal():UI.tab==='chores'?viewChores():UI.tab==='lists'?viewLists():UI.tab==='weather'?viewWeather():viewRecipes();tmTick()}
async function sync(){
 try{await api.load()}catch(e){toast(e.message==='auth'?'Your session ended. Please sign in again.':'Could not load your data: '+String(e.message||e).slice(0,80))}
 noteToast();if(!$('#ov .ov')&&!['ni','rq','nn','wxc'].includes(document.activeElement.id))render()}
async function run(fn){try{await fn()}catch(e){toast(e.friendly?e.message:(e.message==='auth'?'Your session ended. Please sign in again.':'Could not save that change.'),e.friendly?6000:undefined)}await sync()}
document.addEventListener('click',e=>{
 if(e.target.classList.contains('ov'))return closeSheet();
 const b=e.target.closest('[data-act]');if(!b)return;const a=b.dataset.act,id=b.dataset.id,v=s=>$(s).value.trim(),l=()=>S.lists.find(x=>x.id===UI.list);
 if(a==='tab'){UI.tab=b.dataset.t;render()}
 else if(a==='nav'){const n=+b.dataset.n,c=UI.cur;if(UI.cv==='month'){const t=new Date(c.getFullYear(),c.getMonth()+n,1);t.setDate(Math.min(c.getDate(),new Date(t.getFullYear(),t.getMonth()+1,0).getDate()));setCur(t)}else setCur(addD(c,n*(UI.cv==='week'?7:1)));render();sync()}
 else if(a==='today'){setCur(new Date());render();sync()}
 else if(a==='cv'){UI.cv=id;render()}
 else if(a==='editEv'){const e=S.events.find(x=>x.id===id);if(e)sheetEditEv(e)}
 else if(a==='saveEdit'){const t=v('#f1');if(t){const e=S.events.find(x=>x.id===id),f={title:t,date:$('#f2').value,time:$('#f3').value};closeSheet();run(()=>api.updateEvent(e,f))}}
 else if(a==='delEvAsk'){const e=S.events.find(x=>x.id===id);sheetConfirm(e&&e.src==='google'?'Delete this event from Google Calendar too?':'Delete this event?','delEv',id)}
 else if(a==='mvDay'){const d=$('#f2');if(d&&d.value){const x=new Date(d.value+'T12:00');x.setDate(x.getDate()+ +b.dataset.n);d.value=ymd(x)}}
 else if(a==='delEv'){const e=S.events.find(x=>x.id===id);closeSheet();run(()=>api.delEvent(e))}
 else if(a==='wday')sheetDay(+id)
 else if(a==='settings'){UI.tab='settings';render()}
 else if(a==='gConnect')gConnect()
 else if(a==='gSync'){toast('Syncing…');run(()=>sbApi.gSync())}
 else if(a==='gPick'){const c=(S.gCals||[]).find(x=>x.id===id);run(async()=>{await sbApi.gPick(c);await sbApi.gSync()})}
 else if(a==='gDisc')sheetConfirm('Disconnect this Google account? Its events will be removed from the hub.','gDiscYes',id,'Disconnect')
 else if(a==='gDiscYes'){closeSheet();run(()=>sbApi.gDisconnect(id))}
 else if(a==='editList'){const x=l();if(x)sheetManage(x)}
 else if(a==='renameList'){const n=v('#f1'),x=l();if(n&&x){closeSheet();run(()=>api.renameList(x,n))}}
 else if(a==='delItem'){const x=l(),i=x.items.find(q=>q.id===id);run(()=>api.delItem(x,i)).then(()=>{const y=l();if(y&&$('#ov .ov'))sheetManage(y)})}
 else if(a==='clearDone'){const x=l();closeSheet();run(async()=>{for(const i of x.items.filter(q=>q.done))await api.delItem(x,i)})}
 else if(a==='delListAsk'){const x=l();if(x)sheetConfirm('Delete “'+x.name+'” and everything on it?','delList',x.id)}
 else if(a==='delList'){const x=S.lists.find(q=>q.id===id);UI.list=null;closeSheet();run(()=>api.delList(x))}
 else if(a==='day'){setCur(new Date(b.dataset.d+'T12:00'));UI.cv='day';render()}
 else if(a==='addEv')sheetEvent(ymd(UI.cur))
 else if(a==='saveEv'){const t=v('#f1');if(t){const ev={title:t,date:$('#f2').value,time:$('#f3').value};closeSheet();run(()=>api.addEvent(ev))}}
 else if(a==='addChore')sheetChore()
 else if(a==='who'){pick=b.dataset.w;document.querySelectorAll('.sh .chip').forEach(c=>c.classList.toggle('sel',c===b))}
 else if(a==='saveChore'){const t=v('#f1');if(t){const c={title:t,who:pick};closeSheet();run(()=>api.addChore(c))}}
 else if(a==='mv'){const c=S.chores.find(x=>x.id===id);run(()=>api.moveChore(c,+b.dataset.c))}
 else if(a==='pick'){UI.list=id;render()}
 else if(a==='tog'){const x=l(),i=x.items.find(q=>q.id===id);run(()=>api.toggleItem(x,i))}
 else if(a==='addItem')addItem()
 else if(a==='addList')sheetList()
 else if(a==='saveList'){const n=v('#f1');if(n){closeSheet();run(()=>api.addList(n))}}
 else if(a==='rec'){UI.recipe=id;UI.step=0;UI.got={};UI.did={};render()}
 else if(a==='rback'){UI.recipe=null;render()}
 else if(a==='ing'){UI.got[id]=!UI.got[id];render()}
 else if(a==='did'){UI.did[id]=!UI.did[id];render()}
 else if(a==='tm'){try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();ac.resume()}catch(e){}timer=Date.now()+id*6e4;tmTick()}
 else if(a==='tmx'){timer=0;tmTick()}
 else if(a==='toList'){const r=S.recipes.find(x=>x.id===UI.recipe),L=S.lists.find(x=>/grocer/i.test(x.name))||S.lists[0];if(!L)toast('Make a list first');else{toast('Adding to '+L.name);run(async()=>{for(const t of r.ing)await api.addItem(L,t)})}}
 else if(a==='addRecipe')sheetRecipe()
 else if(a==='saveRecipe'){const t=v('#f1'),ln=q=>$(q).value.split('\n').map(x=>x.trim()).filter(Boolean),r={title:t,ing:ln('#f2'),steps:ln('#f3'),src:'Mine',ts:Date.now()};if(t&&r.steps.length){closeSheet();run(()=>api.addRecipe(r))}}
 else if(a==='delRecipe')sheet('<h2>Delete this recipe?</h2><div class="row"><button class="btn p" data-act="delYes">Delete</button><button class="btn" data-act="close">Keep it</button></div>')
 else if(a==='delYes'){const r=S.recipes.find(x=>x.id===UI.recipe);UI.recipe=null;closeSheet();run(()=>api.delRecipe(r))}
 else if(a==='fav'){const r=S.recipes.find(x=>x.id===id);r.fav=!r.fav;render();run(()=>api.updateRecipe(r))}
 else if(a==='sort'){UI.sort=id;render()}
 else if(a==='srcf'){UI.src=id;render()}
 else if(a==='import')importLinks(b)
 else if(a==='samples'){toast('Adding sample recipes');run(loadSamples)}
 else if(a==='loc')useLoc()
 else if(a==='wxcity')setCity($('#wxc').value.trim())
 else if(a==='seen'){SEEN=Date.now();try{localStorage.setItem('hubSeen',SEEN)}catch(e){}closeSheet();if(api===sbApi)run(()=>api.markSeen());else render()}
 else if(a==='signin')signIn()
 else if(a==='signup')signUp()
 else if(a==='pushon')pushOn()
 else if(a==='pushoff')pushOff()
 else if(a==='skip'){try{localStorage.setItem('hubSkip','1')}catch(e){}$('#lg').hidden=true;api=mock;UI.online=false;sync()}
 else if(a==='showlogin'){try{localStorage.removeItem('hubSkip')}catch(e){}$('#lg').hidden=false}
 else if(a==='signout')sb.auth.signOut()
 else if(a==='sendNote'){const t=v('#nn'),o=PROF.find(p=>p.id!==ME.id);if(t&&o){run(()=>api.sendNote(o.id,t));toast('Sent to '+o.name)}}
 else if(a==='noteok'){const n=(S.notes||[]).find(x=>x.id===id);run(()=>api.readNote(n))}
 else if(a==='close')closeSheet()});
document.addEventListener('input',e=>{if(e.target.id==='rq'){UI.q=e.target.value;$('#rg').innerHTML=recipeGrid()}});
document.addEventListener('keydown',e=>{if(e.key!=='Enter')return;if(e.target.id==='ni')addItem();else if(e.target.id==='nn'){const b=$('[data-act=sendNote]');b&&b.click()}else if(e.target.id==='wxc'){const b=$('[data-act=wxcity]');b&&b.click()}else if(e.target.id==='pw')signIn()});
