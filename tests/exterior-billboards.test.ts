import {addStructure,emptyBuilding} from '../src/building';
import {effectDuration,streetPromotion} from '../src/building-effect-shop';
import {BILLBOARD_DEFAULT,BILLBOARD_MODELS,brandBanner,readExterior,type ExteriorSettings} from '../src/exterior-catalog';
import {billboardFrame,exteriorLayout,STREET_SIGN_POSTERS} from '../src/exterior-layout';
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
check(multi.main.x<0&&multi.art.id===BILLBOARD_DEFAULT&&multi.main.slides.length===3,'the main display near transit rotates every signed brand');
check(new Set(multi.signs.map(s=>s.role)).size===4,'street companions cover left, right and front');
check(billboardFrame(3,5000,false).index===1&&billboardFrame(3,15000,false).index===0&&billboardFrame(3,8000,true).index===0,'five-second cycle wraps and reduced motion presents a static banner');
check(multi.main.slides.every((slide,i)=>slide.path===brandBanner(brands[i])),'all eligible banners enter the main rotation');
const promoSlides=(layout:ReturnType<typeof exteriorLayout>)=>layout?.signs.find(sign=>sign.role==='promotion')?.slides;
check(multi.signs.find(s=>s.role==='access')?.slides[0]?.path===STREET_SIGN_POSTERS.access&&
 multi.signs.find(s=>s.role==='directory')?.slides[0]?.path===STREET_SIGN_POSTERS.directory,'access and directory use fixed vertical artwork');
check(promoSlides(multi)?.map(s=>s.path).join(',')===[...brands.slice(1),brands[0]].map(brandBanner).join(','),
 'Info Promo rotates licensed brands out of phase with the main board when there is no campaign');
check(promoSlides(exteriorLayout(b,128,true,[brands[0]]))?.[0]?.path===brandBanner(brands[0]),'a lone license fills Info Promo');
for(const campaign of ['sale','concert','expo','discount'] as const){
 const effects={items:{},campaigns:{[campaign]:{fromDay:3}}};
 const active=streetPromotion(effects,3);
 const visitor=exteriorLayout(b,128,false,brands,undefined,active);
 const slides=promoSlides(visitor);
 check(slides?.map(s=>s.path).join(',')===[STREET_SIGN_POSTERS[campaign],...brands.map(brandBanner)].join(','),
  `${campaign} plays before all licensed artwork on Info Promo`);
 const promoOnly=promoSlides(exteriorLayout(b,128,true,[],undefined,active));
 check(promoOnly?.length===1&&promoOnly[0].path===STREET_SIGN_POSTERS[campaign],
  `${campaign} stays on-screen without a brand license`);
 const ended=streetPromotion(effects,3+effectDuration(campaign));
 check(promoSlides(exteriorLayout(b,128,true,brands,undefined,ended))?.[0]?.path===brandBanner(brands[1]),
  `${campaign} stops displaying when it expires`);
}
const withOutlet=emptyBuilding();
withOutlet.rooms.push({type:brands[0],x:0,f:0});
const idle=exteriorLayout(withOutlet,128,true,[])?.signs.find(s=>s.role==='promotion');
check(idle?.label==='Info Promo'&&idle.slides.length===0,'Info Promo shows its label while idle');
const future=promoSlides(exteriorLayout(b,128,true,brands,undefined,'Promo Baru'));
check(future?.length===4&&future[0].path===undefined,'an unrecognized campaign still has a text slide');
const standing:ExteriorSettings={model:'33_pedestal_marquee',slot:'right'};
check(exteriorLayout(b,128,true,[],standing)!.left>b.land*128,'a saved blank board can stand to the right of the property');
const mounted:ExteriorSettings={model:'02_braket_samping',slot:'facadeLeft'};
const unbuilt=exteriorLayout(b,128,true,brands,mounted)!;
check(!unbuilt.facade&&unbuilt.main.y+unbuilt.main.height===12,'the editor can preview a mounted model before any construction');
addStructure(b,0,0);
const wall=exteriorLayout(b,128,true,brands,mounted)!;
check(wall.facade&&wall.main.x+wall.main.width<0&&wall.main.y+wall.main.height<0,'a mounted model attaches above the street at the facade');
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
