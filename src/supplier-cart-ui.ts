import {EXTRA_TRUCK_UNITS} from './building-effect-shop';
import {gameImage} from './building-ui';
import {roomType} from './catalog';
import {ownCurrency,setMoneyText} from './currency-ui';
import {inventoryItemIcon} from './inventory-item-icons';
import {merchandise,quoteStockCart,type Product,type StockCartItem} from './resources';
import './supplier-cart-ui.css';

const fmt=(value:number)=>value.toLocaleString('id-ID');
const money=(value:number)=>`${ownCurrency().code} ${fmt(value)}`;
export type SupplierDraft={
 items:Map<string,number>;
 search:string;
 filter:string;
 open:boolean;
 pending:boolean;
 message:string;
 useExtra:boolean;
};
export const newSupplierDraft=():SupplierDraft=>({
 items:new Map(),search:'',filter:'',open:matchMedia('(min-width:850px)').matches,pending:false,message:'',useExtra:false,
});
type Options={
 products:Product[];
 shops:string[];
 stock:ReadonlyMap<string,number>;
 draft:SupplierDraft;
 extraAvailable:number;
 quote:(items:StockCartItem[],useExtra:boolean)=>ReturnType<typeof quoteStockCart>;
 checkout:(op:Record<string,unknown>)=>Promise<boolean>;
 refresh:()=>void;
};

function el<K extends keyof HTMLElementTagNameMap>(tag:K,text?:string,cls?:string){
 const node=document.createElement(tag);
 if(text)node.textContent=text;
 if(cls)node.className=cls;
 return node;
}
function control(text:string,action:()=>void){
 const node=el('button',text);
 node.type='button';
 node.onclick=action;
 return node;
}
function icon(id:string){
 const node=gameImage(inventoryItemIcon(id),'supplier-item-icon');
 node.loading='lazy';node.width=node.height=48;
 return node;
}

