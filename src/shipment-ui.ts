import {shipmentCargo,type Resources} from './resources';

export type IncomingStock={quantity:number;arrives:number};

export function incomingStock(orders:Resources['orders']){
 const items=new Map<string,IncomingStock>();
 for(const order of orders)for(const {sku,quantity} of shipmentCargo(order)){
  if(!quantity)continue;
  const previous=items.get(sku);
  items.set(sku,{quantity:(previous?.quantity??0)+quantity,arrives:Math.min(previous?.arrives??Infinity,order.arrives)});
 }
 return items;
}

function updateEta(label:HTMLElement,now:number){
 const arrive=Number(label.dataset.shipmentEta);
 const seconds=Math.max(0,Math.ceil((arrive-now)/1000));
 const traveling=seconds>0;
 const text=traveling?(label.dataset.compact!==undefined?'Dalam perjalanan':`Tiba dalam ${seconds} dtk`):label.dataset.shipmentWaiting!;
 if(label.textContent!==text)label.textContent=text;
 if(label.dataset.traveling!==String(traveling))label.dataset.traveling=String(traveling);
}

export function shipmentEta(arrives:number,waiting='Menunggu bongkar',compact=false){
 const label=document.createElement('span');
 label.className='shipment-eta';
 label.dataset.shipmentEta=String(arrives);
 label.dataset.shipmentWaiting=waiting;
 if(compact)label.dataset.compact='';
 updateEta(label,Date.now());
 return label;
}

export function updateShipmentEtas(now:number){
 document.querySelectorAll<HTMLElement>('[data-shipment-eta]').forEach(label=>updateEta(label,now));
}
