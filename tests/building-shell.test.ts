import {buildingShell,SHELL_PADDING} from '../src/building-shell';
const ok=(v:unknown,name:string)=>{if(!v)throw Error(name);console.log('OK shell '+name);};
const one=buildingShell([{x:0,f:0}]);ok(one.some(r=>r.y===-152),'single roof');ok(one.some(r=>r.x<0),'left wall');ok(one.some(r=>r.x+r.w>128),'right wall');ok(one.some(r=>r.y+r.h>0),'foundation');
const two=buildingShell([{x:0,f:0},{x:1,f:0}]);ok(two.some(r=>r.y===-152&&r.w>256),'continuous roof');ok(!two.some(r=>r.x===115&&r.h===128),'no internal left wall');ok(!two.some(r=>r.x===125&&r.h===128),'no internal right wall');
const stepped=buildingShell([{x:0,f:0},{x:1,f:0},{x:0,f:1}]);ok(stepped.some(r=>r.y===-280)&&stepped.some(r=>r.y===-152),'stepped roofs');ok(!stepped.some(r=>r.y===-152&&r.x<128),'no roof over built floor');
const buried=buildingShell([{x:0,f:0},{x:0,f:-1}]);ok(!buried.some(r=>r.y===-24),'no buried roof');ok(buried.some(r=>r.y+r.h>128),'basement footing');
ok(buildingShell([]).length===0,'no facade for empty land');ok(JSON.stringify(buildingShell([{x:0,f:0},{x:0,f:0}]))===JSON.stringify(one),'deduplicate');ok(one.every(r=>r.x>=-SHELL_PADDING.left&&r.x+r.w<=128+SHELL_PADDING.right&&r.y>=-128-SHELL_PADDING.top&&r.y+r.h<=SHELL_PADDING.bottom),'canvas padding');
