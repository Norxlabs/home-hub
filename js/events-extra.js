/* ===== Multi-day events: clearer delete message ===== */
document.addEventListener('click',e=>{
 const b=e.target.closest&&e.target.closest('[data-act=delEvAsk]');if(!b)return;
 const ev=S.events.find(x=>x.id===b.dataset.id);
 if(ev&&ev.multi){e.stopImmediatePropagation();sheetConfirm('Delete this event on all of its days'+(ev.src==='google'?', and from Google Calendar':'')+'?','delEv',ev.id)}},true);
