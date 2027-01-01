// Ce que les écrans des boîtes et de L’échange ont en commun. La page donne montrer, bouton, mode, maison et v.
const S=ICI+'assets/';
// Un film sans texte, muet : les bruits viennent du jeu. S'il ne démarre pas, on passe.
const film=(src,max)=>new Promise(f=>{const x=el('video');x.muted=x.playsInline=true;x.src=S+src;const fin=()=>f();x.onended=x.onerror=fin;setTimeout(fin,max);montrer(x);x.play().catch(fin);});
// Une voix sur l'iPad : la musique s'efface le temps de la phrase.
const parler=async(id,apres=0)=>{await new Promise(f=>setTimeout(f,apres));Son.baisser(true);Son.jouer(id);setTimeout(()=>Son.baisser(false),5500);};
// À la fin, la partie est oubliée : en revenant, on repart d'une table neuve. Depuis le menu, elle reste gardée.
const changerJeu=()=>el('button','Changer de jeu','doux',()=>{if(typeof v!=='undefined'&&v?.phase==='fin')poser(null);location.href='jeux.html';});
const sortie=()=>{const d=el('div',null,'rang2 sortie');d.append(...parent===window?[changerJeu()]:[],bouton('Rejouer',()=>agir({action:'nouvelle',nombre:v.joueurs.length})));return d;};
const nombres=(n,min=4)=>{const c=el('select');c.setAttribute('aria-label','Nombre de joueurs');for(let i=min;i<=10;i++)c.append(Object.assign(el('option',i+' joueurs'),{value:i,selected:i===n}));return c;};
// La connexion de la régie, la même que pour l'ancien jeu : seul l'organisateur crée une partie en ligne.
const REGIE='tu-etais-la-organisateur-v1',jetonRegie=()=>{try{return JSON.parse(localStorage.getItem(REGIE))?.jeton||'';}catch{return '';}};
function connecter(suite){const f=el('form'),champ=(t,o)=>{const l=el('label',t);l.append(Object.assign(el('input'),{required:true},o));return l;},note=el('p');f.method='post';note.setAttribute('role','alert');const b=el('button','Se connecter','fort');b.type='submit';const annuler=el('button','Annuler','doux',()=>maison());annuler.type='button';
 f.append(champ('Identifiant',{name:'username',autocomplete:'username',autocapitalize:'none'}),champ('Mot de passe',{name:'password',type:'password',autocomplete:'current-password'}),note,b,annuler);
 f.onsubmit=async e=>{e.preventDefault();b.disabled=true;note.textContent='';try{const q=await fetch('https://srv1396197.hstgr.cloud/webhook/tu-etais-la/connexion',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({login:f.username.value.trim(),motdepasse:f.password.value}),credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(20000)}),t=await q.json();if(!t.ok||typeof t.jeton!=='string')throw Error(t.erreur||'Connexion impossible. Réessaie.');localStorage.setItem(REGIE,JSON.stringify({version:2,jeton:t.jeton}));suite();}
  catch(x){note.textContent=['TypeError','TimeoutError','SyntaxError'].includes(x.name)?'Le serveur ne répond pas. Réessaie.':x.message;}finally{b.disabled=false;}};montrer(el('h1','Connexion'),el('p','Pour créer une partie, entre ton identifiant et ton mot de passe. Cet iPad s’en souviendra.'),f);}
// L'histoire puis les règles, une fois par groupe. Le son du film demande un appui : c'est le bouton.
async function ouvrirPartie(){if(!v.neuf)return;await new Promise(f=>{const passer=el('button','Passer l’histoire','doux',f);montrer(el('h1','Le dîner de Sally'),el('p','Écoutez l’histoire ensemble.'),bouton('Lancer l’histoire',()=>{const x=el('video');x.playsInline=true;x.src=S+'preuves/affaire-01/videos-jeu/introduction-voix-nettes.mp4';x.onended=x.onerror=f;const p=el('button','Passer','doux',f);p.style.cssText='position:fixed;right:24px;bottom:24px;z-index:1;background:#0009';montrer(x,p);x.play().catch(f);}),passer);});
 await new Promise(f=>montrer(el('h1','Comment on joue'),mode(),bouton('On a compris',f)));}
