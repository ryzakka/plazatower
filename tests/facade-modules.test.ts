import {addStructure,MAX_FLOOR,MAX_LAND} from '../src/building';
import {newGame} from '../src/construction';
import {FACADE_MODULES,facadeModule} from '../src/facade-catalog';
import {DEFAULT_FACADE_FINISH,type FacadeFinish} from '../src/facade-finish';
import {encodeFacadeEdit,facadeAvailable,facadeCommand,facadeOnBuilding,facadePlacementKey,planBaseWalls,planFacadeReplacement,readFacade,type FacadeState} from '../src/facade-modules';
import {decodeManagement,newManagement,prune} from '../src/management';
import {command,createWorld,projection} from '../src/world';

function check(condition:unknown,message:string){if(!condition)throw Error(message);console.log('OK '+message);}
const wall=facadeModule('dinding-bata-terakota')!,glass=facadeModule('kaca-vertikal-1x2')!,canopy=facadeModule('kanopi-kain-2x1')!;
const game=newGame(),management=newManagement();
for(const c of [{x:1,f:0},{x:1,f:1},{x:2,f:0},{x:2,f:1},{x:3,f:0},{x:4,f:0}])addStructure(game.building,c.x,c.f);
const run=(action:string,id:string,extra:Record<string,unknown>={})=>facadeCommand(game,management,{action,id,...extra});
const buy=(id:string,expectedCost=facadeModule(id)?.price)=>run('buyFacade',id,{expectedCost});
check(FACADE_MODULES.length===42&&new Set(FACADE_MODULES.map(module=>module.id)).size===42,'facade registers all 42 unique modules');
check(!buy(wall.id,0).ok&&!management.facade,'stale or altered facade price leaves inventory untouched');
let local=game.local;
check(buy(wall.id).ok&&game.local===local-wall.price,'facade material purchase charges Local');
local=game.local;
check(!buy(wall.id).ok&&game.local===local,'an unlocked wall material cannot be charged twice');
check(run('placeFacade',wall.id,{x:1,f:0}).ok&&run('placeFacade',wall.id,{x:4,f:0}).ok,'unlocked walls can be applied repeatedly');
check(!run('placeFacade',wall.id,{x:1,f:-1}).ok&&!run('placeFacade',wall.id,{x:-1,f:0}).ok,'facade rejects basement and transit wing coordinates');
check(!run('placeFacade',glass.id,{x:2,f:0}).ok,'an unowned ornament cannot be placed');
check(buy(glass.id).ok&&buy(canopy.id).ok,'ornaments can be acquired individually');
check(!run('placeFacade',glass.id,{x:4,f:0}).ok,'tall glass requires both built floors');
check(!run('placeFacade',glass.id,{x:1,f:0}).ok,'glass and opaque walls cannot occupy the same surface');
check(run('placeFacade',glass.id,{x:2,f:0}).ok&&facadeAvailable(management.facade,glass)===0,'placing one piece reserves it from stock');
check(run('placeFacade',canopy.id,{x:1,f:0}).ok,'canopy can be layered over wall and glass');
const held=()=>management.facade!.placements.find(p=>p.id===glass.id);
check(!run('moveFacade',glass.id,{fromX:0,fromF:0,x:3,f:0}).ok&&held()?.x===2,'invalid source preserves the installed module');
check(!run('moveFacade',glass.id,{fromX:2,fromF:0,x:3,f:0}).ok&&held()?.x===2,'invalid destination preserves the installed module');
check(run('removeFacade',wall.id,{fromX:1,fromF:0}).ok,'wall material can be detached');
check(run('moveFacade',glass.id,{fromX:2,fromF:0,x:1,f:0}).ok&&held()?.x===1&&facadeAvailable(management.facade,glass)===0,
 'move keeps the same piece and requires no stock or charge');
check(run('removeFacade',glass.id,{fromX:1,fromF:0}).ok&&facadeAvailable(management.facade,glass)===1,'removal makes the piece available again');
check(run('placeFacade',glass.id,{x:2,f:0}).ok,'released module can be installed again');
const save=decodeManagement(JSON.parse(JSON.stringify(management)));
check(JSON.stringify(save.facade)===JSON.stringify(management.facade),'local save roundtrips facade stock and placements');
check(!save.facade?.finish,'older facade saves use the default Arunika finish');
const finish:FacadeFinish={wall:'sage',frame:'bottle',roof:'charcoal'};
const selectFinish={action:'setFacadeFinish',finish};
const moduleState=JSON.stringify(management.facade);
const beforeFinish=game.local;
check(facadeCommand(game,management,selectFinish).ok&&game.local===beforeFinish&&management.facade?.finish?.roof==='charcoal',
 'the three facade colors can be set together without spending Local');
