'use strict';
// Seuls les fichiers de cette liste sont gardés : aucun échange de jeu (/api, /webhook, /jeu-direct) n'entre dans le cache.
const PREFIXE='tel-joueur-',CACHE=PREFIXE+'v1',ACCUEIL='maquette-joueur.html';
const FICHIERS=[ACCUEIL,'manifest.webmanifest','../assets/preuves/affaire-01/reserve-porte-video-v2.webp','../apple-touch-icon.png','../icone-192.png','../icone-512.png'].map(f=>new URL(f,self.location).href);

self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FICHIERS)).then(()=>self.skipWaiting())));
// Le préfixe protège les caches des autres pages du même domaine.
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith(PREFIXE)&&n!==CACHE).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));

// Réseau d'abord (jamais de page périmée quand on est en ligne), copie gardée pour le hors ligne.
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url),cle=u.origin+u.pathname;
 if(e.request.method!=='GET'||/\/(api|webhook|jeu-direct)\//.test(u.pathname)||!FICHIERS.includes(cle))return;
 e.respondWith(fetch(e.request).then(r=>{if(r.ok){const copie=r.clone();e.waitUntil(caches.open(CACHE).then(c=>c.put(cle,copie)));}return r;}).catch(()=>caches.match(cle)));
});

// Web Push : le texte affiché sur l'écran verrouillé reste neutre, sans secret de jeu.
self.addEventListener('push',e=>{
 let d={};try{d=e.data.json();}catch(x){}
 e.waitUntil(Promise.all([self.registration.showNotification(d.titre||'Tu étais là',{body:d.corps||'La maison t’attend.',icon:'../icone-192.png',tag:'maison'}),self.navigator.setAppBadge?.(d.badge||1).catch(()=>{})]));
});
self.addEventListener('notificationclick',e=>{
 e.notification.close();
 e.waitUntil(self.clients.matchAll({type:'window'}).then(l=>l[0]?l[0].focus():self.clients.openWindow(ACCUEIL)));
});
