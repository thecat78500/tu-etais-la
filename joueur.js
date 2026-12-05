'use strict';
// Téléphone d’un joueur : ses messages et ses boutons, rien de ceux des autres.
(()=>{
const $=id=>document.getElementById(id),API='https://serteksa.ddns.net/webhook/tu-etais-la/joueur',DIRECT='https://serteksa.ddns.net/jeu-direct/events/',CAMERAS='https://srv1396197.hstgr.cloud/prototypes/maquette-joueur.html#releve=',ALERTES='https://srv1396197.hstgr.cloud/api/jeu/',STOCK='tu-etais-la-joueur-v1';
let memoire={};try{memoire=JSON.parse(localStorage.getItem(STOCK))||{};}catch{}
const hasard=v=>/^[a-f0-9]{32}$/.test(v)?v:[...crypto.getRandomValues(new Uint8Array(16))].map(o=>o.toString(16).padStart(2,'0')).join('');
// shortcut: un téléphone qui perd sa mémoire ne retrouve pas sa place en cours de partie ; prévoir « libérer la place » en régie si cela arrive.
const jeton=hasard(memoire.jeton),alerte=hasard(memoire.alerte),lien=String(new URLSearchParams(location.search).get('partie')||'').trim().toUpperCase(),lus=new Set(Array.isArray(memoire.lus)?memoire.lus:[]);
// Un nouveau lien l’emporte ; le même lien, gardé par l’icône d’accueil, ne ramène pas à une ancienne partie.
let partie=String(lien&&lien!==memoire.lien?lien:memoire.partie||lien).toUpperCase(),etat=null,lecture=false,aRelire=false,agit=false,menu=null,prevu=0,filDe='',vus=new Set(),premier=true,moment='',son=null,sonnerie=0,appele=null,enLigne=false,chrono=0,aLire=[],aSonner=null,onglet=0,alertes=false,travailleur=null;
$('sons').checked=memoire.sons!==false;
const garder=()=>{try{localStorage.setItem(STOCK,JSON.stringify({jeton,partie,alerte,lien:lien||memoire.lien,sons:$('sons').checked,lus:[...lus].slice(-200)}));}catch{}};
const el=(tag,texte,classe)=>{const n=document.createElement(tag);if(texte!=null)n.textContent=texte;if(classe)n.className=classe;return n;};
const avis=t=>{$('avis').textContent=t||'';};
const sansLien=t=>t.replace(/\n?Voir les images : \S+/,'');
const vibrer=m=>{if($('sons').checked)navigator.vibrate?.(m);};

// Visible seulement tant que le pouce (ou Espace / Entrée) reste appuyé.
function maintenir(b,f){
 b.addEventListener('pointerdown',e=>{try{b.setPointerCapture(e.pointerId);}catch{}f(true);});
 for(const n of ['pointerup','pointercancel','lostpointercapture','blur'])b.addEventListener(n,()=>f(false));
 b.addEventListener('keydown',e=>{if((e.key===' '||e.key==='Enter')&&!e.repeat){e.preventDefault();f(true);}});
 b.addEventListener('keyup',()=>f(false));b.addEventListener('contextmenu',e=>e.preventDefault());
}

async function appel(action,plus={}){
 const corps={partie,jeton,action,...plus};if(action!=='etat')corps.requete_id=crypto.randomUUID();
 // Le même identifiant à chaque essai : la demande n’est appliquée qu’une fois.
 for(let essai=0;;essai++){
  let b=null;try{const r=await fetch(API,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(corps),cache:'no-store',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(20000)});b=await r.json();}catch{}
  if(b?.ok)return b;
  if(b?.erreur&&!/Une autre action/.test(b.erreur)||essai>=5)throw Error(b?.erreur||'La maison ne répond pas. Réessaie.');
  await new Promise(r=>setTimeout(r,250+Math.random()*500*(essai+1)));
 }
}
function appliquer(b){if(b.partie!==partie||etat?.inscrit&&b.inscrit&&b.revision<etat.revision)return;const avant=etat?.revision;etat=b;rendre();if(b.inscrit&&b.revision!==avant)vu();}
async function relire(){
 if(!partie)return rendre();if(lecture){aRelire=true;return;}lecture=true;
 try{appliquer(await appel('etat'));$('lien').textContent='';}
 catch(e){$('lien').textContent=e.message;if(/Partie inconnue/.test(e.message)){partie='';etat=null;rendre();}}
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

/* messages */
function marquerLu(id){if(lus.has(id))return;lus.add(id);garder();const x=$('m-'+id)?.querySelector('.suite');if(x)x.hidden=false;majSecret();}
function carte(m){
 const li=el('li',null,m.genre==='histoire'?'histoire':'regle');li.id='m-'+m.id;li.dataset.acte=m.acte;
 if(/^Fiche privée/.test(m.texte)){li.append(el('p','Ton secret est arrivé. Ouvre l’onglet Secret et garde le pouce.'));return li;}
 const url=m.texte.split(/\s+/).find(x=>x.startsWith(CAMERAS)),suite=el('div',null,'suite');suite.style.display='contents';
 if(m.media){const type={audio:'audio',video:'video',photo:'img'}[m.media.type];if(type){const n=el(type);n.src=new URL('.'+m.media.url,document.baseURI).href;if(type==='img')n.alt='Photo reçue';else{n.controls=true;n.preload=type==='video'?'metadata':'none';if(type==='video')n.playsInline=true;}suite.append(n);}}
 if(url){const a=el('a','Voir mes caméras','bouton ambre');a.href=url;a.target='_blank';a.rel='noopener noreferrer';suite.append(a);}
 if(!m.indice){li.append(el('p',sansLien(m.texte)),suite);return li;}
 li.classList.add('scelle');
 const b=el('button','Garde le pouce pour lire','lire');b.type='button';
 maintenir(b,v=>{loupe(b,v?sansLien(m.texte):'');b.classList.toggle('tenu',v);b.textContent=v?'Lâche pour cacher':'Garde le pouce pour lire';if(v){vibrer(15);marquerLu(m.id);}});
 // L’image et le son de l’indice ne se montrent qu’après une première lecture.
 const reste=el('div',null,'suite');reste.style.display='grid';reste.style.gap='10px';reste.append(...suite.childNodes);reste.hidden=!lus.has(m.id);
 li.append(el('p','Indice caché.','voile'),b,reste);return li;
}
function fil(){
 if(filDe!==partie){filDe=partie;vus=new Set();premier=true;$('fil').replaceChildren();$('journal').replaceChildren();}
 let appelant=null,ajoute=false;const nouveaux=[];
 for(const m of etat.moi.messages)if(!vus.has(m.id)){
  vus.add(m.id);$('fil').append(carte(m));ajoute=true;
  if(/^Fiche privée/.test(m.texte)&&!lus.has(m.id)){$('t-secret').classList.add('nouveau');$('t-secret').dataset.fiche=m.id;}
  if(premier)continue;
  if(m.indice&&!lus.has(m.id))nouveaux.push(m);
  if(m.media?.type==='audio'&&m.genre==='histoire')appelant=m;
 }
 // L’événement en cours reste sur « La nuit » ; le reste part au journal.
 for(const li of [...$('fil').children])if(Number(li.dataset.acte)<etat.jeu.acte)$('journal').append(li);
 $('journal-vide').hidden=$('journal').children.length>0;
 if(ajoute)requestAnimationFrame(()=>{$('fil').scrollTop=$('fil').scrollHeight;});
 premier=false;
 if(nouveaux.length)ouvrirLampe(nouveaux,appelant);else if(appelant)sonner(appelant);
}

/* secret */
function majSecret(){
 if(!etat?.inscrit)return;
 const indices=etat.moi.messages.filter(m=>m.indice&&m.acte===etat.jeu.acte&&lus.has(m.id));
 secret=etat.moi.fiche+(indices.length?'\n\nTon indice\n'+indices.map(m=>sansLien(m.texte)).join('\n\n'):'');
}
let charge=0,secret='';
function reveler(v){
 const b=$('tenir');clearInterval(charge);b.classList.toggle('tenu',v);loupe(b,v?secret:'');$('tenir-texte').textContent=v?'Lâche pour cacher':'Garde le pouce';
 if(!v){b.style.setProperty('--charge','0deg');return;}
 const id=$('t-secret').dataset.fiche;if(id){lus.add(id);delete $('t-secret').dataset.fiche;garder();}$('t-secret').classList.remove('nouveau');
 const debut=Date.now();vibrer(15);charge=setInterval(()=>{const t=Math.min(1,(Date.now()-debut)/1200);b.style.setProperty('--charge',t*360+'deg');if(t===1)clearInterval(charge);},40);
}

/* lampe : le doigt éclaire l’indice, et parfois autre chose */
const L=$('lampe');let guette=0;
function ouvrirLampe(messages,appelant){
 raccrocher();fermerPanneaux();montrerOnglet(0);
 aLire=[...aLire,...messages];aSonner=appelant;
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
$('lampe-ecran').addEventListener('close',()=>{const faits=aLire,suite=aSonner;aLire=[];aSonner=null;for(const m of faits)marquerLu(m.id);if(suite&&etat?.inscrit)sonner(suite);});

/* appel pour toi seul */
function raccrocher(){clearInterval(sonnerie);clearInterval(chrono);sonnerie=chrono=0;if(appele&&enLigne)$('m-'+appele.id)?.querySelector('audio')?.pause();appele=null;enLigne=false;if($('appel').open)$('appel').close();}
function tinter(){vibrer([400,200,400]);if(!$('sons').checked||son?.state!=='running')return;for(const [f,t] of [[392,0],[466,0],[392,.55],[466,.55]]){const o=son.createOscillator(),g=son.createGain(),d=son.currentTime+t;o.frequency.value=f;g.gain.setValueAtTime(0,d);g.gain.linearRampToValueAtTime(.09,d+.05);g.gain.linearRampToValueAtTime(0,d+.4);o.connect(g).connect(son.destination);o.start(d);o.stop(d+.42);}}
function sonner(m){
 raccrocher();fermerPanneaux();appele=m;
 $('appel-etat').textContent='Appel entrant, pour toi seul';$('chrono').textContent='';$('paroles').textContent='';$('decrocher').hidden=false;$('refuser').querySelector('span').textContent='Refuser';
 $('appel').showModal();tinter();sonnerie=setInterval(tinter,2600);
}
$('decrocher').onclick=()=>{
 const m=appele;if(!m)return;clearInterval(sonnerie);enLigne=true;vu();
 $('decrocher').hidden=true;$('refuser').querySelector('span').textContent='Raccrocher';$('appel-etat').textContent='En ligne';$('paroles').textContent=m.indice?'« Écoute bien. »':sansLien(m.texte);
 let s=0;const compter=()=>{$('chrono').textContent=String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');s++;};compter();chrono=setInterval(compter,1000);
 const a=$('m-'+m.id)?.querySelector('audio');if(a){a.currentTime=0;a.onended=()=>{if(appele===m){clearInterval(chrono);$('appel-etat').textContent='Fin de l’appel';}};a.play().catch(()=>{$('appel-etat').textContent='Son indisponible. Relance-le dans tes messages.';});}
};
$('refuser').onclick=()=>{vu();raccrocher();};
$('appel').addEventListener('cancel',e=>{e.preventDefault();vu();raccrocher();});

/* boutons du moteur */
function verrou(b){
 const l=el('label',null,'verrou'),i=el('input'),choisi=etat.moi.choix===b.data.split(':')[4];
 i.type='range';i.min=0;i.max=100;i.value=choisi?100:0;i.dataset.data=b.data;i.setAttribute('aria-label','Glisser pour choisir : '+b.texte);
 l.classList.toggle('tire',choisi);
 // Le texte est sur la glissière : un toucher au loin la ferait sauter. Seul un glissement parti du curseur compte.
 let loin=false;i.addEventListener('pointerdown',e=>{const r=i.getBoundingClientRect();loin=e.clientX-r.left>90;});
 i.onchange=()=>{if(+i.value>=90&&!choisi&&!loin){vibrer(40);agir('bouton',{data:b.data});}else i.value=choisi?100:0;loin=false;};
 l.append(el('span',b.texte),i);return l;
}
function touches(){
 const {jeu,moi}=etat,ouvert=['discussion','choix'].includes(jeu.phase)&&!jeu.fin;
 if(!ouvert||menu&&menu.acte!==jeu.acte)menu=null;
 $('chuchoter').hidden=!(ouvert&&moi.attente);if($('chuchoter').hidden)$('mot').value='';
 const liste=!ouvert||moi.attente?[]:(menu?.liste||etat.boutons).filter(b=>{const t=b.data.split(':')[3];return !(t==='indice'&&moi.indiceRecu)&&!(t==='parler'&&jeu.phase==='choix');});
 const cle=JSON.stringify([liste,moi.choix,!!menu,!!jeu.fin]);if($('boutons').dataset.cle===cle)return;$('boutons').dataset.cle=cle;
 const votes=[],autres=[];
 for(const b of liste){const t=b.data.split(':');if(t[3]==='vote'){votes.push(verrou(b));continue;}const n=el('button',b.texte,t[3]==='indice'?'ambre':'');n.type='button';n.dataset.data=b.data;n.onclick=()=>agir('bouton',{data:b.data});autres.push(n);}
 if(menu&&!liste.some(b=>b.data.endsWith(':chuno'))){const n=el('button','Retour');n.type='button';n.onclick=()=>{menu=null;avis('');delete $('boutons').dataset.cle;rendre();};autres.push(n);}
 if(jeu.fin){const n=el('button','Rejoindre une autre partie');n.type='button';n.onclick=changerPartie;autres.push(n);}
 $('vote').replaceChildren(...votes);$('boutons').replaceChildren(...autres);
}
function rendre(){
 const inscrit=!!etat?.inscrit;
 $('entree').hidden=inscrit;$('jeu').hidden=!inscrit;$('onglets').hidden=!inscrit;$('pas').hidden=!inscrit||onglet>0;document.body.classList.toggle('jeu',inscrit);
 if(!inscrit){
  montrerOnglet(0);liaison.arreter();aSonner=null;aLire=[];if($('lampe-ecran').open)$('lampe-ecran').close();raccrocher();
  $('qui').textContent=partie?'Partie '+partie:'';$('champ-code').hidden=!!(partie&&etat);$('code').required=!$('champ-code').hidden;$('vote').replaceChildren();$('boutons').replaceChildren();delete $('boutons').dataset.cle;$('chuchoter').hidden=true;
  document.body.dataset.moment='entree';if(etat&&etat.statut!=='accueil')avis('Les inscriptions de cette partie sont fermées.');return;
 }
 const {jeu,moi}=etat,accueil=jeu.phase==='accueil';
 document.body.dataset.moment=jeu.fin?'fin':jeu.phase;
 if(moment!==jeu.acte+jeu.phase){moment=jeu.acte+jeu.phase;avis('');}
 $('qui').textContent=moi.prenom+' · '+partie;
 $('pas').replaceChildren(...[0,1,2,3,4].map(i=>el('li','',!accueil&&i<=jeu.acte?'fait':'')));
 $('acte').textContent=jeu.fin?'La liaison se referme':accueil?'Avant le premier appel':'Événement '+(jeu.acte+1)+' sur 5';
 $('titre').textContent=accueil?'La maison vous attend.':jeu.titre;
 const attend=jeu.phase==='choix'&&!!moi.choix&&!jeu.fin;
 $('consigne').textContent=etat.pause?'La partie est en pause.':jeu.fin?'Regardez ensemble l’iPad.':{accueil:'Garde ce téléphone pour toi. L’appel commun viendra de l’iPad.',discussion:moi.indiceRecu?'Parlez autour de la table : raconte, cache ou mens.':'Écoute l’iPad, puis reçois ton indice.',choix:moi.choix?'Choix scellé. Tu peux encore changer.':moi.indiceRecu?'Vote en secret.':'Reçois ton indice pour voter.',resultat:'La maison réagit. Regardez ensemble l’iPad.'}[jeu.phase]||'';
 $('presents').hidden=!accueil;if(accueil)$('presents').replaceChildren(...etat.joueurs.map(p=>el('li',p)));
 $('bougies').hidden=!attend;if(attend){$('bougies').replaceChildren(...Array.from({length:jeu.total||0},(_,i)=>el('i','',i<jeu.recus?'allumee':'')));$('bougies').setAttribute('aria-label',jeu.recus+' réponses sur '+jeu.total);}
 $('tb-liste').replaceChildren(...etat.joueurs.map(p=>el('li',p)));
 $('regles-texte').textContent=moi.regles;
 fil();majSecret();touches();
 if(jeu.fin||document.hidden)liaison.arreter();else liaison.abonner(DIRECT+partie,etat.direct.cle);
}
function changerPartie(){fermerPanneaux();partie='';etat=null;menu=null;avis('');$('lien').textContent='';$('code').value='';garder();rendre();}

/* onglets : toucher, flèches, pastille à tirer, ou glisser le contenu de côté */
const ONGLETS=['nuit','secret','journal'],barre=$('onglets');
function montrerOnglet(i){
 i=Math.max(0,Math.min(2,i));if(i!==onglet)reveler(false);onglet=i;document.body.dataset.onglet=i;barre.style.setProperty('--i',i);
 ONGLETS.forEach((n,k)=>{$('o-'+n).hidden=k!==i;$('t-'+n).setAttribute('aria-selected',k===i);$('t-'+n).tabIndex=k===i?0:-1;});
 $('pas').hidden=!etat?.inscrit||i>0;
}
let g=null,glisse=false;
ONGLETS.forEach((n,i)=>$('t-'+n).onclick=()=>{if(!glisse)montrerOnglet(i);});
barre.addEventListener('keydown',e=>{const s={ArrowLeft:-1,ArrowRight:1}[e.key];if(!s)return;e.preventDefault();montrerOnglet(onglet+s);$('t-'+ONGLETS[onglet]).focus();});
barre.addEventListener('pointerdown',e=>{g={x:e.clientX,i:onglet,p:null};glisse=false;});
barre.addEventListener('pointermove',e=>{if(!g||!e.buttons)return;const dx=e.clientX-g.x;if(g.p===null){if(Math.abs(dx)<8)return;try{barre.setPointerCapture(e.pointerId);}catch{}barre.classList.add('tire');}const l=(barre.clientWidth-6)/3;g.p=g.i+dx/l;barre.style.setProperty('--i',g.p<0?g.p/4:g.p>2?2+(g.p-2)/4:g.p);});
const lacher=()=>{const s=g;g=null;if(!s||s.p===null)return;glisse=true;setTimeout(()=>glisse=false,50);barre.classList.remove('tire');montrerOnglet(Math.round(s.p));barre.style.setProperty('--i',onglet);};
barre.addEventListener('pointerup',lacher);barre.addEventListener('pointercancel',lacher);
const coque=document.querySelector('main');let balai=null;
coque.addEventListener('pointerdown',e=>{balai=barre.hidden||e.pointerType==='mouse'||e.target.closest('button,input,textarea,.verrou,audio,video')?null:{x:e.clientX,y:e.clientY};});
coque.addEventListener('pointercancel',()=>balai=null);
coque.addEventListener('pointerup',e=>{const s=balai;balai=null;if(!s)return;const dx=e.clientX-s.x;if(Math.abs(dx)>70&&Math.abs(dx)>2*Math.abs(e.clientY-s.y))montrerOnglet(onglet+(dx<0?1:-1));});

/* réglages et tablée : on les repousse au doigt */
const fermerPanneaux=()=>{loupe();for(const id of ['reglages','tablee'])if($(id).open)$(id).close();};
for(const [id,axe] of [['reglages','y'],['tablee','x']]){
 const d=$(id),p=d.querySelector('.panneau'),prise=axe==='y'?d.querySelector('.tete'):p;let s=null;
 d.addEventListener('click',e=>{if(e.target===d||e.target.closest('[data-fermer]'))d.close();});
 prise.addEventListener('pointerdown',e=>{if(!e.target.closest('button'))s={x:e.clientX,y:e.clientY,t:e.timeStamp,d:0};});
 prise.addEventListener('pointermove',e=>{if(!s||!e.buttons)return;const v=axe==='y'?e.clientY-s.y:s.x-e.clientX;if(v<8&&!s.d)return;try{prise.setPointerCapture(e.pointerId);}catch{}s.d=v;const m=v<0?v/6:v;p.style.transform=axe==='y'?'translateY('+m+'px)':'translateX('+-m+'px)';});
 const fin=e=>{const f=s;s=null;if(!f)return;p.style.transform='';const taille=axe==='y'?p.offsetHeight:p.offsetWidth;if(f.d>taille*.35||f.d>40&&e.timeStamp-f.t<250)d.close();};
 prise.addEventListener('pointerup',fin);prise.addEventListener('pointercancel',fin);
}
$('ouvrir-reglages').onclick=()=>{majAlertes();$('changer-partie').hidden=!partie;$('reglages').showModal();};
$('ouvrir-table').onclick=()=>$('tablee').showModal();
$('changer-partie').onclick=changerPartie;
$('sons').onchange=garder;

/* alertes écran verrouillé : elles ne portent aucun secret, elles font seulement revenir sur la page */
const possible='serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window,installee=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const poster=(chemin,corps)=>fetch(ALERTES+chemin,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(corps),keepalive:true,referrerPolicy:'no-referrer',signal:AbortSignal.timeout(8000)}).then(r=>{if(!r.ok)throw Error(r.status);});
const octets=t=>Uint8Array.from(atob(t.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
function majAlertes(){
 const refus=possible&&Notification.permission==='denied';
 const texte=alertes?'Alertes actives : la maison peut t’appeler, écran verrouillé.':refus?'Alertes refusées : autorise-les dans les réglages du téléphone.':possible?'Active les alertes pour être appelé, écran verrouillé.':installee?'Alertes indisponibles sur cet appareil. Garde la page ouverte.':'Pour être appelé écran verrouillé : bouton Partager, « Sur l’écran d’accueil », puis ouvre l’icône avant d’entrer.';
 $('alertes-etat').textContent=$('avant-texte').textContent=texte;
 $('alertes').hidden=$('alertes-entree').hidden=alertes||refus||!possible;
 $('avant-entrer').hidden=alertes;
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
document.addEventListener('visibilitychange',()=>{if(document.hidden){reveler(false);liaison.arreter();return;}veiller();vu();relire();});
maintenir($('tenir'),reveler);
$('rejoindre').onsubmit=async e=>{e.preventDefault();const code=$('code').value.trim().toUpperCase();if(!$('champ-code').hidden&&code){partie=code;etat=null;}garder();if(!await agir('rejoindre',{prenom:$('prenom').value,alerte}))return;document.activeElement?.blur();};
$('chuchoter').onsubmit=async e=>{e.preventDefault();const texte=$('mot').value.trim();if(texte)await agir('texte',{texte});};
$('chu-annuler').onclick=()=>agir('bouton',{data:'g:'+partie+':'+etat.jeu.acte+':chuno'});
garder();majAlertes();rendre();relire();
if(possible&&Notification.permission==='granted')abonner().then(()=>{majAlertes();vu();}).catch(()=>{});
})();
