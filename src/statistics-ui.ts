import {formatIndicativeCurrency,publishedDistrictRate} from './exchange-rates';
import {districtCurrency,formatCurrency} from './currency';
import {localMoney,moneyIcon,setMoneyText} from './currency-ui';
import {projectDesign,projectTarget} from './district-projects';
import {floorName,type Building,type Room} from './building';
import {roomType} from './catalog';
import {displayRoomDemand,providerOutput,roomKey,UTILITIES,type Management,type RoomStatus,type simulate,type Utility} from './management';
import {WASTE_ALERT_LOAD,crowdPressure} from './floor-services';
import {gameIcon,utilityLabels,type GameIcon} from './building-ui';
import {inventoryWarehouses} from './resources';
import {profile,type Economy,type Group} from './economy';
import type {DistrictMarket} from './district-market';
import {renderDemandDigest} from './district-market-ui';
import {housingCapacity} from './room-profile';
import type {PeopleView} from './people';
import {districtCompetition} from './district-competition-ui';
import {DISTRICTS,PROJECTS,type Projection} from './world';
import './statistics.css';

const node=<K extends keyof HTMLElementTagNameMap>(tag:K,text?:string,classes?:string)=>{
 const el=document.createElement(tag);
 if(text!==undefined)setMoneyText(el,text);
 if(classes)el.className=classes;
 return el;
};
const fmt=(n:number)=>n.toLocaleString('id-ID',{maximumFractionDigits:1});
const money=localMoney;
const location=(r:Room)=>`${floorName(r.f)} · Blok ${r.x+1}`;
function heading(title:string,icon:GameIcon,tag:'h2'|'h3'='h2'){
 const head=node(tag,undefined,'statistics-heading');
 head.append(gameIcon(icon),node('span',title));
 return head;
}
function button(label:string,activate:()=>void,icon?:GameIcon){
 const b=node('button',label,'secondary');b.type='button';b.onclick=activate;
 if(icon)b.prepend(gameIcon(icon));
 return b;
}
function pair(label:string,value:string,icon?:GameIcon){
 const row=node('div',undefined,'info-row statistics-row');
 const title=node('span',label);
 if(icon)title.prepend(gameIcon(icon));
 row.append(title,node('strong',value));return row;
}
function detail(label:string,icon?:GameIcon){
 const d=node('details',undefined,'statistics-detail');
 const summary=node('summary',label);
 if(icon)summary.prepend(gameIcon(icon));
 d.append(summary);return d;
}
function section(title:string,period:string,icon:GameIcon){
 const box=node('section',undefined,'statistics-card');
 box.append(heading(title,icon),node('small',period,'statistics-period'));return box;
}

export function renderUnitUtilities(room:Room,status:RoomStatus,management:Management,activity:number,bankrupt:boolean){
 const type=roomType(room.type)!;
 const central=!!management.resources;
 const demand=displayRoomDemand(type,central,status,activity);
 const used=(k:Utility)=>bankrupt?0:status.used[k];
 const relevant=(['power','water'] as const).filter(k=>demand[k]>0);
 if(!relevant.length&&!status.provider&&!status.serviceBonus)return;
 const card=node('section',undefined,'statistics-card unit-utilities');
 card.append(heading('Utilitas','settings','h3'),node('small','Pasokan diterima / kebutuhan saat ini','statistics-period'));
 for(const k of relevant){
  const supplies=pair(utilityLabels[k],`${fmt(used(k))} / ${fmt(demand[k])} unit`,k);
  supplies.classList.toggle('utility-shortage',!bankrupt&&(status.shortages?.includes(k)||status.active&&status.need[k]>used(k)));
  card.append(supplies);
 }
 if(status.provider){
  const k=status.provider;
  const maximum=providerOutput(type,k,status.level,100,status.generatorBoost);
  const capacity=status.active&&!bankrupt?providerOutput(type,k,status.level,status.condition??100,status.generatorBoost):0;
  card.append(pair(`Pasokan ${utilityLabels[k].toLowerCase()}`,`${fmt(capacity)} / ${fmt(maximum)} unit`,k));
  if(status.generatorBoost)card.append(pair('Bonus Ruang Kelistrikan',`+${status.generatorBoost}%`,'power'));
 }
 if(!status.active||bankrupt){
  card.append(node('p',bankrupt?'Gedung bangkrut. Pasokan dihentikan.':`Unit nonaktif · ${status.shortages?.length?'Pasokan '+status.shortages.map(k=>utilityLabels[k].toLowerCase()).join(' dan ')+' kurang':status.reason}`,'manage-note'));
 }else if(relevant.some(k=>demand[k]>used(k))){
  card.append(node('p','Pasokan layanan belum memenuhi kebutuhan unit.','manage-note'));
 }
 if(status.active&&!bankrupt&&status.serviceBonus){
  card.append(heading('Layanan lantai','clean','h3'));
  for(const k of ['clean','security'] as const){
   const bonus=status.serviceBonus[k];
   card.append(pair(utilityLabels[k],bonus?`+${bonus} poin kenyamanan`:'Layanan dasar',k));
  }
 }
 return card;
}

