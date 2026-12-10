import {addStructure,addRoom,roomAt} from '../src/building';
import {newGame} from '../src/construction';
import {newManagement,simulate,roomKey,toggle} from '../src/management';
import {newEconomy,settleDay,DAY} from '../src/economy';
import {roomMark,relaxationCells,zoneAt} from '../src/inspection';
function ok(v:unknown,n:string){if(!v)throw Error(n);console.log('OK '+n);}
const g=newGame();const b=g.building;b.land=15;const m=newManagement(),e=newEconomy(0);
for(let f=0;f<2;f++)for(let x=0;x<15;x++)addStructure(b,x,f);
for(const [id,x,f] of [['entry',0,0],['power',2,0],['water',4,0],['clean',6,0],['security',7,0],['home1',8,0],['relax1_sudut_baca',9,0],['drink',10,0],['home1',0,1]] as const){const result=addRoom(b,id,x,f);if(!result.ok)throw Error(result.reason);}
const home=roomAt(b,8,0)!,upper=roomAt(b,0,1)!,power=roomAt(b,2,0)!,clean=roomAt(b,6,0)!,relax=roomAt(b,9,0)!,drink=roomAt(b,10,0)!;
const read=(mode:Parameters<typeof roomMark>[0],r:typeof home)=>roomMark(mode,r,simulate(b,m),e);
ok(read('power',power)?.tone==='provider','utility source distinguished');ok(read('power',home)?.tone==='good','fully allocated power');ok(read('access',upper)?.tone==='bad','disconnected floor');ok(read('access',home)?.tone==='good','connected floor');ok(read('productivity',home)?.label==='?','unreported productivity not falsely zero');ok(read('productivity',power)===undefined,'utility omitted from productivity');ok(read('attention',upper)?.tone==='bad','inactive warning');ok(read('none',upper)===undefined,'normal mode has no markers');
ok(read('relax',home)?.label==='+3.8%','actual relaxation bonus');ok(read('relax',relax)?.label==='R2','provider radius visible');ok(relaxationCells(b,relax,2).length>relaxationCells(b,relax,1).length,'larger radius with stars');ok(relaxationCells(b,relax,1).every(c=>c.strength>0),'only affected existing cells');ok(zoneAt(0,3)===1&&zoneAt(1.5,3)===.75&&zoneAt(2.5,3)===.5&&zoneAt(3.1,3)===0,'zone boundaries');
ok(read('clean',home)?.label==='+6','cleaning bonus is shown on its floor');
toggle(m,clean);ok(read('clean',home)?.tone==='neutral','basic service without a cleaning post');toggle(m,clean);toggle(m,power);ok(read('power',home)?.tone==='bad','unallocated utility distinguished');ok(read('attention',home)?.tone==='bad','utility failure flagged');toggle(m,power);
settleDay(g,m,e,DAY);ok(read('productivity',drink)?.label.endsWith('%'),'reported productivity label');ok(read('synergy',home)?.label.endsWith('%'),'actual synergy label');e.bankrupt=true;ok(read('power',home)?.tone==='neutral'&&read('attention',home)?.tone==='bad','bankruptcy not displayed as operational');
