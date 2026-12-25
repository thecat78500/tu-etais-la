// Gestes du téléphone d'origine (joueur.js) : onglets à toucher, à tirer ou à balayer, coffre à maintenir, feuilles à repousser.
const ONGLETS=['nuit','secret','journal'],barre=$('onglets');let onglet=0,quandOnglet=()=>{};
function montrerOnglet(i){
 i=Math.max(0,Math.min(2,i));if(i!==onglet)loupe();onglet=i;document.body.dataset.onglet=i;barre.style.setProperty('--i',i);
 ONGLETS.forEach((n,k)=>{$('o-'+n).hidden=k!==i;$('t-'+n).setAttribute('aria-selected',k===i);$('t-'+n).tabIndex=k===i?0:-1;});
 quandOnglet(i);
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
const lacher=e=>{if(!g||g.id!==e.pointerId)return;const s=g;g=null;barre.classList.remove('tire');barre.style.setProperty('--etire',1);
 if(s.p!==null){glisse=performance.now()+360;if(e.type==='pointerup')montrerOnglet(Math.round(s.p));else barre.style.setProperty('--i',onglet);}};
for(const n of ['pointerup','pointercancel','lostpointercapture'])barre.addEventListener(n,lacher);
barre.addEventListener('pointerleave',e=>{if(g?.id===e.pointerId&&g.p===null)g=null;});
const coque=document.querySelector('main');let balai=null;
coque.addEventListener('pointerdown',e=>{balai=barre.hidden||e.pointerType==='mouse'||e.target.closest('button,input')?null:{x:e.clientX,y:e.clientY};});
coque.addEventListener('pointercancel',()=>balai=null);
coque.addEventListener('pointerup',e=>{const s=balai;balai=null;if(!s)return;const dx=e.clientX-s.x;if(Math.abs(dx)>70&&Math.abs(dx)>2*Math.abs(e.clientY-s.y))montrerOnglet(onglet+(dx<0?1:-1));});
// Visible seulement tant que le pouce (ou Espace / Entrée) reste appuyé.
function maintenir(b,f){
 b.addEventListener('pointerdown',e=>{try{b.setPointerCapture(e.pointerId);}catch{}f(true);});
 for(const n of ['pointerup','pointercancel','lostpointercapture','blur'])b.addEventListener(n,()=>f(false));
 b.addEventListener('keydown',e=>{if((e.key===' '||e.key==='Enter')&&!e.repeat){e.preventDefault();f(true);}});
 b.addEventListener('keyup',()=>f(false));b.addEventListener('contextmenu',e=>e.preventDefault());
}
// Sans argument : on quitte l'écran, tout ce qui est secret disparaît, la carte de rôle comprise.
function loupe(b,texte){if(!b)montrerRole(false);const l=$('loupe');l.hidden=!texte;l.textContent=texte||'';}
for(const [id,axe] of [['reglages','y'],['tablee','x'],['regles-feuille','y'],['sally','y']]){
 const d=$(id),p=d.querySelector('.panneau'),prise=axe==='y'?d.querySelector('.tete'):p;let s=null;
 d.addEventListener('click',e=>{if(e.target===d||e.target.closest('[data-fermer]'))d.close();});
 prise.addEventListener('pointerdown',e=>{if(!e.target.closest('button'))s={x:e.clientX,y:e.clientY,t:e.timeStamp,d:0};});
 prise.addEventListener('pointermove',e=>{if(!s||!e.buttons)return;const v=axe==='y'?e.clientY-s.y:s.x-e.clientX;if(v<8&&!s.d)return;try{prise.setPointerCapture(e.pointerId);}catch{}s.d=v;const m=v<0?v/6:v;p.style.transform=axe==='y'?'translateY('+m+'px)':'translateX('+-m+'px)';});
 const fin=e=>{const f=s;s=null;if(!f)return;const taille=axe==='y'?p.offsetHeight:p.offsetWidth,part=f.d>taille*.35||f.d>40&&e.timeStamp-f.t<250;
  p.style.transition='transform .3s cubic-bezier(.32,.72,0,1)';p.style.transform=part?(axe==='y'?'translateY(105%)':'translateX(-105%)'):'';
  setTimeout(()=>{p.style.transition='';if(part){d.close();p.style.transform='';}},part?280:300);};
 prise.addEventListener('pointerup',fin);prise.addEventListener('pointercancel',fin);
}
