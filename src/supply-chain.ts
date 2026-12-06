// Consignment: units represent one merchandise sale, not money. Goods cost is
// charged through the existing variable expense only when a sale settles.
export const GOODS=['food','daily','health','shopping','luxury'] as const;
export type Commodity=typeof GOODS[number];
export const GOODS_LABEL:Record<Commodity,string>={food:'Makanan & minuman',daily:'Kebutuhan harian',health:'Obat & kesehatan',shopping:'Barang retail',luxury:'Barang premium'};
// A few retail outlets are classified as leisure for demand, but sell physical goods.
export function stockCommodity(id:string,family:string,group:string):Commodity|undefined{
 if(id.includes('travel_dan_tour'))return undefined;
 if((family==='library'||family==='arcade')&&(/(?:_kios_|_toko_)/.test(id)||id.endsWith('mesin_capit_boneka')))return 'shopping';
 if(['bakery','drink','dining','fresh','grocery','pharmacy','electronics','fashion','luxury','retail','vending'].includes(family)&&GOODS.includes(group as Commodity))return group as Commodity;
 return undefined;
}
export type Stock=Partial<Record<Commodity,number>>;
export type Inventory=Record<string,Stock>;
export type WarehouseInput={key:string;capacity:number};
export type StoreInput={key:string;commodity:Commodity;direct:number;capacity?:number};
export type WarehouseDay={capacity:number;opening:number;received:number;issued:number;returned:number;stock:Stock};
export type StoreSupply={commodity:Commodity;direct:number;target:number;reserved:number;used:number;sold:number;remaining:number;outOfStock:boolean;serviceLimitReached:boolean;availableReserve?:number};
export type SupplyReport={manual?:true;warehouses:Record<string,WarehouseDay>;stores:Record<string,StoreSupply>;capacity:number;stock:number;received:number;issued:number;returned:number;loadingBonus:number;loadingUsed:number;direct:number;reserved:number;uncovered:number};
// Daily opening stock is separate from the number of customers a shop can serve.
export const dailyStock=(capacity:number)=>Math.ceil(Math.max(0,capacity)*.8);
export const warehouseCapacity=(units:number)=>Math.max(0,Math.floor(units*20));
export const loadingBonus=(units:number)=>Math.max(0,Math.floor(units*5));
export const stockTotal=(s:Stock|undefined)=>GOODS.reduce((n,k)=>n+(s?.[k]??0),0);
export function normalizeInventory(raw:unknown):Inventory{const out:Inventory={};if(!raw||typeof raw!=='object'||Array.isArray(raw))return out;for(const [key,value] of Object.entries(raw)){if(!/^-?\d+:\d+:[\w]+$/.test(key)||!value||typeof value!=='object'||Array.isArray(value))continue;const stock:Stock={};for(const k of GOODS){const n=(value as Stock)[k];if(typeof n==='number'&&Number.isSafeInteger(n)&&n>0)stock[k]=Math.min(n,10000);}out[key]=stock;}return out;}
// Largest remainder distribution; bounded by sum of requests. Rotate stable ties by day.
function divide(needs:number[],available:number,offset:number){const total=needs.reduce((a,b)=>a+b,0),cap=Math.min(total,Math.max(0,Math.floor(available)));if(!total)return needs.map(()=>0);const q=needs.map(n=>n*cap/total),out=q.map(Math.floor);let left=cap-out.reduce((a,b)=>a+b,0);const n=needs.length;const order=q.map((v,i)=>({i,f:v-out[i],tie:(i-offset%n+n)%n})).sort((a,b)=>b.f-a.f||a.tie-b.tie);for(const {i} of order)if(left>0&&out[i]<needs[i]){out[i]++;left--;}return out;}
export function planSupply(old:Inventory|undefined,warehouses:WarehouseInput[],stores:StoreInput[],loadingUnits:number,day:number){
 const previous=normalizeInventory(old),inventory:Inventory={},warehouseDays:Record<string,WarehouseDay>={},storeDays:Record<string,StoreSupply>={};
 const target:Record<Commodity,number>={food:0,daily:0,health:0,shopping:0,luxury:0};
 for(const s of stores){const ceiling=Math.max(s.direct,s.capacity??s.direct+Math.floor(s.direct*.25));const extra=ceiling-s.direct;target[s.commodity]+=extra*2;storeDays[s.key]={commodity:s.commodity,direct:s.direct,target:ceiling,reserved:0,used:0,sold:0,remaining:s.direct,outOfStock:false,serviceLimitReached:false};}
 const ordered=[...warehouses].sort((a,b)=>a.key.localeCompare(b.key));const rotation=ordered.length?Math.floor(day)%ordered.length:0;ordered.push(...ordered.splice(0,rotation));
 const orphanReturns=Object.keys(previous).filter(k=>!ordered.some(w=>w.key===k)).reduce((n,k)=>n+stockTotal(previous[k]),0);
 const remaining={...target};for(const w of ordered){const prior=previous[w.key],opening=stockTotal(prior),stock:Stock={};let free=w.capacity;for(const k of GOODS){const n=Math.min(prior?.[k]??0,remaining[k],free);if(n)stock[k]=n;remaining[k]-=n;free-=n;}inventory[w.key]=stock;warehouseDays[w.key]={capacity:w.capacity,opening,received:0,issued:0,returned:opening-stockTotal(stock),stock};}
 let bonus=loadingBonus(loadingUnits);const maxBonus=bonus;
 // Stock replenishes up to half a warehouse per day, plus shared dock throughput.
 for(const w of ordered){const wd=warehouseDays[w.key],free=w.capacity-stockTotal(wd.stock),base=Math.ceil(w.capacity/2),amount=Math.min(free,base+bonus,GOODS.reduce((n,k)=>n+remaining[k],0));const inbound=divide(GOODS.map(k=>remaining[k]),amount,day);for(const [i,k] of GOODS.entries()){const n=inbound[i];if(n){wd.stock[k]=(wd.stock[k]??0)+n;remaining[k]-=n;wd.received+=n;}}bonus-=Math.max(0,wd.received-base);}
 // Allocate a disjoint reservation of stock to each outlet. Unused units stay in the warehouse.
 const available={food:0,daily:0,health:0,shopping:0,luxury:0};for(const w of ordered)for(const k of GOODS)available[k]+=inventory[w.key][k]??0;
 for(const k of GOODS){const own=stores.filter(s=>s.commodity===k).sort((a,b)=>a.key.localeCompare(b.key));const shares=divide(own.map(s=>storeDays[s.key].target-s.direct),available[k],day);own.forEach((s,i)=>storeDays[s.key].reserved=shares[i]);}
 const report:SupplyReport={warehouses:warehouseDays,stores:storeDays,capacity:ordered.reduce((n,w)=>n+w.capacity,0),stock:0,received:0,issued:0,returned:orphanReturns,loadingBonus:maxBonus,loadingUsed:maxBonus-bonus,direct:0,reserved:0,uncovered:0};
 function finish(sold:Readonly<Record<string,number>>){for(const [key,s] of Object.entries(storeDays)){s.sold=Math.min(s.direct+s.reserved,Math.max(0,Math.floor(sold[key]??0)));s.used=Math.max(0,s.sold-s.direct);s.remaining=Math.max(0,s.direct-s.sold);s.serviceLimitReached=s.target>0&&s.sold>=s.target;s.outOfStock=s.target>0&&s.sold>=s.direct+s.reserved;let left=s.used;for(const w of ordered){const wd=warehouseDays[w.key],n=Math.min(left,wd.stock[s.commodity]??0);if(n){wd.stock[s.commodity]=(wd.stock[s.commodity]??0)-n;wd.issued+=n;left-=n;}if(!left)break;}}
 report.stock=0;report.received=0;report.issued=0;report.returned=orphanReturns;for(const wd of Object.values(warehouseDays)){report.stock+=stockTotal(wd.stock);report.received+=wd.received;report.issued+=wd.issued;report.returned+=wd.returned;}report.direct=Object.values(storeDays).reduce((n,s)=>n+s.direct,0);report.reserved=Object.values(storeDays).reduce((n,s)=>n+s.reserved,0);report.uncovered=Object.values(storeDays).reduce((n,s)=>n+s.target-s.direct-s.reserved,0);return {inventory,report};}
 return {stores:storeDays,openingInventory:structuredClone(inventory),finish};
}
