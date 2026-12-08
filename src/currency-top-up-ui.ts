import {openStoreDetail,shopButton,shopNode,shopTile} from './storefront-ui';
import {setMoneyText} from './currency-ui';

const packages=[
 {coins:1000,rupiah:3000,art:'currency/premium/tier-1.webp'},
 {coins:2000,rupiah:5000,art:'currency/premium/tier-2.webp'},
 {coins:5000,rupiah:8000,art:'currency/premium/tier-3.webp'},
 {coins:10000,rupiah:12500,art:'currency/premium/tier-4.webp'},
 {coins:50000,rupiah:50000,art:'currency/premium/tier-5.webp'},
 {coins:500000,rupiah:250000,art:'currency/premium/tier-6.webp'},
] as const;
const rupiah=new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0});
const amount=new Intl.NumberFormat('id-ID');

export function renderTopUp(root:HTMLElement){
 const cards=shopNode('div',undefined,'store-grid');
 for(const pack of packages){
  const name=`${amount.format(pack.coins)} Koin Premium`,price=rupiah.format(pack.rupiah);
  const tile=shopTile({id:'premium-'+pack.coins,name,art:pack.art,price,tone:'premium'});
  tile.trigger.onclick=()=>{
   const detail=openStoreDetail(tile.trigger,{name,art:pack.art,tone:'premium'});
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
 root.append(shopNode('p','Pembayaran belum tersedia.','manage-note'),cards);
}
