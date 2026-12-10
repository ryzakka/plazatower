import {setGameIcon} from './building-ui';

// Original synthesized cues and an original quiet instrumental loop. No external audio or autoplay.
let enabled=false,music=false,ctx:AudioContext|undefined,lastError=0,timer:ReturnType<typeof setInterval>|undefined,step=0,nextAt=0,musicBus:GainNode|undefined;
const tune=[76,79,81,79,74,76,72,0,69,72,76,74,71,69,67,0,72,76,79,76,74,72,69,0,71,74,77,74,76,72,67,0];
const chords=[[48,55,64],[45,52,60],[53,60,69],[55,62,71]];
function tone(midi:number,at:number,len:number,volume:number,bus:AudioNode,type:OscillatorType='sine'){if(!ctx||!midi)return;const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.value=440*2**((midi-69)/12);g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(volume,at+.035);g.gain.exponentialRampToValueAtTime(.0001,at+len);o.connect(g).connect(bus);o.start(at);o.stop(at+len+.01);o.onended=()=>{o.disconnect();g.disconnect();};}
function stopMusic(){if(timer!==undefined){clearInterval(timer);timer=undefined;}if(musicBus){musicBus.disconnect();musicBus=undefined;}}
function pump(){if(!ctx||!musicBus||!music||document.hidden||ctx.state!=='running')return;const now=ctx.currentTime;if(nextAt<now)nextAt=now+.05;while(nextAt<now+.2){const i=step%tune.length;const c=chords[Math.floor(i/8)];tone(tune[i],nextAt,.63,.045,musicBus,'sine');if(i%4===0){tone(c[0],nextAt,1.4,.031,musicBus);tone(c[1],nextAt+.15,1.2,.019,musicBus);tone(c[2],nextAt+.3,1.1,.015,musicBus);}step++;nextAt+=.48;}}
function startMusic(){if(!ctx||!music||document.hidden||ctx.state!=='running'||timer!==undefined)return;musicBus=ctx.createGain();musicBus.gain.value=.65;musicBus.connect(ctx.destination);nextAt=ctx.currentTime+.04;timer=setInterval(pump,80);pump();}
export function playCue(kind:'click'|'error'='click'){if(!enabled||!ctx||ctx.state!=='running')return;const now=ctx.currentTime;if(kind==='error'&&now-lastError<.4)return;if(kind==='error')lastError=now;tone(kind==='click'?74:50,now,.13,.045,ctx.destination,'triangle');}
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
   if(ctx.state==='suspended')void ctx.resume().then(startMusic).catch(()=>{});
   else startMusic();
  }catch{enabled=false;music=false;stopMusic();update();}
 };
 update();
 effects.addEventListener('click',()=>{
  enabled=!enabled;
  try{localStorage.setItem('plaza-sound',enabled?'on':'off');}catch{}
  unlock();update();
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
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stopMusic();else startMusic();});
}
