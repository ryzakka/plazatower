import {globeComposition} from '../src/immersion-globe';
for(const portrait of [true,false]){const {w,h,positions}=globeComposition(portrait);if(positions.length!==5||positions.some(([x,y])=>x<=0||x>=w||y<=0||y>=h)||new Set(positions.map(p=>p.join(':'))).size!==5)throw Error('Globe composition');console.log('OK globe composition '+(portrait?'portrait':'wide'));}
