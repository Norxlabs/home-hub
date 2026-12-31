/* ===== Lists: a simple options menu instead of the crowded Edit list sheet ===== */
(function(){
const cur=()=>S.lists.find(x=>x.id===UI.list);
const on=()=>api===sbApi&&!!ME;
const HINT=['Everyone in your home can see and edit this list.','Only you can see this list and its items.'];
const seg=(v,sel,t)=>'<button type="button" class="'+(sel?'on':'')+'" data-act="lvset" data-v="'+v+'">'+t+'</button>';

/* The top-right button becomes a small "more" button */
const _vl=viewLists;
viewLists=function(){
 const h=_vl.apply(this,arguments);
 return h.replace('<button class="btn" data-act="editList">Edit</button>',()=>'<button class="btn sq" data-act="editList" aria-label="List options">\u22ef</button>')};

/* Items are already edited right on the list: tap the text to rename, swipe left to delete, drag the handle to reorder. */
sheetManage=function(l){
 const done=l.items.filter(i=>i.done).length;
 const mine=on()&&l.owner&&ME&&l.owner===ME.id;
 let rows='<div class="lmg"><div id="lmren"><button type="button" class="lmr" data-act="lmren"><span>Rename list</span><i>\u203a</i></button></div>';
 if(mine)rows+='<div class="lmv"><span>Who can see it</span><div class="mseg">'+seg(0,!l.priv,'Everyone')+seg(1,!!l.priv,'Only me')+'</div><small class="csub">'+HINT[l.priv?1:0]+'</small></div>';
 if(done)rows+='<button type="button" class="lmr" data-act="clearDone"><span>Clear checked items</span><b>'+done+'</b></button>';
 rows+='</div>';
 sheet('<div class="mhead"><h2>'+esc(l.name)+'</h2><button type="button" class="btn p" data-act="close">Done</button></div>'+rows+'<div class="lmg"><button type="button" class="lmr dng" data-act="delListAsk"><span>Delete list</span></button></div><small class="csub">Tap an item to rename it. Swipe it left to delete it.</small>')};

document.addEventListener('click',e=>{
 const b=e.target.closest&&e.target.closest('[data-act=lmren]');if(!b)return;
 const l=cur(),box=document.getElementById('lmren');if(!l||!box)return;
 box.innerHTML='<div class="lmn"><input id="f1" value="'+esc(l.name)+'" aria-label="List name" enterkeyhint="done" autocomplete="off"><button type="button" class="btn p" data-act="renameList">Save</button></div>';
 const i=document.getElementById('f1');if(i){i.focus();try{i.select()}catch(x){}}},true);
document.addEventListener('keydown',e=>{
 if(e.key==='Enter'&&e.target&&e.target.id==='f1'&&document.getElementById('lmren')){e.preventDefault();const b=document.querySelector('[data-act=renameList]');if(b)b.click()}});

const st=document.createElement('style');
st.textContent='.lmg{background:var(--card);border:1px solid var(--line);border-radius:16px;overflow:hidden}'+
'.lmg>*+*{border-top:1px solid var(--line)}'+
'.lmr{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;min-height:54px;padding:0 16px;text-align:left;font:inherit;color:inherit;background:none;border:0;cursor:pointer}'+
'.lmr i{font-style:normal;color:var(--mut);font-size:22px}'+
'.lmr b{color:var(--mut);font-weight:600}'+
'.lmr.dng{color:var(--hi);font-weight:600}'+
'.lmv{display:flex;flex-direction:column;gap:8px;padding:12px 16px}'+
'.lmn{display:flex;gap:8px;padding:8px 12px}.lmn input{flex:1;min-width:0}';
document.head.appendChild(st);
})();
