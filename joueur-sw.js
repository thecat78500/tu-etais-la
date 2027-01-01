'use strict';
// Alertes des téléphones : le signal arrive vide, on demande au serveur quoi annoncer. Jamais de secret sur l'écran verrouillé.
const TEXTES={appel:['Appel entrant','Ton téléphone sonne. Décroche.'],vote:['Tu étais là','Le vote est ouvert.'],message:['Tu étais là','La maison t’appelle.']};
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
async function quoi(){try{const a=await self.registration.pushManager.getSubscription();return await(await fetch('https://srv1396197.hstgr.cloud/api/jeu/quoi',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({abonnement:a.endpoint}),signal:AbortSignal.timeout(3000)})).json();}catch{return null;}}
self.addEventListener('push',e=>e.waitUntil((async()=>{const [titre,body]=TEXTES[(await quoi())?.type]||TEXTES.message;
 await Promise.all([self.registration.showNotification(titre,{body,icon:'icone-192.png',tag:'maison',renotify:true,vibrate:[400,200,400]}),self.navigator.setAppBadge?.(1).catch(()=>{})]);})()));
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil((async()=>{const lien=new URL('joueur.html',self.location.href);
 const p=(await self.clients.matchAll({type:'window',includeUncontrolled:true})).find(c=>/\/(joueur|boites-tel|echange-tel|pacte-tel)\.html$/.test(new URL(c.url).pathname));return p?p.focus():self.clients.openWindow(lien.href);})());});