type BuildingData={
 building:Building;economy:Economy;management:Management;snapshot:ReturnType<typeof simulate>;people?:PeopleView;
 balance:number;viewer:string;outOfStock:(room:Room)=>boolean;inspect:(room:Room)=>void;
 openStock:()=>void;openPeople:()=>void;openFinance:()=>void;openUtilities:(kind:Utility)=>void;
};
const resourceDetail=(c:BuildingData)=>{
 const {building,management,snapshot,economy}=c;
 const card=section('Sumber daya','Saat ini','settings');
 const rows=node('div',undefined,'statistics-metrics statistics-resource-grid');
 for(const k of UTILITIES){
  if(k==='clean'||k==='security'){
   const floors=[...snapshot.floorServices].sort(([a],[b])=>a-b);
   const upgraded=economy.bankrupt?0:floors.filter(([,floor])=>floor[k].coverage>0).length;
   const alerts=economy.bankrupt?[]:floors.filter(([,floor])=>k==='clean'?floor.waste>=WASTE_ALERT_LOAD:!!crowdPressure(floor));
   const item=node('article',undefined,'statistics-metric');
   item.append(heading(utilityLabels[k],k,'h3'),node('strong',upgraded?`${upgraded} lantai ditingkatkan`:'Layanan dasar'));
   if(alerts.length)item.append(node('small',`${fmt(alerts.length)} lantai perlu perhatian`));
   if(!economy.bankrupt)item.append(button(`Kelola ${utilityLabels[k].toLowerCase()}`,()=>c.openUtilities(k)));
   rows.append(item);
   continue;
  }
  const affected=building.rooms.filter(r=>{
   const room=snapshot.rooms.get(roomKey(r));
   return room&&(room.shortages?.includes(k)||room.active&&room.need[k]>room.used[k]);
  });
  const value=economy.bankrupt?0:snapshot.used[k],capacity=economy.bankrupt?0:snapshot.capacity[k];
  const item=node('article',undefined,'statistics-metric');
  item.append(heading(utilityLabels[k],k,'h3'),
   node('strong',`${fmt(value)} / ${fmt(capacity)} unit`),
   node('small','Terpakai / kapasitas aktif'));
  if(capacity){
   const meter=node('progress');meter.max=capacity;meter.value=Math.min(value,capacity);
   meter.setAttribute('aria-label',`Pemakaian ${utilityLabels[k].toLowerCase()}`);item.append(meter);
  }
  if(!economy.bankrupt&&affected.length){
   const list=detail(`${fmt(affected.length)} unit kekurangan ${utilityLabels[k].toLowerCase()}`);
   for(const r of affected){
    const state=snapshot.rooms.get(roomKey(r))!;
    list.append(button(`${roomType(r.type)!.name} · ${location(r)} · ${state.used[k]}/${state.need[k]} unit`,()=>c.inspect(r)));
   }
   item.append(list);
  }
  if(!economy.bankrupt)item.append(button(`Kelola ${utilityLabels[k].toLowerCase()}`,()=>c.openUtilities(k)));
  rows.append(item);
 }
 card.append(rows);
 if(management.resources){
  const warehouses=inventoryWarehouses(building,management,snapshot);
  const used=warehouses.reduce((n,w)=>n+w.used,0);
  const active=warehouses.reduce((n,w)=>n+(w.active?w.used:0),0);
  card.append(pair('Stok gudang',`${fmt(used)} unit · ${fmt(active)} di gudang aktif`,'stock'),
   pair('Sampah dan daur ulang',`${fmt(management.resources.waste)} sampah · ${fmt(management.resources.recycled)} hasil daur ulang`,'waste'));
 }
 card.append(button('Kelola stok',c.openStock,'shelfStock'));
 return card;
};

