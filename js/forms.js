/* ===== Form labels, draft protection, validation and confirmed list saves ===== */
(function(){
const labels={nl1:'List title',ni:'Item to add',aip:'Food preference',cfcat:'Preference category',aii:'Message to Ask AI',aiq:'Meal planning question',nn:'Note',nt:'Send note to',hg1:'Grocery item',hn1:'Note',rq:'Search recipes',cf3:'Search saved recipes',cfu1:'Recipe link',cfm:'Recipe minutes (optional, 0–1440)',cfs:'Recipe source',cftg:'Recipe tags',cft1:'Timer minutes (1–600)',re1:'Recipe title',re2:'Recipe minutes (optional, 0–1440)',re3:'Recipe source',re4:'Recipe tags',re5:'Ingredients, one per line',re6:'Steps, one per line',cr1:'Recipe title',cr2:'Recipe minutes (optional, 0–1440)',cr3:'Recipe source',cr4:'Ingredients, one per line',cr5:'Steps, one per line',cg1:'Grocery items, one per line',wxc:'Weather location',rsort:'Sort recipes',em:'Email',pw:'Password',nmi:'Your name',np:'New password',np2:'Confirm new password'};
const controls='input,textarea,select';
let seq=0;
function titleFor(el){
 if(labels[el.id])return labels[el.id];
 const sh=el.closest('.sh'),title=sh&&sh.querySelector('h2'),t=title?title.textContent:'';
 if(el.id==='f1'&&el.closest('#lmren'))return 'List title';
 if(el.id==='f1')return /list/i.test(t)?'List title':/recipe/i.test(t)?'Recipe title':/event/i.test(t)?'Event title':el.placeholder||'Title';
 if(el.id==='f2'&&el.tagName==='TEXTAREA')return 'Ingredients, one per line';
 if(el.id==='f3'&&el.tagName==='TEXTAREA')return 'Steps, one per line';
 return el.getAttribute('aria-label')||el.placeholder||''}
function decorate(){
 document.querySelectorAll(controls).forEach(el=>{
  if(el.dataset.hfReady||['hidden','file','submit','button','checkbox','radio'].includes(el.type))return;
  el.dataset.hfReady='1';
  if(el.id==='nl1'||(el.id==='f1'&&el.closest('#lmren'))){el.placeholder='Groceries or Weekend jobs';el.setAttribute('aria-label','List title')}
  const personal=['em','pw','nmi','np','np2'].includes(el.id)||el.name==='username';
  if(!personal&&!el.hasAttribute('autocomplete'))el.autocomplete='off';
  const text=titleFor(el);
  if(!text||(el.labels&&el.labels.length))return;
  if(!el.id)el.id='hf-control-'+(++seq);
  const label=document.createElement('label');label.htmlFor=el.id;label.textContent=text;label.className='hf-label';
  if(el.closest('.it.editing')){label.classList.add('hf-sr');el.before(label);return}
  const wrap=document.createElement('div');wrap.className='hf-field';if(el.classList.contains('mrhide'))wrap.classList.add('mrhide');
  el.before(wrap);wrap.append(label,el);
 })}
const css=document.createElement('style');
css.textContent='.hf-field{display:flex;flex-direction:column;gap:5px;min-width:0;max-width:100%;flex-shrink:0}.hf-label{font-size:14px;line-height:1.3;font-weight:600;color:var(--ink)}.hf-field>input,.hf-field>textarea,.hf-field>select{min-width:0;max-width:100%}.add:has(>.hf-field),.mnrb:has(>.hf-field){flex-wrap:wrap;align-items:flex-end}.add>.hf-field,.mnrb>.hf-field,.lmn>.hf-field{flex:1 1 120px;min-width:0}.lmn{flex-wrap:wrap;align-items:flex-end}.aif>.hf-field{flex:1;min-width:0}.mtc{min-width:0;max-width:100%;flex-wrap:wrap}.mtc>.hf-field{width:90px;flex:0 1 90px}.hf-error{color:var(--hi);font-size:14px;line-height:1.35}.hf-status{font-size:14px;line-height:1.35;color:var(--ink)}.hf-sr{position:absolute;width:1px;height:1px;padding:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap}';
document.head.appendChild(css);
new MutationObserver(decorate).observe(document.body,{childList:true,subtree:true});
decorate();
function clearError(el){
 const id=el.dataset.hfError;if(!id)return;
 const msg=document.getElementById(id);if(msg)msg.remove();
 const rest=(el.getAttribute('aria-describedby')||'').split(' ').filter(x=>x&&x!==id);
 if(rest.length)el.setAttribute('aria-describedby',rest.join(' '));else el.removeAttribute('aria-describedby');
 el.removeAttribute('aria-invalid');delete el.dataset.hfError}
function error(el,text){
 clearError(el);if(!el.id)el.id='hf-control-'+(++seq);
 const msg=document.createElement('div');msg.id='hf-error-'+(++seq);msg.className='hf-error';msg.setAttribute('role','alert');msg.textContent=text;
 el.after(msg);el.dataset.hfError=msg.id;el.setAttribute('aria-invalid','true');
 el.setAttribute('aria-describedby',((el.getAttribute('aria-describedby')||'')+' '+msg.id).trim());
 el.focus()}
function integer(id,min,max,optional){
 const el=document.getElementById(id);if(!el)return true;
 const s=el.value.trim(),n=Number(s);
 if((!s&&optional&&!el.validity.badInput)||(s&&/^\d+$/.test(s)&&Number.isSafeInteger(n)&&n>=min&&n<=max)){clearError(el);return true}
 error(el,'Enter a whole number from '+min+' to '+max+(optional?', or leave this blank.':'.'));return false}
const scope=()=>JSON.stringify([ME&&ME.id,UI.tab,UI.sset||'',UI.list||'',UI.msub||'',UI.recipe||'']);
let renderedScope=scope();
const previousRender=render;
render=function(){
 const current=scope(),active=document.activeElement;
 const fields=current===renderedScope?[...document.querySelectorAll('#main input[data-hf-dirty],#main textarea[data-hf-dirty],#main select[data-hf-dirty]')].filter(el=>el.id&&el.type!=='password').map(el=>({id:el.id,tag:el.tagName,type:el.type,value:el.value,start:el.selectionStart,end:el.selectionEnd,focused:el===active})):[];
 previousRender.apply(this,arguments);renderedScope=current;decorate();
 fields.forEach(old=>{
  const el=document.getElementById(old.id);if(!el||!el.closest('#main')||el.tagName!==old.tag||el.type!==old.type)return;
  el.value=old.value;el.dataset.hfDirty='1';
  if(old.focused&&active!==el){el.focus({preventScroll:true});try{el.setSelectionRange(old.start,old.end)}catch(e){}}
 })};
document.addEventListener('input',e=>{const el=e.target;if(el.matches&&el.matches(controls)){el.dataset.hfDirty='1';clearError(el)}});
document.addEventListener('change',e=>{const el=e.target;if(el.matches&&el.matches(controls))el.dataset.hfDirty='1'});
let creating=false;
const renaming=new WeakSet();
function status(box,text){let p=box.querySelector('.hf-status');if(!p){p=document.createElement('div');p.className='hf-status';p.setAttribute('role','status');box.appendChild(p)}p.textContent=text;return p}
async function createList(b){
 const input=document.getElementById('nl1'),sh=b.closest('.sh');if(!input||!sh)return;
 if(creating){status(sh,'A list is already being saved. Please wait.');return}
 const name=input.value.trim();if(!name){error(input,'Enter a list title.');return}
 const selected=sh.querySelector('#nlv button.on'),priv=!!(selected&&selected.dataset.v==='1'),user=ME&&ME.id;
 if(api!==sbApi||!user){error(input,'Sign in before creating a list.');return}
 creating=true;b.disabled=true;input.disabled=true;
 const choices=[...sh.querySelectorAll('#nlv button')];choices.forEach(x=>x.disabled=true);
 status(sh,'Saving list…');
 try{
  const r=await sb.from('lists').insert({name,private:priv}).select('id').single();
  if(r.error)throw r.error;if(!r.data||!r.data.id)throw new Error('No list returned');
  if(!ME||ME.id!==user)return;
  if(!S.lists.some(l=>l.id===r.data.id))S.lists.push({id:r.data.id,name,items:[],priv,owner:user});
  if(sh.isConnected&&UI.tab==='lists'){UI.list=r.data.id;closeSheet();render()}
  toast(priv?'Private list created':'List created');
  Promise.resolve().then(()=>sync()).catch(()=>{})
 }catch(e){if(sh.isConnected)status(sh,'Could not save this list. Your title is still here. Check your connection and try again.')}
 finally{creating=false;b.disabled=false;input.disabled=false;choices.forEach(x=>x.disabled=false)}
}
async function renameList(b){
 const box=document.getElementById('lmren'),input=box&&box.querySelector('input'),l=S.lists.find(x=>x.id===UI.list);if(!input||!l)return;
 if(renaming.has(b))return;
 const name=input.value.trim();if(!name){error(input,'Enter a list title.');return}
 renaming.add(b);b.disabled=true;input.disabled=true;status(box,'Saving title…');
 try{await api.renameList(l,name);l.name=name;if(box.isConnected){closeSheet();render()}toast('List title saved');Promise.resolve().then(()=>sync()).catch(()=>{})}
 catch(e){if(box.isConnected)status(box,'Could not save the title. Your text is still here. Try again.')}
 finally{renaming.delete(b);b.disabled=false;input.disabled=false}
}
window.addEventListener('click',e=>{
 const b=e.target.closest&&e.target.closest('[data-act]');if(!b)return;
 const a=b.dataset.act;
 if(a==='nlsave'){e.preventDefault();e.stopImmediatePropagation();createList(b);return}
 if(a==='renameList'&&document.getElementById('lmren')){e.preventDefault();e.stopImmediatePropagation();renameList(b);return}
 const id=a==='cfnrsave'?'cfm':a==='rcsave'?'re2':a==='cfrecsave'?'cr2':['cftm','cftmgo'].includes(a)?'cft1':'';
 if(id&&!integer(id,id==='cft1'?1:0,id==='cft1'?600:1440,id!=='cft1')){e.preventDefault();e.stopImmediatePropagation()}
},true);
})();
