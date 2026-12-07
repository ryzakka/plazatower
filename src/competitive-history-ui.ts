import {historySegments,historyValue,rankMovement,rivalryEvents,type HistoryMetric,type Observation} from './competitive-history';
import {DISTRICTS} from './world';
import './competitive-history.css';

const create=<K extends keyof HTMLElementTagNameMap>(tag:K,text?:string,cls?:string)=>{
 const e=document.createElement(tag);
 if(text!==undefined)e.textContent=text;
 if(cls)e.className=cls;
 return e;
};
const fmt=(n:number,digits=1)=>n.toLocaleString('id-ID',{maximumFractionDigits:digits});
const stamp=(t:number)=>new Date(t).toLocaleString('id-ID',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
export const districtChartColors=['#9b641d','#267a9e','#417b4c','#a04438','#7452a3'];
const metrics:Record<HistoryMetric,string>={seasonal:'Skor musim',overall:'Keseluruhan',rank:'Peringkat',local:'Kurs',population:'Populasi',economy:'Transaksi',development:'Perkembangan'};
const ranges=[['day','24 jam'],['season','Musim ini'],['fortnight','14 hari']] as const;
let metric:HistoryMetric='seasonal',range:typeof ranges[number][0]='season';
let inspectedAt:number|undefined;

export function movementLabel(history:readonly Observation[],district:number,period:'overall'|'seasonal'){
 const m=rankMovement(history,district,period);
 if(!m?.delta)return null;
 const e=create('span',m.delta>0?`↑${m.delta}`:`↓${-m.delta}`,`history-movement ${m.delta>0?'up':'down'}`);
 e.title=`${stamp(m.from)} → ${stamp(m.to)}`;
 e.setAttribute('aria-label',`${m.delta>0?'Naik':'Turun'} ${Math.abs(m.delta)} peringkat sejak catatan sebelumnya`);
 return e;
}
function svgNode<K extends keyof SVGElementTagNameMap>(tag:K,attrs:Record<string,string|number>={}){
 const e=document.createElementNS('http://www.w3.org/2000/svg',tag);
 for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));
 return e;
}
function valueLabel(value:number|null,kind:HistoryMetric){
 if(value===null)return '—';
 return kind==='rank'?'#'+value:fmt(value,kind==='local'?3:1)+(kind==='local'?' G':'');
}

function chart(samples:readonly Observation[],districts:readonly number[],selected:number,onRead:(index:number)=>void){
 const svg=svgNode('svg',{viewBox:'0 0 400 170',role:'img','aria-label':`Grafik ${metrics[metric]} berdasarkan waktu pencatatan`});
 svg.classList.add('history-chart');
 const x0=38,x1=386,y0=12,y1=139;
 const first=samples[0].at,last=samples.at(-1)!.at,span=Math.max(1,last-first);
 const series=districts.map(id=>({id,segments:historySegments(samples,id,metric)}));
 const values=series.flatMap(s=>s.segments.flat().map(p=>p.value));
 if(!values.length)return;
 let low=Math.min(0,...values),high=Math.max(1,...values);
 if(metric==='rank'){low=1;high=5;}
 if(metric==='local'){
  low=Math.min(...values);high=Math.max(...values);
  const pad=Math.max((high-low)*.12,.015);
  low=Math.max(0,low-pad);high+=pad;
 }
 if(metric==='seasonal'){low=Math.min(-10,low);high=Math.max(10,high);}
 const mapX=(at:number)=>samples.length===1?(x0+x1)/2:x0+(at-first)/span*(x1-x0);
 const mapY=(value:number)=>metric==='rank'?y0+(value-low)/(high-low)*(y1-y0):y1-(value-low)/(high-low)*(y1-y0);
 for(let k=0;k<=4;k++){
  const value=low+(high-low)*k/4,y=mapY(value);
  svg.append(svgNode('line',{x1:x0,y1:y,x2:x1,y2:y,stroke:'#b7a18066'}));
  const label=svgNode('text',{x:x0-5,y:y+3,'text-anchor':'end',fill:'#65503d','font-size':10});
  label.textContent=metric==='rank'?'#'+Math.round(value):fmt(value,metric==='local'?2:1);
  svg.append(label);
 }
 for(const [at,x,anchor] of (samples.length===1?[[first,(x0+x1)/2,'middle']]:[[first,x0,'start'],[last,x1,'end']]) as [number,number,string][]){
  const label=svgNode('text',{x,y:157,'text-anchor':anchor,fill:'#65503d','font-size':10});
  label.textContent=stamp(at);
  svg.append(label);
 }
 series.sort((a,b)=>Number(a.id===selected)-Number(b.id===selected));
 for(const {id,segments} of series){
  const color=districtChartColors[id],focus=id===selected;
  for(const points of segments){
   if(points.length>1)svg.append(svgNode('polyline',{points:points.map(p=>`${mapX(p.at)},${mapY(p.value)}`).join(' '),
    fill:'none',stroke:color,'stroke-width':focus?3:1.7,opacity:focus?1:.72,'stroke-linejoin':'round'}));
   const p=points.at(-1)!;
   svg.append(svgNode('circle',{cx:mapX(p.at),cy:mapY(p.value),r:focus?3:2,fill:color}));
  }
 }
 const guide=svgNode('line',{y1:y0,y2:y1,stroke:'#786451','stroke-dasharray':'4 3'});
 const markers=svgNode('g');
 svg.append(guide,markers);
 const read=(index:number)=>{
  const sample=samples[index],x=mapX(sample.at);
  guide.setAttribute('x1',String(x));guide.setAttribute('x2',String(x));
  markers.replaceChildren();
  for(const row of sample.districts){
   if(!districts.includes(row.district))continue;
   const v=historyValue(row,metric);
   if(v!==null)markers.append(svgNode('circle',{cx:x,cy:mapY(v),r:3.5,fill:districtChartColors[row.district],stroke:'#fff2d8'}));
  }
 };
 svg.addEventListener('click',event=>{
  const rect=svg.getBoundingClientRect();
  const fraction=Math.max(0,Math.min(1,((event.clientX-rect.left)*400/rect.width-x0)/(x1-x0)));
  const target=first+fraction*span;
  const nearest=samples.reduce((best,item,i)=>Math.abs(item.at-target)<Math.abs(samples[best].at-target)?i:best,0);
  onRead(nearest);
 });
 return {svg,read};
}