export function renderBuildingStatistics(root:HTMLElement,c:BuildingData){
 const current=c.economy.liveDay?.report??c.economy.report;
 const day=c.economy.report;
 const population=c.people?.residents.length??current?.population??0;
 const home=c.people?.district.find(d=>d.id===c.viewer);
 const housing=c.economy.bankrupt?0:c.building.rooms.reduce((n,r)=>{
  const type=roomType(r.type)!,status=c.snapshot.rooms.get(roomKey(r));
  return type.kind==='housing'&&status?.active?n+housingCapacity(type,status.level):n;
 },0);
 const employed=home?.employed??c.people?.residents.filter(p=>p.job).length??current?.employed??0;
 const available=home?.available??null;
 const shops=c.people?.shops.filter(s=>s.active)??[];
 const vacancies=c.people?shops.reduce((n,s)=>n+Math.max(0,s.need-s.staff.length),0):Math.max(0,(current?.jobs??0)-(current?.employed??0));
 const people=section('Penduduk & pegawai','Saat ini','operator');
 people.append(pair('Penghuni / kapasitas hunian aktif',`${fmt(population)} / ${fmt(housing)} orang`,'housing'),
  pair('Penghuni bekerja',`${fmt(employed)} orang`,'operator'),
  ...(available!==null?[pair('Tersedia bekerja',`${fmt(available)} orang`)]:[]),
  pair('Posisi kosong di gedung',fmt(vacancies),'business'),
  button('Lihat pegawai',c.openPeople,'operator'));
 if(c.economy.bankrupt)people.append(node('p','Operasional gedung berhenti.','manage-note'));
 const revenue=section('Usaha & keuangan',day?`Hari virtual terakhir · H${day.day}`:'Menunggu laporan hari virtual pertama','money');
 revenue.querySelector('h2 img')?.replaceWith(moneyIcon('currency/finance/report.png'));
 if(day){
  const sold=Object.entries(day.rooms).reduce((count,[key,entry])=>{
   const type=roomType(key.split(':')[2]);
   return type?.kind==='business'&&!profile(type).office?count+entry.sold:count;
  },0);
  revenue.append(pair('Penjualan toko dan usaha',fmt(sold),'business'),pair('Pendapatan kotor',money(day.income)),
   pair('Biaya operasional',money(day.expenses)),pair('Termasuk utilitas',money(day.utility)),
   pair('Termasuk relaksasi',money(day.relaxation)),pair('Pajak',money(day.tax),'tax'),pair('Laba bersih',money(day.net)),
   pair('Kepuasan penghuni',day.satisfaction+'%','relax'));
  const spending=day.districtConsumption;
  if(spending){
   const summary=detail('Konsumsi per kelas');
   for(const [i,label] of ['Dasar','Menengah','Premium'].entries()){
    summary.append(node('h3',label),
     pair('Penduduk',fmt(spending.classes[i])),pair('Belanja aktual',money(spending.spent[i])),
     pair('Daya beli tersisa',money(spending.remaining[i])),pair('Kebutuhan utama terpenuhi',spending.primaryFulfillment[i]+'%'));
   }
   revenue.append(summary);
  }
  revenue.append(button('Lihat laporan laba-rugi',c.openFinance,'ledger'));
 }
 revenue.append(pair('Saldo sekarang',`${money(c.balance)} · G ${fmt(c.economy.global)}`,'money'));
 const shortage=c.building.rooms.filter(r=>c.snapshot.rooms.get(roomKey(r))?.active&&c.outOfStock(r));
 const stock=section('Stok toko','Saat ini','shelfStock');
 stock.append(pair('Toko kehabisan stok',fmt(c.economy.bankrupt?0:shortage.length),'shelfStock'));
 if(shortage.length&&!c.economy.bankrupt){
  const stores=detail('Lihat toko yang kehabisan stok');
  for(const r of shortage)stores.append(button(`${roomType(r.type)!.name} · ${location(r)}`,()=>c.inspect(r)));
  stock.append(stores);
 }
 stock.append(button('Kelola stok',c.openStock,'shelfStock'));
 const grid=node('div',undefined,'statistics-columns');
 grid.append(people,stock,revenue);
 root.replaceChildren(resourceDetail(c),grid);
}

