'use strict';
// Téléphone d’un joueur : ses messages et ses boutons, rien de ceux des autres.
(()=>{
// Écran d’un robot, affiché par la page robots : sa propre mémoire et son jeton, sans son.
const ROBOT=(v=>/^[a-f0-9]{32}$/.test(v)?v:'')(new URL(location.href).searchParams.get('robot')||'');
const $=id=>document.getElementById(id),API='https://srv1396197.hstgr.cloud/webhook/tu-etais-la/joueur',DIRECT='https://srv1396197.hstgr.cloud/jeu-direct/events/',CAMERAS='https://srv1396197.hstgr.cloud/prototypes/maquette-joueur.html#releve=',ALERTES='https://srv1396197.hstgr.cloud/api/jeu/',SALLY='https://srv1396197.hstgr.cloud/webhook/tu-etais-la/sally',QUESTIONS=10,STOCK='tu-etais-la-joueur-v1'+(ROBOT?'-robot-'+ROBOT:'');
let memoire={};try{memoire=JSON.parse(localStorage.getItem(STOCK))||{};}catch{}
if(ROBOT&&!memoire.jeton)memoire={jeton:ROBOT,sons:false};
const hasard=v=>/^[a-f0-9]{32}$/.test(v)?v:[...crypto.getRandomValues(new Uint8Array(16))].map(o=>o.toString(16).padStart(2,'0')).join('');
// shortcut: un téléphone qui perd sa mémoire ne retrouve pas sa place en cours de partie ; prévoir « libérer la place » en régie si cela arrive.
function codePartie(v){
 const c=String(v||'').trim().toUpperCase().replace(/[\s-]+/g,'');
 return /^[A-Z0-9]{7}$/.test(c)?'M'+c:/^M[A-Z0-9]{7}$/.test(c)?c:'';
}
const jeton=hasard(memoire.jeton),alerte=hasard(memoire.alerte),urlEntree=new URL(location.href),lien=codePartie(urlEntree.searchParams.get('partie')),lus=new Set(Array.isArray(memoire.lus)?memoire.lus:[]),sonnes=new Set(Array.isArray(memoire.sonnes)?memoire.sonnes:[]),manques=new Set(Array.isArray(memoire.manques)?memoire.manques:[]);
const enApp=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const partieGardee=codePartie(memoire.partie),ancienneAdresse=codePartie(memoire.lienDemarrage||memoire.lien);
const lienDemarrage=ancienneAdresse||(enApp?lien:'');
const invitation=enApp&&partieGardee&&lien===ancienneAdresse?'':lien;
let partie=invitation||partieGardee,etat=null,lecture=false,aRelire=false,agit=false,menu=null,prevu=0,filDe='',vus=new Set(),premier=true,moment='',son=null,sonnerie=0,appele=null,enLigne=false,chrono=0,aLire=[],aSonner=null,coupure=0,aConfirmer='',voteOuvert=false,onglet=0,alertes=false,travailleur=null;
let codeVerifie=!!invitation,entreeOccupee=false;
$('sons').checked=memoire.sons!==false;
if(typeof memoire.prenom==='string')$('prenom').value=memoire.prenom.slice(0,20);
// L’icône des prochaines installations doit ouvrir l’app, pas le lien d’une invitation.
if(urlEntree.searchParams.has('partie')){
 urlEntree.searchParams.delete('partie');
 try{history.replaceState(null,'',urlEntree.pathname+urlEntree.search+urlEntree.hash);}catch{}
}
const garder=()=>{try{localStorage.setItem(STOCK,JSON.stringify({jeton,partie,alerte,lienDemarrage,prenom:memoire.prenom||'',sons:$('sons').checked,lus:[...lus].slice(-200),sonnes:[...sonnes].slice(-100),manques:[...manques].slice(-50),sally:memoire.sally||null}));}catch{}};
const el=(tag,texte,classe)=>{const n=document.createElement(tag);if(texte!=null)n.textContent=texte;if(classe)n.className=classe;return n;};
const avis=t=>{($('menu-actions').open?$('avis-actions'):$('avis')).textContent=t||'';};
let voteLocal=null;
function retourVote(t,statut=''){
 const e=$('avis');e.textContent=t;e.dataset.vote=statut;e.classList.remove('scellement');
 if(statut==='confirme'){void e.offsetWidth;e.classList.add('scellement');}
}
const sansLien=t=>t.replace(/\n?Voir les images : \S+/,'');
const vibrer=m=>{if($('sons').checked)navigator.vibrate?.(m);};

// Visible seulement tant que le pouce (ou Espace / Entrée) reste appuyé.
function maintenir(b,f){
 b.addEventListener('pointerdown',e=>{try{b.setPointerCapture(e.pointerId);}catch{}f(true);});
 for(const n of ['pointerup','pointercancel','lostpointercapture','blur'])b.addEventListener(n,()=>f(false));
 b.addEventListener('keydown',e=>{if((e.key===' '||e.key==='Enter')&&!e.repeat){e.preventDefault();f(true);}});
 b.addEventListener('keyup',()=>f(false));b.addEventListener('contextmenu',e=>e.preventDefault());
}

async function appel(action,plus={},idVote){
 const corps={partie,jeton,action,...plus};if(action!=='etat')corps.requete_id=idVote||crypto.randomUUID();
 // Le même identifiant à chaque essai : la demande n’est appliquée qu’une fois.
 for(let essai=0;;essai++){
  if(idVote&&navigator.onLine===false)throw Error('Connexion interrompue.');
  let b=null;try{const r=await fetch(API,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(corps),cache:'no-store',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(idVote?8500:20000)});b=await r.json();}catch{}
  if(b?.ok)return b;
  if(b?.erreur&&!/Une autre action/.test(b.erreur)||essai>=(idVote?1:5))throw Error(b?.erreur||'La maison ne répond pas. Réessaie.');
  await new Promise(r=>setTimeout(r,250+Math.random()*500*(essai+1)));
 }
}
function appliquer(b){if(b.partie!==partie||etat?.inscrit&&(!b.inscrit||b.revision<etat.revision))return;const avant=etat?.revision;etat=b;
 if(b.inscrit&&typeof b.moi?.prenom==='string'&&memoire.prenom!==b.moi.prenom){memoire.prenom=b.moi.prenom;$('prenom').value=b.moi.prenom;garder();}
 rendre();if(b.inscrit&&b.revision!==avant)vu();}
async function relire(){
 if(!partie)return rendre();if(lecture){aRelire=true;return;}lecture=true;
 const demandee=partie;
 try{const resultat=await appel('etat',Number.isSafeInteger(reveil?.date)?{reprise_appel:reveil.date}:{});if(partie===demandee){appliquer(resultat);$('lien').textContent='';}}
 catch(e){if(partie===demandee){
  $('lien').textContent=e.message;
  if(/Partie inconnue/.test(e.message)&&!etat?.inscrit){
   partie='';codeVerifie=false;etat=null;$('code').value=demandee;garder();rendre();
   $('erreur-entree').textContent='Ce code ne correspond pas à une partie. Vérifie le code sur l’iPad.';
  }
 }}
 finally{lecture=false;if(aRelire){aRelire=false;relire();}}
}
// Étale les lectures : dix téléphones ne frappent pas n8n à la même milliseconde.
const bientot=()=>{if(!prevu)prevu=setTimeout(()=>{prevu=0;relire();},150+Math.random()*1400);};
const liaison=new window.LiaisonDirecte({statut:t=>{$('lien').textContent=t==='Liaison en direct'?'':t;},change:b=>{if(Number(b.revision)>Number(etat?.revision??-1))bientot();},pret:(b,reprise)=>{if(reprise||Number(b.revision)>Number(etat?.revision??-1))bientot();}});
async function agir(action,plus){
 if(agit)return false;agit=true;document.body.classList.add('envoi');avis('');
 try{const b=await appel(action,plus);const sous=b.boutons?.some(x=>/:(chu:|chuno|target:|emprise:)/.test(x.data));menu=sous?{acte:b.jeu.acte,liste:b.boutons}:null;appliquer(b);avis(b.reponse);return true;}
 catch(e){avis(e.message);menu=null;relire();return false;}
 finally{agit=false;document.body.classList.remove('envoi');delete $('boutons').dataset.cle;if(etat)rendre();}
}

// Ce que le pouce découvre se lit au-dessus de lui, depuis le début, même sur un petit écran.
function loupe(b,texte){const l=$('loupe');l.hidden=!texte;l.textContent=texte||'';if(texte)l.style.minHeight=Math.max(0,b.getBoundingClientRect().top-24)+'px';}

/* Réveil depuis une notification : seul le vocal privé indiqué peut sonner. */
let reveil=null;
function noterReveil(a){
 if(a&&Number.isFinite(a.fin)&&a.fin>Date.now()&&((typeof a.partie==='string'&&typeof a.message==='string')||Number.isSafeInteger(a.date)))reveil=a;
}
const marque=new URLSearchParams(location.hash.slice(1));
if(marque.has('appel')||marque.has('sally')){
 noterReveil(marque.has('sally')?{date:Number(marque.get('sally')),fin:Number(marque.get('jusque'))}:{partie:marque.get('session'),message:marque.get('appel'),fin:Number(marque.get('jusque'))});
 history.replaceState(history.state,'',location.pathname+location.search);
}
navigator.serviceWorker?.addEventListener('message',e=>{
 if(e.data?.type==='appel-notification'){noterReveil(e.data.appel);relire();}
});
const estVocal=m=>m.media?.type==='audio'&&m.genre==='histoire';
const actif=m=>!!(etat?.inscrit&&m.acte===etat.jeu.acte&&!etat.jeu.fin&&['discussion','choix'].includes(etat.jeu.phase));
const cleAppel=m=>partie+':'+m.id;
function sonnerUneFois(m){
 if(!document.hidden&&!sonnes.has(cleAppel(m))){
  sonnes.add(cleAppel(m));garder();sonner(m);
 }
}
function appelRepris(){
 if(!reveil||document.hidden)return null;
 if(reveil.fin<=Date.now()){reveil=null;return null;}
 const a=Number.isSafeInteger(reveil.date)?etat?.moi?.appelNotification:reveil;
 if(!a)return null;
 if(a.partie!==partie||a.fin<=Date.now()){reveil=null;return null;}
 const m=etat.moi.messages.find(m=>m.id===a.message);
 if(!m)return null; // La première lecture peut précéder la synchronisation du message.
 reveil=null;
 return estVocal(m)&&actif(m)&&!sonnes.has(cleAppel(m))?{message:m,fin:a.fin}:null;
}

/* messages */
function marquerLu(id){if(lus.has(id))return;lus.add(id);garder();const x=$('m-'+id)?.querySelector('.suite');if(x)x.hidden=false;majSecret();}
// Manche 2 : trace de Sally vue par la caméra → nom du fichier vidéo.
const OBJET=vu=>['pas','bocal'].find(nom=>vu.includes(nom));
function carte(m){
 const li=el('li',null,m.genre==='histoire'?'histoire':'regle');li.id='m-'+m.id;li.dataset.acte=m.acte;
 const url=m.texte.split(/\s+/).find(x=>x.startsWith(CAMERAS)),suite=el('div',null,'suite');suite.style.display='contents';
 // Manche 2 : une vidéo par heure reçue. Ce qu’elle prouve est écrit au-dessus, jamais dessous (demandes de David, 21 et 22 déc.).
 const heures=m.media?.type==='camera'?[...m.texte.matchAll(/^Caméra Porte, (.+?) : (.+)$/gm)]:[];
 if(m.media?.type==='camera'&&window.CameraFragment){for(const [texte,heure,vu] of heures.length?heures:[[m.texte,m.media.heure,'']]){suite.append(CameraFragment.creer({video:new URL('.'+(vu?m.media.url.replace(/[a-z]+\.mp4$/,(OBJET(vu)||'vide')+'.mp4'):m.media.url),document.baseURI).href,momentAffiche:heure,piece:m.media.lieu,texte:vu||texte}));}}else if(m.media){const type={audio:'audio',video:'video',photo:'img'}[m.media.type];if(type){const n=el(type);n.src=new URL('.'+m.media.url,document.baseURI).href;if(type==='img')n.alt='Photo reçue';else{n.controls=true;n.preload=type==='video'?'metadata':'none';if(type==='video')n.playsInline=true;}suite.append(n);}}
 if(url){const a=el('a','Voir mes caméras','bouton ambre');a.href=url;a.target='_blank';a.rel='noopener noreferrer';suite.append(a);}
 // Résultat de la manche : seul et en grand pendant le résultat (sinon il se perd sous l’indice).
 const verdict=/^(?:Manche \d+|Dernière chance) — Ta réponse/.exec(m.texte);
 if(verdict){const [haut,...bas]=sansLien(m.texte).split('\n');li.classList.add('verdict');li.append(el('p',haut,'ta-reponse'),el('p',bas.join('\n'),'issue'),suite);return li;}
 if(!m.indice){li.append(el('p',sansLien(m.texte)),suite);return li;}
 // L’indice s’affiche directement : aucun geste à deviner.
 // Vidéo de caméra : l’heure et la pièce sont incrustées dessus, la phrase qui les répète est retirée (le reste, souffles compris, reste).
 const camera=m.media?.type==='camera',propre=camera?sansLien(m.texte).split('\n\n').filter(p=>!/^Une caméra de la maison a filmé|^Caméra Porte, /m.test(p)).join('\n\n').trim():sansLien(m.texte);
 const texte=el('p',propre);li.classList.add('scelle');li.append(...(camera?[suite,...(propre?[texte]:[])]:[texte,suite])); /* la vidéo d’abord */lus.add(m.id);garder();return li;
}
function fil(){
 const fil=partie+':'+(etat.jeu?.tour||0); // Recommencer : nouveau fil, sans les indices de la partie d’avant
 if(filDe!==fil){filDe=fil;vus=new Set();premier=true;$('fil').replaceChildren();$('journal').replaceChildren();}
 let appelant=null,ajoute=false,souffle=false;const nouveaux=[];
 for(const m of etat.moi.messages)if(!vus.has(m.id)){
  vus.add(m.id);if(/^(Un nouvel événement|Une nouvelle manche) commence\./.test(m.texte)||/^Choix enregistré/.test(m.texte))continue; // déjà dit par le titre ou le bandeau
  if(m.secret){if(!premier){if(/^Une voix qui ressemble à Sally te souffle/.test(m.texte))souffle=true;$('t-secret').classList.add('nouveau');}continue;} // ce qui touche au rôle ne s’affiche pas dans « La nuit »
  if(/^Fiche privée/.test(m.texte)){if(!lus.has(m.id)){$('t-secret').classList.add('nouveau');$('t-secret').dataset.fiche=m.id;}continue;} // le rôle vit dans l’onglet Secret
  $('fil').append(carte(m));ajoute=true;if(manques.has(cleAppel(m)))marquerManque(m);
  if(premier)continue;
  if(m.indice&&!lus.has(m.id))nouveaux.push(m);
  if(estVocal(m)&&m.acte===0&&!document.hidden)appelant=m; // un seul appel en plein écran : le premier
 }
 // « La nuit » ne garde que l’important : l’indice et le résultat de la manche. À la fin : le résultat (et le dernier vocal).
 const fini=etat.jeu.phase==='fin'||!!etat.jeu.fin;
 for(const li of [...$('fil').children])if(Number(li.dataset.acte)<etat.jeu.acte||(li.classList.contains('histoire')&&!li.classList.contains('manque')&&!(fini?li.querySelector('audio'):li.classList.contains('scelle'))))$('journal').append(li);
 $('journal-vide').hidden=$('journal').children.length>0;
 if(ajoute)requestAnimationFrame(()=>{const f=$('fil'),i=['resultat','fin'].includes(etat.jeu.phase)?null:[...f.querySelectorAll('.scelle')].at(-1);f.scrollTop=i?f.scrollTop+i.getBoundingClientRect().top-f.getBoundingClientRect().top:f.scrollHeight;}); // l’indice se lit depuis son début
 premier=false;
 if(souffle&&$('sons').checked){vibrer([80,60,80]);new Audio(new URL('assets/audio/souffle-sally.mp3',document.baseURI)).play().catch(()=>{});}
 const repris=appelRepris();
 if(repris){
  if($('lampe-ecran').open)aSonner=repris;
  else{montrerOnglet(0);sonnerUneFois(repris.message);}
 }
 else if(nouveaux.length)ouvrirLampe(nouveaux,appelant);else if(appelant)sonnerUneFois(appelant);
}

/* secret */
function majSecret(){
 if(!etat?.inscrit)return;
 const indices=etat.moi.messages.filter(m=>m.indice&&m.acte===etat.jeu.acte&&lus.has(m.id));
 const sus=etat.moi.messages.filter(m=>m.secret).reverse();
 secret=etat.moi.fiche+(indices.length?'\n\nTon indice\n'+indices.map(m=>sansLien(m.texte)).join('\n\n'):'')+(sus.length?'\n\nCe que tu sais (le plus récent d’abord)\n'+sus.map(m=>'Manche '+(m.acte+1)+' — '+m.texte).join('\n\n'):'');
}
let charge=0,secret='';
function reveler(v){
 const b=$('tenir');clearInterval(charge);b.classList.toggle('tenu',v);loupe(b,v?secret:'');$('tenir-texte').textContent=v?'Lâche pour cacher':'Appuie et reste';
 if(!v){b.style.setProperty('--charge','0deg');return;}
 const id=$('t-secret').dataset.fiche;if(id){lus.add(id);delete $('t-secret').dataset.fiche;garder();rendre();}$('t-secret').classList.remove('nouveau');
 const debut=Date.now();vibrer(15);charge=setInterval(()=>{const t=Math.min(1,(Date.now()-debut)/1200);b.style.setProperty('--charge',t*360+'deg');if(t===1)clearInterval(charge);},40);
}

/* lampe : le doigt éclaire l’indice, et parfois autre chose */
const L=$('lampe');let guette=0;
function ouvrirLampe(messages,appelant){
 raccrocher();fermerPanneaux();montrerOnglet(0);
 aLire=[...aLire,...messages];aSonner=appelant?{message:appelant}:null;
 $('encre').textContent=aLire.map(m=>sansLien(m.texte)).join('\n\n');L.classList.remove('vu','plein');L.removeAttribute('style');$('ombre').classList.remove('partie');
 $('lampe-etat').textContent='La pièce est noire. Ton doigt est la seule lampe.';$('plein').textContent='Allumer toute la pièce';$('plein').setAttribute('aria-pressed','false');
 if(!$('lampe-ecran').open)$('lampe-ecran').showModal();
}
function eclairer(e){
 const r=L.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top-(e.pointerType==='mouse'?0:70);
 L.style.setProperty('--x',x+'px');L.style.setProperty('--y',y+'px');L.classList.add('vu');
 if(!guette&&!$('ombre').classList.contains('partie')&&Math.hypot(x-(r.width-60),y-(r.height-60))<90)guette=setTimeout(()=>{guette=0;$('ombre').classList.add('partie');$('lampe-etat').textContent='Il y avait quelqu’un, là, à l’instant.';},300);
}
L.addEventListener('pointerdown',e=>{if(L.classList.contains('plein'))return;try{L.setPointerCapture(e.pointerId);}catch{}eclairer(e);});
L.addEventListener('pointermove',e=>{if(!L.classList.contains('plein')&&(e.pointerType==='mouse'||e.buttons))eclairer(e);});
$('plein').onclick=()=>{const v=L.classList.toggle('plein');L.classList.add('vu');$('plein').setAttribute('aria-pressed',v);$('plein').textContent=v?'Revenir à la lampe':'Allumer toute la pièce';};
$('lampe-fin').onclick=()=>$('lampe-ecran').close();
$('lampe-ecran').addEventListener('close',()=>{const faits=aLire,suite=aSonner;aLire=[];aSonner=null;for(const m of faits)marquerLu(m.id);if(suite&&etat?.inscrit&&(!suite.fin||suite.fin>Date.now()&&actif(suite.message)))sonnerUneFois(suite.message);});

/* appel pour toi seul */
// Appel raté ou refusé : le message reste sur un répondeur, en haut de « La nuit », jusqu’à l’écoute complète.
function marquerManque(m){
 const li=$('m-'+m.id);if(!li||li.classList.contains('manque'))return;
 if(!manques.has(cleAppel(m))){manques.add(cleAppel(m));garder();}
 const b=el('button','Écouter le répondeur','bouton ambre repondeur');b.type='button';b.onclick=()=>ecouter(m);
 li.classList.add('manque');li.prepend(el('p','Appel manqué','manque-titre'),b);$('fil').append(li);$('journal-vide').hidden=$('journal').children.length>0;
}
function ecouter(m){raccrocher();fermerPanneaux();appele=m;$('chrono').textContent='';$('appel').showModal();$('decrocher').onclick();$('appel-etat').textContent='Répondeur';}
function raccrocher(){if(appele&&!enLigne)marquerManque(appele);clearTimeout(coupure);clearInterval(sonnerie);clearInterval(chrono);sonnerie=chrono=0;if(appele&&enLigne)$('m-'+appele.id)?.querySelector('audio')?.pause();appele=null;enLigne=false;if($('appel').open)$('appel').close();}
function tinter(){vibrer([400,200,400]);if(!$('sons').checked||son?.state!=='running')return;for(const [f,t] of [[392,0],[466,0],[392,.55],[466,.55]]){const o=son.createOscillator(),g=son.createGain(),d=son.currentTime+t;o.frequency.value=f;g.gain.setValueAtTime(0,d);g.gain.linearRampToValueAtTime(.09,d+.05);g.gain.linearRampToValueAtTime(0,d+.4);o.connect(g).connect(son.destination);o.start(d);o.stop(d+.42);}}
function sonner(m){
 raccrocher();fermerPanneaux();appele=m;
 $('appel-etat').textContent='Appel entrant, pour toi seul';$('chrono').textContent='';$('paroles').textContent='';$('decrocher').hidden=false;$('refuser').querySelector('span').textContent='Refuser';
 $('appel').showModal();tinter();sonnerie=setInterval(tinter,2600);
 coupure=setTimeout(()=>{vu();raccrocher();},60000); // personne ne répond en 1 minute : le message part sur le répondeur
}
$('decrocher').onclick=()=>{
 const m=appele;if(!m)return;clearTimeout(coupure);clearInterval(sonnerie);enLigne=true;vu();
 $('decrocher').hidden=true;$('refuser').querySelector('span').textContent='Raccrocher';$('appel-etat').textContent='En ligne';$('paroles').textContent=m.indice?'« Écoute bien. »':sansLien(m.texte);
 let s=0;const compter=()=>{$('chrono').textContent=String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');s++;};compter();chrono=setInterval(compter,1000);
 const a=$('m-'+m.id)?.querySelector('audio');if(a){a.currentTime=0;a.onended=()=>{if(manques.delete(cleAppel(m))){garder();const li=$('m-'+m.id);li?.classList.remove('manque');li?.querySelectorAll('.manque-titre,.repondeur').forEach(x=>x.remove());}if(appele===m){clearInterval(chrono);$('appel-etat').textContent='Fin de l’appel';coupure=setTimeout(raccrocher,1500);}};a.play().catch(()=>{$('appel-etat').textContent='Son indisponible. Relance-le dans tes messages.';coupure=setTimeout(raccrocher,4000);});}else coupure=setTimeout(raccrocher,6000);
};
// Raccrocher avant la fin du message : il part sur le répondeur.
$('refuser').onclick=()=>{const m=appele,a=m&&$('m-'+m.id)?.querySelector('audio');vu();raccrocher();if(m&&!a?.ended)marquerManque(m);};
$('appel').addEventListener('cancel',e=>{e.preventDefault();vu();raccrocher();});

/* boutons du moteur */
async function scellerVote(data,ancien){
 if(agit||!etat?.inscrit||etat.jeu.phase!=='choix'||data.split(':')[1]!==partie||Number(data.split(':')[2])!==etat.jeu.acte)return;
 const demande={data,partie,acte:etat.jeu.acte,id:ancien?.id||crypto.randomUUID(),etat:'envoi',choix:data.split(':')[4]};
 voteLocal=demande;agit=true;document.body.classList.add('envoi');retourVote('Envoi du vote…','envoi');rendre();
 try{
  const b=await appel('bouton',{data},demande.id);appliquer(b);
  if(partie!==demande.partie||etat?.jeu?.acte!==demande.acte)return;
  if(etat.moi.choix===demande.choix){retourVote('✓ Vote scellé','confirme');vibrer(35);} // le dernier vote clôt la manche : il est bien compté
  else if(etat.jeu.phase==='resultat'||etat.jeu.fin){retourVote('Vote clos. Regarde l’iPad.');}
  else throw Error('Aucune confirmation du vote.');
  if(voteLocal===demande)voteLocal=null;
 }catch(e){
  if(voteLocal===demande&&etat?.jeu?.phase==='choix'){
   demande.etat='erreur';retourVote(etat.moi.choix?'Modification non confirmée. Ton vote précédent reste affiché.':'Vote non confirmé. Ton choix est conservé.','erreur');relire();
  }
 }finally{agit=false;document.body.classList.remove('envoi');if(etat){delete $('boutons').dataset.cle;rendre();}}
}
$('reessayer-vote').onclick=()=>{if(voteLocal?.etat==='erreur')scellerVote(voteLocal.data,voteLocal);};
function verrou(b){ // toucher choisit ; rien ne part avant « Sceller mon vote » : une erreur se corrige
 const choisi=etat.moi.choix===b.data.split(':')[4],pret=aConfirmer===b.data,marque=pret||choisi&&!aConfirmer,n=el('button',(choisi&&!aConfirmer?'✓ ':'')+b.texte,marque?'ambre':'');
 n.type='button';n.dataset.data=b.data;n.disabled=voteLocal?.etat==='envoi';n.setAttribute('aria-pressed',marque);n.onclick=()=>{aConfirmer=choisi?'':b.data;touches();};return n;
}
// Sous les réponses : « Annuler » et « Sceller mon vote » quand un choix attend, sinon où en est le vote.
function sceau(){
 const d=el('div',null,'sceau');
 if(aConfirmer){const a=el('button','Annuler'),s=el('button','Sceller mon vote','ambre');a.type=s.type='button';s.disabled=voteLocal?.etat==='envoi';
  a.onclick=()=>{aConfirmer='';touches();};s.onclick=()=>{const x=aConfirmer;aConfirmer='';scellerVote(x,voteLocal?.data===x?voteLocal:null);};d.append(a,s);}
 else if(etat.moi.choix)d.append(el('p','✓ Ton vote est scellé. Touche une autre réponse pour le changer.','aide'));
 else return null; // rien de choisi : la consigne du haut suffit, pas de bandeau sur les réponses
 return d;
}
// Navigation façon iPhone : l’écran de vote arrive par la droite et repart par la gauche.
// Le geste « retour » du téléphone (bord gauche, bouton Android) ferme le vote au lieu de quitter la page.
function naviguer(ouvrir){
 if(ouvrir===voteOuvert)return;
 if(ouvrir)try{history.pushState({vote:1},'');}catch{}
 else if(history.state?.vote){history.back();return;} // popstate refermera
 voteOuvert=ouvrir;aConfirmer='';document.body.dataset.nav=ouvrir?'avant':'arriere';rendre();
}
addEventListener('popstate',()=>{if(voteOuvert){voteOuvert=false;aConfirmer='';document.body.dataset.nav='arriere';rendre();}});
// App installée : pas de geste « retour » natif, on glisse depuis le bord gauche.
let bord=null;
addEventListener('touchstart',e=>{bord=enApp&&voteOuvert&&e.touches[0].clientX<28?e.touches[0].clientX:null;},{passive:true});
addEventListener('touchend',e=>{if(bord!=null&&e.changedTouches[0].clientX-bord>70)naviguer(false);bord=null;},{passive:true});
function touches(){
 const {jeu,moi}=etat,ouvert=['discussion','choix'].includes(jeu.phase)&&!jeu.fin;
 if(!ouvert||menu&&menu.acte!==jeu.acte)menu=null;
 if(voteLocal&&(jeu.phase!=='choix'||voteLocal.acte!==jeu.acte||voteLocal.partie!==partie))voteLocal=null;
 if(voteLocal?.etat==='erreur'&&moi.choix===voteLocal.choix){voteLocal=null;retourVote('✓ Vote scellé','confirme');}
 $('reessayer-vote').hidden=voteLocal?.etat!=='erreur';
 $('chuchoter').hidden=!(ouvert&&moi.attente);if($('chuchoter').hidden)$('mot').value='';
 const suite=jeu.phase==='resultat'&&!jeu.fin,liste=suite?etat.boutons.filter(b=>b.data.split(':')[3]==='suite'):!ouvert||moi.attente?[]:(menu?.liste||etat.boutons).filter(b=>{const t=b.data.split(':')[3];return !(t==='indice'&&moi.indiceRecu);});
 const cle=JSON.stringify([liste,aConfirmer,voteOuvert,moi.choix,!!menu,!!jeu.fin,voteLocal?.data,voteLocal?.etat,!!$('t-secret').dataset.fiche]);if($('boutons').dataset.cle===cle)return;$('boutons').dataset.cle=cle;
 const votes=[],autres=[],indices=[];
 const pouvoirs=[],places=[];
 for(const b of liste){const t=b.data.split(':');if(t[3]==='vote'){votes.push(verrou(b));continue;}
  // Le pouvoir est visible sous « Voter », avec son effet en une ligne (lu dans la fiche).
  // Donner sa place de chef : dans l’onglet Secret, en deux touches, sans rien dire au premier regard.
  if(t[3]==='chef'){const n=el('button',null,'pouvoir'),txt=el('span','Action secrète'+(places.length?' '+(places.length+1):''));n.type='button';n.append(el('span','✦','etoile'),txt);n.onclick=()=>{if(n.dataset.pret){agir('bouton',{data:b.data});return;}n.dataset.pret='1';txt.textContent=b.texte+' ? Touche encore pour confirmer.';};places.push(n);continue;}
  if(t[3]==='power'){const f=/Pouvoir : (.+?) — (.+?) (Une utilisation[^\n]*)/.exec(moi.fiche||''),n=el('button',null,'pouvoir');n.type='button';n.append(el('span','✦','etoile'),el('span','Utiliser mon pouvoir'));n.onclick=()=>agir('bouton',{data:b.data});pouvoirs.push(n);continue;}const n=el('button',b.texte,t[3]==='indice'||t[3]==='suite'?'ambre':'');n.type='button';n.dataset.data=b.data;n.onclick=()=>agir('bouton',{data:b.data});if(t[3]==='indice'||t[3]==='suite')indices.push(n);else autres.push(n);}
 if(menu&&!liste.some(b=>b.data.endsWith(':chuno'))){const n=el('button','Retour');n.type='button';n.onclick=()=>{menu=null;avis('');delete $('boutons').dataset.cle;rendre();};autres.push(n);}

 if(!suite&&$('t-secret').dataset.fiche&&indices.length){const n=el('button','Découvrir mon rôle','ambre');n.type='button';n.onclick=()=>montrerOnglet(1);indices.splice(0,indices.length,n);} // une consigne à la fois
 // Un écran à la fois : d’abord l’indice en entier, puis les réponses.
 if(votes.length&&voteOuvert){const nav=el('div',null,'nav-ios'),r=el('button','Retour','retour-ios');r.type='button';r.setAttribute('aria-label','Retour à l’indice');r.onclick=()=>naviguer(false);nav.append(r,el('span','Ta réponse'));votes.unshift(nav);const sc=sceau();if(sc)votes.push(sc);}
 else if(votes.length){const n=el('button',moi.choix?'Changer ma réponse':'Voter','ambre');n.type='button';n.onclick=()=>naviguer(true);indices.push(n);votes.length=0;}
 if(!voteOuvert&&!suite)indices.push(...pouvoirs);
 if(ouvert&&moi.indiceRecu&&!voteOuvert&&!suite){const n=el('button',null,'entree-sally'),t=el('span','Écrire à Sally'),reste=QUESTIONS-echangesSally().length;n.type='button';n.onclick=ouvrirSally;
  t.append(el('small',reste>0?(reste===1?'1 message possible':reste+' messages possibles'):'Plus de message pour cette manche'));n.append(el('span','S','avatar'),t);n.firstChild.setAttribute('aria-hidden','true');indices.push(n);}
 $('place-chef').replaceChildren(...places);$('vote').replaceChildren(...votes);$('boutons').replaceChildren(...autres);$('action-indice').replaceChildren(...indices);
}
function rendre(){
 const inscrit=!!etat?.inscrit;
 $('entree').hidden=inscrit;$('jeu').hidden=!inscrit;$('onglets').hidden=!inscrit;$('ouvrir-actions').hidden=!inscrit;$('pas').hidden=!inscrit||onglet>0;document.body.classList.toggle('jeu',inscrit);
 if(!inscrit){
  montrerOnglet(0);fermerActions(true);voteLocal=null;$('reessayer-vote').hidden=true;$('action-indice').replaceChildren();liaison.arreter();aSonner=null;aLire=[];if($('lampe-ecran').open)$('lampe-ecran').close();raccrocher();
  const codeAffiche=!!partie&&(codeVerifie||!!etat);
  $('qui').textContent='';$('champ-code').hidden=codeAffiche;$('code').required=!codeAffiche;
  $('invite-lien').hidden=!codeAffiche;$('invite-code').textContent=codeAffiche?'Partie '+partie:'';
  const fermee=!!etat&&etat.statut!=='accueil';
  $('aide-rejoindre').textContent=fermee?'Les inscriptions sont fermées. Demande à la régie un nouveau code.':codeAffiche?'Le code est rempli. Il ne manque que ton prénom.':'Entre le code affiché sur l’iPad, ou scanne son QR.';
  $('entrer-partie').disabled=entreeOccupee||fermee;$('entrer-partie').textContent=entreeOccupee?'Inscription…':'Rejoindre';
  $('vote').replaceChildren();$('boutons').replaceChildren();delete $('boutons').dataset.cle;$('chuchoter').hidden=true;
  document.body.dataset.moment='entree';document.body.classList.remove('porte-connue');document.body.style.removeProperty('--porte');mettreInstallation();majAlertes();return;
 }
 const {jeu,moi}=etat,accueil=jeu.phase==='accueil',terminee=jeu.phase==='fin'||!!jeu.fin;
 document.body.dataset.moment=terminee?'fin':jeu.phase;
 if(moment!==jeu.acte+jeu.phase){
  moment=jeu.acte+jeu.phase;voteOuvert=false;aConfirmer='';retourVote('');$('avis-actions').textContent='';
  if(jeu.phase==='resultat'||terminee){fermerActions(true);montrerOnglet(0);}
 }
 $('qui').textContent=moi.prenom+' · '+partie;
 $('autre-partie-fin').hidden=!(terminee||accueil);
 $('autre-partie-fin').classList.toggle('ambre',!!terminee);
 majAlertes();
 $('pas').replaceChildren(...[0,1,2,3,4].map(i=>el('li','',!accueil&&i<=jeu.acte?'fait':'')));
 { const peur=terminee||accueil?0:Math.min(5,jeu.acte+1),h=document.documentElement; if(h.dataset.peur!==String(peur)){ if(peur>=4&&h.dataset.peur)vibrer([90,120,90,500,90,120,90]); h.dataset.peur=peur; } } // la peur monte avec les manches
 $('acte').textContent=terminee?'La liaison se referme':accueil?'Avant le premier appel':jeu.acte>4?'Dernière chance':'Manche '+(jeu.acte+1)+' sur 5';
 $('titre').textContent=terminee?'Cette partie est terminée.':accueil?'La maison vous attend.':jeu.titre;
 const attend=jeu.phase==='choix'&&!!moi.choix&&!terminee;
 $('consigne').textContent=terminee?'Tu peux rejoindre une nouvelle partie depuis ce téléphone.':etat.pause?'La partie est en pause.':{accueil:'Garde ce téléphone pour toi. L’appel commun viendra de l’iPad.',discussion:moi.indiceRecu?'Parlez autour de la table. Le vote s’ouvre quand tout le monde a son indice.':'Écoute l’iPad, puis reçois ton indice.',choix:voteOuvert?(moi.choix?'Ton vote est scellé. Tu peux encore le changer.':'Choisis ta réponse, puis touche « Sceller mon vote ».'):moi.choix?'Réponse envoyée. On attend les autres.':moi.indiceRecu?(etat.boutons.some(b=>/^Je soupçonne/.test(b.texte))?'Dites ce que montrent vos vidéos. Puis touche «\u00a0Actions\u00a0» pour dire qui ment.':'Lis ton indice, discutez, puis touche « Voter ».'):jeu.acte>4?'Discutez, puis touche « Voter ».':'Reçois ton indice pour voter.',resultat:etat.boutons.some(b=>b.data.endsWith(':suite'))?'Regardez l’iPad, puis touche « Continuer ».':'On attend les autres.'}[jeu.phase]||'';
 $('presents').hidden=!accueil;if(accueil)$('presents').replaceChildren(...etat.joueurs.map(p=>el('li',p)));
 $('bougies').hidden=!attend;if(attend){$('bougies').replaceChildren(...Array.from({length:jeu.total||0},(_,i)=>el('i','',i<jeu.recus?'allumee':'')));$('bougies').setAttribute('aria-label',jeu.recus+' sur '+jeu.total+' ont voté…');}
 $('tb-liste').replaceChildren(...etat.joueurs.map(p=>el('li',p)));
 // Une règle par carte : on retire le titre et les numéros, la liste les remet.
 if($('regles-liste').dataset.source!==moi.regles){$('regles-liste').dataset.source=moi.regles;$('regles-liste').replaceChildren(...String(moi.regles||'').split('\n').map(l=>l.trim()).filter(l=>l&&!/:$/.test(l)).map(l=>el('li',l.replace(/^\d+\.\s*/,''))));}
 document.body.classList.toggle('vote-ouvert',voteOuvert&&jeu.phase==='choix');
 fil();majSecret();touches();
 $('ouvrir-actions').hidden=!$('boutons').children.length&&$('chuchoter').hidden; // menu vide : pas de bouton
 if($('t-secret').dataset.fiche&&['discussion','choix'].includes(jeu.phase))$('consigne').textContent='Découvre d’abord ton rôle.';
 document.body.classList.toggle('porte-connue',!accueil&&jeu.acte>0); // la porte n’apparaît qu’à la manche 2
 const decor=!accueil&&!terminee&&[1,0,3,4,5][jeu.acte];if(decor)document.body.style.setProperty('--porte','url("'+new URL('assets/decors/manche-'+decor+'.webp',document.baseURI).href+'")');else document.body.style.removeProperty('--porte');
 if(terminee||document.hidden)liaison.arreter();else liaison.abonner(DIRECT+partie,etat.direct.cle);
}
function changerPartie(){
 if(agit||entreeOccupee)return;
 fermerPanneaux();partie='';codeVerifie=false;etat=null;menu=null;moment='';premier=true;vus.clear();lus.clear();avis('');
 $('lien').textContent='';$('erreur-entree').textContent='';$('installation-retour').textContent='';$('code').value='';garder();rendre();$('code').focus();
}
$('autre-code').onclick=$('autre-partie-fin').onclick=changerPartie;

/* onglets : toucher, flèches, pastille à tirer, ou glisser le contenu de côté */
const ONGLETS=['nuit','secret','journal'],barre=$('onglets');
function montrerOnglet(i){
 i=Math.max(0,Math.min(2,i));if(i!==onglet)reveler(false);onglet=i;document.body.dataset.onglet=i;barre.style.setProperty('--i',i);
 ONGLETS.forEach((n,k)=>{$('o-'+n).hidden=k!==i;$('t-'+n).setAttribute('aria-selected',k===i);$('t-'+n).tabIndex=k===i?0:-1;});
 $('pas').hidden=!etat?.inscrit||i>0;
}
let g=null,glisse=0;
ONGLETS.forEach((n,i)=>$('t-'+n).onclick=e=>{if(!e.detail||performance.now()>=glisse)montrerOnglet(i);});
barre.addEventListener('keydown',e=>{const s={ArrowLeft:(onglet+2)%3,ArrowRight:(onglet+1)%3,Home:0,End:2}[e.key];if(s===undefined)return;e.preventDefault();montrerOnglet(s);$('t-'+ONGLETS[onglet]).focus({preventScroll:true});});
barre.addEventListener('pointerdown',e=>{if(!e.isPrimary||e.button!==0)return;const b=$('t-nuit').getBoundingClientRect();g={id:e.pointerId,x:e.clientX,y:e.clientY,gauche:b.left,pas:b.width,p:null,dernier:e.clientX,temps:e.timeStamp};glisse=0;});
barre.addEventListener('pointermove',e=>{
 if(!g||g.id!==e.pointerId)return;
 const dx=Math.abs(e.clientX-g.x),dy=Math.abs(e.clientY-g.y);
 if(g.p===null){if(dy>9&&dy>dx){g=null;return;}if(dx<8||dx<dy*1.35)return;try{barre.setPointerCapture(e.pointerId);}catch{}barre.classList.add('tire');}
 g.p=Math.max(0,Math.min(2,(e.clientX-g.gauche)/g.pas-.5));barre.style.setProperty('--i',g.p);
 const vitesse=Math.abs(e.clientX-g.dernier)/Math.max(14,e.timeStamp-g.temps),bord=Math.min(g.p,2-g.p);
 barre.style.setProperty('--etire',1+Math.min(.19,.035+vitesse*.19,2*bord));
 g.dernier=e.clientX;g.temps=e.timeStamp;
});
const lacher=e=>{
 if(!g||g.id!==e.pointerId)return;
 const s=g;g=null;barre.classList.remove('tire');barre.style.setProperty('--etire',1);
 if(s.p!==null){glisse=performance.now()+360;if(e.type==='pointerup')montrerOnglet(Math.round(s.p));else barre.style.setProperty('--i',onglet);}
};
for(const n of ['pointerup','pointercancel','lostpointercapture'])barre.addEventListener(n,lacher);
barre.addEventListener('pointerleave',e=>{if(g?.id===e.pointerId&&g.p===null)g=null;});
const coque=document.querySelector('main');let balai=null;
coque.addEventListener('pointerdown',e=>{balai=barre.hidden||e.pointerType==='mouse'||e.target.closest('button,input,textarea,.verrou,audio,video')?null:{x:e.clientX,y:e.clientY};});
coque.addEventListener('pointercancel',()=>balai=null);
coque.addEventListener('pointerup',e=>{const s=balai;balai=null;if(!s)return;const dx=e.clientX-s.x;if(Math.abs(dx)>70&&Math.abs(dx)>2*Math.abs(e.clientY-s.y))montrerOnglet(onglet+(dx<0?1:-1));});

/* Le bouton privé devient le panneau et se replie sans remplacer la scène. */
const boutonActions=$('ouvrir-actions'),panneauActions=$('menu-actions');
let animationActions=[];
function morphActions(ouvre,fini){
 for(const a of animationActions)a.cancel();animationActions=[];
 const b=boutonActions.getBoundingClientRect(),p=panneauActions.getBoundingClientRect();
 const reduit=matchMedia('(prefers-reduced-motion: reduce)').matches;
 if(reduit||!panneauActions.animate||b.top<p.top||b.bottom>p.bottom+1){fini();return;}
 panneauActions.style.setProperty('--source-actions',b.width+'px');
 const marge=[b.top-p.top,p.right-b.right,p.bottom-b.bottom,b.left-p.left].map(x=>Math.max(0,x)+'px').join(' ');
 const petit='inset('+marge+' round 999px)',grand='inset(0px round 22px)';
 const opt={duration:ouvre?395:295,easing:ouvre?'cubic-bezier(.16,.76,.22,1)':'cubic-bezier(.37,0,.66,.23)',fill:'both'};
 const cadre=panneauActions.animate([{clipPath:ouvre?petit:grand},{clipPath:ouvre?grand:petit}],opt);
 const texte=$('contenu-actions').animate(ouvre?[{opacity:0},{opacity:0,offset:.27},{opacity:1}]:[{opacity:1},{opacity:0,offset:.45},{opacity:0}],opt);
 const origine=$('origine-actions').animate(ouvre?[{opacity:1},{opacity:0,offset:.33},{opacity:0}]:[{opacity:0},{opacity:0,offset:.65},{opacity:1}],opt);
 animationActions=[cadre,texte,origine];cadre.finished.then(()=>{if(animationActions[0]!==cadre)return;fini();for(const a of animationActions)a.cancel();animationActions=[];}).catch(()=>{});
}
function fermerActions(immediat=false){
 if(!panneauActions.open)return;
 boutonActions.setAttribute('aria-expanded','false');
 if(immediat){for(const a of animationActions)a.cancel();animationActions=[];panneauActions.close();boutonActions.classList.remove('pli');}
 else morphActions(false,()=>{panneauActions.close();boutonActions.classList.remove('pli');if(!boutonActions.hidden)boutonActions.focus({preventScroll:true});});
}
boutonActions.onclick=()=>{
 if(!etat?.inscrit||panneauActions.open)return;
 reveler(false);$('avis-actions').textContent='';panneauActions.showModal();boutonActions.classList.add('pli');boutonActions.setAttribute('aria-expanded','true');morphActions(true,()=>{});
};
$('fermer-actions').onclick=()=>fermerActions();
panneauActions.addEventListener('cancel',e=>{e.preventDefault();fermerActions();});
panneauActions.addEventListener('click',e=>{if(e.target!==panneauActions)return;const b=panneauActions.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)fermerActions();});

/* « Écrire à Sally » : une IA répond dans son personnage. Elle ne sait que ce que ce joueur sait. */
// shortcut: la limite de questions est tenue par le téléphone ; la tenir côté serveur si des joueurs la contournent.
const echangesSally=()=>{const c=partie+':'+(etat.jeu.tour||0)+':'+etat.jeu.acte;if(memoire.sally?.cle!==c)memoire.sally={cle:c,liste:[]};return memoire.sally.liste;};
function rendreSally(attente){
 const l=echangesSally(),reste=QUESTIONS-l.length;
 const points=()=>{const li=el('li',null,'elle points');li.setAttribute('aria-label','Sally écrit…');li.append(el('i'),el('i'),el('i'));return li;};
 $('sally-fil').replaceChildren(el('li','Elle ne connaît pas les réponses.','note'),el('li',etat.moi.prenom+'… tu m’entends ? Je suis derrière la porte.','elle'),
  ...l.flatMap(e=>[el('li',e.question,'moi'),el('li',e.reponse,'elle')]),...(attente?[el('li',attente,'moi'),points()]:[]));
 $('sally-form').hidden=reste<=0||!!attente;$('sally-reste').textContent=attente?'':reste>0?(reste===1?'Encore 1 message pour cette manche.':'Encore '+reste+' messages pour cette manche.'):'La liaison est trop faible. Sally ne t’entend plus pour cette manche.';
 requestAnimationFrame(()=>{const f=$('sally-fil');f.scrollTop=f.scrollHeight;});
}
// Ouvre une feuille sans laisser le focus faire défiler son fond (vieux iPhone sans overflow:clip).
const ouvrirFeuille=d=>{d.showModal();d.scrollTop=d.scrollLeft=0;const p=d.querySelector('.panneau');if(p)p.scrollTop=0;};
function ouvrirSally(){rendreSally();ouvrirFeuille($('sally'));}
$('sally-form').onsubmit=async e=>{
 e.preventDefault();const texte=$('sally-mot').value.trim(),l=echangesSally();if(!texte||l.length>=QUESTIONS)return;
 $('sally-mot').value='';rendreSally(texte);
 const pause=new Promise(r=>setTimeout(r,1200)); // « Sally écrit… » se voit, même si la réponse est instantanée
 let reponse;try{const r=await fetch(SALLY,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({partie,jeton,texte,echanges:l}),cache:'no-store',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(25000)});const b=await r.json();if(!b.ok)throw Error(b.erreur);reponse=b.texte;}
 catch(x){$('sally-mot').value=texte;rendreSally();$('sally-reste').textContent=x.name==='TimeoutError'?'Sally ne répond pas. Réessaie.':x.message||'La liaison est coupée. Réessaie.';return;}
 await pause;l.push({question:texte,reponse});garder();rendreSally();vibrer(25);delete $('boutons').dataset.cle;touches();
};
$('sally').addEventListener('close',()=>{delete $('boutons').dataset.cle;if(etat)touches();});
/* réglages et tablée : on les repousse au doigt */
const fermerPanneaux=()=>{loupe();fermerActions(true);for(const id of ['reglages','tablee','sally','regles-feuille'])if($(id).open)$(id).close();};
$('ouvrir-regles').onclick=()=>ouvrirFeuille($('regles-feuille'));
for(const [id,axe] of [['reglages','y'],['tablee','x'],['sally','y'],['regles-feuille','y']]){
 const d=$(id),p=d.querySelector('.panneau'),prise=axe==='y'?d.querySelector('.tete'):p;let s=null;
 d.addEventListener('click',e=>{if(e.target===d||e.target.closest('[data-fermer]'))d.close();});
 prise.addEventListener('pointerdown',e=>{if(!e.target.closest('button'))s={x:e.clientX,y:e.clientY,t:e.timeStamp,d:0};});
 prise.addEventListener('pointermove',e=>{if(!s||!e.buttons)return;const v=axe==='y'?e.clientY-s.y:s.x-e.clientX;if(v<8&&!s.d)return;try{prise.setPointerCapture(e.pointerId);}catch{}s.d=v;const m=v<0?v/6:v;p.style.transform=axe==='y'?'translateY('+m+'px)':'translateX('+-m+'px)';});
 // Lâché assez loin ou d'un coup sec : le panneau finit sa course puis se ferme ; sinon il revient en place.
 const fin=e=>{const f=s;s=null;if(!f)return;const taille=axe==='y'?p.offsetHeight:p.offsetWidth,part=f.d>taille*.35||f.d>40&&e.timeStamp-f.t<250;
  p.style.transition='transform .3s cubic-bezier(.32,.72,0,1)';p.style.transform=part?(axe==='y'?'translateY(105%)':'translateX(-105%)'):'';
  setTimeout(()=>{p.style.transition='';if(part){d.close();p.style.transform='';}},part?280:300);};
 prise.addEventListener('pointerup',fin);prise.addEventListener('pointercancel',fin);
}
$('ouvrir-reglages').onclick=()=>{majAlertes();$('changer-partie').hidden=!partie;ouvrirFeuille($('reglages'));};
$('ouvrir-table').onclick=()=>ouvrirFeuille($('tablee'));
$('changer-partie').onclick=changerPartie;
$('sons').onchange=garder;

