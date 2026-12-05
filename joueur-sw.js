'use strict';
// Alertes des téléphones : le signal arrive vide, on demande au serveur quoi annoncer. Jamais de secret sur l’écran verrouillé.
const VPS='https://srv1396197.hstgr.cloud/api/jeu/';
const TEXTES={appel:['Sally','📞 Appel entrant…'],vote:['Tu étais là','Le vote est ouvert.'],message:['Tu étais là','La maison t’appelle.']};
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
async function quoi(){
 try{const a=await self.registration.pushManager.getSubscription();const r=await fetch(VPS+'quoi',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({abonnement:a.endpoint}),signal:AbortSignal.timeout(3000)});return(await r.json()).type;}catch{return null;}
}
self.addEventListener('push',e=>e.waitUntil((async()=>{
 const [titre,body]=TEXTES[await quoi()]||TEXTES.message;
 await Promise.all([self.registration.showNotification(titre,{body,icon:'icone-192.png',tag:'maison',renotify:true,vibrate:[400,200,400]}),self.navigator.setAppBadge?.(1).catch(()=>{})]);
})()));
self.addEventListener('notificationclick',e=>{
 e.notification.close();
 e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>{const p=l.find(c=>/\/joueur(\.html)?([?#]|$)/.test(c.url));return p?p.focus():self.clients.openWindow('joueur.html');}));
});
