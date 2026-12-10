import {addRoom,addStructure,emptyBuilding,type Building} from '../src/building';
import {newManagement,roomKey,simulate,toggle} from '../src/management';
import {diagnoseUnitAccess,hasAccessIssue} from '../src/unit-access';
import {command,createWorld,projection} from '../src/world';

function check(result:unknown,label:string){
 if(!result)throw Error(label);
 console.log('OK '+label);
}

const at=Date.UTC(2026,11,10,8);
const world=createWorld(at);
for(const [id,district,slot] of [['owner',0,0],['near',0,1],['far',1,0]] as const){
 check(command(world,id,{action:'join',district,slot,name:'Gedung '+id,color:'#b57c78',emblem:'☀'},at).ok,'join '+id);
}
check(!projection(world,'owner',at).presence.near,'a recent registration alone does not make the player online');
check(command(world,'near',{action:'snapshot',presence:true},at).ok,'foreground heartbeat');
const expiry=projection(world,'owner',at).presence.near;
check(expiry===at+85000&&!projection(world,'owner',at).me?.presenceAt,'only rounded expiry reaches the projection');
command(world,'near',{action:'snapshot',presence:true},at+10000);
check(projection(world,'owner',at+10000).presence.near===expiry,'frequent polling does not rewrite presence');
command(world,'near',{action:'snapshot'},at+80000);
check(!projection(world,'owner',expiry).presence.near,'read-only refresh does not extend public presence');
command(world,'near',{action:'snapshot',presence:true},expiry+1);
command(world,'far',{action:'snapshot',presence:true},expiry+1);
check(projection(world,'owner',expiry+1).presence.near&&!projection(world,'owner',expiry+1).presence.far,'show players in the current district');
check(projection(world,'owner',expiry+1,undefined,1).presence.far,'show presence while browsing the distant district');
check(!Object.keys(projection(world,'guest',expiry+1,undefined,1).presence).length,'guest cannot list presence');
check(command(world,'near',{action:'block',to:'owner'},expiry+2).ok&&!projection(world,'owner',expiry+2).presence.near,'presence respects blocks in either direction');

function add(building:Building,type:string,x:number,f:number,role?:'service'){
 const result=addRoom(building,type,x,f,false,role);
 if(!result.ok)throw Error(result.reason);
 return building.rooms.at(-1)!;
}
const ground=emptyBuilding(),management=newManagement();
for(const x of [0,1,3,4,5])check(addStructure(ground,x,0).ok,'add ground '+x);
const shop=add(ground,'drink',4,0);
let state=simulate(ground,management);
check(hasAccessIssue(state.rooms.get(roomKey(shop)))&&diagnoseUnitAccess(ground,state,shop).kind==='lobby','missing lobby is diagnosed');
add(ground,'entry',0,0);
state=simulate(ground,management);
const missing=diagnoseUnitAccess(ground,state,shop);
check(hasAccessIssue(state.rooms.get(roomKey(shop)))&&missing.kind==='gap'&&missing.cell.x===2,'point to the actual missing corridor structure');
check(addStructure(ground,2,0).ok,'restore corridor');
state=simulate(ground,management);
check(!hasAccessIssue(state.rooms.get(roomKey(shop))),'access issue clears after the corridor is restored');

const elevated=emptyBuilding(),rules=newManagement();
for(let f=0;f<2;f++)for(let x=0;x<6;x++)addStructure(elevated,x,f);
add(elevated,'entry',0,0);
const upstairs=add(elevated,'drink',5,1);
state=simulate(elevated,rules);
check(hasAccessIssue(state.rooms.get(roomKey(upstairs)))&&diagnoseUnitAccess(elevated,state,upstairs).kind==='floor','identify a disconnected floor');
const stairs=add(elevated,'stairs_kanan',2,0,'service');
state=simulate(elevated,rules);
const staff=diagnoseUnitAccess(elevated,state,upstairs);
check(staff.kind==='staff'&&staff.route===stairs,'trace the route to its staff-only segment');
toggle(rules,stairs);
state=simulate(elevated,rules);
const offline=diagnoseUnitAccess(elevated,state,upstairs);
check(offline.kind==='transport'&&offline.route===stairs,'identify an existing disabled route');
toggle(rules,stairs);
delete stairs.role;
state=simulate(elevated,rules);
check(!hasAccessIssue(state.rooms.get(roomKey(upstairs))),'opening public access clears the diagnosis even when the unit lacks utilities');
