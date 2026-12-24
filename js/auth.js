/* ===== Sign in, sign out and change password ===== */
(function(){
document.addEventListener('click',async e=>{
 const b=e.target.closest&&e.target.closest('[data-act=signout]');if(!b)return;
 e.stopImmediatePropagation();e.preventDefault();b.classList.add('busy');b.textContent='Signing out';
 try{await sb.auth.signOut({scope:'local'})}catch(x){}
 try{Object.keys(localStorage).filter(k=>/^sb-.*-auth-token/.test(k)).forEach(k=>localStorage.removeItem(k));localStorage.removeItem('hubSkip');localStorage.removeItem('hubSnap')}catch(x){}
 location.reload()},true);

const _si=signIn;let busy=false;
signIn=async function(){
 if(busy)return;busy=true;
 const m=$('#lge'),b=$('#lgf button[type=submit]');m.classList.add('ld');b.classList.add('busy');
 try{await _si();
  if(m.textContent===''){m.textContent='Signing you in\u2026';const t0=Date.now();while(!$('#lg').hidden&&Date.now()-t0<15000)await new Promise(r=>setTimeout(r,200));m.textContent=''}}
 finally{m.classList.remove('ld');b.classList.remove('busy');busy=false}};

document.addEventListener('submit',async e=>{
 if(e.target.id==='lgf'){e.preventDefault();signIn();return}
 if(e.target.id==='pwf'){
  e.preventDefault();
  const a=$('#np').value,c=$('#np2').value,m=$('#pwm'),btn=e.target.querySelector('button[type=submit]');
  if(a.length<8){m.className='warn';m.textContent='Use at least 8 characters.';return}
  if(a!==c){m.className='warn';m.textContent='The two passwords do not match.';return}
  btn.classList.add('busy');m.className='';m.textContent='Saving…';
  const r=await sb.auth.updateUser({password:a});
  btn.classList.remove('busy');
  if(r.error){m.className='warn';m.textContent=r.error.message}
  else{$('#np').value='';$('#np2').value='';m.textContent='Password changed.'}}});
})();
