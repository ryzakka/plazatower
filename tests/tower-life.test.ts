import {visibleShopStaff,residentRoutine,roomPerformance} from '../src/tower-life';

function ok(value:unknown,label:string){if(!value)throw Error(label);console.log('OK '+label);}
const mall={zoning:0,passing:0,staffAgency:2,agencyCost:5,owner:true as const,crowd:0,eventVisits:0,deliveryQueue:0};
ok(visibleShopStaff({staff:1,mall})===4&&visibleShopStaff({staff:0})===0&&visibleShopStaff(undefined)===0,
 'visible staffing includes the actual agency and owner shifts');
ok(residentRoutine(10,1,true,true,'family')==='away'&&residentRoutine(10,1,true,false,'student')==='away'&&residentRoutine(20,1,true,false,'student')==='home',
 'residential sprites follow work and daytime routines');
ok(residentRoutine(23,0,true,false,'family')==='resting'&&residentRoutine(23,0,false,false,'family')==='waiting',
 'nighttime and inactive homes use different poses');
const walking=roomPerformance('shop',600,0,true,false),shelf=roomPerformance('shop',2000,0,true,false);
ok(walking.pose==='right'&&walking.offset>0&&shelf.pose==='back'&&shelf.offset===16,
 'store staff walk to the shelf and turn toward it');
const counter=roomPerformance('counter',500,1,true,false),desk=roomPerformance('desk',2600,0,true,false);
ok(counter.pose==='left'&&desk.pose==='back'&&roomPerformance('resting',0,0,true,false).drop>0,
 'checkout, desk and resting motions change the sprite pose');
ok(roomPerformance('shop',600,1,false,true).offset===0&&roomPerformance('home',600,1,false,true).step===0,
 'reduced motion keeps room actors still');
