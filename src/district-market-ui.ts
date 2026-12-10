import {GROUPS,LABELS,profile,type Group,type MarketLine} from './economy';
import {marketOpportunity,marketShare,type DistrictMarket,type DistrictTrade} from './district-market';
import {avatar,showPublicProfile} from './player-identity-ui';
import {CATALOG} from './catalog';
import {permitAllows,type BuildingPermit} from './building-permits';
import {gameIcon,type GameIcon} from './building-ui';
import {RESIDENT_PROFILES,type ResidentProfile} from './tower-operations';
import './district-market.css';

const el=<K extends keyof HTMLElementTagNameMap>(tag:K,text?:string,cls?:string)=>{
 const node=document.createElement(tag);
 if(text!==undefined)node.textContent=text;
 if(cls)node.className=cls;
 return node;
};
const fmt=(n:number)=>n.toLocaleString('id-ID',{maximumFractionDigits:1});
const percent=(n:number|null)=>n===null?'—':`${fmt(n)}%`;
const hour=(n:number)=>String(n).padStart(2,'0')+'.00';
const buyerLabels=['Dasar','Menengah','Premium','Pengunjung luar'];
let group:Group='food';

export function selectMarketGroup(value:Group){group=value;}

function button(label:string,run:()=>void,icon?:GameIcon){
 const node=el('button');node.type='button';
 if(icon)node.append(gameIcon(icon));
 node.append(el('span',label));node.onclick=run;
 return node;
}

function values(items:readonly (readonly [string,string])[]){
 const row=el('div',undefined,'market-summary');
 for(const [label,value] of items){
  const item=el('div');item.append(el('small',label),el('strong',value));row.append(item);
 }
 return row;
}

function disclosure(label:string,key:string){
 const node=el('details',undefined,'market-disclosure');
 node.dataset.marketDisclosure=key;
 node.append(el('summary',label));
 return node;
}

function demand(market:DistrictMarket){
 const hours=Array<number>(24).fill(0);
 const buyers=buyerLabels.map(()=>0);
 let requested=0,sold=0;
 const gaps=GROUPS.flatMap(key=>{
  const line=market.market[key];
  if(!line)return [];
  requested+=line.demand;sold+=line.sold;
  const trade=market.trade?.[key];
  trade?.hourly?.forEach((n,i)=>hours[i]+=n);
  trade?.buyers.forEach((n,i)=>buyers[i]+=n);
  buyers[3]+=trade?.external??0;
  const {shortage}=marketOpportunity(line);
  return shortage>0?[{key,shortage}]:[];
 }).sort((a,b)=>b.shortage-a.shortage);
 return {requested,sold,hours,buyers,gaps};
}

function hourRanges(hours:number[]){
 return Array.from({length:6},(_,i)=>{
  const start=i*4;
  return {label:hour(start)+'–'+hour(start+4),count:hours.slice(start,start+4).reduce((a,b)=>a+b,0)};
 });
}

function leaders(names:string[],counts:number[]){
 const largest=Math.max(...counts);
 return largest>0?names.filter((_,i)=>counts[i]===largest).join(' / '):'—';
}

