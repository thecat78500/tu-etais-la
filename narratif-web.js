'use strict';
(()=>{const $=id=>document.getElementById(id),ADMIN='https://serteksa.ddns.net/webhook/tu-etais-la/organisateur',REGIE='https://serteksa.ddns.net/webhook/tu-etais-la/regie',CONNEXION='https://serteksa.ddns.net/webhook/tu-etais-la/connexion',ECRAN='https://serteksa.ddns.net/webhook/tu-etais-la/ecran',stock='tu-etais-la-organisateur-v1';let cle='',modeCode=false,association=null,data=null,busy=false,timer,ctx,bus,busEffets,effets=true,bruitTimer,filtreFond,ambiance=false,ring,queue=[],joue=false,nonce=0,sonScene='',videosEtat={},archiveChoisie=null,archiveScene='',regieOuverte=false,commandeEnAttente=null;const phases={accueil:'Inscription des joueurs',discussion:'Écoutez, recevez vos indices et discutez',choix:'Décisions secrètes',resultat:'La maison réagit',fin:'Dénouement'};
const media=u=>{u=u?.replace(/\/(reserve-porte-video-v2|fin-0[345]-[a-z]+-v2)\.png$/,'/$1.webp').replace('/boitier-retour-photo-v1.png','/boitier-retour-photo-v1.jpg').replace('/audio/fin-porte-2.mp3','/audio/fin-porte-2.MP3');return u?.startsWith('/')?new URL('.'+u,document.baseURI).href:u;};
const delaiAbort=ms=>{
 const c=new AbortController();setTimeout(()=>c.abort(),ms);return c.signal;
};
const delaiConnexion=45000;
const interrompu=(err,signal)=>signal.aborted||err?.name==='AbortError'||err?.name==='TimeoutError';
const hex=()=>[...crypto.getRandomValues(new Uint8Array(32))].map(v=>v.toString(16).padStart(2,'0')).join('');
const node=(t,tag='p')=>{const n=document.createElement(tag);n.textContent=t;return n;};
function texteBouton(id,t){const n=$(id).querySelector('.dock-titre');if(n)n.textContent=t;else $(id).textContent=t;}
function signal(t){$('connexion-etat').textContent=t;}
let actualisationDemandee=false;const demanderEtat=()=>{if(busy){actualisationDemandee=true;return;}requete();};
const liaison=new window.LiaisonDirecte({statut:signal,change:b=>{if(Number(b.revision)>Number(data?.jeu?.revision??-1))demanderEtat();},pret:(b,reprise)=>{if(reprise||Number(b.revision)>Number(data?.jeu?.revision??-1))demanderEtat();}});
function synchroniserDirect(){const p=data?.partie,cleDirecte=data?.ipad?.cle||association?.cle;if(!p||!cleDirecte||data?.jeu?.phase==='fin'||document.hidden){liaison.arreter();return;}liaison.abonner('https://serteksa.ddns.net/jeu-direct/events/'+p.code,cleDirecte);}

function jetonValide(j){try{const p=String(j).split('.')[0].replace(/-/g,'+').replace(/_/g,'/'),c=JSON.parse(decodeURIComponent(escape(atob(p+'='.repeat((4-p.length%4)%4)))));return typeof c.e==='number'&&c.e>Date.now();}catch(e){return false;}}
function fermerSession(){liaison.arreter();cle='';modeCode=false;data=null;try{localStorage.removeItem(stock);}catch(e){}document.body.classList.remove('partie-ouverte','regie-affichee');$('regie').hidden=true;$('plateau-narratif').hidden=true;$('acces').hidden=false;clearTimeout(timer);$('notifications-regie').open=false;rendreNotifications();}
 function memoriser(){try{if($('memoriser').checked&&cle)localStorage.setItem(stock,JSON.stringify(modeCode?{version:1,cle}:{version:2,jeton:cle}));else localStorage.removeItem(stock);}catch{}}
async function requete(action='etat',extra={}){if(busy){if(action!=='etat'){commandeEnAttente={action,extra};signal('Demande en attente de synchronisation…');}return;}busy=true;if(action!=='etat')desactiver(true);clearTimeout(timer);const limite=delaiAbort(action==='etat'&&!data?delaiConnexion:20000);try{const b=cle?{action,...(data?.partie?{partie:data.partie.code}:{}),...(action==='etat'?{}:{requete_id:crypto.randomUUID(),revision:data?.jeu?.revision,acte:data?.jeu?.acte,phase:data?.jeu?.phase}),...extra}:association;if(!b)throw Error('Connecte la régie ou associe un écran.');const r=await fetch(cle?(modeCode?ADMIN:REGIE):ECRAN,{method:'POST',headers:{'Content-Type':'application/json',...(cle?{Authorization:'Bearer '+cle}:{})},body:JSON.stringify(b),credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',signal:limite});if(r.status===401||r.status===403){if(cle){const code=modeCode;fermerSession();const m=code?'Code d’accès refusé. Utilise ton identifiant et ton mot de passe.':'Session expirée. Reconnecte-toi avec ton identifiant et ton mot de passe.';$('login-erreur').textContent=m;throw Error(m);}throw Error('Accès refusé.');}const t=await r.text();let retour;try{retour=JSON.parse(t);}catch{throw Error('Le serveur n’a pas renvoyé l’état attendu.');}if(!r.ok||!retour.ok)throw Error(retour.erreur||'Accès refusé ou serveur indisponible.');data=retour;if(['demarrer','ouvrir','clore','suivant','creer'].includes(action))regieOuverte=false;if(action==='fin')regieOuverte=true;if(action!=='etat')$('retour').textContent=action==='creer'?'Partie créée. Le lien d’inscription est prêt.':'';rendre();signal('Partie synchronisée');}catch(e){const m=interrompu(e,limite)?'Le serveur de la partie n’a pas répondu à temps. Réessaie.':e.message;$('retour').textContent=m;if(cle&&!data&&$('regie').hidden)$('login-erreur').textContent='Connexion acceptée. Impossible de charger la partie : '+m;signal('Synchronisation interrompue');}finally{busy=false;desactiver(false);if(commandeEnAttente){const suivante=commandeEnAttente;commandeEnAttente=null;requete(suivante.action,suivante.extra);return;}if(actualisationDemandee){actualisationDemandee=false;requete();}}}
function desactiver(v){for(const id of ['creer','commencer','ouvrir','clore','suivant','pause','terminer','fictifs','retirer-fictifs'])$(id).disabled=v;if(v)return;if(!data?.jeu){for(const id of ['commencer','ouvrir','clore','suivant','pause','terminer','fictifs','retirer-fictifs'])$(id).disabled=true;return;}const p=data.jeu,complet=data.partie.inscrits===data.partie.nombre_joueurs;$('creer').disabled=p.phase!=='fin';$('commencer').disabled=p.phase!=='accueil'||!complet;$('ouvrir').disabled=p.phase!=='discussion';$('clore').disabled=p.phase!=='choix'||(p.recus<data.partie.nombre_joueurs&&!$('forcer').checked);$('suivant').disabled=p.phase!=='resultat';$('pause').disabled=['accueil','fin'].includes(p.phase);$('fictifs').disabled=p.phase!=='accueil'||complet;$('retirer-fictifs').disabled=p.phase!=='accueil'||!(data.partie.fictifs>0);$('terminer').disabled=p.phase==='fin';}
let coupureCle=null;
function atmosphere(p){
 const r=document.documentElement.style,verrou=p.jauges.verrou,peur=p.fin?({1:.05,2:1,3:.5,4:1,5:.6}[p.fin.issue]??.5):p.phase==='accueil'?.45:Math.min(1,Math.max(0,(4-verrou)/4));
 r.setProperty('--peur',peur.toFixed(2));r.setProperty('--proche',(Math.min(5,p.jauges.sally)/5).toFixed(2));
 document.body.dataset.peur=peur>=.75?'extreme':peur>=.5?'forte':peur>=.25?'moyenne':'basse';document.body.dataset.fin=p.fin?String(p.fin.issue):'';
 const cle=p.acte+':'+p.phase;
 if(coupureCle!==null&&coupureCle!==cle&&!document.body.classList.contains('regie-affichee')){const pl=$('plateau-narratif');pl.classList.remove('coupure');void pl.offsetWidth;pl.classList.add('coupure');setTimeout(()=>pl.classList.remove('coupure'),1300);}
 coupureCle=cle;
 const zone=$('pastilles'),n=p.joueurs.length;zone.hidden=p.phase!=='choix';
 if(!zone.hidden){if(zone.children.length!==n)zone.replaceChildren(...p.joueurs.map(()=>document.createElement('i')));[...zone.children].forEach((e,i)=>e.classList.toggle('allumee',i<p.recus));zone.setAttribute('role','img');zone.setAttribute('aria-label',p.recus+' réponse'+(p.recus>1?'s':'')+' sur '+n);}
}
function rendre(){synchroniserDirect();const p=data.jeu,partie=data.partie;const enJeu=!!p&&p.phase!=='accueil'&&!p.arretee;document.body.classList.toggle('partie-ouverte',enJeu&&!regieOuverte);document.body.classList.toggle('regie-affichee',!!p&&regieOuverte&&!!cle);document.body.dataset.phase=p?.phase||'hors-partie';$('retour-plateau').hidden=!enJeu;$('ouvrir-regie').hidden=!cle;$('acces').hidden=!!(cle||association);$('regie').hidden=!cle;$('plateau-narratif').hidden=!p;rendreNotifications();if(!p){$('invitation').hidden=true;$('aide-regie').textContent='Choisis le nombre de joueurs et crée une partie.';return;}
 $('code-partie').textContent='PARTIE '+partie.code;$('phase').textContent=(p.arretee?'Partie arrêtée':phases[p.phase])+(p.phase==='choix'?' · '+p.recus+'/'+partie.nombre_joueurs+' réponses':'');$('numero').textContent=p.phase==='accueil'?'AVANT LE PREMIER APPEL':p.phase==='fin'?'LA LIAISON SE REFERME':'ÉVÉNEMENT '+(p.acte+1)+' / 5';$('titre').textContent=p.arretee?'La partie est arrêtée.':p.fin?.titre|| (p.phase==='accueil'?'La maison vous attend.':p.scene.titre);$('situation').textContent=p.arretee?'Tu peux préparer une nouvelle partie avec les mêmes personnes.':p.fin?.texte||(p.phase==='accueil'?'Chaque invité entre avec son téléphone grâce au lien ou au QR code. L’organisateur lance le premier événement lorsque tout le monde est inscrit.':p.scene.texte);$('risque').textContent=p.phase==='accueil'||p.phase==='fin'?'':p.scene.enjeu;
 const image=media(p.fin?.image||p.scene.image);if($('scene-photo').getAttribute('src')!==image)$('scene-photo').src=image;$('scene-photo').alt='Illustration : '+(p.fin?.titre||p.scene.titre);const archiveKey=partie.code+':'+p.acte+':'+Boolean(p.fin);if(archiveScene!==archiveKey){archiveScene=archiveKey;archiveChoisie=null;}const stamp=partie.code+':'+p.acte+':'+p.phase;const video=archiveChoisie?.url||p.fin?.video||videosEtat[stamp]||p.scene.video;$('archive').hidden=!video;if(video&&$('video').getAttribute('src')!==media(video)){$('video').pause();$('video').src=media(video);$('archive').open=false;}$('video-titre').textContent=archiveChoisie?archiveChoisie.titre:p.fin?'Voir la conclusion':videosEtat[stamp]?'La porte maintenant':p.scene.videoTitre||'Voir l’archive — événement passé';
 $('archives-liens').replaceChildren(...(p.archives||[]).map(a=>{const b=node(a.titre,'button');b.onclick=()=>{archiveChoisie=a;$('video').pause();$('video').src=media(a.url);$('video-titre').textContent='Archive : '+a.titre;$('archive').hidden=false;$('archive').open=true;};return b;}));$('dossier-archives').hidden=!(p.archives||[]).length;
 $('progression-evenements').replaceChildren(...['I','II','III','IV','V'].map((t,i)=>{const li=node(t,'li');li.className=p.phase==='accueil'?'':p.phase==='fin'||i<p.acte?'termine':i===p.acte?'courant':'';li.setAttribute('aria-label','Événement '+(i+1)+(li.className==='termine'?' terminé':li.className==='courant'?' en cours':' à venir'));return li;}));$('trace-photo').textContent=p.fin?.texte||'La porte derrière le panneau. Vos décisions peuvent ramener Sally… ou ouvrir le passage à une autre présence.';
 $('jauge-sally').value=p.jauges.sally;$('jauge-verrou').value=p.jauges.verrou;$('jauge-verrou').classList.toggle('danger',p.jauges.verrou<=1);atmosphere(p);$('sally-label').textContent=['Non localisée','Voix lointaine','Elle repère votre côté','Elle se rapproche','Tout près du passage','À portée du passage'][p.jauges.sally];$('verrou-label').textContent=['Protection rompue','Sur le point de céder','La présence force','Verrou fragilisé','Verrou solide'][p.jauges.verrou];
 $('coups-section').hidden=p.acte!==2||['accueil','fin'].includes(p.phase);$('coups-texte').textContent=p.scene.coups?'Vous entendez '+p.scene.coups+' coups.':'';$('options').replaceChildren(...(!['accueil','fin'].includes(p.phase)?Object.values(p.scene.actions).map(v=>node(v)):[]));$('resultat').replaceChildren();if(p.resultat&&!p.arretee){$('resultat').append(node(p.resultat.egalite?'Égalité : vous attendez.':'Décision : '+p.scene.actions[p.resultat.decision],'strong'));for(const [a,n]of Object.entries(p.resultat.comptes))$('resultat').append(node(n+' personne'+(n!==1?'s':'')+' · '+(a==='absents'?'Sans réponse':p.scene.actions[a]),'small'));$('resultat').append(node(p.resultat.texte));for(const e of p.resultat.effets)$('resultat').append(node(e,'small'));}
 {const cleRev=JSON.stringify(p.fin?.revelation||[]);if($('revelation').dataset.cle!==cleRev){$('revelation').dataset.cle=cleRev;$('revelation').replaceChildren(...(p.fin?.revelation||[]).length?[node('Les masques tombent','h3'),...p.fin.revelation.map(j=>{const n=document.createElement('p');n.append(node(j.prenom,'strong'),node(j.role,'span'),node({sally:'Allié de Sally',entite:'Allié de l’entité',independant:'Indépendant'}[j.camp],'em'),node(j.gagne?'Victoire':'Défaite','b'));n.className='camp-'+j.camp+(j.gagne?' gagne':' perdu');return n;})]:[]);}}$('joueurs').replaceChildren(...p.joueurs.map(j=>node(j.prenom,'span')));$('pause').textContent=p.pause?'Reprendre les murmures':'Mettre en pause les murmures';$('aide-regie').textContent=p.phase==='accueil'?partie.inscrits+' / '+partie.nombre_joueurs+' personnes inscrites'+(partie.fictifs?' dont '+partie.fictifs+' fictive'+(partie.fictifs>1?'s':''):'')+'.':p.phase==='discussion'?'Écoutez l’appel, demandez vos indices sur vos téléphones puis discutez. Ouvre les choix lorsque tout le monde est prêt.':p.phase==='choix'?'Chacun choisit sur son téléphone. Les choix peuvent être modifiés jusqu’à clôture.':p.phase==='resultat'?'Confrontez vos déclarations aux conséquences, puis passez à la suite.':'La partie est terminée. Tu peux rejouer avec une nouvelle répartition.';
 $('invitation').hidden=!cle||!data.invitation||p.phase!=='accueil';if(!$('invitation').hidden){rendreSalon(partie,p);}
 const sonCle=partie.code+':'+p.acte+':'+p.phase;if(sonScene!==sonCle){sonScene=sonCle;niveaux();programmerBruit();}if(p.phase==='resultat'&&!Object.hasOwn(videosEtat,stamp)){videosEtat[stamp]=false;const nom=/gratte|poussée|fissure/.test(p.resultat?.texte||'')?'A01_PORTE_VIBRE.mp4':'A01_VERROU_TIENT.mp4';const u='/assets/preuves/affaire-01/narratif-v1/'+nom;disponible(u).then(ok=>{if(ok){videosEtat[stamp]=u;if(!archiveChoisie&&data?.partie?.code+':'+data?.jeu?.acte+':'+data?.jeu?.phase===stamp){$('archive').hidden=false;$('video').src=media(u);$('video-titre').textContent='La porte maintenant';}}});}const id=partie.code+':'+p.acte+':'+(p.fin?'fin':'scene');if($('appel').dataset.scene!==id){$('appel').dataset.scene=id;texteBouton('appel',p.fin?'Réécouter':'Recevoir l’appel');$('sujet-appel').textContent=p.fin?'LA CONCLUSION':'SALLY · ÉVÉNEMENT '+(p.acte+1);$('note-son').textContent='Appuie sur le bouton d’appel pour faire sonner la liaison de Sally. Les indices privés restent sur les téléphones.';}
}
const typesNotification={
 test:'Envoyer une alerte de test',appel:'Relancer l’appel de Sally',vocal:'Rappeler le message vocal',vote:'Rappeler le vote ouvert',message:'Rappeler un nouveau message'
};
const interfaceNotif={contexte:'',liste:'',enCours:false,incertain:null};
const contexteNotif=()=>cle&&data?.partie?JSON.stringify([data.partie.code,data.jeu?.acte,data.jeu?.phase]):'';
function optionsNotif(){
 const type=$('notifs-type').value;
 const n=data?.notifications;
 return cle&&n?.version===1&&Array.isArray(n.destinataires)?n.destinataires.filter(j=>typeof j.id==='string'&&typeof j.prenom==='string').map(j=>({...j,disponible:Array.isArray(j.types)&&j.types.includes(type)})):[];
}
const casesNotif=()=>[...$('notifs-destinataires').querySelectorAll('input:not(:disabled)')];
function boutonsNotif(){
 const cases=casesNotif(),choisis=cases.filter(x=>x.checked);
 $('notifs-tous').disabled=interfaceNotif.enCours||!cases.length;
 $('notifs-tous').textContent=cases.length&&choisis.length===cases.length?'Tout désélectionner':'Tout sélectionner';
 $('notifs-envoyer').disabled=interfaceNotif.enCours||!choisis.length;
 $('notifs-envoyer').textContent=choisis.length?'Envoyer à '+choisis.length+' '+(choisis.length===1?'joueur':'joueurs'):'Envoyer';
}
function rendreNotifications(){
 const contexte=contexteNotif(),select=$('notifs-type'),optionTest=$('notifs-option-test');
 const testDispo=!!optionTest&&data?.notifications?.test===true;
 if(optionTest)optionTest.hidden=optionTest.disabled=!testDispo;
 if((!interfaceNotif.testDispo&&testDispo)||(!testDispo&&select.value==='test'))select.value=testDispo?'test':'appel';
 interfaceNotif.testDispo=testDispo;
 const type=select.value,liste=optionsNotif();
 const change=contexte!==interfaceNotif.contexte;
 if(change){interfaceNotif.contexte=contexte;interfaceNotif.incertain=null;$('notifs-resultat').textContent='';}
 const disponible=!!contexte&&data?.notifications?.version===1;
 $('notifs-envoi').hidden=!disponible;
 const note=!data?.jeu||data.jeu.phase==='fin'?'Crée une partie pour choisir les destinataires.':!disponible?'L’envoi ciblé n’est pas encore activé sur le serveur. Le simulateur reste disponible.':!liste.length?'Aucun téléphone inscrit dans cette partie.':'Seuls les téléphones inscrits et éligibles à cette alerte peuvent être sélectionnés.';
 if($('notifs-aide').textContent!==note)$('notifs-aide').textContent=note;
 const stamp=JSON.stringify([contexte,type,liste]);
 if(interfaceNotif.liste!==stamp){
  const anciens=change?new Set():new Set(casesNotif().filter(x=>x.checked).map(x=>x.value));
  interfaceNotif.liste=stamp;
  $('notifs-destinataires').replaceChildren(...liste.map(j=>{
    const label=document.createElement('label'),input=document.createElement('input');
    input.type='checkbox';input.value=j.id;input.disabled=!j.disponible;input.checked=j.disponible&&anciens.has(j.id);
    label.append(input,node(j.prenom+(j.disponible?'':!j.configure?' · téléphone à reconnecter':type==='test'?' · test indisponible':type==='vote'?' · pas de vote à rappeler':type==='message'?' · pas de message à rappeler':' · pas de vocal de Sally à rappeler'),'span'));
    return label;
  }));
 }
 $('notifs-type').disabled=interfaceNotif.enCours;$('notifs-choix').disabled=interfaceNotif.enCours;
 boutonsNotif();
}
$('notifs-type').addEventListener('change',()=>{
 casesNotif().forEach(x=>{x.checked=false;});$('notifs-resultat').textContent='';rendreNotifications();
});
$('notifs-destinataires').addEventListener('change',boutonsNotif);
$('notifs-tous').onclick=()=>{
 const cases=casesNotif(),cocher=cases.some(x=>!x.checked);
 for(const x of cases)x.checked=cocher;
 boutonsNotif();
};
$('notifs-envoi').onsubmit=async e=>{
 e.preventDefault();
 const contexte=contexteNotif(),type=$('notifs-type').value,jeu=data?.jeu;
 if(!contexte||!jeu||data.notifications?.version!==1||interfaceNotif.enCours||!Object.hasOwn(typesNotification,type))return;
 const ids=casesNotif().filter(x=>x.checked).map(x=>x.value).sort(),choix=optionsNotif().filter(j=>j.disponible&&ids.includes(j.id));
 if(!ids.length||choix.length!==ids.length)return;
 const signature=JSON.stringify([contexte,type,ids]),precedent=interfaceNotif.incertain?.signature===signature;
 if(!confirm((precedent?'Vérifier la demande sans la renvoyer en double ?':typesNotification[type]+' ?')+'\n\nDestinataires : '+choix.map(j=>j.prenom).join(', ')+'.'))return;
 const demande=precedent?interfaceNotif.incertain.id:crypto.randomUUID(),session=cle;
 interfaceNotif.incertain={signature,id:demande};interfaceNotif.enCours=true;rendreNotifications();
 $('notifs-resultat').textContent='Demande en cours…';
 try{
  const r=await fetch(modeCode?ADMIN:REGIE,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+session},body:JSON.stringify({action:'notifier',partie:data.partie.code,acte:jeu.acte,phase:jeu.phase,requete_id:demande,type,destinataires:ids}),credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',signal:delaiAbort(20000)});
  if(cle!==session||contexteNotif()!==contexte)return;
  if(r.status===401||r.status===403){fermerSession();$('login-erreur').textContent='Reconnecte-toi pour envoyer une notification.';return;}
  const t=await r.json();if(cle!==session||contexteNotif()!==contexte)return;
  if(!r.ok||!t.ok){
   if(r.status>=500)throw Error('retour incertain');
   interfaceNotif.incertain=null;$('notifs-resultat').textContent=t.erreur||'Demande refusée.';demanderEtat();return;
  }
  if(t.confirmationNotif?.nombre!==ids.length)throw Error('retour incertain');
  interfaceNotif.incertain=null;
  casesNotif().forEach(x=>{x.checked=false;});
  $('notifs-resultat').textContent=(t.confirmationNotif.doublon?'Demande déjà enregistrée':'Demande enregistrée')+' pour '+ids.length+' '+(ids.length===1?'téléphone':'téléphones')+'. La réception n’est pas confirmée.';
  demanderEtat();
 }catch{
  if(cle===session&&contexteNotif()===contexte)$('notifs-resultat').textContent='Réponse non reçue. Réessaie avec la même sélection pour éviter un doublon.';
 }finally{interfaceNotif.enCours=false;rendreNotifications();}
};
$('deconnexion').addEventListener('click',()=>{$('notifications-regie').open=false;rendreNotifications();});
// La régie reste ouverte derrière le simulateur : aucune navigation et aucun changement de partie.
function installerSimulateur(){
 const simulateur=$('simulateur-regie'),cadreSimulateur=$('simulateur-cadre'),quitter=$('simulateur-quitter');
 if(!simulateur||!cadreSimulateur||!quitter)return;
let canalSimulateur=null,declencheurSimulateur=null;
for(const bouton of document.querySelectorAll('[data-simulateur]')){
 bouton.addEventListener('click',()=>{
  if(!cle||simulateur.open||typeof simulateur.showModal!=='function')return;
  canalSimulateur=crypto.randomUUID();declencheurSimulateur=bouton;
  cadreSimulateur.src='simulateur-notifications.html?v=3&regie=1&type='+bouton.dataset.simulateur+'&canal='+canalSimulateur;
  simulateur.showModal();
 });
}
quitter.onclick=()=>simulateur.close();
simulateur.addEventListener('close',()=>{
 canalSimulateur=null;cadreSimulateur.removeAttribute('src');
 declencheurSimulateur?.focus({preventScroll:true});declencheurSimulateur=null;
});
try{navigator.serviceWorker?.addEventListener('message',e=>{
 if(!simulateur.open||!canalSimulateur||e.data?.type!=='notification-test-regie'||e.data.canal!==canalSimulateur)return;
 cadreSimulateur.contentWindow?.postMessage({type:'ouvrir-notification-test',id:e.data.id},location.origin);
});}catch{/* Le simulateur visuel et la connexion restent disponibles. */}
}


let dernierSalon='';
function rendreSalon(partie,p){
 $('lien-invitation').value=data.invitation;
 $('code-salon').textContent=partie.code;
 $('code-salon').setAttribute('aria-label','Code de la partie : '+partie.code.split('').join(' '));
 try{window.InvitationQR?.render($('qr'),data.invitation);}catch{$('qr').textContent='QR indisponible : utilise le code ou le lien.';}
 const nommes=p.joueurs||[],personnes=partie.inscrits-(partie.fictifs||0);
 const compte=personnes+' / '+partie.nombre_joueurs+' '+(personnes===1?'joueur inscrit':'joueurs inscrits')+(partie.fictifs?' · '+partie.fictifs+' fictif'+(partie.fictifs===1?'':'s'):'');
 if($('salon-compteur').textContent!==compte)$('salon-compteur').textContent=compte;
 const cleSalon=JSON.stringify([partie.code,nommes.map(j=>[j.prenom,!!j.test])]);
 if(cleSalon!==dernierSalon){dernierSalon=cleSalon;$('salon-joueurs').replaceChildren(...nommes.map(j=>node(j.prenom+(j.test?' · fictif':''),'li')));}
}
$('copier-code').onclick=async()=>{
 const code=data?.partie?.code;if(!code)return;
 try{await navigator.clipboard.writeText(code);$('retour').textContent='Code copié : '+code;}
 catch{$('retour').textContent='Code de la partie : '+code;}
};
function revenirAuPlateau(){regieOuverte=false;if(data)rendre();}function ouvrirRegie(){regieOuverte=true;if(document.fullscreenElement)document.exitFullscreen();if(data)rendre();$('regie').scrollIntoView({block:'start'});}$('ouvrir-regie').onclick=ouvrirRegie;$('retour-plateau').onclick=revenirAuPlateau;$('bibliotheque').onclick=()=>{$('archives-dialog').showModal();$('dossier-archives').open=true;};$('fermer-archives').onclick=()=>{$('video').pause();$('archives-dialog').close();};$('examiner-photo').onclick=()=>{$('photo-grande').src=$('scene-photo').src;$('photo-dialog').showModal();};$('fermer-photo').onclick=()=>$('photo-dialog').close();$('archives-dialog').addEventListener('close',()=>$('video').pause());
$('login').onsubmit=async e=>{e.preventDefault();const erreur=$('login-erreur'),bouton=$('login').querySelector('button[type=submit]');erreur.textContent='Connexion à la régie…';bouton.disabled=true;const limite=delaiAbort(delaiConnexion);
 try{const r=await fetch(CONNEXION,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({login:$('id-regie').value.trim(),motdepasse:$('cle-admin').value}),credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',signal:limite});let t=null;try{t=await r.json();}catch(x){}
  if(!r.ok||!t||!t.ok||typeof t.jeton!=='string'){erreur.textContent=(t&&t.erreur)||'Connexion impossible. Réessaie dans un instant.';return;}
  erreur.textContent='Connexion acceptée. Chargement de la partie…';cle=t.jeton;modeCode=false;$('cle-admin').value='';memoriser();try{if($('memoriser').checked)navigator.storage?.persist?.();}catch(x){}requete();
 }catch(err){erreur.textContent=interrompu(err,limite)?'Le serveur de la régie n’a pas répondu à temps. Réessaie.':'La requête n’a pas atteint la régie. Réessaie depuis Safari ou sur un autre réseau.';}finally{bouton.disabled=false;}};
$('login').querySelector('button[type=submit]').disabled=false;
$('connexion-secours').onclick=()=>{const code=$('code-secours').value.trim();if(!code){$('login-erreur').textContent='Saisis l’ancien code d’accès.';return;}$('login-erreur').textContent='';cle=code;modeCode=true;$('code-secours').value='';memoriser();requete();};$('associer').onsubmit=e=>{e.preventDefault();cle='';association={partie:$('code-ecran').value.trim().toUpperCase(),cle:$('cle-ecran').value.trim()};sessionStorage.setItem('sally-ecran-narratif',JSON.stringify(association));requete();};$('creer').onclick=()=>requete('creer',{nombre_joueurs:Number($('nombre').value),scenario_id:1,cle_ecran:hex(),graine_privee:hex()});for(const [id,action]of [['commencer','demarrer'],['ouvrir','ouvrir'],['clore','clore'],['suivant','suivant']])$(id).onclick=()=>{fermerAppel();$('video').pause();requete(action,{forcer:$('forcer').checked});};$('fictifs').onclick=()=>requete('joueurs_test');$('retirer-fictifs').onclick=()=>requete('retirer_joueurs_test');let reglesAudio=null;
$('ecouter-regles').onclick=async()=>{const bouton=$('ecouter-regles'),note=$('regles-note');
 if(reglesAudio&&!reglesAudio.paused){reglesAudio.pause();bouton.textContent='Écouter les règles';return;}
 const urls=['/assets/preuves/affaire-01/narratif-v1/A01_REGLES_BASE.mp3','/assets/preuves/affaire-01/narratif-v1/A01_REGLES_CHUCHOTEMENT.mp3'],dispo=[];
 for(const u of urls){try{const r=await fetch(media(u),{method:'HEAD',cache:'no-store'});if(r.ok)dispo.push(u);}catch(e){}}
 if(!dispo.length){note.textContent='Les règles ne sont pas encore enregistrées. Lisez « Comment jouer » plus bas.';return;}
 let i=0;const lire=()=>{reglesAudio=new Audio(media(dispo[i]));reglesAudio.volume=Number($('volume-voix').value)/100;reglesAudio.onended=()=>{i++;if(i<dispo.length)lire();else{bouton.textContent='Réécouter les règles';note.textContent='';}};reglesAudio.play().catch(()=>{note.textContent='Le son est bloqué : touche à nouveau le bouton.';bouton.textContent='Écouter les règles';});};
 lire();bouton.textContent='Arrêter les règles';note.textContent='';};
$('terminer').onclick=()=>{if(confirm('Terminer cette partie ? Les camps ne seront pas redistribués avant la prochaine partie.'))requete('fin');};$('pause').onclick=()=>requete(data.jeu.pause?'reprendre':'pause');$('forcer').onchange=()=>desactiver(false);$('deconnexion').onclick=()=>{liaison.arreter();cle='';association=null;data=null;document.body.classList.remove('partie-ouverte');localStorage.removeItem(stock);sessionStorage.removeItem('sally-ecran-narratif');$('regie').hidden=true;$('plateau-narratif').hidden=true;$('acces').hidden=false;clearTimeout(timer);fermerAppel();};$('copier').onclick=()=>navigator.clipboard.writeText(data.invitation).then(()=>$('retour').textContent='Lien d’inscription copié.').catch(()=>$('retour').textContent=data.invitation);$('copier-ecran').onclick=()=>{const lien=new URL('ecran.html',location.href);lien.hash=new URLSearchParams(data.ipad).toString();navigator.clipboard.writeText(lien.href).then(()=>$('retour').textContent='Lien du second écran copié. Il ne donne pas accès aux commandes organisateur.').catch(()=>$('retour').textContent=lien.href);};$('plein-ecran').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else $('plateau-narratif').requestFullscreen?.();};
// Réemploi des sons du plateau.js existant : même drone et mêmes huit bruitages.
const bruit={tampon:null};const buffersEffets={};let musiqueOriginale=null,musiqueActive=false,musiqueCherchee=false;
function contexte(){if(ctx)return ctx;ctx=new(window.AudioContext||window.webkitAudioContext)();bus=ctx.createGain();bus.gain.value=0;bus.connect(ctx.destination);busEffets=ctx.createGain();busEffets.connect(ctx.destination);const etat={ctx,bus};
const drone = {noeuds: null,
  demarrer(){
   if(this.noeuds || !etat.ctx) return;
   const c = etat.ctx, sortie = c.createGain(); sortie.gain.value = 0; sortie.connect(etat.bus);
   const filtre = c.createBiquadFilter(); filtre.type = 'lowpass'; filtre.frequency.value = 380; filtre.Q.value = 2; filtre.connect(sortie);
   const sources = [];
   [[55, 'sine', 0.5], [82.6, 'triangle', 0.22], [110.4, 'sine', 0.1]].forEach(([freq, type, niveau]) => {
    const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = freq; g.gain.value = niveau; o.connect(g); g.connect(filtre); sources.push(o); });
   const lfo = c.createOscillator(), lfoGain = c.createGain(); lfo.frequency.value = 0.07; lfoGain.gain.value = 140; lfo.connect(lfoGain); lfoGain.connect(filtre.frequency); sources.push(lfo);
   const tampon = c.createBuffer(1, c.sampleRate * 3, c.sampleRate), donnees = tampon.getChannelData(0); let lisse = 0;
   for(let i = 0; i < donnees.length; i++){ lisse = (lisse + 0.02 * (Math.random() * 2 - 1)) / 1.02; donnees[i] = lisse * 3.5; }
   const bruit = c.createBufferSource(); bruit.buffer = tampon; bruit.loop = true;
   const bande = c.createBiquadFilter(); bande.type = 'bandpass'; bande.frequency.value = 500; bande.Q.value = 0.6;
   const souffle = c.createGain(); souffle.gain.value = 0.3;
   const lfo2 = c.createOscillator(), lfo2Gain = c.createGain(); lfo2.frequency.value = 0.11; lfo2Gain.gain.value = 0.2; lfo2.connect(lfo2Gain); lfo2Gain.connect(souffle.gain);
   bruit.connect(bande); bande.connect(souffle); souffle.connect(sortie); sources.push(bruit, lfo2);
   sources.forEach(s => s.start());
   sortie.gain.setTargetAtTime(0.55, c.currentTime, 2.5);
   this.noeuds = {sortie, sources};
  },
  arreter(){
   if(!this.noeuds) return;
   const {sortie, sources} = this.noeuds; this.noeuds = null;
   try { sortie.gain.setTargetAtTime(0, etat.ctx.currentTime, 0.5); } catch {}
   setTimeout(() => sources.forEach(s => { try { s.stop(); } catch {} }), 2500);
  }};
drone.demarrer();return ctx;}
function tamponBruit(){
  if(bruit.tampon) return bruit.tampon;
  const c = ctx, n = c.sampleRate * 2, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
  for(let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  return bruit.tampon = b;
 }
 function sortieEffets(){return busEffets;}
 const enveloppe = (g, t, attaque, duree, niveau) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(niveau, t + attaque); g.gain.exponentialRampToValueAtTime(0.0001, t + duree); };
 function coup(t, freq, niveau, duree = 0.28){
  const c = ctx, s = sortieEffets(), o = c.createOscillator(), g = c.createGain();
  o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(freq * 0.45, t + duree); o.connect(g); g.connect(s); enveloppe(g, t, 0.008, duree, niveau); o.start(t); o.stop(t + duree + 0.05);
  const n = c.createBufferSource(), f = c.createBiquadFilter(), gn = c.createGain(); n.buffer = tamponBruit(); f.type = 'lowpass'; f.frequency.value = 300;
  n.connect(f); f.connect(gn); gn.connect(s); enveloppe(gn, t, 0.004, 0.12, niveau * 0.6); n.start(t, Math.random(), 0.2);
 }
 function grincement(t, debut, fin, duree, niveau){
  const c = ctx, o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain();
  o.type = 'sawtooth'; o.frequency.setValueAtTime(debut, t); o.frequency.linearRampToValueAtTime(fin, t + duree * 0.5); o.frequency.linearRampToValueAtTime(debut * 1.1, t + duree);
  f.type = 'bandpass'; f.frequency.setValueAtTime(500, t); f.frequency.linearRampToValueAtTime(1100, t + duree); f.Q.value = 6;
  o.connect(f); f.connect(g); g.connect(sortieEffets()); enveloppe(g, t, duree * 0.2, duree, niveau); o.start(t); o.stop(t + duree + 0.05);
 }
 function souffleBref(t, duree, freq, niveau, q = 0.8){
  const c = ctx, n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  n.buffer = tamponBruit(); n.loop = true; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
  n.connect(f); f.connect(g); g.connect(sortieEffets()); enveloppe(g, t, duree * 0.4, duree, niveau); n.start(t, Math.random()); n.stop(t + duree + 0.05);
 }
 function cloche(t){
  const c = ctx;
  [[392, 0.1, 4.2], [392 * 2.76, 0.04, 2.6], [392 * 5.4, 0.02, 1.6]].forEach(([freq, niveau, duree]) => {
   const o = c.createOscillator(), g = c.createGain(); o.frequency.value = freq; o.connect(g); g.connect(sortieEffets()); enveloppe(g, t, 0.01, duree, niveau); o.start(t); o.stop(t + duree + 0.05); });
 }
 const SYNTHESE = {
  craquement: t => { grincement(t, 95, 62, 1.1, 0.2); },
  coups: t => { coup(t, 85, 0.5); coup(t + 0.42, 80, 0.45); if(Math.random() < 0.5) coup(t + 1.1, 90, 0.4); },
  pas: t => { for(let i = 0; i < 6; i++) coup(t + i * 0.62, i % 2 ? 52 : 62, 0.17, 0.18); },
  vent: t => { souffleBref(t, 3.6, 420, 0.32); },
  murmure: t => { for(let i = 0; i < 6; i++) souffleBref(t + i * 0.33, 0.28, 1700 + Math.random() * 800, 0.05, 5); },
  horloge: t => { for(let i = 0; i < 8; i++) souffleBref(t + i * 0.5, 0.04, 3500, 0.14, 8); },
  porte: t => { grincement(t, 230, 150, 1.6, 0.13); coup(t + 1.5, 70, 0.3); },
  cloche: t => cloche(t),
  // Sceau ouvert : un verrou qui claque, puis une grave résonance.
  'sceau-ouvert': t => { coup(t, 110, 0.6, 0.3); const c = ctx, o = c.createOscillator(), g = c.createGain(); o.type = 'square'; o.frequency.value = 1800; o.connect(g); g.connect(sortieEffets()); enveloppe(g, t + 0.1, 0.002, 0.03, 0.12); o.start(t + 0.1); o.stop(t + 0.16);
   [[73.4, 0.16, 2.4], [110, 0.08, 1.9]].forEach(([freq, niveau, duree]) => { const p = c.createOscillator(), q = c.createGain(); p.frequency.value = freq; p.connect(q); q.connect(sortieEffets()); enveloppe(q, t + 0.2, 0.3, duree, niveau); p.start(t + 0.2); p.stop(t + 0.2 + duree + 0.05); }); },
  // Indice découvert : deux notes claires qui montent, comme un éclat de verre.
  'indice-decouvert': t => { const c = ctx; [[659.3, 0], [987.8, 0.16]].forEach(([freq, decalage]) => { const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = freq; o.connect(g); g.connect(sortieEffets()); enveloppe(g, t + decalage, 0.01, 1.5, 0.13); o.start(t + decalage); o.stop(t + decalage + 1.55); }); },
  // Pouvoir révélé à la table : trois notes qui s'étirent, comme une présence qui se manifeste.
  // L'entité s'approche : deux coups sourds, un grincement lent, un souffle froid.
  approche: t => { coup(t, 70, 0.5, 0.28); coup(t + 0.55, 64, 0.55, 0.3); grincement(t + 1, 120, 70, 1.5, 0.12); souffleBref(t, 2.4, 320, 0.12, 2); },
  gravure: t => { grincement(t, 600, 250, 1.1, 0.1); souffleBref(t, 1.4, 1100, 0.06, 2); },
  pouvoir: t => { const c = ctx; [[293.7, 0], [440, 0.22], [587.3, 0.44]].forEach(([freq, decalage]) => { const o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.value = freq; o.connect(g); g.connect(sortieEffets()); enveloppe(g, t + decalage, 0.05, 2.2, 0.12); o.start(t + decalage); o.stop(t + decalage + 2.3); }); souffleBref(t, 2.4, 900, 0.1, 2); }
 };
async function effetExistant(id){if(!ctx||!effets)return;let b=buffersEffets[id];if(b===undefined){b=null;for(const ext of ['wav','mp3','m4a','ogg']){try{const r=await fetch(media('/assets/audio/effets/'+id+'.'+ext),{cache:'no-store'});if(r.ok&&/audio|octet|mpeg|ogg|wav|wave/.test(r.headers.get('content-type')||'')){b=await ctx.decodeAudioData(await r.arrayBuffer());break;}}catch{}}buffersEffets[id]=b;}if(!effets||joue||$('appel-dialog').open||data?.jeu?.acte===2)return;if(b){const source=ctx.createBufferSource();source.buffer=b;source.connect(busEffets);source.start();}else SYNTHESE[id]?.(ctx.currentTime);}
async function retrouverMusique(){if(musiqueCherchee)return;musiqueCherchee=true;for(const fichier of ['ambiance.mp3','ambiance.wav']){try{const url=media('/assets/audio/'+fichier),r=await fetch(url,{method:'HEAD',cache:'no-store'});if(!r.ok)continue;musiqueOriginale=new Audio(url);musiqueOriginale.loop=true;musiqueOriginale.preload='none';if(ambiance){await musiqueOriginale.play();musiqueActive=true;niveaux();}return;}catch{musiqueOriginale=null;musiqueActive=false;}}}
function programmerBruit(){clearTimeout(bruitTimer);if(!ctx||!effets||!ambiance||!data?.jeu||['accueil','fin'].includes(data.jeu.phase))return;const a=data.jeu.acte,delais=a<2?[35000,75000]:a<4?[25000,55000]:[15000,40000];bruitTimer=setTimeout(()=>{if(!joue&&!$('appel-dialog').open&&data?.jeu?.acte!==2){const choix=['craquement','vent','pas','horloge','porte','cloche'];effetExistant(choix[Math.floor(Math.random()*choix.length)]);}programmerBruit();},delais[0]+Math.random()*(delais[1]-delais[0]));}

function niveaux(){if(ctx){busEffets.gain.setTargetAtTime(effets?Number($('volume-effets').value)/100:0,ctx.currentTime,.15);}if(musiqueOriginale)musiqueOriginale.volume=ambiance?Number($('volume-ambiance').value)/100*(joue||$('appel-dialog').open?.06:.3):0;if(ctx)bus.gain.setTargetAtTime(ambiance&&!musiqueActive?Number($('volume-ambiance').value)/100*(joue||$('appel-dialog').open?.06:.3):0,ctx.currentTime,.3);$('voix').volume=Number($('volume-voix').value)/100;}
$('ambiance').onclick=async()=>{await contexte().resume();ambiance=!ambiance;texteBouton('ambiance',ambiance?'Ambiance active':'Ambiance coupée');$('ambiance').setAttribute('aria-pressed',String(ambiance));niveaux();programmerBruit();if(ambiance){retrouverMusique();if(musiqueOriginale)musiqueOriginale.play().then(()=>{musiqueActive=true;niveaux();}).catch(()=>{musiqueActive=false;niveaux();});}else musiqueOriginale?.pause();};$('volume-ambiance').oninput=memoVolumes;$('volume-voix').oninput=memoVolumes;$('volume-effets').oninput=memoVolumes;$('effets').onclick=async()=>{await contexte().resume();effets=!effets;$('effets').textContent=effets?'Bruitages activés':'Bruitages coupés';niveaux();programmerBruit();};
function memoVolumes(){niveaux();try{localStorage.setItem('sally-mixage-v1',JSON.stringify(['volume-ambiance','volume-effets','volume-voix'].map(id=>Number($(id).value))));}catch{}}try{const v=JSON.parse(localStorage.getItem('sally-mixage-v1')||'null');if(Array.isArray(v))['volume-ambiance','volume-effets','volume-voix'].forEach((id,i)=>{if(Number.isFinite(v[i])&&v[i]>=0&&v[i]<=100)$(id).value=v[i];});}catch{}
function pulse(freq,debut,duree,niveau,appel=false){const c=contexte(),o=c.createOscillator(),g=c.createGain();o.frequency.setValueAtTime(freq,debut);o.frequency.exponentialRampToValueAtTime(freq*.5,debut+duree);g.gain.setValueAtTime(.0001,debut);g.gain.exponentialRampToValueAtTime(Math.max(.0001,niveau*(appel?Number($('volume-voix').value)/100:1)),debut+.01);g.gain.exponentialRampToValueAtTime(.0001,debut+duree);o.connect(g);g.connect(appel?c.destination:busEffets);o.start(debut);o.stop(debut+duree+.02);}
$('coups').onclick=async()=>{await contexte().resume();for(let i=0;i<data.jeu.scene.coups;i++)coup(ctx.currentTime+i*.55,85,.5,.28);};
function fermerAppel(){nonce++;clearInterval(ring);queue=[];joue=false;$('voix').pause();if($('appel-dialog').open)$('appel-dialog').close();niveaux();}
$('appel').onclick=async()=>{if(!data?.jeu)return;await contexte().resume();$('video').pause();nonce++;$('voix').pause();$('voix').hidden=true;$('appel-phase').textContent='Appel entrant';$('appel-etat').textContent='La ligne sonne…';$('decrocher').disabled=false;$('appel-dialog').showModal();const sonner=()=>{pulse(440,ctx.currentTime,.2,.025,true);pulse(440,ctx.currentTime+.35,.2,.025,true);};clearInterval(ring);sonner();ring=setInterval(sonner,2300);niveaux();};
async function disponible(url){try{const r=await fetch(media(url),{method:'HEAD',cache:'no-store',signal:delaiAbort(6000)});return r.ok;}catch{return false;}}
async function lireSuite(){if(!queue.length){joue=false;$('appel-phase').textContent='Liaison terminée';$('appel-etat').textContent='Raccrochez puis consultez vos téléphones.';niveaux();return;}const url=queue.shift();$('voix').src=media(url);$('voix').hidden=false;joue=true;$('appel-phase').textContent='Liaison en cours';niveaux();await $('voix').play().catch(()=>{$('appel-etat').textContent='Appuie sur Lecture pour continuer la liaison.';});}
$('decrocher').onclick=async()=>{clearInterval(ring);const courant=nonce,p=data.jeu;$('decrocher').disabled=true;$('appel-etat').textContent='Connexion à la liaison…';queue=[];const principal=p.fin?.audio||p.appel?.url;if(principal&&await disponible(principal))queue.push(principal);else $('note-son').textContent='L’enregistrement de cet appel est encore à créer ou publier. Le déroulement reste indiqué à l’écran.';if(p.interruption?.url&&await disponible(p.interruption.url))queue.push(p.interruption.url);if(courant!==nonce)return;if(queue.length)await lireSuite();else{$('appel-phase').textContent='Enregistrement en préparation';$('appel-etat').textContent=p.fin?.texte||p.scene.texte;}};
$('voix').addEventListener('ended',lireSuite);$('voix').addEventListener('error',()=>{$('appel-etat').textContent='La liaison est interrompue. Tu peux réessayer ou continuer avec les indications à l’écran.';joue=false;niveaux();});$('raccrocher').onclick=fermerAppel;$('appel-dialog').addEventListener('cancel',e=>{e.preventDefault();fermerAppel();});$('video').addEventListener('play',()=>{joue=true;niveaux();});$('video').addEventListener('pause',()=>{joue=false;niveaux();});
document.addEventListener('visibilitychange',()=>{if(document.hidden)liaison.arreter();else if(cle||association)requete();});window.addEventListener('pagehide',()=>{liaison.arreter();clearTimeout(timer);clearTimeout(bruitTimer);fermerAppel();musiqueOriginale?.pause();ctx?.close();});
try{const h=new URLSearchParams(location.hash.slice(1));if(h.has('partie')&&h.has('cle')){association={partie:h.get('partie'),cle:h.get('cle')};sessionStorage.setItem('sally-ecran-narratif',JSON.stringify(association));history.replaceState(null,'',location.pathname);requete();}else{const a=JSON.parse(sessionStorage.getItem('sally-ecran-narratif')||'null'),c=JSON.parse(localStorage.getItem(stock)||'null');if(c?.version===2&&typeof c.jeton==='string'&&jetonValide(c.jeton)){cle=c.jeton;modeCode=false;$('memoriser').checked=true;requete();}else if(c?.version===1&&typeof c.cle==='string'){cle=c.cle;modeCode=true;$('memoriser').checked=true;requete();}else if(c){try{localStorage.removeItem(stock);}catch(x){}}else if(a){association=a;requete();}}}catch{}
try{installerSimulateur();}catch{/* Le parcours de connexion ne dépend pas du simulateur. */}
})();



