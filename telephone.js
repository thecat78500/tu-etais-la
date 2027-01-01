// Téléphone des Boîtes, de L’échange et du Pacte : tout ce qui est secret se lit sous le pouce, comme dans Les Invités.
// La page fournit v, cleVue, etape, bouton(), rendre(), SECRET (le nom du bouton) et monSecret() ; elle remet secretTitre à '' avant ecran(), puis appelle majSecret().
$('page').insertAdjacentHTML('afterend','<button type="button" id="secret" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg><span><b></b><small></small></span></button><div id="voile" aria-live="polite" hidden></div>');
let secretTitre='',secretVu='',secretTenu=false,secretTemps=0;
const cleSecret=()=>cleVue+'/'+etape,POUCE='Pose ton pouce sur le bouton du bas et reste appuyé. Tout disparaît quand tu lâches.';
// Le bouton pour continuer reste éteint tant que la personne n'a pas regardé.
const aVoir=(titre,suite,clic)=>{secretTitre=titre;return bouton(suite,clic,secretVu!==cleSecret());};
function majSecret(){const b=$('secret'),la=v.inscrit&&!v.scene&&!['accueil','fin'].includes(v.phase)&&(v.phase!=='roles'||v.repondu||!!secretTitre);b.hidden=!la;document.body.classList.toggle('a-secret',!!la);if(!la)montrerSecret(false);
 b.querySelector('b').textContent=secretTitre||SECRET;b.querySelector('small').textContent=secretTenu?'Lâche pour cacher':'Appuie et reste pour voir';b.classList.toggle('attend',!!secretTitre&&secretVu!==cleSecret());}
function montrerSecret(oui){if(oui===secretTenu)return;secretTenu=oui;const b=$('secret'),z=$('voile');clearTimeout(secretTemps);b.classList.toggle('tenu',oui);z.hidden=!oui;
 if(!oui){z.replaceChildren();if(!b.hidden)rendre(true);return;}
 z.classList.toggle('vite',secretVu===cleSecret());z.replaceChildren(...monSecret().filter(Boolean));
 // Un long texte rétrécit un peu, plutôt que de passer sous le pouce.
 for(let t=17;t>=13;t-=.5){z.style.setProperty('--t',t+'px');if(z.scrollHeight<=z.clientHeight)break;}
 // Un simple toucher ne compte pas comme une lecture.
 secretTemps=setTimeout(()=>{secretVu=cleSecret();},350);majSecret();}
maintenir($('secret'),montrerSecret);document.addEventListener('visibilitychange',()=>document.hidden&&montrerSecret(false));
// À la fin, rester suffit pour rejouer avec la même table.
const quitter=()=>{const b=changer();b.textContent='Quitter la partie';b.className='';const d=el('div',null,'quitter');d.append(el('p','Pour rejouer avec la même table, ne touche à rien.','conseil'),b);return d;};
// Les alertes se proposent à table, avant la partie. Sur iPhone et iPad, il faut d'abord l'application.
const sansApp=()=>EN_LIGNE&&pomme&&!installee;
const avantDeJouer=()=>sansApp()?el('p','Pour recevoir les alertes, installe d’abord l’application : Partager, puis « Sur l’écran d’accueil ». Ouvre-la, puis scanne le QR code avec elle.','conseil'):null;
const blocAlertes=()=>!EN_LIGNE?null:alertes?el('p','Alertes actives, même écran verrouillé.','conseil'):peutAlerter&&Notification.permission!=='denied'?el('button','Activer les alertes','fort',async()=>{try{if(await Notification.requestPermission()==='granted')await abonnerAlertes();}catch{erreur(Error('Alertes impossibles pour le moment. Le jeu marche sans elles.'));}rendre(true);}):el('p',sansApp()?'Pas d’alerte sans l’application. Garde la page ouverte.':'Cet appareil ne reçoit pas les alertes. Garde la page ouverte.','conseil');
if(peutAlerter&&Notification.permission==='granted')abonnerAlertes().then(()=>v&&rendre(true)).catch(()=>{});
