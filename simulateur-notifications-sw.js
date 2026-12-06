'use strict';
// Réservé au simulateur. Aucun abonnement Push, aucune requête réseau.
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('notificationclick',e=>{
 const id=e.notification.data?.id;e.notification.close();
 if(e.notification.tag!=='tu-etais-la-simulateur-local'||typeof id!=='string'||!/^[a-f0-9-]{36}$/i.test(id))return;
 e.waitUntil((async()=>{
  const lien=new URL('simulateur-notifications.html',self.location.href);
  lien.hash=new URLSearchParams({alerte:id}).toString();
  const fenetres=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  const ouverte=fenetres.find(c=>{const u=new URL(c.url);return u.origin===lien.origin&&u.pathname===lien.pathname;});
  if(ouverte){try{const naviguee=await ouverte.navigate(lien.href);if(naviguee)return naviguee.focus();}catch{}}
  return self.clients.openWindow(lien.href);
 })());
});