export function competitiveHistoryPanel(history:readonly Observation[],season:number,now:number,onDistrict:(district:number)=>void){
 const section=create('section',undefined,'competitive-history');
 const title=create('h3','Grafik persaingan'),controls=create('div',undefined,'history-tabs');
 const periods=create('div',undefined,'history-ranges'),content=create('div',undefined,'history-content');
 let selected=0,comparison:number|undefined;
 section.append(title,controls,periods,content);
 const metricControls=(Object.keys(metrics) as HistoryMetric[]).map(key=>{
  const b=create('button',metrics[key]);
  b.dataset.globeControl='metric-'+key;
  b.onclick=()=>{metric=key;inspectedAt=undefined;render();};
  controls.append(b);
  return {b,key};
 });
 const rangeControls=ranges.map(([key,label])=>{
  const b=create('button',label);
  b.dataset.globeControl='range-'+key;
  b.onclick=()=>{range=key;inspectedAt=undefined;render();};
  periods.append(b);
  return {b,key};
 });
 function render(){
  for(const {b,key} of metricControls)b.setAttribute('aria-pressed',String(metric===key));
  for(const {b,key} of rangeControls)b.setAttribute('aria-pressed',String(range===key));
  content.replaceChildren();
  const samples=history.filter(s=>range==='day'?s.at>=now-86400000:range==='season'?s.season===season:true);
  if(!samples.length){
   content.append(create('p','Belum ada catatan untuk rentang ini.','history-note'));
   return;
  }
  const districts=comparison===undefined?[...DISTRICTS.keys()]:[comparison,selected];
  const chartWrap=create('div',undefined,'history-plot');
  const slider=create('input');slider.type='range';slider.min='0';slider.max=String(samples.length-1);
  slider.disabled=samples.length<2;
  slider.setAttribute('aria-label','Waktu catatan grafik');slider.dataset.globeControl='history-time';
  const summary=create('div',undefined,'history-snapshot');
  const time=create('strong'),legend=create('div',undefined,'history-legend');
  const items=districts.map(id=>{
   const b=create('button'),dot=create('span',undefined,'history-dot'),value=create('strong');
   dot.style.background=districtChartColors[id];
   b.dataset.globeControl='legend-'+id;
   b.setAttribute('aria-pressed',String(id===selected));
   b.onclick=()=>onDistrict(id);
   b.append(dot,create('span',DISTRICTS[id].name),value);
   legend.append(b);
   return {id,value};
  });
  const picture=chart(samples,districts,selected,index=>read(index));
  function read(index:number){
   const sample=samples[index];
   inspectedAt=index===samples.length-1?undefined:sample.at;
   const label=stamp(sample.at);
   slider.value=String(index);slider.setAttribute('aria-valuetext',label);
   time.textContent=label;
   picture?.read(index);
   for(const {id,value} of items){
    const row=sample.districts.find(r=>r.district===id);
    value.textContent=valueLabel(row?historyValue(row,metric):null,metric);
   }
  }
  slider.oninput=()=>read(Number(slider.value));
  if(picture)chartWrap.append(picture.svg);
  else chartWrap.append(create('p','Belum ada catatan untuk ukuran ini.','history-note'));
  summary.append(time,legend);
  const note=metric==='local'?'Nilai 100 L dalam G sebelum biaya. Angka lebih tinggi berarti Lokal lebih kuat.'
   :metric==='rank'?'Peringkat keseluruhan, dengan #1 di atas.':`${samples.length} catatan · waktu perangkat`;
  content.append(chartWrap,slider,summary,create('p',note,'history-note'));
  const remembered=samples.findIndex(s=>s.at===inspectedAt);
  read(remembered>=0?remembered:samples.length-1);
  const period=metric==='seasonal'?'seasonal':'overall';
  const events=rivalryEvents(samples,20,period).filter(e=>districts.includes(e.winner)&&districts.includes(e.loser)).slice(0,2);
  if(events.length){
   const news=create('div',undefined,'history-news');
   news.append(create('strong',period==='seasonal'?'Kabar musim':'Kabar peringkat keseluruhan'));
   for(const event of events){
    const b=create('button',`${DISTRICTS[event.winner].name} menyalip ${DISTRICTS[event.loser].name} · ${stamp(event.at)}`);
    b.onclick=()=>read(samples.findIndex(s=>s.at===event.at));
    news.append(b);
   }
   content.append(news);
  }
 }
 return {section,select(district:number,home?:number){
  selected=district;comparison=home;
  const focus=(section.contains(document.activeElement)?(document.activeElement as HTMLElement).dataset.globeControl:undefined);
  render();
  if(focus)section.querySelector<HTMLElement>(`[data-globe-control="${focus}"]`)?.focus({preventScroll:true});
 }};
}
