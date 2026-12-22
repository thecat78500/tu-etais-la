// Affiche un fragment du chemin : vidéo de caméra + horodatage incrusté par l'appli.
// Vidéo non chargée : jamais de texte décrivant l'image (demande de David), « Revoir » la recharge.
(function(){
const STYLE='.cam{position:relative;aspect-ratio:16/9;background:#0b0d0c;border-radius:14px;overflow:hidden;color:#cfe8d4;font:600 13px/1.3 ui-monospace,Menlo,Consolas,monospace}'
+'.cam video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:grayscale(.85) contrast(1.1) brightness(.8)}'
+'.cam video.sol{transform:scale(1.6);transform-origin:45% 100%;filter:grayscale(1) contrast(1.15) brightness(1.05)}' // manche 2 : cadrage serré sur le sol devant la porte, l'objet garde sa vraie taille
+'.cam::before{content:"";position:absolute;top:0;left:0;width:30%;height:16%;z-index:1;pointer-events:none;background:radial-gradient(ellipse 60% 100% at 0 0,#000 70%,transparent)}' // cache le logo « AI » de la vidéo (coin haut gauche)
+'.cam .heure{position:absolute;top:10px;left:12px;text-shadow:0 1px 2px #000;letter-spacing:.04em;z-index:2}'
+'.cam .heure::before{content:"";display:inline-block;width:8px;height:8px;margin-right:6px;border-radius:50%;background:#e5484d;animation:rec 1.4s steps(2,jump-none) infinite}'
+'.cam .lieu{position:absolute;bottom:10px;left:12px;opacity:.75;text-shadow:0 1px 2px #000;z-index:2}'
+'.cam .revoir{position:absolute;right:8px;bottom:8px;z-index:3;min-height:44px;padding:6px 14px;font-size:15px}.cam .revoir[hidden]{display:none}'
+'.cam .secours{position:absolute;inset:0;display:grid;place-items:center;padding:18px;text-align:center;opacity:.8}.cam .secours[hidden]{display:none}'
+'@keyframes rec{50%{opacity:0}}@media (prefers-reduced-motion:reduce){.cam .heure::before{animation:none}}';
function creer(fragment){
 if(!document.getElementById('cam-style')){const s=document.createElement('style');s.id='cam-style';s.textContent=STYLE;document.head.appendChild(s);}
 const cam=document.createElement('div');cam.className='cam';cam.setAttribute('role','group');cam.setAttribute('aria-label',fragment.texte);
 const heure=document.createElement('div');heure.className='heure';heure.textContent=fragment.momentAffiche;
 const lieu=document.createElement('div');lieu.className='lieu';lieu.textContent='CAM · '+fragment.piece.toUpperCase();
 const v=document.createElement('video');v.src=fragment.video;v.muted=true;v.autoplay=true;v.playsInline=true;if(/cam-passage-/.test(fragment.video))v.className='sol';
 const secours=document.createElement('div');secours.className='secours';secours.textContent='Vidéo non chargée';secours.hidden=true;
 v.addEventListener('error',()=>{secours.hidden=false;revoir.hidden=false;});v.addEventListener('playing',()=>secours.hidden=true);
 // Jouée une seule fois ; « Revoir » la relance.
 const revoir=document.createElement('button');revoir.type='button';revoir.className='revoir';revoir.textContent='▶ Revoir';revoir.onclick=()=>{if(v.error)v.load();else v.currentTime=0;v.play().catch(()=>{});};
 v.addEventListener('play',()=>revoir.hidden=true);for(const n of ['pause','ended'])v.addEventListener(n,()=>revoir.hidden=false);
 cam.append(v,secours,heure,lieu,revoir);return cam;}
const api={creer};if(typeof module!=='undefined'&&module.exports)module.exports=api;else window.CameraFragment=api;
})();
