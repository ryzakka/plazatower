import {CameraGesture} from '../src/camera-gesture';
function check(ok:unknown,name:string){if(!ok)throw Error(name);console.log('OK '+name);}
const g=new CameraGesture();const p=(x:number,y=0)=>({x,y});
g.start(1,p(10));check(g.move(1,p(13))===undefined,'gesture jitter does not pan');check(g.end(1,p(13))?.kind==='tap','single tap');
g.start(1,p(10));const drag=g.move(1,p(30));check(drag?.kind==='pan'&&drag.dx===20,'drag crosses threshold without jump');check(g.end(1,p(30))===undefined,'drag never builds');
g.start(1,p(0));g.start(2,p(100));const zoom=g.move(2,p(120));check(zoom?.kind==='pinch'&&zoom.factor===1.2&&zoom.dx===10&&zoom.anchor.x===60,'pinch anchored at new center');check(g.end(2,p(120))===undefined,'first finger release does not tap');check(g.end(1,p(0))===undefined,'last finger release does not tap');
g.start(1,p(0));g.start(2,p(100));g.end(2,p(100));const pan=g.move(1,p(3));check(pan?.kind==='pan'&&pan.dx===3,'remaining finger pans smoothly');check(g.end(1,p(3))===undefined,'no accidental tap after pinch');
g.start(1,p(0));check(g.end(1,p(0),true)===undefined,'canceled pointer never builds');g.start(1,p(0));g.reset();check(!g.active&&g.end(1,p(0))===undefined,'blur clears gestures');
g.start(1,p(0));g.start(2,p(0));const close=g.move(2,p(1));check(close?.kind==='pinch'&&close.factor===1,'coincident touches avoid infinite zoom');g.reset();
g.start(1,p(0));check(g.end(1,p(30))===undefined,'fast move without intermediate event cannot tap');
