import {addStructure} from '../src/building';
import {permitCompensation} from '../src/building-permits';
import {DEFAULT_FACADE_FINISH,facadeFinishOptions,setFacadeFinish,type FacadeFinish} from '../src/facade-finish';
import {decodeManagement,newManagement} from '../src/management';
import {advanceWorld,command,createWorld,DISTRICTS,projection} from '../src/world';
import {joinDistrictFixture} from './district-fixture';

function check(condition:unknown,message:string){
 if(!condition)throw Error(message);
 console.log('OK facade: '+message);
}

const finish:FacadeFinish={wall:'sage',frame:'bottle',roof:'charcoal',roofModel:'lengkung',wallMaterial:'stone',detail:'balcony'};
const legacyModules={
 owned:{'dinding-bata-terakota':1},
 placements:[{id:'dinding-bata-terakota',x:0,f:0}],
};
const oldSave={...newManagement(),facade:{...legacyModules,finish}};
const local=decodeManagement(JSON.parse(JSON.stringify(oldSave)));
check(JSON.stringify(local.facade)===JSON.stringify({finish}),'loading an old save keeps the chosen package and discards bought modules');
check(!decodeManagement({...oldSave,facade:legacyModules}).facade,'loading a module-only save restores the default package');
for(const field of ['roofModel','roofMaterial','roofEaves','wallMaterial','detail'] as const)
 check(!setFacadeFinish(local,{...finish,[field]:'toString'}).ok&&JSON.stringify(local.facade)===JSON.stringify({finish}),
  'invalid '+field+' leaves the saved package intact');
check(setFacadeFinish(local,DEFAULT_FACADE_FINISH).ok&&local.facade===undefined,'the default package can be restored');

const now=Date.UTC(2026,11,12),world=createWorld(now);
for(const [slot,id] of ['owner','guest'].entries())
 check(command(world,id,{action:'join',district:0,slot,name:'Gedung '+id,color:'#b57c78',emblem:'☀'},now).ok,'online fixture joins');
const owner=world.members[0];
addStructure(owner.game.building,0,0);
owner.game.local=37;
Object.assign(owner.management,{facade:{...legacyModules,finish}});
const archive={identity:owner.identity,district:0,slot:2,at:now,rooms:0,floors:1,heights:[1],
 compensation:permitCompensation(owner.game,owner.management),workerRefund:0};
const relocation={archive,local:50,global:8,stock:{},assets:{research:{},researchJob:null,contribution:0},facade:{...legacyModules,finish}};
world.permitRelocations={returning:relocation};
advanceWorld(world,now);
check(owner.game.local===37&&JSON.stringify(owner.management.facade)===JSON.stringify({finish}),
 'online maintenance removes old inventory and placements without crediting Local');
check(relocation.local===50&&relocation.global===8&&JSON.stringify(relocation.facade)===JSON.stringify({finish}),
 'relocation archives also discard retired modules without modifying balances');
const publicOwner=()=>projection(world,'guest',now).competition?.towers.find(tower=>tower.id===owner.id);
check(JSON.stringify(publicOwner()?.facadeFinish)===JSON.stringify(finish)&&!Object.hasOwn(publicOwner()!,'facade'),
 'visitors receive only the package appearance');
for(const action of ['buyFacade','placeFacade','moveFacade','removeFacade','editFacade']){
 const result=command(world,owner.id,{action,id:'dinding-bata-terakota',x:0,f:0,expectedCost:5},now);
 check(!result.ok&&owner.game.local===37,'retired action '+action+' cannot charge or change Local');
}
check(command(world,owner.id,{action:'setFacadeFinish',finish:{...finish,roofModel:'teras'}},now).ok
 &&publicOwner()?.facadeFinish?.roofModel==='teras'&&owner.game.local===37,'players can still save and publish package choices for free');

const districtRoofs=['joglo','pelana','limasan','menara','pesisir','gergaji'] as const;
for(const [district,{name}] of DISTRICTS.entries()){
 const id='roof-owner-'+district;
 check(joinDistrictFixture(world,id,{action:'join',district,slot:4,name:'Atap '+name,color:'#b57c78',emblem:'☀'},now).ok,'roof fixture in '+name);
 for(const roofModel of districtRoofs){
  const choice={...DEFAULT_FACADE_FINISH,roofModel,roofMaterial:'metal',roofEaves:'wide',roof:'navy'} as const;
  check(command(world,id,{action:'setFacadeFinish',finish:choice},now).ok,`${name} can use ${roofModel}`);
  const view=projection(world,'guest',now,undefined,district);
  const tower=(view.visitDistrict??view.competition)?.towers.find(t=>t.id===id);
  const actual=facadeFinishOptions(tower?.facadeFinish);
  check(tower&&actual.roofModel===roofModel&&actual.roofMaterial==='metal'&&actual.roofEaves==='wide'&&actual.roof==='navy',
   `${roofModel} appearance is published in ${name}`);
 }
}