check(JSON.stringify({...management.facade,finish:undefined})===moduleState,'choosing colors preserves collection and placements');
const restored=decodeManagement(JSON.parse(JSON.stringify(management))).facade;
check(JSON.stringify(restored?.finish)===JSON.stringify(finish),'local saves restore all three chosen colors');
const invalidFinish={...finish,roof:'toString'};
check(!facadeCommand(game,management,{...selectFinish,finish:invalidFinish}).ok&&management.facade?.finish?.roof==='charcoal'
 &&!readFacade({...restored,finish:invalidFinish})?.finish,'unknown finish IDs are rejected and bad saves fall back to the default');
check(facadeCommand(game,management,{...selectFinish,finish:DEFAULT_FACADE_FINISH}).ok
 &&JSON.stringify(management.facade)===moduleState,'choosing the default restores the original appearance without changing installed modules');
const ornaments:FacadeFinish={...finish,roofModel:'lengkung',wallMaterial:'stone',detail:'balcony'};
check(facadeCommand(game,management,{...selectFinish,finish:ornaments}).ok
 &&JSON.stringify(decodeManagement(JSON.parse(JSON.stringify(management))).facade?.finish)===JSON.stringify(ornaments),
 'roof shape, masonry and ornaments persist with existing facade colors');
for(const field of ['roofModel','wallMaterial','detail'] as const)
 check(!facadeCommand(game,management,{...selectFinish,finish:{...ornaments,[field]:'toString'}}).ok
  &&JSON.stringify(management.facade?.finish)===JSON.stringify(ornaments),'unknown '+field+' leaves facade customization intact');
check(facadeCommand(game,management,{...selectFinish,finish:DEFAULT_FACADE_FINISH}).ok
 &&JSON.stringify(management.facade)===moduleState,'reset clears the new facade options');
const malformed=structuredClone(management.facade!) as FacadeState;
malformed.placements.push({id:glass.id,x:0,f:0},{id:wall.id,x:999,f:0});
check(readFacade(malformed)?.placements.length===management.facade!.placements.length,'save ignores invalid and surplus placements');
game.building.cells=game.building.cells.filter(cell=>cell.x!==2||cell.f!==1);
prune(management,game.building);
check(facadeAvailable(management.facade,glass)===1&&facadeOnBuilding(game.building,management.facade).every(p=>p.id!==glass.id),'demolishing a support returns the whole module to stock');

const atrium=facadeModule('kaca-atrium-emas-2x2')!,panoramic=facadeModule('kaca-pabrik-panoramik-3x1')!;
const largeGame=newGame(),largeManagement=newManagement();
const large=(operation:Record<string,unknown>)=>facadeCommand(largeGame,largeManagement,operation);
for(const module of [atrium,panoramic])
 check(large({action:'buyFacade',id:module.id,expectedCost:module.price}).ok,'wide facade module can be bought');
for(const c of [{x:0,f:0},{x:1,f:0},{x:0,f:1},{x:2,f:0}])addStructure(largeGame.building,c.x,c.f);
check(!large({action:'placeFacade',id:atrium.id,x:0,f:0}).ok,'atrium validates the entire two-by-two footprint');
addStructure(largeGame.building,1,1);
check(large({action:'placeFacade',id:atrium.id,x:0,f:0}).ok,'atrium attaches across four built cells');
check(!large({action:'placeFacade',id:panoramic.id,x:0,f:0}).ok,'panoramic glass cannot overlap the atrium surface');
check(large({action:'removeFacade',id:atrium.id,fromX:0,fromF:0}).ok,'atrium can be detached as a single piece');
check(!large({action:'placeFacade',id:panoramic.id,x:1,f:0}).ok,'panoramic glass requires all three adjacent cells');
check(large({action:'placeFacade',id:panoramic.id,x:0,f:0}).ok,'panoramic glass attaches across three built cells');
const persisted=decodeManagement(JSON.parse(JSON.stringify(largeManagement))).facade;
check(persisted?.placements[0]?.id===panoramic.id&&facadeAvailable(persisted,atrium)===1,'new footprints and detached stock survive local reload');

