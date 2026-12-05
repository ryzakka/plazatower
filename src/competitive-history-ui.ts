import {historySegments,historyValue,rankMovement,rivalryEvents,type HistoryMetric,type Observation} from './competitive-history';
import {DISTRICTS} from './world';
import {districtImage} from './immersion-ui';
import './competitive-history.css';
const create=(tag:string,text?:string,cls?:string)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
const fmt=(n:number,digits=1)=>n.toLocaleString('id-ID',{maximumFractionDigits:digits});
const stamp=(t:number)=>new Date(t).toLocaleString('id-ID',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
const palette=['#9b641d','#267a9e','#417b4c','#9d5936','#7452a3'];
const metrics:Record<HistoryMetric,string>={overall:'Skor',seasonal:'Musim',local:'Kurs',rank:'Peringkat'};
let metric:HistoryMetric='overall',range:'season'|'day'|'fortnight'='season';
export function movementLabel(history:readonly Observation[],district:number){const m=rankMovement(history,district);if(!m)return null;const e=create('span',m.delta>0?`↑${m.delta}`:m.delta<0?`↓${-m.delta}`:'–',`history-movement ${m.delta>0?'up':m.delta<0?'down':'flat'}`);e.title=`Peringkat ${stamp(m.from)} → ${stamp(m.to)} (catatan terakhir, bukan perubahan langsung)`;e.setAttribute('aria-label',m.delta>0?`Naik ${m.delta} peringkat pada catatan terakhir`:m.delta<0?`Turun ${-m.delta} peringkat pada catatan terakhir`:'Peringkat tetap pada catatan terakhir');return e;}
function svgNode<K extends keyof SVGElementTagNameMap>(tag:K,attrs:Record<string,string|number>={}){const e=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));return e;}
function chart(samples:readonly Observation[],selected:number,kind:HistoryMetric){
 const svg=svgNode('svg',{viewBox:'0 0 340 160',role:'img','aria-label':`Grafik ${metrics[kind]} lima distrik berdasarkan waktu pencatatan`});svg.classList.add('history-chart');const title=svgNode('title');title.textContent=`Riwayat ${metrics[kind]} · ${DISTRICTS[selected].name} disorot`;svg.append(title);
 const x0=36,x1=329,y0=10,y1=130;
 const first=samples[0].at,last=samples.at(-1)!.at,span=Math.max(1,last-first);
 const series=DISTRICTS.map((_,i)=>historySegments(samples,i,kind));
 const values=series.flat(2).map(p=>p.value);if(!values.length){const empty=svgNode('text',{x:170,y:80,'text-anchor':'middle',fill:'#735b48','font-size':12});empty.textContent='Tidak ada nilai yang dapat digambar.';svg.append(empty);return svg;}
 let low=kind==='rank'?1:Math.min(0,...values),high=kind==='rank'?5:Math.max(...values,kind==='local'?1:1);
 if(kind==='local'){low=Math.min(...values);high=Math.max(...values);const pad=Math.max((high-low)*.12,.015);low=Math.max(0,low-pad);high+=pad;}
 if(kind==='overall'){high=Math.max(100,high);low=0;}
 if(kind==='seasonal'){low=Math.min(-10,low);high=Math.max(10,high);}
 const mapX=(at:number)=>samples.length===1?(x0+x1)/2:x0+(at-first)/span*(x1-x0);
 const mapY=(v:number)=>kind==='rank'?y0+(v-low)/(high-low)*(y1-y0):y1-(v-low)/(high-low)*(y1-y0);
 for(let k=0;k<=4;k++){const v=low+(high-low)*k/4,y=mapY(v);svg.append(svgNode('line',{x1:x0,y1:y,x2:x1,y2:y,stroke:'#a98e664b','stroke-width':1}));const text=svgNode('text',{x:x0-4,y:y+3,'text-anchor':'end',fill:'#735b48','font-size':9});text.textContent=kind==='rank'?'#'+Math.round(v):fmt(v,kind==='local'?2:0);svg.append(text);}
 for(const [t,x,anchor] of (samples.length===1?[[first,(x0+x1)/2,'middle']]:[[first,x0,'start'],[last,x1,'end']]) as [number,number,string][]){const text=svgNode('text',{x,y:146,'text-anchor':anchor,fill:'#735b48','font-size':9});text.textContent=stamp(t);svg.append(text);}
 for(const i of [...DISTRICTS.keys()].filter(i=>i!==selected).concat(selected)){for(const points of series[i]){if(!points.length)continue;const color=palette[i],emphasized=i===selected;if(points.length>1)svg.append(svgNode('polyline',{points:points.map(p=>`${mapX(p.at)},${mapY(p.value)}`).join(' '),fill:'none',stroke:color,'stroke-width':emphasized?2.7:1.5,opacity:emphasized?1:.72,'stroke-linejoin':'round','stroke-linecap':'round'}));for(const p of points.length===1?points:points.slice(-1)){const dot=svgNode('circle',{cx:mapX(p.at),cy:mapY(p.value),r:emphasized?3:2,fill:color});const label=svgNode('title');label.textContent=`${DISTRICTS[i].name} · ${stamp(p.at)} · ${fmt(p.value,3)}`;dot.append(label);svg.append(dot);}}}
 return svg;
}
export function competitiveHistoryPanel(history:readonly Observation[],district:number,season:number,now:number,onDistrict:(d:number)=>void){
 const section=create('section',undefined,'competitive-history');section.append(create('h4','Riwayat persaingan'));
 if(!history.length){section.append(create('p','Belum ada catatan server. Riwayat mulai dikumpulkan setelah backend Competitive World aktif; data lama tidak direka ulang.','history-note'));return section;}
 const controls=create('div',undefined,'history-tabs'),ranges=create('div',undefined,'history-ranges'),content=create('div',undefined,'history-content');section.append(controls,ranges,content);
 const add=(parent:HTMLElement,label:string,pressed:()=>boolean,fn:()=>void)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=()=>{fn();render();};b.setAttribute('aria-pressed',String(pressed()));parent.append(b);};
 function render(){controls.replaceChildren();ranges.replaceChildren();content.replaceChildren();for(const k of Object.keys(metrics) as HistoryMetric[])add(controls,metrics[k],()=>metric===k,()=>metric=k);for(const [k,label] of [['day','24 jam'],['season','Musim ini'],['fortnight','14 hari']] as const)add(ranges,label,()=>range===k,()=>range=k);
  const samples=history.filter(s=>range==='day'?s.at>=now-86400000:range==='season'?s.season===season:true);const latest=samples.at(-1);if(!latest){content.append(create('p','Belum ada catatan untuk rentang ini.','history-note'));return;}
  content.append(create('p',metric==='local'?'Nilai 100 L dalam G, sebelum biaya 7%. Semakin tinggi, semakin kuat.':metric==='rank'?'Peringkat 1 adalah posisi terbaik; seri berbagi peringkat.':metric==='seasonal'?'Skor pertumbuhan musim; garis diputus saat musim berganti.':'Skor keseluruhan relatif terhadap kelima distrik.','history-note'));
  content.append(chart(samples,district,metric));if(samples.length===1)content.append(create('p','Baru satu catatan. Perubahan dapat terlihat setelah catatan berikutnya.','history-note'));
  const legend=create('div',undefined,'history-legend');for(const [i,d] of DISTRICTS.entries()){const row=latest.districts.find(x=>x.district===i);if(!row)continue;const b=document.createElement('button');b.type='button';b.onclick=()=>onDistrict(i);b.setAttribute('aria-pressed',String(i===district));const dot=create('span',undefined,'history-dot');dot.style.background=palette[i];const value=historyValue(row,metric);b.append(dot,create('span',d.name),create('strong',value===null?'—':metric==='rank'?'#'+value:fmt(value,metric==='local'?3:1)));legend.append(b);}content.append(legend,create('p',`${samples.length} catatan · terakhir ${stamp(latest.at)} · sekitar 1 jam sekali jika server berjalan. Celah grafik berarti data tidak tercatat. Waktu perangkat.`, 'history-note'));
  const move=rankMovement(samples,district);if(move){const a=samples.at(-2)!.districts.find(x=>x.district===district),b=latest.districts.find(x=>x.district===district);if(a&&b){const change=b.overall-a.overall;const currency=a.rate>0&&b.rate>0?(a.rate/b.rate-1)*100:null;content.append(create('p',`Dua catatan terakhir: ${move.delta>0?'naik '+move.delta+' peringkat':move.delta<0?'turun '+(-move.delta)+' peringkat':'peringkat tetap'} · skor ${change>=0?'+':''}${fmt(change)}${currency===null?'':` · nilai Lokal ${currency>=0?'+':''}${fmt(currency)}%`}.`,'history-note'));}}
  const events=rivalryEvents(samples,6);content.append(create('h4','Kabar persaingan'));if(!events.length)content.append(create('p','Belum ada perubahan urutan yang tercatat antara dua distrik beranggota.','history-note'));for(const e of events){const row=create('div',undefined,'history-event');const icons=create('div',undefined,'history-event-icons');icons.append(districtImage('icon',e.winner),districtImage('icon',e.loser));const desc=create('div');desc.append(create('strong',`${DISTRICTS[e.winner].name} menyalip ${DISTRICTS[e.loser].name}`),create('small',`Selisih ${fmt(e.gap)} poin · teramati ${stamp(e.at)}; sebelumnya ${stamp(e.from)}.`));row.append(icons,desc);content.append(row);}
 }
 render();return section;
}
