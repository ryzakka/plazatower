import {GROUPS,LABELS,profile,type Group,type MarketLine} from './economy';
import {marketOpportunity,marketShare,type DistrictMarket,type DistrictTrade} from './district-market';
import {districtMarketBreakdown} from './district-market-breakdown';
import {avatar,showPublicProfile} from './player-identity-ui';
import {CATALOG} from './catalog';
import {permitAllows,type BuildingPermit} from './building-permits';
import {gameIcon,iconField,type GameIcon} from './building-ui';
import {categoryIcons} from './market-overview-ui';
import {RESIDENT_PROFILES,type ResidentProfile} from './tower-operations';
import './district-market.css';

const el=<K extends keyof HTMLElementTagNameMap>(tag:K,text?:string,cls?:string)=>{
 const node=document.createElement(tag);
 if(text!==undefined)node.textContent=text;
 if(cls)node.className=cls;
 return node;
};
const fmt=(n:number)=>n.toLocaleString('id-ID',{maximumFractionDigits:1});
const percent=(n:number|null)=>n===null?'—':n>0&&n<.1?'<0,1%':`${fmt(n)}%`;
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

function categoryStatus(line:MarketLine){
 const {unmet,shortage,idle}=marketOpportunity(line);
 if(!line.demand)return 'Belum ada permintaan';
 if(shortage)return `Kurang ${fmt(shortage)} kapasitas`;
 if(unmet)return `${fmt(unmet)} belum terpenuhi`;
 if(idle)return `${fmt(idle)} kapasitas tersisa`;
 return 'Permintaan terpenuhi';
}

function categoryMetrics(line:MarketLine){
 const card=el('div',undefined,'market-category-metrics');
 const {unmet,shortage,idle}=marketOpportunity(line);
 const metrics=values([['Permintaan',fmt(line.demand)],['Kapasitas jual',fmt(line.capacity)],['Terjual',fmt(line.sold)]]);
 metrics.classList.add('market-headline-metrics');
 card.append(metrics);
 const notes=el('div',undefined,'market-signals');
 if(unmet)notes.append(el('span',`${fmt(unmet)} belum terpenuhi`,'market-signal warning'));
 if(shortage)notes.append(el('span',`Kurang ${fmt(shortage)} kapasitas`,'market-signal warning'));
 if(idle)notes.append(el('span',`${fmt(idle)} kapasitas tersisa`,'market-signal'));
 if(!line.demand)notes.append(el('span','Belum ada permintaan','market-signal'));
 else if(!unmet)notes.append(el('span','Permintaan terpenuhi','market-signal'));
 card.append(notes);
 const note=shortage
  ? idle?'Kapasitas distrik kurang dan sebagian masih tersisa. Cek jam ramai dan antrean sebelum menambah gerai.'
   :'Pertimbangkan menambah gerai atau kapasitas layanan pada jam ramai.'
  :unmet?'Kapasitas tercatat mencukupi. Cek jam buka, stok, harga, dan antrean sebelum menambah gerai.'
  :line.demand&&idle?'Kapasitas yang ada sudah menutup permintaan hari itu. Cek kategori lain untuk peluang membuka gerai.'
  :null;
 if(note)card.append(el('p',note,'market-muted'));
 return card;
}

function shareMeter(share:number|null){
 const section=el('div',undefined,'market-share');
 section.append(el('span','Pangsa'),el('strong',percent(share)));
 const track=el('span',undefined,'market-share-track');
 track.setAttribute('aria-hidden','true');
 const fill=el('span');
 fill.style.width=`${Math.min(100,share??0)}%`;
 track.append(fill);section.append(track);
 return section;
}

function renderBuildingBreakdown(root:HTMLElement,market:DistrictMarket,key:Group,line:MarketLine,ownId:string,ownDistrict:boolean){
 const section=el('section',undefined,'market-breakdown');
 section.append(el('h4','Pangsa pasar per gedung'));
 if(!ownDistrict){
  section.append(el('p','Rincian per gedung tersedia untuk distrik tempat gedung Anda berada.','market-muted'));
  root.append(section);return;
 }
 const {buildings,other}=districtMarketBreakdown(market.sellers,key,line);
 if(!buildings.length&&!other.sold&&!other.capacity){
  section.append(el('p',market.complete?'Belum ada gerai aktif di kategori ini.':'Laporan gerai untuk kategori ini belum tersedia.','market-muted'));
  root.append(section);return;
 }
 section.append(el('p',line.sold?`Pangsa dihitung dari ${fmt(line.sold)} transaksi kategori ini di distrik.`:
  'Pangsa tersedia setelah ada transaksi.','market-muted'));
 const list=el('ul',undefined,'market-building-list');
 for(const {seller,trade,share} of buildings){
  const isOwn=seller.id===ownId;
  const row=el('li',undefined,`market-seller${isOwn?' mine':''}`);
  const name=seller.identity.name;
  const sellerName=button(name,()=>{
   const price=trade.capacity?fmt(100*trade.priceWeight/trade.capacity):'—';
   showPublicProfile(seller.playerProfile,name,
    `${LABELS[key]} · ${fmt(trade.sold)} transaksi · ${fmt(seller.population)} penghuni · Indeks harga ${price} (dasar 100)`,
    undefined,seller.id);
  });
  sellerName.className='market-seller-name';
  sellerName.prepend(avatar(seller.playerProfile));
  if(isOwn)sellerName.append(el('small','Anda','market-own-label'));
  row.append(sellerName,shareMeter(share),values([
   ['Gerai aktif',fmt(trade.outlets)],['Kapasitas jual',fmt(trade.capacity)],['Terjual',fmt(trade.sold)],
  ]));
  list.append(row);
 }
 if(other.sold||other.capacity){
  const row=el('li',undefined,'market-seller market-seller-other');
  row.append(el('strong','Rincian gedung belum tersedia'),shareMeter(other.share),values([
   ['Gerai aktif','—'],['Kapasitas jual',fmt(other.capacity)],['Terjual',fmt(other.sold)],
  ]));
  list.append(row);
 }
 section.append(list);
 root.append(section);
}

