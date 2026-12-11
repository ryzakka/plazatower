import {joinDistrictFixture} from './district-fixture';
import {emptyBlueprints} from '../src/blueprints';
import {CATALOG,roomType} from '../src/catalog';
import {createWorld,command,researchRequirement,researchQuote,isUnitResearch,starter,unlocked,projection} from '../src/world';
import {inactivePlots} from '../src/competition';
import {addStructure} from '../src/building';
function ok(v:unknown,label:string){if(!v)throw Error(label);console.log('OK '+label);}
const researchable=CATALOG.filter(t=>isUnitResearch(t.id));
const withPrereq=researchable.filter(t=>researchRequirement(t).room);
ok(withPrereq.length>0,'room prerequisite graph exists');
for(const t of withPrereq){const q=researchRequirement(t);const parent=roomType(q.room!)!;ok(parent.width<t.width&&!starter(parent.id),'acyclic smaller prerequisite '+t.id);}
const target=withPrereq[0],req=researchRequirement(target);const levels={technology:5,economy:5};
ok(researchQuote({research:levels},'room:'+target.id)===null,'room parent enforced despite technology levels');
ok(!!researchQuote({research:{...levels,['room:'+req.room]:1}},'room:'+target.id),'prerequisite unlocks quote');
const w=createWorld(1000);const join=(id:string,district:number,slot:number)=>joinDistrictFixture(w,id,{action:'join',district,slot,name:'Tower '+id,color:'#b57c78',emblem:'☀'},1000);
ok(join('alpha',0,0).ok,'join owner');for(let i=1;i<5;i++)ok(join('user'+i,i,0).ok,'fill balanced district '+i);ok(join('beta',0,1).ok,'join neighbor');const a=w.members[0];const b=w.members.find(x=>x.id==='beta')!;
a.research=levels;ok(!command(w,a.id,{action:'research',id:'room:'+target.id},1001).ok,'server rejects missing prerequisite');a.research['room:'+req.room]=1;
const targetQuote=researchQuote(a,'room:'+target.id)!;
if(targetQuote.blueprint){const {field,ordinary,legendary}=targetQuote.blueprint;a.blueprints=emptyBlueprints();if(field)a.blueprints.ordinary[field]=ordinary;a.blueprints.legendary=legendary;}
ok(command(w,a.id,{action:'research',id:'room:'+target.id,expectedCost:targetQuote.cost,expectedBlueprint:targetQuote.blueprint},1001).ok,'server permits prerequisite satisfied');a.research['room:'+target.id]=1;ok(unlocked(a,target.id),'previous research stays unlocked');
addStructure(b.game.building,0,0);b.status='dormant';b.frozenAt=1002;b.game.local=987654;
const inactive=inactivePlots(w,0);ok(inactive.length===1&&inactive[0].slot===1&&inactive[0].height===1,'dormant silhouette retains public height');ok(!('game' in inactive[0])&&!('economy' in inactive[0])&&!('id' in inactive[0]),'inactive silhouette contains no identity or private data');const v=projection(w,a.id,1002);ok(v.competition?.inactive.length===1&&v.competition?.towers.length===1,'inactive excluded from visitable active towers');ok(v.competition?.skyline[0].buildings.length===1,'inactive excluded from global skyline');ok(!projection(w,w.members[1].id,1002).competition?.inactive.length,'inactive silhouette confined to own district');
b.status='bankrupt';ok(inactivePlots(w,0)[0].status==='bankrupt','bankrupt silhouette');w.members.push({...b,id:'replacement',status:'active',identity:{...b.identity,name:'Replacement'}});ok(!inactivePlots(w,0).length,'new active owner supersedes old silhouette');
import {roomProfile,ROOM_OVERRIDES} from '../src/room-profile';
import {source} from '../src/management';
ok(Object.keys(ROOM_OVERRIDES).every(id=>roomType(id)?.kind==='business'),'all individual profile overrides reference business IDs');
ok(roomType('toko1_ruang_kelistrikan')?.kind==='utility'&&!source(roomType('toko1_ruang_kelistrikan')!),'electrical room supports generators without producing its own electricity');
ok(['toko1_toilet','toko2_ruang_tunggu','toko2_taman_dalam'].every(id=>roomType(id)?.kind==='relaxation'),'supporting spaces no longer earn retail sales');
ok(roomProfile(roomType('toko2_restoran_cepat_saji')!).capacity>roomProfile(roomType('toko2_restoran_sushi')!).capacity,'fast food and sushi have differentiated capacity');
