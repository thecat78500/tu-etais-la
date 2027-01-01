// Alertes, écran verrouillé, pour les quatre jeux : elles ne portent aucun secret, elles font seulement revenir sur la page.
const peutAlerter=EN_LIGNE&&!/[?&](robot|jeton)=/.test(location.search)&&'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
let alertes=false,travailleur=null,partieLiee='',derniereVue='',alerte=localStorage.getItem('invites-alerte');
if(!/^[a-f0-9]{32}$/.test(alerte||'')){alerte=[...crypto.getRandomValues(new Uint8Array(16))].map(x=>x.toString(16).padStart(2,'0')).join('');if(!/[?&](robot|jeton)=/.test(location.search))localStorage.setItem('invites-alerte',alerte);}
const poster=(chemin,corps)=>fetch(ALERTES+chemin,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(corps),keepalive:true,referrerPolicy:'no-referrer',signal:AbortSignal.timeout(8000)}).then(r=>{if(!r.ok)throw Error(r.status);});
async function abonnerAlertes(){travailleur=await navigator.serviceWorker.register('joueur-sw.js',{scope:'./joueur'});for(let i=0;!travailleur.active&&i<50;i++)await new Promise(r=>setTimeout(r,100));
 const {cle}=await(await fetch(ALERTES+'cle',{signal:AbortSignal.timeout(8000)})).json(),octets=Uint8Array.from(atob(cle.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
 const a=await travailleur.pushManager.getSubscription()||await travailleur.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:octets});await poster('abonner',{id:alerte,abonnement:a.endpoint});alertes=true;}
// La page ouverte dit « vu » : l'alerte ne part que vers les téléphones qui restent muets.
function vuAlerte(){if(!alertes||document.hidden)return;poster('vu',{id:alerte}).catch(()=>{});navigator.clearAppBadge?.().catch(()=>{});travailleur?.getNotifications().then(l=>l.forEach(n=>n.close())).catch(()=>{});}
// À chaque mise à jour : relie ce téléphone à la partie, et dit « vu » quand le repère change.
function suivreAlerte(partie,jeton,repere){if(!alertes)return;if(partieLiee!==partie){partieLiee=partie;api({partie,jeton,action:'alerte',alerte}).catch(()=>{if(partieLiee===partie)partieLiee='';});}
 if(repere!==derniereVue&&!document.hidden){derniereVue=repere;vuAlerte();}}
document.addEventListener('visibilitychange',vuAlerte);
