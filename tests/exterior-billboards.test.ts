import {addStructure,emptyBuilding} from '../src/building';
import {BILLBOARD_DEFAULT,BILLBOARD_MODELS,brandBanner,readExterior,type ExteriorSettings} from '../src/exterior-catalog';
import {exteriorLayout} from '../src/exterior-layout';
import {decodeManagement,newManagement} from '../src/management';
import {LICENSED_STORES} from '../src/specialty-stores';
import {command,createWorld,projection} from '../src/world';

function check(condition:unknown,message:string):asserts condition{
 if(!condition)throw Error(message);
 console.log('OK exterior billboard '+message);
}
check(LICENSED_STORES.length===18&&LICENSED_STORES.every(s=>!!brandBanner(s.id)),'all licensed brands map to a supplied banner');
check(BILLBOARD_MODELS.length===36&&new Set(BILLBOARD_MODELS.map(model=>model.id)).size===36,'all 36 styles have a unique selection');
check(BILLBOARD_MODELS.every(m=>m.x>=0&&m.y>=0&&m.x+256<=m.width&&m.y+512<=m.height),'all insert windows fit their frame');
const b=emptyBuilding();
const brands=['license_lenovo','license_gucci','license_asics'];
check(!exteriorLayout(b,128,true,[]),'an uncustomized building waits for a license');
const multi=exteriorLayout(b,128,true,brands)!;
check(multi.left<multi.right&&multi.right<0&&multi.art.id===BILLBOARD_DEFAULT&&multi.signs.length===3,'default layout displays each license individually near transit');
check(multi.signs.every((s,i)=>s.path===brandBanner(brands[i])&&(!i||s.x>multi.signs[i-1].x+multi.width)),'banners stay separate and visible');
const standing:ExteriorSettings={model:'33_pedestal_marquee',slot:'right'};
check(exteriorLayout(b,128,true,[],standing)!.left>b.land*128,'a saved blank board can stand to the right of the property');
const mounted:ExteriorSettings={model:'02_braket_samping',slot:'facadeLeft'};
const unbuilt=exteriorLayout(b,128,true,brands,mounted)!;
check(!unbuilt.facade&&unbuilt.bottom===12,'the editor can preview a mounted model before any construction');
addStructure(b,0,0);
const wall=exteriorLayout(b,128,true,brands,mounted)!;
check(wall.facade&&wall.right<0&&wall.bottom<0,'a mounted model attaches above the street at the facade');
check(!readExterior({model:mounted.model,slot:'right'})&&!readExterior({model:'../banner',slot:'right'}),'invalid model and placement are rejected');
check(decodeManagement({...newManagement(),exterior:standing}).exterior?.model===standing.model,'local save restores the selected model');
check(!decodeManagement({...newManagement(),exterior:{model:'unknown',slot:'right'}}).exterior,'legacy or invalid settings use the default');

const now=Date.now(),world=createWorld(now);
for(const [index,name] of ['Pemasang Reklame','Pengunjung Reklame'].entries())
 check(command(world,name,{action:'join',district:0,slot:index,name,color:'#b57c78',emblem:'☀'},now).ok,'create player '+name);
const owner=world.members[0],visitor=world.members[1];
owner.management.brandLicenses={license_lenovo:{startsAt:now,endsAt:now+60000}};
check(command(world,owner.id,{action:'editExterior',exterior:standing},now).ok,'owner saves exterior online');
const visit=projection(world,visitor.id,now).competition?.towers.find(t=>t.id===owner.id);
check(visit?.exterior?.model===standing.model&&visit.brandAds.join()==='license_lenovo','visitors see the saved style and licensed banner');
check(!command(world,owner.id,{action:'editExterior',exterior:{model:mounted.model,slot:'right'}},now).ok&&owner.management.exterior?.model===standing.model,'a rejected edit preserves the prior style');
check(command(world,owner.id,{action:'editExterior',exterior:null},now).ok&&!owner.management.exterior,'automatic style can be restored');
check(!projection(world,visitor.id,now+61000).competition?.towers.find(t=>t.id===owner.id)?.brandAds.length,'an expired license removes its real artwork');
