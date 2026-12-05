'use strict';
// Téléphone d’un joueur : ses messages et ses boutons, rien de ceux des autres.
(()=>{
const $=id=>document.getElementById(id),API='https://serteksa.ddns.net/webhook/tu-etais-la/joueur',DIRECT='https://serteksa.ddns.net/jeu-direct/events/',CAMERAS='https://srv1396197.hstgr.cloud/prototypes/maquette-joueur.html#releve=',STOCK='tu-etais-la-joueur-v1';
let memoire={};try{memoire=JSON.parse(localStorage.getItem(STOCK))||{};}catch{}
const jeton=/^[a-f0-9]{32}$/.test(memoire.jeton)?memoire.jeton:[...crypto.getRandomValues(new Uint8Array(16))].map(v=>v.toString(16).padStart(2,'0')).join('');
// shortcut: un téléphone qui perd sa mémoire ne retrouve pas sa place en cours de partie ; prévoir « libérer la place » en régie si cela arrive.
let partie=String(new URLSearchParams(location.search).get('partie')||memoire.partie||'').trim().toUpperCase(),etat=null,lecture=false,aRelire=false,agit=false,menu=null,prevu=0,filDe='',vus=new Set(),premier=true,moment='',son=null,sonnerie=0,appele=null;
const garder=()=>{try{localStorage.setItem(STOCK,JSON.stringify({jeton,partie}));}catch{}};
const el=(tag,texte,classe)=>{const n=document.createElement(tag);if(texte!=null)n.textContent=texte;if(classe)n.className=classe;return n;};
const avis=t=>{$('avis').textContent=t||'';};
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
function appliquer(b){if(b.partie!==partie||etat?.inscrit&&b.inscrit&&b.revision<etat.revision)return;etat=b;rendre();}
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
 finally{agit=false;document.body.classList.remove('envoi');if(etat)rendre();}
}
function carte(m){
 const li=el('li',null,m.genre==='histoire'?'histoire':'regle');li.id='m-'+m.id;li.dataset.acte=m.acte;
 const url=m.texte.split(/\s+/).find(x=>x.startsWith(CAMERAS));li.append(el('p',url?m.texte.replace(/\n?Voir les images : \S+/,''):m.texte));
 if(m.media){const type={audio:'audio',video:'video',photo:'img'}[m.media.type];if(type){const n=el(type);n.src=new URL('.'+m.media.url,document.baseURI).href;if(type==='img')n.alt='Photo reçue';else{n.controls=true;n.preload=type==='video'?'metadata':'none';if(type==='video')n.playsInline=true;}li.append(n);}}
 if(url){const a=el('a','Voir mes caméras','bouton ambre');a.href=url;a.target='_blank';a.rel='noopener noreferrer';li.append(a);}
 return li;
}
function raccrocher(){clearInterval(sonnerie);sonnerie=0;if($('appel').open)$('appel').close();}
function tinter(){navigator.vibrate?.([400,200,400]);if(son?.state!=='running')return;for(const [f,t] of [[880,0],[660,.22],[880,.6],[660,.82]]){const o=son.createOscillator(),g=son.createGain(),d=son.currentTime+t;o.frequency.value=f;g.gain.setValueAtTime(.12,d);g.gain.exponentialRampToValueAtTime(.001,d+.2);o.connect(g).connect(son.destination);o.start(d);o.stop(d+.21);}}
function sonner(m){raccrocher();appele=m.id;$('appel').showModal();tinter();sonnerie=setInterval(tinter,2200);}
function fil(){
 if(filDe!==partie){filDe=partie;vus=new Set();premier=true;$('fil').replaceChildren();}
 let appelant=null,ajoute=false;
 for(const m of etat.moi.messages)if(!vus.has(m.id)){vus.add(m.id);$('fil').append(carte(m));ajoute=true;if(!premier&&m.media?.type==='audio'&&m.genre==='histoire')appelant=m;}
 for(const li of $('fil').children)li.classList.toggle('ancien',Number(li.dataset.acte)<etat.jeu.acte);
 if(ajoute)requestAnimationFrame(()=>{$('fil').scrollTop=$('fil').scrollHeight;});
 premier=false;if(appelant)sonner(appelant);
}
function touches(){
 const {jeu,moi}=etat,ouvert=['discussion','choix'].includes(jeu.phase)&&!jeu.fin;
 if(!ouvert||menu&&menu.acte!==jeu.acte)menu=null;
 $('chuchoter').hidden=!(ouvert&&moi.attente);if($('chuchoter').hidden)$('mot').value='';
 const liste=!ouvert||moi.attente?[]:(menu?.liste||etat.boutons).filter(b=>{const t=b.data.split(':')[3];return !(t==='indice'&&moi.indiceRecu)&&!(t==='parler'&&jeu.phase==='choix');});
 const cle=JSON.stringify([liste,moi.choix,!!menu]);if($('boutons').dataset.cle===cle)return;$('boutons').dataset.cle=cle;
 const votes=[],autres=[];
 for(const b of liste){const t=b.data.split(':'),n=el('button',b.texte,t[3]==='indice'?'ambre':'');n.type='button';n.dataset.data=b.data;n.onclick=()=>agir('bouton',{data:b.data});if(t[3]==='vote'){n.setAttribute('aria-pressed',String(moi.choix===t[4]));votes.push(n);}else autres.push(n);}
 if(menu&&!liste.some(b=>b.data.endsWith(':chuno'))){const n=el('button','Retour');n.type='button';n.onclick=()=>{menu=null;avis('');rendre();};autres.push(n);}
 $('vote').replaceChildren(...votes);$('boutons').replaceChildren(...autres);
}
function rendre(){
 const inscrit=!!etat?.inscrit;$('entree').hidden=inscrit;$('jeu').hidden=!inscrit;$('ouvrir-fiche').hidden=!inscrit;
 if(!inscrit){liaison.arreter();raccrocher();$('champ-code').hidden=!!(partie&&etat);$('code').required=!$('champ-code').hidden;$('vote').replaceChildren();$('boutons').replaceChildren();delete $('boutons').dataset.cle;$('chuchoter').hidden=true;if(etat&&etat.statut!=='accueil')avis('Les inscriptions de cette partie sont fermées.');return;}
 const {jeu,moi}=etat,accueil=jeu.phase==='accueil';
 if(moment!==jeu.acte+jeu.phase){moment=jeu.acte+jeu.phase;avis('');}
 $('qui').textContent=moi.prenom+' · partie '+partie;
 $('acte').textContent=jeu.fin?'La liaison se referme':accueil?'Avant le premier appel':'Événement '+(jeu.acte+1)+' sur 5';
 $('titre').textContent=accueil?'La maison vous attend.':jeu.titre;
 $('consigne').textContent=etat.pause?'La partie est en pause.':jeu.fin?'Regardez ensemble l’iPad.':{accueil:'Garde ce téléphone pour toi. L’appel commun viendra de l’iPad.',discussion:moi.indiceRecu?'Parlez autour de la table : raconte, cache ou mens.':'Écoute l’iPad, puis reçois ton indice.',choix:moi.choix?'Choix enregistré. Tu peux encore changer.':moi.indiceRecu?'Vote en secret.':'Reçois ton indice pour voter.',resultat:'Regardez ensemble l’iPad.'}[jeu.phase]||'';
 $('presents').hidden=!accueil;if(accueil)$('presents').replaceChildren(...etat.joueurs.map(p=>el('li',p)));
 $('fiche-texte').textContent=moi.fiche;$('regles-texte').textContent=moi.regles;
 fil();touches();
 if(jeu.fin||document.hidden)liaison.arreter();else liaison.abonner(DIRECT+partie,etat.direct.cle);
}
// Le premier geste autorise la sonnerie et garde l’écran allumé.
const veiller=()=>{navigator.wakeLock?.request('screen').catch(()=>{});};
document.addEventListener('pointerdown',()=>{son??=new (window.AudioContext||window.webkitAudioContext)();son.resume();veiller();},{once:true});
document.addEventListener('visibilitychange',()=>{if(document.hidden){liaison.arreter();return;}veiller();relire();});
$('rejoindre').onsubmit=async e=>{e.preventDefault();const code=$('code').value.trim().toUpperCase();if(!$('champ-code').hidden&&code){partie=code;etat=null;}garder();if(!await agir('rejoindre',{prenom:$('prenom').value}))return;document.activeElement?.blur();};
$('chuchoter').onsubmit=async e=>{e.preventDefault();const texte=$('mot').value.trim();if(texte)await agir('texte',{texte});};
$('chu-annuler').onclick=()=>agir('bouton',{data:'g:'+partie+':'+etat.jeu.acte+':chuno'});
$('ouvrir-fiche').onclick=()=>{$('fiche').showModal();$('fiche').scrollTop=0;};$('fermer-fiche').onclick=()=>$('fiche').close();
$('decrocher').onclick=()=>{raccrocher();const li=$('m-'+appele);li?.scrollIntoView({block:'center'});li?.querySelector('audio')?.play().catch(()=>avis('Touche lecture pour écouter.'));};
$('plus-tard').onclick=raccrocher;$('appel').addEventListener('close',()=>{clearInterval(sonnerie);sonnerie=0;});
garder();rendre();relire();
})();
