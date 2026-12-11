import {setGameIcon} from './building-ui';
import type {Atmosphere} from './atmosphere';

// Original synthesized cues and an original quiet instrumental loop. No external audio or autoplay.
let enabled=false,music=false,ctx:AudioContext|undefined,lastError=0,timer:ReturnType<typeof setInterval>|undefined,step=0,nextAt=0,musicBus:GainNode|undefined;
const tune=[76,79,81,79,74,76,72,0,69,72,76,74,71,69,67,0,72,76,79,76,74,72,69,0,71,74,77,74,76,72,67,0];
const chords=[[48,55,64],[45,52,60],[53,60,69],[55,62,71]];
type AmbientLayer={source:AudioBufferSourceNode;filter:BiquadFilterNode;volume:GainNode};
let ambientSound:{rain:AmbientLayer;road:AmbientLayer}|undefined;
let ambience:Atmosphere|undefined,birdAt=0;
function tone(midi:number,at:number,len:number,volume:number,bus:AudioNode,type:OscillatorType='sine'){if(!ctx||!midi)return;const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.value=440*2**((midi-69)/12);g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(volume,at+.035);g.gain.exponentialRampToValueAtTime(.0001,at+len);o.connect(g).connect(bus);o.start(at);o.stop(at+len+.01);o.onended=()=>{o.disconnect();g.disconnect();};}
function stopMusic(){if(timer!==undefined){clearInterval(timer);timer=undefined;}if(musicBus){musicBus.disconnect();musicBus=undefined;}}
function pump(){if(!ctx||!musicBus||!music||document.hidden||ctx.state!=='running')return;const now=ctx.currentTime;if(nextAt<now)nextAt=now+.05;while(nextAt<now+.2){const i=step%tune.length;const c=chords[Math.floor(i/8)];tone(tune[i],nextAt,.63,.045,musicBus,'sine');if(i%4===0){tone(c[0],nextAt,1.4,.031,musicBus);tone(c[1],nextAt+.15,1.2,.019,musicBus);tone(c[2],nextAt+.3,1.1,.015,musicBus);}step++;nextAt+=.48;}}
function startMusic(){if(!ctx||!music||document.hidden||ctx.state!=='running'||timer!==undefined)return;musicBus=ctx.createGain();musicBus.gain.value=.65;musicBus.connect(ctx.destination);nextAt=ctx.currentTime+.04;timer=setInterval(pump,80);pump();}
export function playCue(kind:'click'|'error'='click'){if(!enabled||!ctx||ctx.state!=='running')return;const now=ctx.currentTime;if(kind==='error'&&now-lastError<.4)return;if(kind==='error')lastError=now;tone(kind==='click'?74:50,now,.13,.045,ctx.destination,'triangle');}
function ambientLayer(context:AudioContext,noise:AudioBuffer,type:BiquadFilterType,frequency:number):AmbientLayer{
 const source=context.createBufferSource(),filter=context.createBiquadFilter(),volume=context.createGain();
 source.buffer=noise;source.loop=true;
 filter.type=type;filter.frequency.value=frequency;filter.Q.value=.4;
 volume.gain.value=0;
 source.connect(filter).connect(volume).connect(context.destination);
 source.start();
 return {source,filter,volume};
}
function mixStreet(){
 const context=ctx;
 if(!enabled||!context||context.state!=='running'||document.hidden||!ambience){
  if(ambientSound)for(const {source,filter,volume} of Object.values(ambientSound)){
   source.stop();source.disconnect();filter.disconnect();volume.disconnect();
  }
  ambientSound=undefined;
  return;
 }
 if(!ambientSound){
  const rate=context.sampleRate/2,noise=context.createBuffer(1,Math.floor(rate*3),rate);
  const data=noise.getChannelData(0);
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
  ambientSound={rain:ambientLayer(context,noise,'bandpass',1250),road:ambientLayer(context,noise,'lowpass',135)};
 }
 const {rain,road}=ambientSound;
 const now=context.currentTime,{weather,traffic,night,mist}=ambience;
 rain.volume.gain.setTargetAtTime(weather.rain*.22,now,.35);
 rain.filter.frequency.setTargetAtTime(1380-night*420,now,.35);
 road.volume.gain.setTargetAtTime(.015+traffic*.083,now,.45);
 if(mist>.35&&night<.5&&weather.overcast<.2&&now>=birdAt){
  tone(90,now,.14,.015,context.destination);
  tone(95,now+.13,.18,.010,context.destination);
  birdAt=now+10+Math.random()*9;
 }
}
export function setStreetAmbience(value:Atmosphere|undefined){
 ambience=value;
 mixStreet();
}
function syncAudio(){startMusic();mixStreet();}
export function initExperience(){
 const effects=document.getElementById('soundToggle'),background=document.getElementById('musicToggle');
 if(!effects||!background)return;
 try{
  enabled=localStorage.getItem('plaza-sound')==='on';
  music=localStorage.getItem('plaza-music')==='on';
 }catch{}
 const update=()=>{
  setGameIcon(effects,enabled?'soundOn':'soundOff');
  effects.setAttribute('aria-pressed',String(enabled));
  effects.title=enabled?'Bisukan efek suara':'Aktifkan efek suara';
  setGameIcon(background,music?'musicOn':'musicOff');
  background.setAttribute('aria-pressed',String(music));
  background.title=music?'Bisukan musik latar':'Aktifkan musik latar';
 };
 const unlock=()=>{
  if(!enabled&&!music)return;
  try{
   ctx??=new AudioContext();
   if(ctx.state==='suspended')void ctx.resume().then(syncAudio).catch(()=>{});
   else syncAudio();
  }catch{enabled=false;music=false;stopMusic();update();}
 };
 update();
 effects.addEventListener('click',()=>{
  enabled=!enabled;
  try{localStorage.setItem('plaza-sound',enabled?'on':'off');}catch{}
  unlock();mixStreet();update();
 });
 background.addEventListener('click',()=>{
  music=!music;
  try{localStorage.setItem('plaza-music',music?'on':'off');}catch{}
  if(!music)stopMusic();
  unlock();update();
 });
 document.addEventListener('click',e=>{
  if(!(e.target instanceof Element)||!e.target.closest('button:not(:disabled)'))return;
  unlock();playCue();
 });
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stopMusic();syncAudio();});
}