/* alertes écran verrouillé : elles ne portent aucun secret, elles font seulement revenir sur la page */
const possible='serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window,installee=enApp;
const appleMobile=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1),android=/Android/i.test(navigator.userAgent);
let propositionInstallation=null,installationLancee=false;
const codeInstallation=()=>partie||codePartie($('code').value);
function mettreInstallation(){
 $('installer-joueur').hidden=installee||installationLancee;
 $('installer-maintenant').hidden=!propositionInstallation;
 const actuellement=codeInstallation();
 $('code-installation').hidden=$('copier-code-installation').hidden=!actuellement;
 $('code-installation').textContent=actuellement?'À l’ouverture de l’icône, entre le code '+actuellement+'.':'';
 $('texte-installation').textContent=appleMobile
  ?'Dans Safari, touche Partager → Sur l’écran d’accueil (ou « Ajouter à l’écran d’accueil »). Active « Ouvrir comme app web » si l’option apparaît, puis touche Ajouter. Ouvre l’icône avant de rejoindre la partie.'
  :android?'Dans Chrome, ouvre le menu ⋮ et choisis « Installer l’application » ou « Ajouter à l’écran d’accueil ». Ouvre l’icône avant de rejoindre la partie.':'Installe l’app depuis le menu de ton navigateur s’il le propose. Tu peux aussi jouer ici sans installation.';
}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();propositionInstallation=e;mettreInstallation();});
window.addEventListener('appinstalled',()=>{propositionInstallation=null;installationLancee=true;mettreInstallation();});
$('code').addEventListener('input',()=>{$('erreur-entree').textContent='';mettreInstallation();});
$('copier-code-installation').onclick=async()=>{
 const code=codeInstallation();if(!code)return;
 try{await navigator.clipboard.writeText(code);$('installation-retour').textContent='Code copié : '+code;}
 catch{$('installation-retour').textContent='Code à saisir depuis l’icône : '+code;}
};
$('installer-maintenant').onclick=async()=>{
 const e=propositionInstallation;if(!e)return;propositionInstallation=null;
 try{const r=await e.prompt();if(r?.outcome==='accepted')installationLancee=true;}
 catch{$('installation-retour').textContent='Utilise le menu du navigateur pour installer l’app.';}
 mettreInstallation();
};
const poster=(chemin,corps)=>fetch(ALERTES+chemin,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(corps),keepalive:true,referrerPolicy:'no-referrer',signal:AbortSignal.timeout(8000)}).then(r=>{if(!r.ok)throw Error(r.status);});
const octets=t=>Uint8Array.from(atob(t.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
function majAlertes(){
 const refus=possible&&Notification.permission==='denied';
 const texte=alertes?'Alertes actives : la maison peut t’appeler, écran verrouillé.':refus?'Alertes refusées : autorise-les dans les réglages du téléphone.':possible?'Active les alertes pour être appelé, écran verrouillé.':installee?'Alertes indisponibles sur cet appareil. Garde la page ouverte.':'Les alertes verrouillées peuvent nécessiter l’app installée. Tu peux continuer à jouer ici.';
 $('alertes-etat').textContent=$('avant-texte').textContent=texte;
 $('alertes').hidden=$('alertes-entree').hidden=alertes||refus||!possible;
 $('avant-entrer').hidden=!etat?.inscrit||etat.jeu?.phase!=='accueil'||alertes||!possible;
}
async function abonner(){
 travailleur=await navigator.serviceWorker.register('joueur-sw.js',{scope:'./joueur'});await navigator.serviceWorker.ready;
 const {cle}=await (await fetch(ALERTES+'cle',{signal:AbortSignal.timeout(8000)})).json();
 const a=await travailleur.pushManager.getSubscription()||await travailleur.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:octets(cle)});
 await poster('abonner',{id:alerte,abonnement:a.endpoint});alertes=true;
}
// La page ouverte et à jour le dit au serveur : il ne fait alors pas sonner.
function vu(){if(!alertes||document.hidden)return;poster('vu',{id:alerte}).catch(()=>{});navigator.clearAppBadge?.().catch(()=>{});travailleur?.getNotifications().then(l=>l.forEach(n=>n.close())).catch(()=>{});}
async function activer(){
 try{if(await Notification.requestPermission()==='granted'){await abonner();vu();}}catch{avis('Alertes impossibles pour le moment. La partie fonctionne sans elles.');}
 majAlertes();
}
$('alertes').onclick=$('alertes-entree').onclick=activer;

