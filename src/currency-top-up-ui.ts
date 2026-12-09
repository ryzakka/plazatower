import {PREMIUM_PACKAGES,type MarketPricing} from './market-pricing';
import {openStoreDetail,shopButton,shopNode,shopTile} from './storefront-ui';
import {setMoneyText} from './currency-ui';

const rupiah=new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0});
const amount=new Intl.NumberFormat('id-ID');

export function renderTopUp(root:HTMLElement,prices?:MarketPricing['premium'],onlyListed=false){
 const cards=shopNode('div',undefined,'store-grid');
 for(const item of PREMIUM_PACKAGES){
  const configured=prices?.[item.id];
  if(onlyListed&&!configured||configured?.visible===false)continue;
  const pack=configured??item;
  const art=`currency/premium/${item.id}.webp`;
  const name=`${amount.format(pack.coins)} Koin Premium`,price=rupiah.format(pack.rupiah);
  const tile=shopTile({id:'premium-'+item.id,name,art,price,tone:'premium'});
  tile.trigger.onclick=()=>{
   const detail=openStoreDetail(tile.trigger,{name,art,tone:'premium'});
   const facts=shopNode('dl');
   const coins=shopNode('dd');
   setMoneyText(coins,name);
   facts.append(shopNode('dt','Koin Premium'),coins,shopNode('dt','Harga'),shopNode('dd',price));
   detail.body.append(facts);
   const payment=shopButton('Bayar',()=>{});
   payment.disabled=true;
   detail.actions.append(payment);
   detail.status.textContent='Pembayaran belum tersedia.';
  };
  cards.append(tile.root);
 }
 root.replaceChildren(shopNode('p','Pembayaran belum tersedia.','manage-note'),cards);
 if(!cards.childElementCount)cards.append(shopNode('p','Belum ada paket yang ditampilkan.','manage-note'));
}
