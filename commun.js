// Dossier de la page : le jeu marche à la racine (ordinateur) comme sous une adresse en ligne.
const ICI=new URL('.',location.href).pathname;
// Sur GitHub, les pages sont seules : le moteur répond depuis le serveur.
const EN_LIGNE=location.hostname==='thecat78500.github.io',ALERTES='https://srv1396197.hstgr.cloud/api/jeu/';
const API=EN_LIGNE?'https://srv1396197.hstgr.cloud/jeu-invites/api':ICI+'api';
const $=id=>document.getElementById(id);
const el=(tag,texte,classe,clic)=>{const e=document.createElement(tag);if(texte!=null)e.textContent=texte;if(classe)e.className=classe;if(clic)e.onclick=clic;return e;};
async function api(corps){const b=await(await fetch(API,{method:'POST',body:JSON.stringify(corps),credentials:'omit',referrerPolicy:'no-referrer'})).json();if(!b.ok)throw Error(b.erreur);return b;}
let effacer;function erreur(e){$('erreur').textContent=e.message;$('erreur').hidden=false;clearTimeout(effacer);effacer=setTimeout(()=>$('erreur').hidden=true,4000);}
// Un tirage qui passe toute la liste avant de recommencer, même d'une partie à l'autre, et jamais deux fois de suite la même chose.
function tirer(cle,l){let p=[];try{p=JSON.parse(localStorage.getItem('tirage-'+cle))||[];}catch{}let libres=l.filter(x=>!p.includes(x));if(!libres.length){libres=l.filter(x=>x!==p.at(-1));p=[];}if(!libres.length)libres=l;
 const x=libres[Math.floor(Math.random()*libres.length)];try{localStorage.setItem('tirage-'+cle,JSON.stringify([...p,x]));}catch{}return x;}
const nuits=['','Première nuit','Deuxième nuit','Troisième nuit','Quatrième nuit','Dernière nuit'];
const REGLES=['Sally vous a invités, mais elle a disparu. Chaque téléphone montre une vidéo d’elle, avec la pièce et l’heure. Trouvez la dernière pièce où elle est allée, puis votez pour la fouiller. Si vous vous trompez, vous perdez un sceau.','Une chose est enfermée derrière une porte. Cette chose veut sortir dans le monde réel. Des sceaux magiques la bloquent. Ils doivent tenir cinq nuits.','La nuit, personne ne parle. Chacun répond aux questions de son téléphone. Les Veilleurs se servent de leur pouvoir. Le chef des Ombres peut casser un sceau.','Quand la lumière revient, parlez pour trouver les Ombres. Vous avez le droit de mentir, mais ne montrez jamais votre écran. Un matin, l’iPad peut accuser quelqu’un d’aider la chose. Votre téléphone vous dit alors si c’est vous. L’accusation est parfois fausse. Vous pouvez aussi vous écrire en secret. Attention : la chose peut prendre la ligne et répondre à la place d’un autre.','Votez en secret. La personne choisie passe la nuit suivante à la cave, et son pouvoir ne marche pas. En cas d’égalité, personne ne descend. Attention : un pouvoir secret peut changer le résultat, ou libérer quelqu’un de la cave.','À partir de la deuxième nuit, chaque nuit a sa propre règle. L’iPad l’annonce quand la lumière s’éteint. L’ordre change à chaque partie.','Un Veilleur peut rejoindre les Ombres en cours de partie. Seules les Ombres le savent. Une Ombre peut aussi trahir son chef, sans que personne le sache. À partir de 6 joueurs, il arrive qu’une personne joue seulement pour sa propre victoire. Méfiez-vous de tout le monde.','Si le dernier sceau cède, trouvez le chef des Ombres. C’est votre dernière chance. S’il reste trop de sceaux pour que les Ombres gagnent, le jour se lève plus tôt.'];
// Avant la porte, les règles ne racontent pas la suite.
const regles=(ol,v)=>{const debut=['recherche','fouille'].includes(v.phase);ol.replaceChildren(...(debut?[REGLES[0].replace(' Si vous vous trompez, vous perdez un sceau.',''),'Vous avez le droit de mentir, mais ne montrez jamais votre écran.','La suite se découvre en jouant.']:REGLES).map(t=>el('li',t)));};
// Un décor par moment, le même pour tout le monde : il ne trahit aucun rôle.
// La porte avec le bon nombre de marques encore allumées.
const sceaux=(v,quoi)=>'preuves/affaire-01/videos-jeu/sceaux-'+v.max+'-'+quoi;
const decor=v=>ICI+'assets/'+({accueil:'decor-maison',recherche:'decors/manche-1',fouille:'decors/script-maison',roles:'decors/manche-1',noir:'decors/script-maison',lumiere:sceaux(v,'etat-'+v.crans),vote:'decors/manche-1',verdict:v.cave?.length?'decors/script-cave':'decors/manche-1',finale:sceaux(v,'etat-0'),fin:v.fin?.gagnant==='ombres'?'decors/script-bois':sceaux(v,'etat-'+(v.crans||v.max))}[v.phase]||'decor-maison')+'.webp';
/* Les parties déjà ouvertes sur cet appareil, la plus récente d'abord. */
const anciennes=()=>{try{return JSON.parse(localStorage.getItem('invites-parties'))||[];}catch{return [];}};
function noterPartie(p){const l=anciennes(),avant=l.find(x=>x.partie===p.partie);localStorage.setItem('invites-parties',JSON.stringify([{...avant,...p,quand:Date.now()},...l.filter(x=>x!==avant)].slice(0,8)));}
// Un bouton par partie encore gardée ; celles qui n'existent plus disparaissent de la liste.
async function listeParties(choisir){const l=(await Promise.all(anciennes().map(async p=>{try{return {p,v:await api({partie:p.partie,cle:p.cle,action:'etat'})};}catch(e){if(e.message!=='Partie inconnue.')throw e;return null;}}))).filter(Boolean);
 localStorage.setItem('invites-parties',JSON.stringify(l.map(x=>x.p)));
 return l.map(({p,v})=>{const b=el('button',null,'ancienne',()=>choisir(p,v));b.type='button';b.append(el('strong',v.phase==='accueil'?'Pas commencée':v.phase==='fin'?'Partie finie, à rejouer':v.nuit?nuits[v.nuit]:v.phase==='roles'?'Lecture des rôles':'À la recherche de Sally'),el('small',v.joueurs.length+' joueurs · '+new Date(p.quand).toLocaleString('fr-FR',{weekday:'long',hour:'2-digit',minute:'2-digit'})+' · '+p.partie));return b;});}
