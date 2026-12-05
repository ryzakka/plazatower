// Screen-space gesture state. No DOM or Phaser dependencies, so it is testable.
export type ScreenPoint={x:number;y:number};
export type CameraGestureAction={kind:'pan';dx:number;dy:number}|{kind:'pinch';dx:number;dy:number;factor:number;anchor:ScreenPoint}|{kind:'tap';point:ScreenPoint};
const distance=(a:ScreenPoint,b:ScreenPoint)=>Math.hypot(a.x-b.x,a.y-b.y);
const center=(a:ScreenPoint,b:ScreenPoint)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
export class CameraGesture {
 private points=new Map<number,ScreenPoint>();
 private origin:ScreenPoint|undefined;
 private moved=false;
 private multi=false;
 get active(){return this.points.size>0;}
 start(id:number,p:ScreenPoint){if(this.points.has(id))return;if(!this.active){this.origin=p;this.moved=false;this.multi=false;}this.points.set(id,p);if(this.points.size>1)this.multi=true;}
 move(id:number,p:ScreenPoint):CameraGestureAction|undefined{const old=this.points.get(id);if(!old)return;const previous=[...this.points.values()];this.points.set(id,p);const next=[...this.points.values()];if(next.length>=2){const a=center(previous[0],previous[1]),b=center(next[0],next[1]);const d=distance(previous[0],previous[1]),n=distance(next[0],next[1]);return {kind:'pinch',dx:b.x-a.x,dy:b.y-a.y,factor:d>=8&&n>=8?Math.max(.5,Math.min(2,n/d)):1,anchor:b};}if(!this.moved&&!this.multi&&this.origin){if(distance(this.origin,p)<=8)return;this.moved=true;return {kind:'pan',dx:p.x-this.origin.x,dy:p.y-this.origin.y};}return {kind:'pan',dx:p.x-old.x,dy:p.y-old.y};}
 end(id:number,p:ScreenPoint,cancel=false):CameraGestureAction|undefined{if(!this.points.has(id))return;const tap=!cancel&&!this.moved&&!this.multi&&this.points.size===1&&this.origin&&distance(this.origin,p)<=8;this.points.delete(id);if(!this.active){this.origin=undefined;this.moved=false;this.multi=false;}return tap?{kind:'tap',point:p}:undefined;}
 reset(){this.points.clear();this.origin=undefined;this.moved=false;this.multi=false;}
}
