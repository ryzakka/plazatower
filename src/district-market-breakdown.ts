import {marketShare,type MarketSeller} from './district-market';
import type {Group,MarketLine} from './economy';

export function districtMarketBreakdown(sellers:readonly MarketSeller[],group:Group,total:MarketLine){
 const buildings=sellers.flatMap(seller=>{
  const trade=seller.groups[group];
  return trade.outlets||trade.capacity||trade.sold
   ?[{seller,trade,share:marketShare(trade.sold,total.sold)}]:[];
 }).sort((a,b)=>b.trade.sold-a.trade.sold||b.trade.capacity-a.trade.capacity||
  a.seller.identity.name.localeCompare(b.seller.identity.name,'id'));
 const available=buildings.reduce((sum,{trade})=>({
  sold:sum.sold+trade.sold,capacity:sum.capacity+trade.capacity,
 }),{sold:0,capacity:0});
 const other={
  sold:Math.max(0,total.sold-available.sold),
  capacity:Math.max(0,total.capacity-available.capacity),
 };
 return {buildings,other:{...other,share:marketShare(other.sold,total.sold)}};
}
