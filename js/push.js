/* ===== Push notifications (Web Push) ===== */
const b64u=t=>{const r=atob((t+'='.repeat((4-t.length%4)%4)).replace(/-/g,'+').replace(/_/g,'/'));return Uint8Array.from(r,c=>c.charCodeAt(0))};
const isIOS=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const standalone=()=>navigator.standalone===true||(window.matchMedia&&matchMedia('(display-mode: standalone)').matches);
const pushOK=()=>'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
let PUSH=null;
const subArgs=()=>{const j=PUSH.toJSON();return{p_endpoint:j.endpoint,p_p256dh:j.keys.p256dh,p_auth:j.keys.auth}};
async function pushSync(){try{if(PUSH&&sb&&ME&&Notification.permission==='granted')await sb.rpc('register_push',subArgs())}catch(e){}}
async function pushInit(){
 if(!('serviceWorker' in navigator))return;
 try{const reg=await navigator.serviceWorker.register('sw.js');await navigator.serviceWorker.ready;PUSH=await reg.pushManager.getSubscription();pushSync()}catch(e){}
 if(UI.tab==='home')render()}
async function pushOn(){
 if(!pushOK())return toast('This browser can’t receive notifications');
 try{
  const perm=await Notification.requestPermission();
  if(perm!=='granted'){render();return toast('Notifications are blocked. Allow them in Settings.')}
  const reg=await navigator.serviceWorker.ready;
  PUSH=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64u(CONFIG.VAPID_PUBLIC)});
  const r=await sb.rpc('register_push',subArgs());if(r.error)throw r.error;
  toast('Notifications are on for this device')
 }catch(e){toast('Could not turn on notifications')}
 render()}
async function pushOff(){
 try{if(PUSH){const ep=PUSH.endpoint;await PUSH.unsubscribe();PUSH=null;await sb.rpc('unregister_push',{p_endpoint:ep})}}catch(e){}
 render()}
function cardPush(){
 if(!ME)return '';
 let msg,btn='';
 if(isIOS&&!standalone())msg='To get notifications on this iPhone or iPad: tap Share, choose “Add to Home Screen”, then open Home Hub from your Home Screen.';
 else if(!pushOK())msg='This browser can’t receive notifications.';
 else if(PUSH&&Notification.permission==='granted'){msg='Notifications are on for this device.';btn='<button class="btn" data-act="pushoff">Turn off</button>'}
 else if(Notification.permission==='denied')msg='Notifications are blocked for this site. Allow them in Settings, then come back.';
 else{msg='Get a notification when your partner sends a note, adds an event or gives you a chore.';btn='<button class="btn p" data-act="pushon">Turn on notifications</button>'}
 return `<div class="hc wide"><h3>Notifications</h3><div class="row" style="align-items:center"><span style="flex:1;min-width:200px">${msg}</span>${btn}</div></div>`}