export function renderDemandDigest(root:HTMLElement,market:DistrictMarket,open?:(group:Group)=>void){
 const {requested,sold,hours,buyers,gaps}=demand(market);
 const ranges=hourRanges(hours);
 const timed=hours.reduce((a,b)=>a+b,0),profiled=buyers.reduce((a,b)=>a+b,0);
 root.append(values([
  ['Terpenuhi',requested>0?`${fmt(sold)} / ${fmt(requested)}`:'—'],
  ['Segmen tercatat teratas',leaders(buyerLabels,buyers)],
  ['Jam ramai tercatat',leaders(ranges.map(r=>r.label),ranges.map(r=>r.count))],
 ]));
 if(timed<sold||profiled<sold){
  const coverage:string[]=[];
  if(timed<sold)coverage.push(`Waktu tercatat pada ${fmt(timed)} dari ${fmt(sold)} transaksi`);
  if(profiled<sold)coverage.push(`segmen tercatat pada ${fmt(profiled)} dari ${fmt(sold)} transaksi`);
  root.append(el('p',coverage.join(' · '),'market-muted'));
 }
 if(!gaps.length){
  root.append(el('p',requested?'Kapasitas terhitung mencukupi di semua kategori.':'Belum ada permintaan tercatat.','market-muted'));
 }else{
  const list=el('div',undefined,'market-gap-list');
  for(const {key,shortage} of gaps.slice(0,3)){
   const label=`${LABELS[key]} · kurang ${fmt(shortage)}`;
   list.append(open?button(label,()=>open(key)):el('span',label));
  }
  root.append(el('h4','Peluang kapasitas terbesar'),list);
 }
}

function renderTrade(root:HTMLElement,trade:DistrictTrade|undefined,sold:number){
 const buyers=[...(trade?.buyers??[0,0,0]),trade?.external??0];
 const unknown=Math.max(0,sold-buyers.reduce((a,b)=>a+b,0));
 const buyerRows=buyerLabels.map((label,i)=>[label,`${fmt(buyers[i])} · ${percent(marketShare(buyers[i],sold))}`] as const);
 if(unknown)buyerRows.push(['Segmen belum tercatat',`${fmt(unknown)} · ${percent(marketShare(unknown,sold))}`]);
 root.append(el('h4','Segmen transaksi'));
 if(sold)root.append(values(buyerRows));
 else root.append(el('p','Belum ada transaksi di kategori ini.','market-muted'));

 const q=trade?.queue,stock=trade?.stock;
 if(q){
  const wait=q.started?Math.round(q.wait/q.started):null;
  const display=wait===null?'—':wait<60?`${wait} dtk`:`${Math.floor(wait/60)} mnt ${wait%60} dtk`;
  root.append(el('h4','Antrean tercatat'),values([
   ['Masuk',fmt(q.arrived)],['Terlayani',fmt(q.served)],['Pergi',fmt(q.left)],
   ['Dialihkan dari antrean',fmt(q.redirected)],['Rata-rata tunggu',display],
  ]));
 }
 if(stock)root.append(el('p',`Stok habis di ${fmt(stock.empty)} dari ${fmt(stock.tracked)} unit terpantau saat tutup hari.`,'market-muted'));

 const timed=trade?.hourly?.reduce((a,b)=>a+b,0)??0;
 root.append(el('h4','Jam transaksi'));
 if(!trade?.hourly||!timed){
  root.append(el('p','Belum ada jam transaksi yang tercatat.','market-muted'));return;
 }
 const ranges=hourRanges(trade.hourly),peak=Math.max(...ranges.map(r=>r.count));
 const list=el('ul',undefined,'market-hour-chart');
 for(const {label,count} of ranges){
  const row=el('li');const track=el('span',undefined,'market-share-track');const fill=el('span');
  track.setAttribute('aria-hidden','true');fill.style.width=`${100*count/peak}%`;track.append(fill);
  row.append(el('span',label),track,el('strong',fmt(count)));list.append(row);
 }
 const hourly=disclosure('Rincian 24 jam','hourly');
 hourly.append(values(trade.hourly.map((n,i)=>[hour(i)+'–'+hour(i+1),fmt(n)])));
 root.append(list,el('p',`Waktu tercatat pada ${fmt(timed)} dari ${fmt(sold)} transaksi.`,'market-muted'),hourly);
}

type AnalysisOptions={
 district?:string;ownDistrict:boolean;permit?:BuildingPermit;
 stock?:()=>void;hours?:()=>void;
};

