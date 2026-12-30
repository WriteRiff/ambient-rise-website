// The sound mixer shared by every page. Nothing loads or plays until someone taps a sound.
import {icons} from './icons.js';
export const SOUNDS={coast:['Rolling Waves','waves'],storm:['Thunder','storm'],drizzle:['Garden Drizzle','drizzle'],falls:['Waterfall','falls'],stream:['Pebble Brook','drop'],grove:['Woodland Birds','bird'],forest:['Night Crickets','moon'],pines:['Wind in Pines','wind'],fire:['Fireplace','fire'],fan:['Box Fan','fan'],white:['White Noise','noise'],train:['Sleeper Train','train'],jet:['Airplane Cabin','jet'],traffic:['Night Traffic','car'],cafe:['Coffee Shop','cup'],felt:['Felt Piano','piano'],purr:['Purring Cat','cat']};
export const MAX=5;
const LENGTH={coast:48,storm:75,drizzle:40,falls:36,stream:44,grove:60,forest:44,pines:44,fire:48,fan:30,white:20,train:48,jet:40,traffic:48,cafe:56,felt:64,purr:30};
export const icon=n=>`<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[n]}</svg>`;
let ctx,master;const files=new Map(),on=new Map(),watch=new Set();
const tell=()=>watch.forEach(f=>f(on));
export const listen=f=>{watch.add(f);f(on)};
export const level=id=>on.get(id)?.v??0;
/** Loudness right now, 0 to 1. */
export function loudness(){if(!mix.meter||!on.size)return 0;mix.meter.getFloatTimeDomainData(mix.wave);let s=0;for(const x of mix.wave)s+=x*x;return Math.min(1,Math.sqrt(s/mix.wave.length)*7)}
export const mix={meter:null,wave:null};
function start(){
 if(!ctx){
  try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}
  ctx=new (window.AudioContext||window.webkitAudioContext)();
  master=ctx.createGain();master.gain.value=.85;
  const soft=ctx.createDynamicsCompressor();soft.threshold.value=-9;soft.knee.value=8;soft.ratio.value=6;
  mix.meter=ctx.createAnalyser();mix.meter.fftSize=1024;mix.wave=new Float32Array(1024);
  master.connect(soft).connect(mix.meter).connect(ctx.destination);
 }
 if(ctx.state!=='running')ctx.resume();
}
function file(id){
 if(!files.has(id)){
  const p=fetch('/sounds/'+id+'.m4a').then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer()}).then(b=>new Promise((ok,no)=>ctx.decodeAudioData(b,ok,no)));
  p.catch(()=>files.delete(id));files.set(id,p);
 }
 return files.get(id);
}
export async function play(id,v=.6){
 if(on.has(id))return;
 if(on.size>=MAX)return say('Five at a time. Turn one off to add another.');
 start();const row={v,busy:true};on.set(id,row);tell();
 try{
  const buf=await file(id);if(on.get(id)!==row)return;
  const src=ctx.createBufferSource(),gain=ctx.createGain();src.buffer=buf;src.loop=true;
  // The file wraps past both ends of the loop, so any encoder silence stays outside it.
  src.loopStart=.12;src.loopEnd=.12+LENGTH[id];
  gain.gain.value=0;gain.gain.setTargetAtTime(curve(row.v),ctx.currentTime,.5);
  src.connect(gain).connect(master);src.start(0,.12);Object.assign(row,{src,gain,busy:false});tell();
 }catch{if(on.get(id)===row){on.delete(id);tell();say(SOUNDS[id][0]+' didn’t load. Tap it to try again.')}}
}
const curve=v=>v*v*1.9;
export function stop(id){const r=on.get(id);if(!r)return;on.delete(id);if(r.src){r.gain.gain.cancelScheduledValues(ctx.currentTime);r.gain.gain.setTargetAtTime(0,ctx.currentTime,.25);r.src.stop(ctx.currentTime+1.6)}tell()}
export const toggle=id=>on.has(id)?stop(id):play(id);
export function volume(id,v){const r=on.get(id);if(!r)return;r.v=v;r.gain?.gain.setTargetAtTime(curve(v),ctx.currentTime,.06)}
export const silence=()=>[...on.keys()].forEach(stop);
export function setMix(m){for(const id of [...on.keys()])if(!(id in m))stop(id);for(const [id,v] of Object.entries(m))on.has(id)?(volume(id,v),tell()):play(id,v)}
let box,timer;
export function say(t){box??=Object.assign(document.body.appendChild(document.createElement('div')),{className:'say',role:'status'});box.textContent='';requestAnimationFrame(()=>box.textContent=t);clearTimeout(timer);timer=setTimeout(()=>box.textContent='',4200)}
/** Fills `el` with one button and volume slider per sound. */
export function tiles(el,ids){
 el.innerHTML=ids.map(id=>`<li data-s="${id}"><button type="button" aria-pressed="false">${icon(SOUNDS[id][1])}<span>${SOUNDS[id][0]}</span></button><input class="vol" type="range" min="0" max="100" value="60" aria-label="${SOUNDS[id][0]} volume" hidden></li>`).join('');
 el.addEventListener('click',e=>{const b=e.target.closest('button');if(b)toggle(b.closest('[data-s]').dataset.s)});
 el.addEventListener('input',e=>{const id=e.target.closest('[data-s]').dataset.s;e.target.style.setProperty('--v',e.target.value+'%');volume(id,e.target.value/100)});
 const rows=[...el.children].map(li=>[li,li.dataset.s,li.querySelector('button'),li.querySelector('input')]);
 listen(m=>{for(const [li,id,b,r] of rows){const x=m.get(id);li.classList.toggle('on',!!x);b.setAttribute('aria-pressed',!!x);b.setAttribute('aria-busy',!!x?.busy);r.hidden=!x;if(x&&document.activeElement!==r){r.value=x.v*100;r.style.setProperty('--v',x.v*100+'%')}}});
}
/** The "now playing" pill. Hidden while `near` (the page's own mixer) is on screen. */
export function dock(near){
 const d=Object.assign(document.createElement('div'),{className:'dock',innerHTML:'<span></span><button type="button">Stop</button>'});d.setAttribute('role','group');d.setAttribute('aria-label','Now playing');
 d.lastChild.onclick=silence;document.body.append(d);let away=!near;
 const show=()=>{const n=[...on.keys()].map(i=>SOUNDS[i][0]);if(n.length)d.firstChild.textContent=n.length>2?n.length+' sounds playing':n.join(' + ');d.classList.toggle('on',away&&n.length>0)};
 listen(show);if(near)new IntersectionObserver(([e])=>{away=!e.isIntersecting;show()},{threshold:.15}).observe(near);
}
addEventListener('pagehide',()=>{if(on.size)silence()});