// Installer l'app : le navigateur propose lui-même quand il sait le faire, sinon on dit où toucher.
const installee=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true,pomme=/iPhone|iPad|iPod/.test(navigator.userAgent)||/Mac/.test(navigator.platform)&&navigator.maxTouchPoints>1;
let invitation=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();invitation=e;});
async function installer(note){if(invitation){const i=invitation;invitation=null;return i.prompt();}
 note.textContent=pomme?'Dans Safari, touche Partager, puis « Sur l’écran d’accueil ». Ouvre ensuite le jeu avec son icône.':'Ouvre le menu du navigateur, puis choisis « Installer » ou « Ajouter à l’écran d’accueil ».';}
// Une app sur l'écran d'accueil garde l'ancienne page : au retour, on compare la version et on recharge (une fois par version, jamais avec un panneau ouvert).
(()=>{const lire=t=>t.match(/commun\.js\?v=([\w-]+)/)?.[1],moi=lire(document.querySelector('script[src*="commun.js"]')?.getAttribute('src')||'');if(!moi)return;
 const verifier=async()=>{if(document.hidden||document.querySelector('dialog[open]'))return;try{const r=await fetch(location.pathname,{cache:'no-store'}),v=r.ok&&lire(await r.text());if(!v||v===moi||sessionStorage.getItem('maj-tentee')===v)return;sessionStorage.setItem('maj-tentee',v);location.reload();}catch{}};
 document.addEventListener('visibilitychange',verifier);setTimeout(verifier,4000);})();
// Le premier toucher garde l'écran allumé, comme dans le jeu d'origine.
const de=p=>(/^[aeiouyàâäéèêëîïôöûü]/i.test(p)?'d’':'de ')+p;
// L'écran reste allumé. L'iPad refuse la demande avant la fin d'un appui, et peut la lâcher tout seul : on redemande tant qu'elle n'est pas tenue.
let eveil=null;const veiller=async()=>{if(document.hidden||eveil&&!eveil.released)return;try{eveil=await navigator.wakeLock.request('screen');}catch{}};
for(const e of ['pointerup','click'])document.addEventListener(e,veiller);document.addEventListener('visibilitychange',veiller);setInterval(veiller,10000);
// Visible seulement tant que le pouce (ou Espace / Entrée) reste appuyé.
function maintenir(b,f){
 b.addEventListener('pointerdown',e=>{try{b.setPointerCapture(e.pointerId);}catch{}f(true);});
 for(const n of ['pointerup','pointercancel','lostpointercapture','blur'])b.addEventListener(n,()=>f(false));
 b.addEventListener('keydown',e=>{if((e.key===' '||e.key==='Enter')&&!e.repeat){e.preventDefault();f(true);}});
 b.addEventListener('keyup',()=>f(false));b.addEventListener('contextmenu',e=>e.preventDefault());
}
// Quitter oublie la partie des quatre jeux : sinon l'accueil rouvre une ancienne partie d'un autre jeu.
const oublierParties=()=>{for(const j of ['invites','boites','echange','pacte'])localStorage.removeItem(j+'-partie');};
// Appui visible dès le toucher, repris du jeu d'origine (:active n'est pas fiable sur iPad).
(()=>{const T=new WeakMap();
 document.addEventListener('pointerdown',e=>{const b=e.target.closest?.('button,[role=tab]');if(!b||b.disabled)return;clearTimeout(T.get(b));b.classList.add('appui');b._t0=performance.now();},{passive:true});
 const fin=()=>document.querySelectorAll('.appui').forEach(b=>{clearTimeout(T.get(b));T.set(b,setTimeout(()=>b.classList.remove('appui'),Math.max(0,150-(performance.now()-(b._t0||0)))));});
 for(const n of ['pointerup','pointercancel'])document.addEventListener(n,fin,{passive:true});})();