// Le premier geste autorise la sonnerie et garde l’écran allumé.
const veiller=()=>{navigator.wakeLock?.request('screen').catch(()=>{});};
document.addEventListener('pointerdown',()=>{son??=new (window.AudioContext||window.webkitAudioContext)();son.resume();veiller();},{once:true});
document.addEventListener('visibilitychange',()=>{if(document.hidden){reveler(false);fermerActions(true);liaison.arreter();return;}veiller();vu();relire();});
maintenir($('tenir'),reveler);
$('rejoindre').onsubmit=async e=>{
 e.preventDefault();if(agit||entreeOccupee)return;
 const code=$('champ-code').hidden?partie:codePartie($('code').value),prenom=$('prenom').value.trim();
 if(!code){$('erreur-entree').textContent='Entre le code affiché sur l’iPad (par exemple MABC1234).';$('code').focus();return;}
 if(!prenom){$('erreur-entree').textContent='Écris ton prénom.';$('prenom').focus();return;}
 if(code!==partie){partie=code;codeVerifie=true;etat=null;avis('');$('lien').textContent='';}
 entreeOccupee=true;$('erreur-entree').textContent='';garder();rendre();
 try{if(await agir('rejoindre',{prenom,alerte})){
  memoire.prenom=etat?.moi?.prenom||prenom;garder();document.activeElement?.blur();
 }}finally{entreeOccupee=false;rendre();}
};
$('chuchoter').onsubmit=async e=>{e.preventDefault();const texte=$('mot').value.trim();if(texte)await agir('texte',{texte});};
$('chu-annuler').onclick=()=>agir('bouton',{data:'g:'+partie+':'+etat.jeu.acte+':chuno'});
garder();rendre();relire();
// Le navigateur peut proposer l’installation sans activer les alertes ni inscrire le téléphone.
if(android&&!installee&&'serviceWorker' in navigator)navigator.serviceWorker.register('joueur-sw.js',{scope:'./joueur'}).catch(()=>{});
if(possible&&Notification.permission==='granted')abonner().then(()=>{majAlertes();vu();}).catch(()=>{});
})();

