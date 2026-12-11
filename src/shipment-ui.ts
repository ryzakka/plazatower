import {gameIcon,setGameIcon} from './building-ui';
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
 const text=traveling?(label.dataset.compact!==undefined?'Dalam perjalanan':`Tiba ${seconds} dtk lagi`):label.dataset.shipmentWaiting!;
 const caption=label.lastElementChild!;
 if(caption.textContent!==text)caption.textContent=text;
 if(label.dataset.traveling!==String(traveling)){
  label.dataset.traveling=String(traveling);
  setGameIcon(label,traveling?'remainingTime':'shipmentArrived');
 }
}

export function shipmentEta(arrives:number,waiting='Menunggu bongkar',compact=false){
 const label=document.createElement('span');
 label.className='shipment-eta panel-icon-text';
 label.append(gameIcon('remainingTime'),document.createElement('span'));
 label.dataset.shipmentEta=String(arrives);
 label.dataset.shipmentWaiting=waiting;
 if(compact)label.dataset.compact='';
 updateEta(label,Date.now());
 return label;
}

export function updateShipmentEtas(now:number){
 document.querySelectorAll<HTMLElement>('[data-shipment-eta]').forEach(label=>updateEta(label,now));
}
