import {openStoreDetail,shopTile} from './storefront-ui';
import {EXTRA_TRUCK_UNITS} from './building-effect-shop';
import {gameIcon,gameImage,iconControl,iconField} from './building-ui';
import {roomType} from './catalog';
import {ownCurrency,setMoneyText} from './currency-ui';
import {inventoryItemIcon} from './inventory-item-icons';
import {CUISINE_LABELS,DISH_CATEGORIES,restaurantDish} from './restaurant-menu';
import {COUNTER_STOCK_LIMIT,DELIVERY_MS,merchandise,quoteStockCart,TRUCK_CAPACITY,type Product,type StockCartItem} from './resources';
import {shipmentEta,type IncomingStock} from './shipment-ui';
import './supplier-cart-ui.css';

const fmt=(value:number)=>value.toLocaleString('id-ID');
const money=(value:number)=>`${ownCurrency().code} ${fmt(value)}`;
export const stockSearchKey=(value:string)=>value.toLocaleLowerCase('id-ID').normalize('NFD').replace(/\p{M}/gu,'').replaceAll('œ','oe');
export type SupplierDraft={
 items:Map<string,number>;
 search:string;
 filter:string;
 section:'general'|'dishes';
 country:string;
 category:string;
 roomKey?:string;
 open:boolean;
 pending:boolean;
 message:string;
 useExtra:boolean;
 useCounter?:boolean;
};
export const newSupplierDraft=():SupplierDraft=>({
 items:new Map(),search:'',filter:'',section:'general',country:'',category:'',open:matchMedia('(min-width:850px)').matches,
 pending:false,message:'',useExtra:false,
});
type Options={
 products:Product[];
 shops:string[];
 stock:ReadonlyMap<string,number>;
 incoming:ReadonlyMap<string,IncomingStock>;
 shipmentWaiting:string;
 room?:{type:string;label:string};
 draft:SupplierDraft;
 extraAvailable:number;
 counter?:{default:boolean};
 quote:(items:StockCartItem[],useExtra:boolean,useCounter:boolean)=>ReturnType<typeof quoteStockCart>;
 checkout:(op:Record<string,unknown>)=>Promise<boolean>;
 track:()=>void;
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

export function renderSupplierCart(root:HTMLElement,{products,shops,stock,incoming,shipmentWaiting,room,draft,extraAvailable,counter,quote,checkout,track,refresh}:Options){
 const layout=el('div',undefined,'supplier-layout');
 const catalog=el('section',undefined,'supplier-catalog');
 const filters=el('div',undefined,'supplier-filters');
 const search=el('input');
 search.type='search';search.placeholder='Cari barang';search.value=draft.search;
 search.dataset.focusKey='supplier-search';search.setAttribute('aria-label','Cari barang pemasok');
 const filter=el('select');
 filter.dataset.focusKey='supplier-filter';filter.setAttribute('aria-label','Saring berdasarkan toko');
 filter.add(new Option('Semua toko',''));
 for(const id of shops.filter(id=>!merchandise(id)?.dishMenu))filter.add(new Option(roomType(id)!.name,id));
 filter.value=[...filter.options].some(option=>option.value===draft.filter)?draft.filter:'';
 const country=el('select');
 country.dataset.focusKey='supplier-country';country.setAttribute('aria-label','Negara hidangan');
 country.add(new Option('Semua negara',''));
 const stockedCountries=new Set(products.flatMap(product=>{const dish=restaurantDish(product.id);return dish?[dish.country]:[];}));
 for(const id of stockedCountries)country.add(new Option(CUISINE_LABELS[id],id));
 country.value=[...country.options].some(option=>option.value===draft.country)?draft.country:'';
 const category=el('select');
 category.dataset.focusKey='supplier-category';category.setAttribute('aria-label','Kategori hidangan');
 category.add(new Option('Semua kategori',''));
 for(const [id,label] of Object.entries(DISH_CATEGORIES))category.add(new Option(label,id));
 category.value=draft.category;
 const sections=el('nav',undefined,'supplier-sections');
 sections.setAttribute('aria-label','Jenis barang pemasok');
 const seller=control('Stok Umum',()=>showSection('general'));
 const dishes=control('Hidangan Restoran',()=>showSection('dishes'));
 seller.dataset.focusKey='supplier-general';dishes.dataset.focusKey='supplier-dishes';
 const portionNote=el('p','Satu porsi memakai satu slot barang di truk dan gudang.','manage-note supplier-portion-note');
 function showSection(section:SupplierDraft['section']){
  draft.section=section;
  drawCatalog();
 }
 sections.append(seller,dishes);
 if(room){
  const scope=el('div',undefined,'supplier-room-filter');
  const clear=iconControl(control('',()=>{
   const dialog=root.closest('dialog');
   delete draft.roomKey;
   draft.search=draft.filter=draft.country=draft.category='';
   refresh();
   dialog?.querySelector<HTMLElement>('[data-focus-key="supplier-search"]')?.focus({preventScroll:true});
  }),'filter','Tampilkan semua barang');
  scope.append(el('strong',room.label),clear);
  catalog.append(scope);
  sections.hidden=true;
 }
 const searchField=iconField(search,'search');
 const shopFilter=iconField(filter,'filter'),countryFilter=iconField(country,'filter'),categoryFilter=iconField(category,'filter');
 filters.append(searchField,shopFilter,countryFilter,categoryFilter);
 const grid=el('div',undefined,'supplier-grid store-grid');
 catalog.append(sections,filters,portionNote,grid);

 const cart=el('details',undefined,'supplier-cart');
 cart.open=draft.open;cart.ontoggle=()=>{draft.open=cart.open;};
 const summary=el('summary');
 const list=el('ul',undefined,'supplier-cart-items');
 const limits=el('p',undefined,'supplier-cart-limits');
 const total=el('strong',undefined,'supplier-total');
 const eta=el('p',undefined,'supplier-cart-limits');
 const feedback=el('p',undefined,'supplier-feedback');feedback.setAttribute('role','status');
 const delivery=el('label',undefined,'supplier-extra');
 const lobby=el('input');lobby.type='checkbox';lobby.checked=!!counter&&(draft.useCounter??counter.default);
 lobby.dataset.focusKey='supplier-delivery';
 lobby.onchange=()=>{draft.useCounter=lobby.checked;draft.message='';drawCart();};
 delivery.append(lobby,gameIcon('lobbyParcel'),el('span',`Paket lobi · Maks. ${COUNTER_STOCK_LIMIT} unit ke rak`));
 delivery.hidden=!counter;
 const checkoutButton=control('Konfirmasi pesanan',()=>void submit());
 checkoutButton.classList.add('labelled-action');
 checkoutButton.prepend(gameIcon('accept'));
 checkoutButton.dataset.focusKey='supplier-checkout';
 const trackButton=control('Pantau kiriman',track);
 trackButton.className='secondary labelled-action';
 trackButton.prepend(gameIcon('truck'));
 trackButton.dataset.focusKey='supplier-track';
 trackButton.hidden=!incoming.size;
 const extra=el('label',undefined,'supplier-extra');
 const toggle=el('input');toggle.type='checkbox';toggle.checked=draft.useExtra;
 toggle.onchange=()=>{draft.useExtra=toggle.checked;drawCart();};
 extra.append(toggle,el('span',`Pasokan Ekstra · +${EXTRA_TRUCK_UNITS} unit di truk pertama (${extraAvailable} tersimpan)`));
 extra.hidden=extraAvailable===0&&!draft.useExtra;
 const cartActions=el('div',undefined,'supplier-cart-actions');
 cartActions.append(checkoutButton,trackButton);
 cart.append(summary,delivery,list,extra,limits,total,eta,feedback,cartActions);
 layout.append(catalog,cart);root.append(layout);

 const byId=new Map(products.map(product=>[product.id,product]));
 const cards=new Map<string,ReturnType<typeof shopTile>>(),quickButtons:HTMLButtonElement[]=[];
 const lines=()=>Array.from(draft.items,([sku,quantity])=>({sku,quantity}));
 const setQuantity=(sku:string,value:number)=>{
  if(draft.pending||!Number.isSafeInteger(value)||value<0)return false;
  if(value)draft.items.set(sku,value);else draft.items.delete(sku);
  draft.message='';
  if(root.isConnected)drawCart();else refresh();
  return true;
 };

 function showProduct(product:Product,trigger:HTMLButtonElement){
  const dish=restaurantDish(product.id),unit=dish?'porsi':'unit';
  const detail=openStoreDetail(trigger,{name:product.label,art:inventoryItemIcon(product.id),tone:'stock'});
  const facts=el('dl');
  const price=el('dd');setMoneyText(price,money(product.price));
  facts.append(el('dt',`Harga per ${unit}`),price,el('dt','Gudang aktif'),el('dd',`${fmt(stock.get(product.id)??0)} ${unit}`));
  const delivery=incoming.get(product.id);
  if(delivery){
   const count=el('dd',`${fmt(delivery.quantity)} ${unit} · `);
   count.append(shipmentEta(delivery.arrives,shipmentWaiting));
   facts.append(el('dt','Sedang dipesan'),count);
  }
  if(dish)facts.append(el('dt','Menu'),el('dd',`${CUISINE_LABELS[dish.country]} · ${DISH_CATEGORIES[dish.category]}`));
  const compatible=shops.filter(id=>merchandise(id)?.products.some(item=>item.id===product.id));
  const amount=el('input');amount.type='number';amount.min='1';amount.step='1';amount.value='1';amount.inputMode='numeric';
  amount.setAttribute('aria-label',`Jumlah ${product.label}`);
  const field=el('label','Tambah ke keranjang');field.append(amount);
  const total=el('strong');
  detail.body.append(facts,el('p',`Dipakai oleh ${compatible.map(id=>roomType(id)!.name).join(', ')}.`),field,total);
  const add=control('Tambah ke keranjang',()=>{
   if(setQuantity(product.id,(draft.items.get(product.id)??0)+amount.valueAsNumber))detail.close();
  });
  detail.actions.append(add);
  const update=()=>{
   const quantity=amount.valueAsNumber,cost=quantity*product.price;
   const valid=Number.isSafeInteger(quantity)&&quantity>=1&&Number.isSafeInteger(cost);
   setMoneyText(total,valid?`Subtotal ${money(cost)}`:'');
   add.disabled=!valid||draft.pending;
  };
  amount.oninput=update;update();
 }

 function drawCatalog(){
  cards.clear();quickButtons.length=0;grid.replaceChildren();
  const showDishes=draft.section==='dishes';
  seller.setAttribute('aria-pressed',String(!showDishes));
  dishes.setAttribute('aria-pressed',String(showDishes));
  shopFilter.hidden=showDishes||!!room;
  countryFilter.hidden=!showDishes||!!room;
  categoryFilter.hidden=portionNote.hidden=!showDishes;
  filters.classList.toggle('supplier-dish-filters',showDishes);
  search.placeholder=showDishes?'Cari hidangan':'Cari barang';
  const target=room?.type??(!showDishes?filter.value:'');
  const accepted=target?new Set(merchandise(target)?.products.map(item=>item.id)):undefined;
  const query=stockSearchKey(draft.search.trim());
  for(const product of products){
   const dish=restaurantDish(product.id);
   if(Boolean(dish)!==showDishes||(accepted&&!accepted.has(product.id))||!stockSearchKey(product.label).includes(query))continue;
   if(dish&&(!room&&country.value&&dish.country!==country.value||category.value&&dish.category!==category.value))continue;
   const tile=shopTile({id:'stock-'+product.id,name:product.label,art:inventoryItemIcon(product.id),
    price:money(product.price)+(dish?' / porsi':''),tone:'stock'});
   tile.root.dataset.sku=product.id;
   tile.trigger.dataset.focusKey='supplier-product:'+product.id;
   tile.trigger.onclick=()=>showProduct(product,tile.trigger);
   const count=stock.get(product.id)??0,delivery=incoming.get(product.id);
   const status=el('span',undefined,'supplier-product-status');
   if(count<5){
    const badge=el('span',count?'Menipis':'Habis');
    badge.dataset.stockLevel=count?'low':'empty';
    badge.title=`${fmt(count)} ${dish?'porsi':'unit'} di gudang aktif`;
    status.append(badge);
   }
   if(delivery){
    const eta=shipmentEta(delivery.arrives,shipmentWaiting,true);
    eta.title=`${fmt(delivery.quantity)} ${dish?'porsi':'unit'} masih dalam pesanan`;
    status.append(eta);
   }
   if(status.childElementCount)tile.trigger.append(status);
   const quick=control('+',()=>setQuantity(product.id,(draft.items.get(product.id)??0)+1));
   quick.className='store-quick';
   quick.setAttribute('aria-label',`Tambah 1 ${product.label}`);
   quick.dataset.focusKey='supplier-quick:'+product.id;
   tile.root.append(quick);grid.append(tile.root);
   cards.set(product.id,tile);quickButtons.push(quick);
  }
  if(!quickButtons.length)grid.append(el('p',showDishes&&!stockedCountries.size
   ?'Bangun restoran Indonesia, Jepang, Prancis, atau Tiongkok untuk memesan hidangannya.'
   :showDishes?'Hidangan tidak ditemukan.':'Barang tidak ditemukan.','manage-note'));
  updateBadges();
 }
 function updateBadges(){
  for(const [sku,tile] of cards){
   const count=draft.items.get(sku)??0;
   tile.setMark(count?`×${fmt(count)}`:undefined);
  }
  for(const button of quickButtons)button.disabled=draft.pending;
 }
 function drawCart(){
  const current=quote(lines(),!lobby.checked&&draft.useExtra,lobby.checked),items=lines();
  const focused=list.contains(document.activeElement)&&document.activeElement instanceof HTMLElement?document.activeElement.dataset.focusKey:undefined;
  summary.textContent=`Keranjang · ${fmt(items.reduce((n,item)=>n+item.quantity,0))} unit · ${lobby.checked?'Paket lobi':`${current?.trucks??0} truk`}`;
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
   const remove=iconControl(control('',()=>setQuantity(sku,0)),'waste',`Hapus ${name}`);
   remove.dataset.focusKey='supplier-remove:'+sku;
   for(const node of [down,input,up,remove])node.disabled=draft.pending;
   actions.append(down,input,up,remove);item.append(nameAndCost,actions);list.append(item);
  }
  const cargoSlots=current?.slots?current.slots*TRUCK_CAPACITY+current.extra:0;
  limits.textContent=current?(current.counter?`${fmt(current.free)} unit ruang kosong di rak · ${current.slots?'Siap menerima paket':'Ada paket dalam perjalanan'}`
   :`${fmt(current.units)} / ${fmt(cargoSlots)} unit muatan · Butuh ${current.trucks} truk, ${current.slots} slot kosong · ${fmt(current.free)} unit ruang gudang bebas`):'';
  setMoneyText(total,current?`Total ${money(current.cost)}`:'');
  eta.hidden=!current?.units||!!current.problem;
  eta.textContent=eta.hidden?'':`${current?.counter?'Paket':'Truk'} tiba sekitar ${DELIVERY_MS/1000} dtk setelah dipesan.`;
  feedback.textContent=draft.message||(items.length?(current?.problem??(current?'':'Hapus barang yang sudah tidak tersedia.')):'');
  extra.hidden=lobby.checked||extraAvailable===0&&!draft.useExtra;
  lobby.disabled=draft.pending;toggle.disabled=draft.pending;toggle.checked=draft.useExtra;
  checkoutButton.disabled=draft.pending||!current?.units||!!current.problem;
  if(focused)list.querySelector<HTMLElement>(`[data-focus-key="${CSS.escape(focused)}"]`)?.focus({preventScroll:true});
  updateBadges();
 }
 async function submit(){
  const items=lines(),useExtra=!lobby.checked&&draft.useExtra,current=quote(items,useExtra,lobby.checked);
  if(draft.pending||!current?.units||current.problem)return;
  draft.pending=true;drawCart();
  try{
   const ok=await checkout({action:'orderStockCart',items,expectedCost:current.cost,useExtra,...(current.counter?{counter:current.counter}:undefined)});
   if(ok){draft.items.clear();draft.useExtra=false;}
   draft.message=ok?'Pesanan dikirim.':'Pesanan belum dikirim. Periksa kapasitas, saldo, atau koneksi.';
  }finally{
   draft.pending=false;
   if(root.isConnected)drawCart();else refresh();
  }
 }
 search.oninput=()=>{draft.search=search.value;drawCatalog();};
 filter.onchange=()=>{draft.filter=filter.value;drawCatalog();};
 country.onchange=()=>{draft.country=country.value;drawCatalog();};
 category.onchange=()=>{draft.category=category.value;drawCatalog();};
 drawCatalog();drawCart();
}
