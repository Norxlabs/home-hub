/* ===== Tapping your initial in the top corner opens Settings (the profile, appearance, refresh and sign out all live there) ===== */
(function(){
document.addEventListener('click',e=>{
 const b=e.target.closest&&e.target.closest('[data-act=menu]');
 if(!b||!ME)return;
 e.stopImmediatePropagation();e.preventDefault();
 closeSheet();UI.tab='settings';UI.sset='';render();
 const m=$('#main');if(m)m.scrollTop=0},true);
})();
