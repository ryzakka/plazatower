import {BLUEPRINT_FIELDS,type BlueprintField} from './blueprints.ts';
import {NIGHT_CAFE} from './specialty-stores.ts';

export const PACK_RARITIES=['Umum','Tidak Umum','Langka','Epik','Legendaris'] as const;
export type PackRarity=0|1|2|3|4;
type Slot={label:string;kind:'mixed'|'stock'|'progress'|'special';weights:readonly [number,number,number,number,number]};
type PackOffer={name:string;asset:string;price:number;slots:readonly Slot[]};
export const PACK_OFFERS={
 small:{name:'Paket Kecil',asset:'pack-market/bening.webp',price:5,slots:[
  {label:'Campuran',kind:'mixed',weights:[70,23,7,0,0]},
 ]},
 medium:{name:'Paket Sedang',asset:'pack-market/hijau.webp',price:12,slots:[
  {label:'Operasional',kind:'stock',weights:[70,27,3,0,0]},
  {label:'Progres',kind:'progress',weights:[0,62,31,6,1]},
 ]},
 large:{name:'Paket Besar',asset:'pack-market/biru.webp',price:35,slots:[
  {label:'Operasional',kind:'stock',weights:[0,70,30,0,0]},
  {label:'Progres',kind:'progress',weights:[0,35,50,15,0]},
  {label:'Hadiah utama',kind:'special',weights:[0,0,76,20,4]},
 ]},
} as const satisfies Record<string,PackOffer>;
export type PackSize=keyof typeof PACK_OFFERS;
export const packSize=(value:unknown):value is PackSize=>typeof value==='string'&&Object.hasOwn(PACK_OFFERS,value);
export const GOLD_PACK_ART='pack-market/emas.webp';
export const EXCLUSIVE_UNIT_ID=NIGHT_CAFE.id;
export const EPIC_RESEARCH_UNITS=[
 {id:'toko2_toko_teh',field:'culinary'},
 {id:'toko2_toko_komputer',field:'technology'},
 {id:'toko2_toko_buku',field:'entertainment'},
] as const satisfies readonly {id:string;field:BlueprintField}[];

type Reward=
 |{kind:'stock';sku:string;quantity:number;claimed?:true}
 |{kind:'local';amount:number}
 |{kind:'blueprint';field:BlueprintField;quantity:number;duplicateOf?:string}
 |{kind:'legendary'}
 |{kind:'unit';id:string;field:BlueprintField;exclusive:boolean};
export type PackReward=Reward&{rarity:PackRarity};
export type StoredPack={id:number;purchaseId:string;size:PackSize;rewards:PackReward[];revealed?:true};
export type PackMarket={nextId:number;packs:StoredPack[]};
export type PublicPack=Pick<StoredPack,'id'|'size'>&{rewards?:readonly PackReward[]};
export function publicPacks(market:PackMarket|undefined):PublicPack[]{
 return (market?.packs??[]).map(({id,size,revealed,rewards})=>({id,size,rewards:revealed?rewards:undefined}));
}
export function prunePackHistory(market:PackMarket){
 const pending=(pack:StoredPack)=>!pack.revealed||pack.rewards.some(reward=>reward.kind==='stock'&&!reward.claimed);
 const recent=new Set(market.packs.filter(pack=>!pending(pack)).slice(-12));
 market.packs=market.packs.filter(pack=>pending(pack)||recent.has(pack));
}

const fields=Object.keys(BLUEPRINT_FIELDS) as BlueprintField[];
type Ticket=(limit:number)=>number;
function pickTicket(limit:number){
 const sample=new Uint32Array(1);
 const ceiling=0x100000000-(0x100000000%limit);
 do crypto.getRandomValues(sample);while(sample[0]>=ceiling);
 return sample[0]%limit;
}

function drawRarity(slot:Slot,ticket:Ticket):PackRarity{
 let n=ticket(100);
 for(const [rarity,weight] of slot.weights.entries()){
  n-=weight;
  if(n<0)return rarity as PackRarity;
 }
 throw Error('Bobot kelangkaan paket tidak valid.');
}
function drawReward(slot:Slot,rarity:PackRarity,stock:readonly string[],research:typeof EPIC_RESEARCH_UNITS[number][],ticket:Ticket):Reward{
 const range=(min:number,max:number)=>min+ticket(max-min+1);
 if(rarity===4){
  if(slot.kind==='special'&&ticket(100)<30)
   return {kind:'unit',id:EXCLUSIVE_UNIT_ID,field:'culinary',exclusive:true};
  return {kind:'legendary'};
 }
 const operational=slot.kind==='stock'||(slot.kind==='mixed'&&(rarity===0||(rarity===1||stock.length>0)&&ticket(2)===0));
 if(operational){
  if(stock.length&&(rarity===2||ticket(2)===0)){
   const [min,max]=rarity===2?[24,32]:rarity===1?[14,20]:[8,12];
   return {kind:'stock',sku:stock[ticket(stock.length)],quantity:range(min,max)};
  }
  return {kind:'local',amount:rarity===0?range(100,200):range(250,400)};
 }
 if(rarity===3&&research.length&&ticket(2)===0){
  const unit=research[ticket(research.length)];
  return {kind:'unit',id:unit.id,field:unit.field,exclusive:false};
 }
 return {kind:'blueprint',field:fields[ticket(fields.length)],quantity:rarity===3?5:rarity===2?3:range(1,2)};
}
export function drawPack(size:PackSize,stock:readonly string[],research:typeof EPIC_RESEARCH_UNITS[number][],ticket:Ticket=pickTicket):PackReward[]{
 return PACK_OFFERS[size].slots.map(slot=>{
  const rarity=drawRarity(slot,ticket);
  return {...drawReward(slot,rarity,stock,research,ticket),rarity};
 });
}
