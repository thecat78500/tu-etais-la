// Scanner le QR code de l'iPad depuis l'application installée : sur iPhone, l'appareil photo ouvre Safari, pas l'application.
// shortcut: le lecteur du navigateur s'il existe (Android), sinon jsqr.js (iPhone, iPad) ; à retirer quand Safari saura lire un QR code.
const JSQR=ICI+'jsqr.js';let fluxQR=null;
// On ne garde que le code de la partie, jamais l'adresse lue.
const codeDuQR=t=>{let c=String(t||'').trim();try{c=new URL(c).searchParams.get('partie')||'';}catch{}c=c.toUpperCase();return /^[IBEP][0-9A-F]{6}$/.test(c)?c:'';};
async function lecteurQR(){if('BarcodeDetector' in window)try{if((await BarcodeDetector.getSupportedFormats()).includes('qr_code')){const d=new BarcodeDetector({formats:['qr_code']});return async c=>(await d.detect(c))[0]?.rawValue;}}catch{}
 if(!window.jsQR)await new Promise((ok,non)=>{const s=el('script');s.src=JSQR;s.onload=ok;s.onerror=()=>non(Error('Le lecteur ne répond pas. Écris le code affiché sur l’iPad.'));document.head.append(s);});
 return async c=>{const i=c.getContext('2d').getImageData(0,0,c.width,c.height);return jsQR(i.data,i.width,i.height)?.data;};}
const fermerCamera=()=>{fluxQR?.getTracks().forEach(t=>t.stop());fluxQR=null;$('scan-video').srcObject=null;if($('scanner').open)$('scanner').close();};
async function scanner(trouve){const d=$('scanner'),film=$('scan-video');$('scan-aide').textContent='Vise le QR code affiché sur l’iPad.';d.showModal();
 try{fluxQR=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'},audio:false});if(!d.open)return fermerCamera();film.srcObject=fluxQR;await film.play();const lire=await lecteurQR(),c=el('canvas');
  while(fluxQR&&d.open){const k=Math.min(1,720/Math.max(film.videoWidth,film.videoHeight,1));c.width=film.videoWidth*k;c.height=film.videoHeight*k;
   if(c.width&&c.height){c.getContext('2d',{willReadFrequently:true}).drawImage(film,0,0,c.width,c.height);const t=await lire(c),code=codeDuQR(t);if(code){navigator.vibrate?.(60);fermerCamera();return trouve(code);}if(t)$('scan-aide').textContent='Ce QR code n’est pas celui du jeu.';}
   await new Promise(r=>setTimeout(r,150));}}
 catch(e){fermerCamera();erreur(Error(e.name==='NotAllowedError'?'L’appareil photo est refusé. Autorise-le, ou écris le code.':e.name==='NotFoundError'?'Aucun appareil photo. Écris le code affiché sur l’iPad.':e.message));}}
$('scanner').addEventListener('close',fermerCamera);$('scan-fermer').onclick=fermerCamera;document.addEventListener('visibilitychange',()=>document.hidden&&fermerCamera());
