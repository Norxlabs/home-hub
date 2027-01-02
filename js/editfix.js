/* ===== Home edit mode: the Quick actions card gets a full-width edit bar like every other card ===== */
(function(){
const st=document.createElement('style');
st.textContent='.home.editing .hv-q{grid-auto-flow:row;grid-auto-columns:auto;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;padding:12px 16px 16px;border-radius:18px;background:var(--card);outline:2px dashed var(--line)}'+
 '.home.editing .hv-q .ebar{grid-column:1/-1;margin:0}'+
 '.home.editing .hv-q .hv-qb{opacity:.5;pointer-events:none}';
document.head.appendChild(st);
})();
