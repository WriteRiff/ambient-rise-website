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
const MINUTES=10,short=/^(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+)$/.test(location.hostname)&&Number(new URLSearchParams(location.search).get('minutes'));
const seconds=60*(short>0&&short<MINUTES?short:MINUTES),sources=new Set();
let bus,end=0,alarm,idle,tail=0,suspending,expired=false;
function session(type){try{if(navigator.audioSession)navigator.audioSession.type=type}catch{}}
function sleep(){
 clearTimeout(idle);idle=null;if(on.size||!ctx)return;
 session('auto');suspending=ctx.suspend().catch(()=>{});
}
function empty(){
 if(on.size)return;
 clearTimeout(alarm);end=0;bus=null;
 const left=tail-ctx.currentTime;
 if(left>0&&ctx.state==='running')idle=setTimeout(sleep,left*1000);else sleep();
}
function check(){
 clearTimeout(alarm);if(!end)return;
 const left=end-ctx.currentTime;
 if(left>0){alarm=setTimeout(check,Math.max(50,left*1000));return}
 on.clear();empty();tell();expired=true;notice();
}
function notice(){if(expired&&!document.hidden){expired=false;say('Your '+MINUTES+' minutes are up. Tap a sound to play again.')}}
document.addEventListener('visibilitychange',()=>{check();notice()});
async function resume(){
 const pending=suspending;
 await Promise.all([pending,ctx.resume()]);
 if(pending===suspending)suspending=null;
 if(!on.size&&ctx.state==='running')empty();
}
async function start(){
 clearTimeout(idle);idle=null;session('playback');
 if(!ctx){
  ctx=new (window.AudioContext||window.webkitAudioContext)();
  master=ctx.createGain();master.gain.value=.85;
  const soft=ctx.createDynamicsCompressor();soft.threshold.value=-9;soft.knee.value=8;soft.ratio.value=6;
  mix.meter=ctx.createAnalyser();mix.meter.fftSize=1024;mix.wave=new Float32Array(1024);
  master.connect(soft).connect(mix.meter).connect(ctx.destination);
 }
 if(suspending||ctx.state!=='running')await resume();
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
 const row={v,busy:true};on.set(id,row);tell();
 try{
  const [,buf]=await Promise.all([start(),file(id)]);if(on.get(id)!==row)return;
  if(ctx.state!=='running')await resume();
  check();if(on.get(id)!==row)return;
  if(ctx.state!=='running')throw Error(ctx.state);
  const src=ctx.createBufferSource(),gain=ctx.createGain();src.buffer=buf;src.loop=true;
  // The file wraps past both ends of the loop, so any encoder silence stays outside it.
  src.loopStart=.12;src.loopEnd=.12+LENGTH[id];
  const now=ctx.currentTime;
  gain.gain.value=0;gain.gain.setTargetAtTime(curve(row.v),now,.5);
  // One fade downstream of the sliders. A fresh mix can start while the old one dies away.
  if(!bus){bus=ctx.createGain();bus.connect(master);end=now+seconds;
   bus.gain.setValueAtTime(1,Math.max(now,end-8));bus.gain.linearRampToValueAtTime(0,end);check()}
  src.connect(gain).connect(bus);src.start(now,.12);src.stop(end);
  sources.add(src);src.onended=()=>{sources.delete(src);if(!on.size&&idle&&tail<=ctx.currentTime)sleep();else check()};
  Object.assign(row,{src,gain,busy:false});tell();
 }catch{if(on.get(id)===row){on.delete(id);if(ctx)empty();else session('auto');tell();say(SOUNDS[id][0]+' didn’t load. Tap it to try again.')}}
}
const curve=v=>v*v*1.9;
function remove(id){const r=on.get(id);on.delete(id);if(r.src){const now=ctx.currentTime,until=Math.min(end,now+1.6);r.gain.gain.cancelScheduledValues(now);r.gain.gain.setTargetAtTime(0,now,.25);r.src.stop(until);tail=Math.max(tail,until)}tell()}
export function stop(id){if(on.has(id)){remove(id);empty()}}
export const toggle=id=>on.has(id)?stop(id):play(id);
export function volume(id,v){const r=on.get(id);if(!r)return;r.v=v;r.gain?.gain.setTargetAtTime(curve(v),ctx.currentTime,.06)}
export const silence=()=>[...on.keys()].forEach(stop);
export function setMix(m){for(const id of [...on.keys()])if(!(id in m))remove(id);for(const [id,v] of Object.entries(m))on.has(id)?(volume(id,v),tell()):play(id,v);if(ctx)empty()}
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
addEventListener('pagehide',()=>{if(!ctx)return;for(const src of sources){src.stop();src.disconnect()}sources.clear();on.clear();tail=0;empty();tell()});