type AnalysisOptions={
 district?:string;ownDistrict:boolean;permit?:BuildingPermit;
 stock?:()=>void;hours?:()=>void;
};

export function renderDistrictMarket(root:HTMLElement,market:DistrictMarket|null,ownId:string,options:AnalysisOptions){
 const page=el('section',undefined,'district-market-page');root.append(page);
 const heading=el('header',undefined,'market-heading');
 const title=el('h3');title.append(gameIcon('district'),el('span',options.district?`Distrik ${options.district}`:'Gedung uji'));
 heading.append(title);page.append(heading);
 if(!market){page.append(el('p','Laporan pasar akan tampil setelah penutupan hari virtual.','market-muted'));return;}
 heading.append(el('small',`Penutupan hari · ${new Date(market.at).toLocaleString('id-ID',{dateStyle:'medium',timeStyle:'short'})}`,'market-muted'));
 const data=market.market,own=market.sellers.find(s=>s.id===ownId);
 const categories=GROUPS.filter(key=>data[key]);
 if(!categories.length){page.append(el('p','Belum ada data kategori usaha.','market-muted'));return;}
 if(!data[group])group=categories[0];
 const layout=el('div',undefined,'market-layout');
 const filter=el('div',undefined,'market-category-filter');
 const selector=el('div',undefined,'market-category-list');
 selector.setAttribute('role','group');selector.setAttribute('aria-label','Kategori usaha');
 const select=el('select');select.setAttribute('aria-label','Kategori usaha');
 const field=iconField(select,'filter');
 const mobile=el('div',undefined,'market-category-select');mobile.append(field);
 filter.append(el('h4','Kategori usaha'),selector,mobile);
 const detail=el('section',undefined,'market-category-detail');
 layout.append(filter,detail);page.append(layout);

 function choose(key:Group){
  group=key;select.value=key;
  selector.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.marketGroup===key)));
  renderDetail();
 }
 select.onchange=()=>choose(select.value as Group);

 const renderDetail=()=>{
  const open=new Set([...detail.querySelectorAll<HTMLDetailsElement>('details[open]')].map(node=>node.dataset.marketDisclosure));
  detail.replaceChildren();
  const key=group,line=data[key]!;
  const trade=market.trade?.[key],ownTrade=market.ownTrade?.[key],mine=own?.groups[key];
  const title=el('h3',undefined,'market-category-title');
  title.append(gameIcon(categoryIcons[key]),el('span',LABELS[key]));
  detail.append(title,categoryMetrics(line));
  renderBuildingBreakdown(detail,market,key,line,ownId,options.ownDistrict);
  if(options.ownDistrict){
   const examples=line.demand>line.capacity?CATALOG.filter(t=>t.kind==='business'&&!profile(t).office&&profile(t).group===key&&permitAllows(options.permit,t.id))
    .sort((a,b)=>a.width-b.width).slice(0,3):[];
   const actions=el('div',undefined,'market-actions');
   if(ownTrade?.stock&&options.stock)actions.append(button('Cek stok gedung',options.stock,'shelfStock'));
   if(mine?.outlets&&options.hours)actions.append(button('Atur jam gedung',options.hours,'operatingSchedule'));
   if(examples.length){
    const ideas=el('p',undefined,'market-build-ideas');
    ideas.append(gameIcon('build'),el('span',`Contoh gerai sesuai izin · ${examples.map(t=>t.name).join(', ')}`));
    detail.append(ideas);
   }
   if(actions.childElementCount)detail.append(actions);
  }
  if(line.sold||trade?.queue||trade?.stock){
   const {coverage,utilization}=marketOpportunity(line);
   const transactions=disclosure('Pembeli, jam ramai & antrean','trade');
   transactions.append(values([
    ['Permintaan terpenuhi',percent(coverage)],
    ['Pemanfaatan kapasitas',percent(utilization)],
   ]));
   renderTrade(transactions,trade,line.sold);detail.append(transactions);
  }
  if(mine?.outlets){
   const ownDetail=disclosure('Transaksi gedung Anda','mine');
   ownDetail.append(values([['Terjual',fmt(mine.sold)],['Pangsa',percent(marketShare(mine.sold,line.sold))]]));
   renderTrade(ownDetail,ownTrade,mine.sold);detail.append(ownDetail);
  }
  detail.querySelectorAll<HTMLDetailsElement>('details').forEach(node=>node.open=open.has(node.dataset.marketDisclosure));
 };
 for(const key of categories){
  const line=data[key]!;
  const control=button(LABELS[key],()=>choose(key),categoryIcons[key]);
  control.dataset.marketGroup=key;
  control.append(el('small',categoryStatus(line),line.demand>line.capacity?'market-shortage':'market-muted'));
  selector.append(control);
  const option=el('option',LABELS[key]);option.value=key;select.append(option);
 }
 choose(group);
 const trends=disclosure('Permintaan seluruh kategori','demand');
 renderDemandDigest(trends,market,key=>{
  choose(key);
  const target=select.getClientRects().length?select:selector.querySelector<HTMLButtonElement>(`[data-market-group="${key}"]`);
  target?.focus();
 });
 page.append(trends);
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