export function renderSupplierCart(root:HTMLElement,{products,shops,stock,draft,extraAvailable,quote,checkout,refresh}:Options){
 const layout=el('div',undefined,'supplier-layout');
 const catalog=el('section',undefined,'supplier-catalog');
 catalog.append(el('h3','Katalog Pemasok'));
 const filters=el('div',undefined,'supplier-filters');
 const search=el('input');
 search.type='search';search.placeholder='Cari barang';search.value=draft.search;
 search.dataset.focusKey='supplier-search';search.setAttribute('aria-label','Cari barang pemasok');
 const filter=el('select');
 filter.dataset.focusKey='supplier-filter';filter.setAttribute('aria-label','Saring berdasarkan toko');
 filter.add(new Option('Semua toko',''));
 for(const id of shops)filter.add(new Option(roomType(id)!.name,id));
 filter.value=shops.includes(draft.filter)?draft.filter:'';
 filters.append(search,filter);
 const grid=el('div',undefined,'supplier-grid');
 catalog.append(filters,grid);

 const cart=el('details',undefined,'supplier-cart');
 cart.open=draft.open;cart.ontoggle=()=>{draft.open=cart.open;};
 const summary=el('summary');
 const list=el('ul',undefined,'supplier-cart-items');
 const limits=el('p',undefined,'supplier-cart-limits');
 const total=el('strong',undefined,'supplier-total');
 const feedback=el('p',undefined,'supplier-feedback');feedback.setAttribute('role','status');
 const checkoutButton=control('Konfirmasi pesanan',()=>void submit());
 checkoutButton.dataset.focusKey='supplier-checkout';
 const extra=el('label',undefined,'supplier-extra');
 const toggle=el('input');toggle.type='checkbox';toggle.checked=draft.useExtra;
 toggle.onchange=()=>{draft.useExtra=toggle.checked;drawCart();};
 extra.append(toggle,el('span',`Pasokan Ekstra · +${EXTRA_TRUCK_UNITS} unit di truk pertama (${extraAvailable} tersimpan)`));
 extra.hidden=extraAvailable===0&&!draft.useExtra;
 cart.append(summary,list,extra,limits,total,feedback,checkoutButton);
 layout.append(catalog,cart);root.append(layout);

 const byId=new Map(products.map(product=>[product.id,product]));
 const badges=new Map<string,HTMLElement>(),cardButtons:HTMLButtonElement[]=[];
 const lines=()=>Array.from(draft.items,([sku,quantity])=>({sku,quantity}));
 const setQuantity=(sku:string,value:number)=>{
  if(draft.pending||!Number.isSafeInteger(value)||value<0)return false;
  if(value)draft.items.set(sku,value);else draft.items.delete(sku);
  draft.message='';
  drawCart();
  return true;
 };

 function drawCatalog(){
  badges.clear();cardButtons.length=0;grid.replaceChildren();
  const accepted=filter.value?new Set(merchandise(filter.value)?.products.map(item=>item.id)):undefined;
  const query=draft.search.trim().toLocaleLowerCase('id-ID');
  for(const product of products){
   if((accepted&&!accepted.has(product.id))||!product.label.toLocaleLowerCase('id-ID').includes(query))continue;
   const card=control('',()=>setQuantity(product.id,(draft.items.get(product.id)??0)+1));
   card.className='supplier-product';card.dataset.sku=product.id;
   card.dataset.focusKey='supplier-product:'+product.id;
   card.setAttribute('aria-label',`Tambah ${product.label} ke keranjang`);
   const badge=el('small',undefined,'supplier-card-qty');
   const price=el('span');setMoneyText(price,`${money(product.price)} / unit`);
   card.append(icon(product.id),el('strong',product.label),price,
    el('small',`${fmt(stock.get(product.id)??0)} di gudang aktif`),badge);
   badges.set(product.id,badge);cardButtons.push(card);grid.append(card);
  }
  if(!cardButtons.length)grid.append(el('p','Barang tidak ditemukan.','manage-note'));
  updateBadges();
 }
 function updateBadges(){
  for(const [sku,badge] of badges){
   const count=draft.items.get(sku)??0;
   badge.hidden=!count;
   badge.textContent=`${fmt(count)} di keranjang`;
  }
  for(const card of cardButtons)card.disabled=draft.pending;
 }
 function drawCart(){
  const current=quote(lines(),draft.useExtra),items=lines();
  const focused=list.contains(document.activeElement)&&document.activeElement instanceof HTMLElement?document.activeElement.dataset.focusKey:undefined;
  summary.textContent=`Keranjang · ${fmt(items.reduce((n,item)=>n+item.quantity,0))} unit · ${current?.trucks??0} truk`;
  list.replaceChildren();
  if(!items.length)list.append(el('li','Keranjang kosong.'));
  for(const {sku,quantity} of items){
   const product=byId.get(sku),name=product?.label??sku.replaceAll('_',' ');
   const cost=el('small');setMoneyText(cost,product?money(product.price*quantity):'Barang tidak tersedia');
   const item=el('li',undefined,'supplier-cart-line');
   const nameAndCost=el('div',undefined,'supplier-cart-label');
   const words=el('div');words.append(el('strong',name),cost);
   nameAndCost.append(icon(sku),words);
   const actions=el('div',undefined,'supplier-quantity');
   const down=control('−',()=>setQuantity(sku,quantity-1));
   down.setAttribute('aria-label',`Kurangi ${name}`);
   down.dataset.focusKey='supplier-decrease:'+sku;
   const input=el('input');
   input.type='number';input.min='0';input.step='1';input.inputMode='numeric';input.value=String(quantity);
   input.setAttribute('aria-label',`Jumlah ${name}`);input.dataset.focusKey='supplier-quantity:'+sku;
   input.onchange=()=>{if(!input.value||!setQuantity(sku,input.valueAsNumber))input.value=String(quantity);};
   const up=control('+',()=>setQuantity(sku,quantity+1));
   up.setAttribute('aria-label',`Tambah jumlah ${name}`);
   up.dataset.focusKey='supplier-increase:'+sku;
   const remove=control('Hapus',()=>setQuantity(sku,0));
   remove.setAttribute('aria-label',`Hapus ${name}`);
   for(const node of [down,input,up,remove])node.disabled=draft.pending;
   actions.append(down,input,up,remove);item.append(nameAndCost,actions);list.append(item);
  }
  limits.textContent=current?`${current.trucks} / ${current.slots} slot truk · ${fmt(current.free)} unit ruang gudang`:'';
  setMoneyText(total,current?`Total ${money(current.cost)}`:'');
  feedback.textContent=draft.message||(items.length?(current?.problem??(current?'':'Hapus barang yang sudah tidak tersedia.')):'');
  toggle.disabled=draft.pending;toggle.checked=draft.useExtra;
  checkoutButton.disabled=draft.pending||!current?.units||!!current.problem;
  if(focused)list.querySelector<HTMLElement>(`[data-focus-key="${CSS.escape(focused)}"]`)?.focus({preventScroll:true});
  updateBadges();
 }
 async function submit(){
  const items=lines(),current=quote(items,draft.useExtra);
  if(draft.pending||!current?.units||current.problem)return;
  draft.pending=true;drawCart();
  try{
   const ok=await checkout({action:'orderStockCart',items,expectedCost:current.cost,useExtra:draft.useExtra});
   if(ok){draft.items.clear();draft.useExtra=false;}
   draft.message=ok?'Pesanan dikirim. Pantau di Truk pasokan.':'Pesanan belum dikirim. Periksa kapasitas, saldo, atau koneksi.';
  }finally{
   draft.pending=false;
   if(root.isConnected)drawCart();else refresh();
  }
 }
 search.oninput=()=>{draft.search=search.value;drawCatalog();};
 filter.onchange=()=>{draft.filter=filter.value;drawCatalog();};
 drawCatalog();drawCart();
}