const stone=facadeModule('dinding-batu-kapur')!;
check(large({action:'buyFacade',id:stone.id,expectedCost:stone.price}).ok,'bulk wall material fixture');
const oldWall={id:wall.id,x:0,f:1};
check(large({action:'buyFacade',id:wall.id,expectedCost:wall.price}).ok&&large({action:'placeFacade',...oldWall}).ok,'old wall fixture');
const above=largeGame.building.cells,largeFacade=()=>largeManagement.facade!;
const fill=planBaseWalls(largeFacade(),stone,above,false);
check(fill.edit.place.length===1&&fill.skipped===1&&fill.protectedGlass===1,'bulk fill leaves old material and counts a spanning window once');
const replacement=planBaseWalls(largeFacade(),stone,above,true);
check(replacement.edit.place.length===2&&replacement.edit.remove.length===1,'optional replacement changes only base walls');
const before=largeGame.local;
check(large(encodeFacadeEdit(replacement.edit)).ok&&largeGame.local===before,'bulk edit applies in one action without charging for cells');
check(!large(encodeFacadeEdit(replacement.edit)).ok,'a stale bulk edit cannot remove newer placements');
check(large(encodeFacadeEdit({remove:replacement.edit.place,place:replacement.edit.remove})).ok
 &&largeFacade().placements.some(p=>facadePlacementKey(p)===facadePlacementKey(oldWall)),'undo restores the previous wall and empty cells');
const panel={id:panoramic.id,x:0,f:0};
const beforeInvalid=JSON.stringify(largeFacade());
check(!large(encodeFacadeEdit({remove:[oldWall,panel],place:[{...oldWall,x:1},{...panel,f:1}]})).ok
 &&JSON.stringify(largeFacade())===beforeInvalid,'an unsupported group destination changes nothing');
check(large(encodeFacadeEdit({remove:[oldWall,panel],place:[{...oldWall,x:1},panel]})).ok
 &&facadeAvailable(largeFacade(),panoramic)===0,'group reuses its own pieces without increasing inventory');
check(!large(encodeFacadeEdit({remove:[],place:[{...oldWall,x:0},{...oldWall,x:0}]})).ok
 &&!large({action:'editFacade',remove:[],place:[[wall.id,[MAX_LAND*(MAX_FLOOR+1)]]]}).ok,'batch rejects duplicate and malformed target tiles');
const maxGame=newGame(),maxManagement={facade:{owned:{[wall.id]:1,[stone.id]:1},placements:[]} as FacadeState};
maxGame.building.land=MAX_LAND;
for(let f=0;f<=MAX_FLOOR;f++)for(let x=0;x<MAX_LAND;x++)maxGame.building.cells.push({x,f});
const maxFill=encodeFacadeEdit(planBaseWalls(maxManagement.facade,wall,maxGame.building.cells,false).edit);
check(facadeCommand(maxGame,maxManagement,maxFill).ok&&maxManagement.facade.placements.length===MAX_LAND*(MAX_FLOOR+1),'bulk fill supports a fully built maximum-size tower');
const maxReplace=encodeFacadeEdit(planBaseWalls(maxManagement.facade,stone,maxGame.building.cells,true).edit);
check(JSON.stringify(maxReplace).length<12000&&facadeCommand(maxGame,maxManagement,maxReplace).ok,'maximum wall replacement uses a bounded request and applies all cells');

const replaceGame=newGame(),wideGlass=facadeModule('kaca-lebar-2x1')!;
for(let f=0;f<=1;f++)for(let x=0;x<4;x++)addStructure(replaceGame.building,x,f);
const oldPanel={id:atrium.id,x:0,f:0},oldBrick={id:wall.id,x:2,f:0},oldCanopy={id:canopy.id,x:1,f:0};
const replaceManagement={facade:{owned:{[atrium.id]:1,[wall.id]:1,[canopy.id]:1,[stone.id]:1,[wideGlass.id]:1},
 placements:[oldPanel,oldBrick,oldCanopy]} as FacadeState};
const replacementKeys=()=>replaceManagement.facade.placements.map(facadePlacementKey).sort().join(',');
const initialKeys=replacementKeys();
const applyReplacement=(edit:ReturnType<typeof planFacadeReplacement>['edit'])=>facadeCommand(replaceGame,replaceManagement,encodeFacadeEdit(edit));
const plan=planFacadeReplacement(replaceManagement.facade,{id:wideGlass.id,x:1,f:0});
check(plan.edit.remove.length===2&&plan.extending.length===1&&plan.extending[0].id===atrium.id&&!plan.unchanged,
 'wide glass previews both blockers, including the entire partially covered atrium');
check(applyReplacement(plan.edit).ok&&facadeAvailable(replaceManagement.facade,atrium)===1&&facadeAvailable(replaceManagement.facade,wideGlass)===0
 &&replaceManagement.facade.placements.some(p=>p.id===canopy.id),'replacement returns removed glass to stock and keeps the overlapping canopy');
