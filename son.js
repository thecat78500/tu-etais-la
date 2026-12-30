// Sons du plateau d'origine (narratif-web.js) : même nappe, mêmes bruitages, même cœur qui accélère, même musique d'ouverture.
const Son=(()=>{let ctx,bus,busEffets,busFort,musique,ouverture,volOuverture,bruitTimer,coeurTimer,debutDebat=0,phase='',nuit=0,vivant=false;
const finBruit={},bruit={tampon:null},tampons={},muet=new URLSearchParams(location.search).has('muet');
const reglages={ambiance:!muet,effets:!muet,volAmbiance:25,volEffets:40};try{Object.assign(reglages,JSON.parse(localStorage.getItem('invites-son')||'{}'),muet?{ambiance:false,effets:false}:{});}catch{}
const media=f=>ICI+'assets/audio/'+f;
// Les moments forts : bien au-dessus des autres bruits, avec un limiteur pour ne pas saturer.
const FORTS=['porte-qui-claque','sceau-cede','porte-frappee','telephone-sonne'],enCours={};
// Les bruits qui reviennent le plus ont trois versions, tirées à tour de rôle. Le choc tombe au même moment dans chacune.
const VERSIONS={'porte-qui-claque':['porte-qui-claque','claque-2','claque-3'],'sceau-cede':['sceau-cede','sceau-2','sceau-3'],'porte-frappee':['porte-frappee','coups-2','coups-3'],'voix-pacte':['voix-pacte-1','voix-pacte-2','voix-pacte-3'],'voix-echange':['voix-echange-1','voix-echange-2','voix-echange-3']};
function contexte(){if(ctx)return ctx;try{navigator.audioSession.type='playback';}catch{} // sinon le mode silencieux de l'iPad coupe les bruitages
ctx=new(window.AudioContext||window.webkitAudioContext)();bus=ctx.createGain();bus.gain.value=0;bus.connect(ctx.destination);busEffets=ctx.createGain();busEffets.connect(ctx.destination);busFort=ctx.createGain();const limite=ctx.createDynamicsCompressor();limite.threshold.value=-6;limite.knee.value=0;limite.ratio.value=20;limite.attack.value=.001;busFort.connect(limite).connect(ctx.destination);const etat={ctx,bus};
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
 drone.demarrer();musique=new Audio(media('ambiance.mp3'));musique.loop=true;musique.addEventListener('error',()=>musique=null);
 ouverture=new Audio(media('intro-musique.mp3#t=88'));ouverture.loop=true;volOuverture=ctx.createGain();volOuverture.gain.value=0;ctx.createMediaElementSource(ouverture).connect(volOuverture).connect(ctx.destination);return ctx;}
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
 // 'baisse' : la musique s'arrête sous une vidéo ou une révélation. L'iPad ignore musique.volume : la baisser ne suffit pas, elle couvrait le sceau qui casse.
 // 'coupee' : la musique d'ouverture se tait aussi, sous une vidéo sonore.
 let baisse=false,coupee=false,ouverte=false;
 function niveaux(){if(!ctx)return;const v=reglages.ambiance&&phase!=='noir'?reglages.volAmbiance/100*(baisse?0:.3):0,t=ctx.currentTime;busFort.gain.setTargetAtTime(reglages.effets?reglages.volEffets/100*4:0,t,.15);busEffets.gain.setTargetAtTime(reglages.effets?reglages.volEffets/100:0,t,.15);
  if(musique){musique.volume=v;if(v&&vivant)musique.play().catch(()=>{});else musique.pause();}bus.gain.setTargetAtTime(musique&&!musique.paused?0:v,t,.3);}
 const charger=id=>Promise.all((VERSIONS[id]||[id]).map(lire));
 async function lire(id){if(ctx&&!tampons[id])try{tampons[id]=await ctx.decodeAudioData(await(await fetch(media('effets/'+id+'.wav'))).arrayBuffer());}catch{}}
 async function jouer(id,auHasard){if(!ctx||!reglages.effets)return;const f=VERSIONS[id]?tirer(id,VERSIONS[id]):id;await lire(f);const tampon=tampons[f]||tampons[id];if(!tampon)return;
  const s=ctx.createBufferSource();s.buffer=tampon;finBruit[id]=ctx.currentTime+s.buffer.duration;
  // Un bruit au hasard vient d'un côté de la pièce, comme dans le jeu d'origine.
  if(auHasard&&ctx.createStereoPanner){const cote=ctx.createStereoPanner();cote.pan.value=Math.random()*1.6-.8;s.connect(cote).connect(busEffets);}else s.connect(FORTS.includes(id)||/^(voix|geste)-/.test(id)?busFort:busEffets);enCours[id]=s;s.start();}
 const taire=id=>{try{enCours[id]?.stop();}catch{}delete enCours[id];};
 function glisser(v,duree){const t=ctx.currentTime,g=volOuverture.gain;g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);g.linearRampToValueAtTime(v,t+duree);}
 function hasard(){clearTimeout(bruitTimer);if(!vivant||phase==='noir')return;const [a,b]=nuit<3?[14000,32000]:nuit<5?[10000,25000]:[7000,18000];
  bruitTimer=setTimeout(()=>{if(ctx&&reglages.effets&&!baisse&&!document.hidden){const t=ctx.currentTime,l=['craquement','vent','horloge','porte','murmure',...(nuit>3?['cri-lointain','coups']:[])].filter(x=>!(finBruit[x]>t)),x=l[Math.floor(Math.random()*l.length)];if(x==='porte'){grincement(t,230,150,1.6,.13);coup(t+1.5,70,.3);}else jouer(x,true);}hasard();},a+Math.random()*(b-a));}
 function battre(){clearTimeout(coeurTimer);if(!['lumiere','vote','finale'].includes(phase))return;const f=Math.min(1,(Date.now()-debutDebat)/180000);
  if(ctx&&reglages.effets&&!baisse&&!document.hidden){const t=ctx.currentTime,n=.1+.3*f;coup(t,56,n,.15);coup(t,33,n*.8,.3);coup(t+.26,47,n*.7,.18);}coeurTimer=setTimeout(battre,1000-500*f);}
 // La nuit : la musique se coupe, un souffle s'éteint, puis on frappe à la porte. Dès qu'un sceau a cédé, ce sont des pas, plus proches à chaque sceau perdu.
 // Les pas suivent seulement les sceaux, que tout le monde connaît. Ils sont réservés à la nuit.
 let pasTimer,marche=null;
 function seTaire(proche){clearTimeout(pasTimer);if(marche){marche.gain.setTargetAtTime(0,ctx.currentTime,.1);marche=null;}if(phase!=='noir')return;
  if(ctx&&reglages.ambiance&&!baisse){const t=ctx.currentTime;bus.gain.cancelScheduledValues(t);bus.gain.setTargetAtTime(reglages.volAmbiance/100,t,.2);bus.gain.setTargetAtTime(0,t+1,1);}
  let reste=3;const venir=()=>{if(ctx&&!document.hidden)proche?marcher(proche):jouer('porte-frappee');if(--reste)pasTimer=setTimeout(venir,20000+Math.random()*12000);};pasTimer=setTimeout(venir,6000+Math.random()*2000);}
 async function marcher(proche){const id='pas-dans-lescalier';await charger(id);if(!reglages.effets||!tampons[id]||phase!=='noir')return;
  const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=tampons[id];f.type='lowpass';f.frequency.value=1500*Math.pow(8,proche);g.gain.value=.45+.55*proche;s.connect(f).connect(g).connect(busFort);marche=g;s.start();}
 return {reglages,charger,jouer,taire,
  reveiller(){const neuf=!ctx;contexte();if(neuf)FORTS.forEach(charger);if(neuf||ctx.state!=='running'||phase!=='noir'){ctx.resume();niveaux();}},
  reprendre(){if(ctx&&!document.hidden)this.reveiller();},
  regler(o){Object.assign(reglages,o);try{localStorage.setItem('invites-son',JSON.stringify(reglages));}catch{}contexte().resume();niveaux();},
  baisser(v,tout){baisse=v;coupee=!!tout;niveaux();if(ctx&&ouverte)glisser(coupee?0:.35,coupee?.3:2);},
  ouvrir(v){if(!ctx||v&&!reglages.ambiance)return;ouverte=v;glisser(v&&!coupee?.35:0,2);if(v){ouverture.currentTime=88;ouverture.play().catch(()=>{});}else setTimeout(()=>ouverture.pause(),2100);},
  moment(p,n,proche=0){if(p===phase)return;phase=p;nuit=n;vivant=!['accueil','fin'].includes(p);if(p==='lumiere'||p==='finale')debutDebat=Date.now();if(ouverte&&!['recherche','fouille','roles'].includes(p))this.ouvrir(false);niveaux();hasard();battre();seTaire(proche);}};})();
// L'iPad n'accepte le son qu'après un appui terminé, et le coupe quand il s'endort : on le relance à chaque appui et à chaque retour.
for(const e of ['pointerdown','pointerup','click'])document.addEventListener(e,()=>Son.reveiller());document.addEventListener('visibilitychange',()=>Son.reprendre());
