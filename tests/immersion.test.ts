import {IMMERSION_REGIONS,regionKey,immersionPath,repeatPositions} from '../src/immersion';
import {WORLD_REGIONS} from '../src/world-art';
const check=(v:unknown,n:string)=>{if(!v)throw Error(n);console.log('OK immersion '+n);};
check(IMMERSION_REGIONS.join(',')==='arunika,embun,nirmala,savana,cakrawala,pendar','Pendar is appended after the existing district IDs');
check(immersionPath('logo',4)==='immersion/logo-cakrawala.webp','correct district logo');
check(WORLD_REGIONS.length===IMMERSION_REGIONS.length&&WORLD_REGIONS.every(region=>region.grass),
 'every district scene has a terrain palette');
check(regionKey(-1)==='arunika','fallback invalid district');
check(JSON.stringify(repeatPositions(-20,530,256))==='[-256,0,256,512]','covers visible horizontal extent');
check(repeatPositions(0,100,0).length===0,'invalid width');
const shifted=repeatPositions(-100,900,256,37);check(shifted[0]<=-100&&shifted.at(-1)!+256>=900,'parallax tile coverage');
