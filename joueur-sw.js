'use strict';
// Alertes des téléphones : le signal arrive vide, on demande au serveur quoi annoncer. Jamais de secret sur l’écran verrouillé.
const VPS='https://srv1396197.hstgr.cloud/api/jeu/';
const TEXTES={appel:['Sally','📞 Appel entrant…'],vote:['Tu étais là','Le vote est ouvert.'],message:['Tu étais là','La maison t’appelle.']};
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
async function quoi(){
 try{const a=await self.registration.pushManager.getSubscription();const r=await fetch(VPS+'quoi',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({abonnement:a.endpoint}),signal:AbortSignal.timeout(3000)});return await r.json();}catch{return null;}
}
self.addEventListener('push',e=>e.waitUntil((async()=>{
 const info=await quoi();
 const [titre,body]=TEXTES[info?.type]||TEXTES.message;
 await Promise.all([self.registration.showNotification(titre,{body,icon:'icone-192.png',tag:'maison',renotify:true,vibrate:[400,200,400],data:info?.type==='appel'?(info.appel??(()=>{const date=Date.now();return {date,fin:date+60000};})()):null}),self.navigator.setAppBadge?.(1).catch(()=>{})]);
})()));
self.addEventListener('notificationclick',e=>{
 e.notification.close();
 e.waitUntil((async()=>{
  const lien=new URL('joueur.html',self.location.href),a=e.notification.data;
  const appel=a&&Number.isFinite(a.fin)&&a.fin>Date.now()?a:null;
  const l=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  const p=l.find(c=>{const u=new URL(c.url);return u.origin===lien.origin&&(u.pathname===lien.pathname||u.pathname===lien.pathname.slice(0,-5));});
  if(p){if(appel)p.postMessage({type:'appel-notification',appel});return p.focus();}
  if(appel)lien.hash=new URLSearchParams(appel.message?{appel:appel.message,session:appel.partie,jusque:appel.fin}:{sally:appel.date,jusque:appel.fin}).toString();
  return self.clients.openWindow(lien.href);
 })());
});