check(applyReplacement({remove:plan.edit.place,place:plan.edit.remove}).ok&&replacementKeys()===initialKeys,'undo restores both blockers with their original footprints');
const invalid=planFacadeReplacement(replaceManagement.facade,{id:wideGlass.id,x:0,f:1});
const unowned=planFacadeReplacement(replaceManagement.facade,{id:panoramic.id,x:0,f:0});
check(!applyReplacement(unowned.edit).ok&&replacementKeys()===initialKeys,'a replacement without available stock leaves all blockers intact');
replaceGame.building.cells=replaceGame.building.cells.filter(c=>c.x!==1||c.f!==1);
check(!applyReplacement(invalid.edit).ok&&replacementKeys()===initialKeys,'an unsupported replacement footprint leaves all blockers intact');
addStructure(replaceGame.building,1,1);
check(planFacadeReplacement(replaceManagement.facade,oldPanel).unchanged,'clicking an identical module at the same origin is a no-op');
const row=replaceGame.building.cells.filter(c=>c.f===1);
const guarded=planBaseWalls(replaceManagement.facade,stone,row,false);
const optedIn=planBaseWalls(replaceManagement.facade,stone,row,false,true);
check(guarded.protectedGlass===1&&guarded.edit.remove.length===0&&guarded.edit.place.length===2,'bulk wall placement protects glass by default');
check(optedIn.edit.remove.length===1&&optedIn.edit.place.length===4&&optedIn.extending.length===1,'bulk opt-in removes a spanning panel once and only fills selected cells');
check(applyReplacement(optedIn.edit).ok&&replaceManagement.facade.placements.some(p=>p.id===wall.id)&&facadeAvailable(replaceManagement.facade,atrium)===1,
 'the glass opt-in leaves the separate wall replacement setting independent');
check(applyReplacement({remove:optedIn.edit.place,place:optedIn.edit.remove}).ok&&replacementKeys()===initialKeys,'undo for one floor also restores the panel across both floors');

const now=Date.UTC(2026,11,10),world=createWorld(now);
for(const [i,id] of ['facade-owner','facade-visitor'].entries()){
 check(command(world,id,{action:'join',district:0,slot:i,name:id,color:'#b57c78',emblem:'☀'},now).ok,'facade network fixture joins');
}
const [owner,guest]=world.members;
addStructure(owner.game.building,0,0);
const publicOwner=()=>projection(world,guest.id,now).competition?.towers.find(tower=>tower.id===owner.id);
check(command(world,owner.id,selectFinish,now).ok&&JSON.stringify(publicOwner()?.facadeFinish)===JSON.stringify(finish)&&!publicOwner()?.facade,
 'online players can see a customized finish on a building with no modules installed');
check(command(world,owner.id,{...selectFinish,finish:ornaments},now).ok
 &&JSON.stringify(publicOwner()?.facadeFinish)===JSON.stringify(ornaments),'district projection includes the roof model, masonry and ornaments');
check(command(world,owner.id,{action:'buyFacade',id:wall.id,expectedCost:wall.price},now).ok,'online owner buys with Local');
check(command(world,owner.id,{action:'placeFacade',id:wall.id,x:0,f:0},now).ok,'online owner places material');
const outside=projection(world,guest.id,now).competition?.towers.find(tower=>tower.id===owner.id);
check(outside?.facade?.[0]?.id===wall.id&&!('owned' in (outside.facade[0]??{})),'visitor sees only installed facade placements');
addStructure(owner.game.building,1,0);
const second={id:wall.id,x:1,f:0};
check(command(world,owner.id,encodeFacadeEdit({remove:[],place:[second]}),now).ok
 &&publicOwner()?.facade?.length===2&&publicOwner()?.facadeFinish?.wall===finish.wall,
 'owner batch edit preserves the finish and visitors see both layers');
check(command(world,guest.id,{...selectFinish,finish:{...finish,wall:'sand'},owner:owner.id},now).ok
 &&guest.management.facade?.finish?.wall==='sand'&&publicOwner()?.facadeFinish?.wall==='sage','online color choices affect only the signed-in player’s building');
check(!command(world,guest.id,{...encodeFacadeEdit({remove:[second],place:[]}),owner:owner.id},now).ok,'guests cannot edit another building through the batch action');
check(command(world,owner.id,encodeFacadeEdit({remove:[second],place:[]}),now).ok,'owner can undo the published edit');
check(!command(world,guest.id,{action:'removeFacade',id:wall.id,owner:owner.id,fromX:0,fromF:0},now).ok,'a visitor cannot detach another owner’s module');
const global=owner.economy.global;
owner.game.local=0;
check(!command(world,owner.id,{action:'buyFacade',id:canopy.id,expectedCost:canopy.price},now).ok&&owner.economy.global===global,'insufficient Local does not spend Global');
check(command(world,owner.id,{action:'demolish',kind:'structure',x:0,f:0},now).ok&&owner.management.facade?.placements.length===0,
 'online demolition clears unsupported facade placements');