// Animation d'appui fiable (9 déc.) : sur iPad, :active n'est pas garanti. La classe « appui » est posée dès le toucher (pointerdown) et gardée 150 ms au moins, pour qu'un tap rapide se voie.
(()=>{const T=new WeakMap(),cible=e=>e.target.closest?.('button,summary,a[href],[role=tab]');
 document.addEventListener('pointerdown',e=>{const b=cible(e);if(!b||b.disabled)return;clearTimeout(T.get(b));b.classList.add('appui');b._t0=performance.now();},{passive:true});
 const fin=()=>document.querySelectorAll('.appui').forEach(b=>{clearTimeout(T.get(b));T.set(b,setTimeout(()=>b.classList.remove('appui'),Math.max(0,150-(performance.now()-(b._t0||0)))));});
 document.addEventListener('pointerup',fin,{passive:true});document.addEventListener('pointercancel',fin,{passive:true});})();

// Mise à jour automatique (20 déc.) : un téléphone peut garder l'ancienne page en mémoire. Au retour au premier plan (et 4 s après l'ouverture),
// on relit joueur.html sans cache ; si la version de joueur.js a changé, la page se recharge (une tentative par version, jamais pendant un appel ou un panneau ouvert).
(()=>{const lire=t=>(t.match(/joueur\.js\?v=[\w-]+/g)||[]).sort().join(),moi=lire(document.querySelector('script[src*="joueur.js"]')?.getAttribute('src')||'');
 async function verifier(){if(document.hidden||!moi||document.querySelector('dialog[open]'))return;try{const r=await fetch(location.pathname,{cache:'no-store'});if(!r.ok)return;const neuve=lire(await r.text());
  if(!neuve||neuve===moi||sessionStorage.getItem('maj-tentee')===neuve)return;sessionStorage.setItem('maj-tentee',neuve);
  const u=new URL(location.href);u.searchParams.set('maj',Date.now());location.replace(u.href);}catch{}}
 document.addEventListener('visibilitychange',verifier);setTimeout(verifier,4000);})();
