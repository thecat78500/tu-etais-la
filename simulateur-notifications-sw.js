'use strict';
// Réservé au simulateur. Aucun abonnement Push, aucune requête réseau.
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('notificationclick',e=>{
 const {id,canal}=e.notification.data||{};e.notification.close();
 if(e.notification.tag!=='tu-etais-la-simulateur-local'||typeof id!=='string'||!/^[a-f0-9-]{36}$/i.test(id))return;
 e.waitUntil((async()=>{
  const lien=new URL('simulateur-notifications.html',self.location.href);
  lien.hash=new URLSearchParams({alerte:id}).toString();
  const fenetres=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  if(typeof canal==='string'&&/^[a-f0-9-]{36}$/i.test(canal)){
   const ecran=new URL('ecran.html',self.location.href);
   const memeRegie=fenetres.find(c=>{const u=new URL(c.url);return u.origin===lien.origin&&u.pathname===lien.pathname&&u.searchParams.get('canal')===canal;});
   const regie=fenetres.find(c=>{const u=new URL(c.url);return u.origin===ecran.origin&&u.pathname===ecran.pathname&&c.frameType!=='nested';});
   if(memeRegie)memeRegie.postMessage({type:'ouvrir-notification-test-direct',id,canal});
   if(regie){if(!memeRegie)regie.postMessage({type:'notification-test-regie',id,canal});return regie.focus();}
   return self.clients.openWindow(ecran.href);
  }
  const ouverte=fenetres.find(c=>{const u=new URL(c.url);return u.origin===lien.origin&&u.pathname===lien.pathname&&c.frameType!=='nested';});
  if(ouverte){try{const naviguee=await ouverte.navigate(lien.href);if(naviguee)return naviguee.focus();}catch{}}
  return self.clients.openWindow(lien.href);
 })());
});
