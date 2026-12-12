import type Phaser from 'phaser';

type Graphics=Phaser.GameObjects.Graphics;

export function drawRepairSparks(g:Graphics,x:number,y:number,time:number,alpha:number){
 const progress=(time%1400)/260;
 if(progress>=1)return;
 for(let i=0;i<4;i++){
  const dx=(i%2?-1:1)*(2+(i+2)*3*progress);
  const dy=-3-(4+i*3)*progress+6*progress*progress;
  g.fillStyle(i%2?0xedac52:0xffe9a6,alpha*(1-progress)*.9)
   .fillRect(Math.round(x+dx),Math.round(y+dy),i===0?3:2,2);
 }
}

export function drawDust(g:Graphics,x:number,y:number,direction:number,progress:number,alpha:number){
 for(let i=0;i<4;i++){
  const dx=(direction|| (i%2?1:-1))*(i+2)*4*progress;
  const dy=(i%3+1)*3*progress;
  g.fillStyle(i%2?0xc1a482:0xe6ceb0,alpha*(1-progress)*.62)
   .fillRect(Math.round(x+dx),Math.round(y-dy),4-i%3,3);
 }
}

export function drawPatrolLight(g:Graphics,x:number,y:number,direction:number,tilt:number,night:number,zoom:number,alpha:number){
 const strength=alpha*Math.min(1,Math.max(0,(night-.5)*2));
 if(strength===0)return;
 const lampX=x+direction*10,lampY=y-19;
 g.fillStyle(0xffdd93,strength*.82).fillCircle(lampX,lampY,3.5);
 if(zoom<.52)return;
 const endX=lampX+direction*68,endY=lampY+tilt;
 g.fillStyle(0xffe0a0,strength*.13).fillTriangle(lampX,lampY,endX,endY-11,endX,endY+11);
 g.fillStyle(0xffebbc,strength*.11).fillTriangle(lampX,lampY,endX,endY-5,endX,endY+5);
}
