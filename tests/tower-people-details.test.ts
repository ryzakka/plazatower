import {personAt,visitorActivity,type PersonCard} from '../src/tower-people-details';
import type {VisitorMovement} from '../src/visitor-needs';

function check(value:unknown,label:string){if(!value)throw Error(label);console.log('OK '+label);}
const card:PersonCard={id:'visitor/1',role:'buyer',name:'Pembeli 1',character:3,activity:'Sedang berjalan'};
const spots=[{x:100,y:80,card},{x:115,y:80,card:{...card,id:'staff/1',role:'staff' as const}}];
check(personAt(spots,109,80,1)?.id==='staff/1'&&personAt(spots,100,80,1)?.id==='visitor/1',
 'a tap between overlapping characters selects the closest sprite');
check(personAt(spots,100,120,.5)===undefined&&personAt(spots,100,100,.5)?.id==='visitor/1',
 'small sprites remain tappable without taking taps away from distant rooms');

const trip:VisitorMovement={id:'1',from:0,until:4,goal:'cash',phase:'walk',path:[{x:4,f:1}],kinds:[]};
const reached=visitorActivity(trip,'Gerai minuman',(_,cell)=>cell?.f===1?'ATM · L2':undefined);
check(reached.headingTo&&reached.place==='ATM · L2'&&reached.activity==='Sedang berjalan','the current destination follows the actual route');
const seated=visitorActivity({...trip,phase:'wait',waitingRoom:true},'Gerai minuman',()=>undefined);
check(!seated.headingTo&&seated.place==='Ruang tunggu','a seated visitor shows the waiting room as a location');
const left=visitorActivity({...trip,event:'kecewa',phase:'wait'},'Gerai minuman',()=>undefined);
check(!left.headingTo&&left.place===undefined&&left.activity==='Meninggalkan layanan','a completed event does not invent a new destination');