export function renderDistrictStatistics(root:HTMLElement,v:Projection|null,district:number,canShowFlows:boolean,market:DistrictMarket|null|undefined,openMarket:(group?:Group)=>void){
 const region=DISTRICTS[district],currency=districtCurrency(district);
 const own=v?.me?.district===district;
 const ranked=v?.competition?.districts.find(d=>d.district===district);
 const skyline=v?.competition?.skyline.find(d=>d.district===district);
 const labor=own?v?.people?.district:undefined;
 const summary=section(v?.me?`Distrik ${region.name}`:'Distrik uji lokal','Ringkasan distrik','district');
 if(!v?.me){
  summary.append(node('p','Laporan distrik tersedia setelah bergabung ke dunia online.','manage-note'));
  root.replaceChildren(summary);return;
 }
 const rate=publishedDistrictRate(v,district);
 const population=labor?.reduce((n,x)=>n+x.population,0)??ranked?.values.population??0;
 summary.append(pair('Gedung aktif',`${v.districts[district].count} / 10`),pair('Penduduk',`${fmt(population)} jiwa`,'operator'),
  pair('Tinggi total',`${fmt(ranked?.values.height??0)} lantai`),pair('Kurs acuan',rate===undefined?'—':`1 G = ${formatIndicativeCurrency(rate,currency)}`,'money'),
  pair('Proyek selesai',`${skyline?.completed.length??0} / ${PROJECTS.length}`,'build'));
 const projects=detail('Status proyek distrik','build');
 const states=own?v.projects:v.visitDistrict?.id===district?v.visitDistrict.projects:[];
 for(const def of PROJECTS){
  const state=states.find(x=>x.id===def.id);
  const design=projectDesign(def.id,state?.variant);
  const status=state?.complete||skyline?.completed.includes(def.id)?'Selesai':state?.ends?'Sedang dibangun':
   design?`${formatCurrency(state?.fundedLocal??0,currency)} / ${fmt(projectTarget(def.id))}`:state?.voteEnds?'Voting':'Belum dimulai';
  projects.append(pair(design?.name??def.name,status));
 }
 summary.append(projects);
 const workforce=section('Penduduk dan tenaga kerja','Saat ini','operator');
 if(labor){
  for(const tower of labor){
   const entry=node('div',undefined,'statistics-tower');
   entry.append(node('strong',tower.name),
    node('span',`${fmt(tower.population)} penduduk · ${fmt(tower.employed)} bekerja · ${fmt(tower.available)} tersedia`));
   workforce.append(entry);
  }
 }else{
  const towers=v.competition?.players.filter(p=>p.district===district)??[];
  if(towers.length)for(const tower of towers)workforce.append(pair(tower.name,`${fmt(tower.values.population)} penduduk`));
  else workforce.append(node('p','Belum ada gedung dengan data penduduk.','manage-note'));
 }
 const grid=node('div',undefined,'statistics-columns');grid.append(summary,workforce);
 const trade=section('Pasar distrik','Hari virtual terakhir','market');
 trade.classList.add('statistics-market');
 if(market){
  renderDemandDigest(trade,market,openMarket);
  trade.append(button('Pangsa pasar & kapasitas',()=>openMarket(),'overview'));
 }else trade.append(node('p','Laporan pasar akan tampil setelah penutupan hari virtual.','manage-note'));
 root.replaceChildren(trade,grid);
 if(!canShowFlows)root.append(node('p',own?'Data arus perjalanan sedang tidak tersedia.':'Arus perjalanan tersedia untuk distrik tempat gedung Anda berada.','manage-note'));
}

export function renderComparisonStatistics(root:HTMLElement,v:Projection|null,selected:number,visit:(id:number)=>void){
 const comp=v?.competition,me=v?.me;
 if(!comp||!me){root.replaceChildren(node('p','Peringkat dan tren antardistrik tersedia dalam dunia online.','manage-note'));return;}
 let id=selected;
 const chart=districtCompetition(comp,me.district,v.now,district=>{id=district;chart.select(id);},()=>visit(id));
 chart.select(id);
 root.replaceChildren(chart.root);
}