export function renderDistrictMarket(root:HTMLElement,market:DistrictMarket|null,ownId:string,options:AnalysisOptions){
 const page=el('section',undefined,'district-market-page');root.append(page);
 page.append(el('h3',options.district?`Distrik ${options.district}`:'Gedung uji'));
 if(!market){page.append(el('p','Laporan pasar akan tampil setelah penutupan hari virtual.','market-muted'));return;}
 page.append(el('small',`Penutupan hari · ${new Date(market.at).toLocaleString('id-ID')}`,'market-muted'));
 renderDemandDigest(page,market);
 const data=market.market,own=market.sellers.find(s=>s.id===ownId);
 page.append(el('h3','Kategori usaha'));
 const selector=el('div',undefined,'market-category-list');
 const detail=el('section',undefined,'market-category-detail');
 page.append(selector,detail);

 const renderDetail=()=>{
  detail.replaceChildren();
  const line=data[group];
  if(!line){detail.append(el('p','Belum ada data kategori ini.'));return;}
  const o=marketOpportunity(line),trade=market.trade?.[group],ownTrade=market.ownTrade?.[group],mine=own?.groups[group];
  detail.append(el('h3',LABELS[group]),values([
   ['Permintaan',fmt(line.demand)],['Kapasitas',fmt(line.capacity)],['Terjual',fmt(line.sold)],
   ['Belum terpenuhi',fmt(o.unmet)],['Kapasitas menganggur',fmt(o.idle)],['Pemanfaatan',percent(o.utilization)],
  ]));
  const note=o.kind==='no-demand'?'Belum ada permintaan tercatat.'
   :o.shortage>0?`Kurang kapasitas untuk ${fmt(o.shortage)} transaksi. Pertimbangkan menambah layanan pada jam ramai.`
   :o.unmet>0?`Sebanyak ${fmt(o.unmet)} kebutuhan belum terpenuhi. Periksa harga, stok, dan antrean.`
   :'Permintaan tercatat sudah terpenuhi.';
  detail.append(el('p',note,'market-advice'));
  if(options.ownDistrict){
   if(o.shortage>0){
    const examples=CATALOG.filter(t=>t.kind==='business'&&!profile(t).office&&profile(t).group===group&&permitAllows(options.permit,t.id))
     .sort((a,b)=>a.width-b.width).slice(0,3);
    if(examples.length)detail.append(el('p',`Contoh unit sesuai izin · ${examples.map(t=>t.name).join(', ')}`,'market-muted'));
   }
   const actions=el('div',undefined,'market-actions');
   if(ownTrade?.stock&&options.stock)actions.append(button('Cek stok',options.stock,'stock'));
   if(mine?.outlets&&options.hours)actions.append(button('Atur jam gedung',options.hours,'clock'));
   if(actions.childElementCount)detail.append(actions);
  }
  renderTrade(detail,trade,line.sold);
  if(mine){
   const ownDetail=disclosure('Transaksi gedung Anda','mine');
   ownDetail.append(values([['Terjual',fmt(mine.sold)],['Pangsa',percent(marketShare(mine.sold,line.sold))]]));
   renderTrade(ownDetail,ownTrade,mine.sold);detail.append(ownDetail);
  }
  if(options.ownDistrict){
   const ranks=disclosure('Pangsa pasar per gedung','ranks');
   const ranked=market.sellers.filter(p=>p.groups[group].outlets>0)
    .sort((a,b)=>b.groups[group].sold-a.groups[group].sold||a.identity.name.localeCompare(b.identity.name));
   if(!market.complete)ranks.append(el('p','Sebagian laporan gedung belum tersedia. Pangsa memakai total transaksi distrik.','market-muted'));
   if(!ranked.length)ranks.append(el('p','Belum ada usaha aktif dengan laporan kategori ini.','market-muted'));
   const rival=ranked.find(p=>p.id!==ownId);
   if(rival&&mine&&line.sold>0){
    const rivalSales=rival.groups[group].sold,delta=mine.sold-rivalSales;
    const comparison=!mine.outlets?'Anda belum membuka usaha di kategori ini.'
     :delta===0?'Jumlah transaksi Anda setara.'
     :`Anda ${delta>0?'unggul':'tertinggal'} ${fmt(Math.abs(delta))} transaksi.`;
    ranks.append(el('p',`${rival.identity.name} · ${percent(marketShare(rivalSales,line.sold))} pangsa. ${comparison}`,'market-rival-note'));
   }
   for(const p of ranked){
    const seller=p.groups[group],share=marketShare(seller.sold,line.sold);
    const rank=ranked.findIndex(x=>x.groups[group].sold===seller.sold)+1;
    const row=el('div',undefined,'market-seller'+(p.id===ownId?' mine':''));
    const sellerName=button(p.identity.name+(p.id===ownId?' · Anda':''),()=>showPublicProfile(p.playerProfile,p.identity.name,`${LABELS[group]} · ${fmt(seller.sold)} transaksi · pangsa ${percent(share)} · ${fmt(p.population)} penghuni`,undefined,p.id));
    sellerName.className='market-seller-name';sellerName.prepend(avatar(p.playerProfile));
    const info=el('div',undefined,'market-seller-info');
    const index=seller.capacity?fmt(100*seller.priceWeight/seller.capacity):'—';
    info.append(sellerName,el('small',`${seller.outlets} usaha · ${fmt(seller.sold)}/${fmt(seller.capacity)} transaksi · Indeks harga ${index}`));
    row.append(el('strong',line.sold>0?`#${rank}`:'—','market-rank'),info,el('strong',percent(share),'market-share'));
    ranks.append(row);
   }
   ranks.append(el('p','Indeks harga 100 setara harga dasar unit. Pangsa dihitung dari jumlah transaksi.','market-muted'));
   detail.append(ranks);
  }
 };
 for(const k of GROUPS){
  const line=data[k];if(!line)continue;
  const o=marketOpportunity(line);
  const status=o.kind==='no-demand'?'Belum ada permintaan':o.shortage>0?`Kurang kapasitas ${fmt(o.shortage)}`:o.unmet>0?`Belum terpenuhi ${fmt(o.unmet)}`:o.idle>0?`Surplus kapasitas ${fmt(o.idle)}`:'Terpenuhi';
  const control=button(LABELS[k],()=>{
   group=k;
   selector.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.marketGroup===k)));
   renderDetail();
  });
  control.dataset.marketGroup=k;control.setAttribute('aria-pressed',String(group===k));
  control.append(el('small',status,o.shortage>0?'market-shortage':'market-muted'));selector.append(control);
 }
 renderDetail();
 if(market.life||market.sellers.length){
  const life=market.life,community=disclosure('Hunian dan pekerjaan distrik','life');
  community.classList.add('market-community');
  if(life){
   community.append(values(Object.entries(RESIDENT_PROFILES).map(([p,def])=>[def.label,fmt(life.profiles[p as ResidentProfile]??0)])),
    values([['Keluhan penghuni',fmt(life.complaints)],['Pindah saat perpanjangan',fmt(life.departures)],['Bonus minat sewa dari layanan',`+${fmt(life.interest)}%`],['Lowongan kosong',fmt(life.jobs)],['Diisi pegawai agensi',fmt(life.agency)]]));
  }
  for(const p of [...market.sellers].sort((a,b)=>b.population-a.population||a.identity.name.localeCompare(b.identity.name))){
   const sold=GROUPS.reduce((n,k)=>n+p.groups[k].sold,0);
   const row=el('div',undefined,'market-community-row');
   row.append(avatar(p.playerProfile),el('strong',p.identity.name+(p.id===ownId?' · Anda':'')),
    el('small',`${fmt(p.population)} jiwa · ${fmt(p.employed)}/${fmt(p.jobs)} pekerjaan terisi · ${fmt(sold)} transaksi`));
   community.append(row);
  }
  page.append(community);
 }
}
