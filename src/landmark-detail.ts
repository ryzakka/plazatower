/** Additional pixel clusters for the existing 160x100 landmark scene. */
export function landmarkDetails(c:CanvasRenderingContext2D,id:string,state:'empty'|'funding'|'building'|'complete',region:number){
 const r=(x:number,y:number,w:number,h:number,color:string)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
 const palettes=[['#849b4b','#c0cc73','#e5a85a'],['#5b9766','#91c998','#b5dfdc'],['#8ca869','#d1d7a5','#f3c6d7'],['#a18c49','#d2b76c','#ebd28d'],['#6f879b','#a4b6b3','#c8add9'],['#7c8d54','#b3b881','#eaba69']];
 const [leaf,light,flower]=palettes[region]??palettes[0];
 // Ground and curb are always visible. Closed projects do not reveal a finished landmark.
 for(let x=10;x<150;x+=10){r(x,86,1,3,'#8b8c79');r(x+1,85,8,1,'#e2d6b9');}
 if(state!=='complete'){
  for(let x=20;x<140;x+=7){r(x,78+(x%3),3,1,'#92795f');}
  if(state==='funding'||state==='building'){for(let x=20;x<140;x+=16){r(x,65,2,3,'#e3c7a0');r(x+3,68,10,1,'#f2cd92');}}
  if(state==='building'){for(const x of [40,80,120]){r(x-5,45,12,2,'#e1bb80');r(x-5,59,12,2,'#e1bb80');for(let y=32;y<69;y+=6)r(x+3,y,4,1,'#b78f61');}r(64,64,13,6,'#b58b60');r(66,65,9,2,'#edc89a');}
  return;
 }
 const bush=(x:number,y:number)=>{r(x,y-5,15,5,'#426b49');r(x+2,y-8,11,6,leaf);r(x+5,y-10,6,3,light);r(x+2,y-6,4,2,light);for(const j of [3,10])r(x+j,y-5,2,2,flower);};
 if(id==='park'){
  for(const x of [10,28,120,135])bush(x,81);
  for(let x=52;x<=108;x+=8){r(x,79,5,1,'#d8e2c5');r(x+2,74+(x%3),4,1,'#d2f4ec');}
  r(70,55,20,2,'#f3e9d0');r(78,54,3,19,'#e8e0c4');r(72,48,15,2,'#e9fbef');
  for(const [x,y] of [[72,44],[68,47],[65,51],[62,55],[88,44],[92,47],[95,51],[98,55],[60,60],[99,60]])r(x,y,2,3,'#d1f4f2');
  for(const x of [33,112]){r(x,74,12,2,'#72523d');r(x,70,12,3,'#ba8755');r(x+1,70,10,1,'#e6b97b');r(x+1,76,2,4,'#66554a');r(x+9,76,2,4,'#66554a');}
 }else if(id==='monument'){
  r(68,56,24,2,'#f2e0b8');r(65,59,30,2,'#9e8367');r(74,30,2,23,'#f5e3bc');r(85,29,3,26,'#a3886c');r(71,25,18,2,'#f7d78e');r(78,16,4,8,'#ffe8a4');
  r(71,63,18,4,'#806849');r(73,64,14,1,'#efd094');r(58,73,44,2,'#e4d5b7');r(50,80,60,1,'#d0c3a6');
  for(const x of [17,34,111,128])bush(x,82);
 }else if(id==='library'){
  for(let x=24;x<135;x+=9){r(x,36,1,3,'#97674d');r(x,41,1,2,'#f4debb');}
  for(const x of [29,59,91,121]){r(x-2,43,12,3,'#a98b6e');r(x-2,44,12,1,'#fff0cb');r(x+1,47,1,27,'#ffebc6');r(x-2,75,12,2,'#ead3a8');}
  r(75,25,10,9,'#6c8492');r(76,26,8,1,'#bcd0ca');r(79,26,1,7,'#e8d3a6');r(75,30,10,1,'#e8d3a6');
  for(const x of [40,100]){r(x+1,50,3,6,'#adc2c3');r(x+1,59,3,6,'#c7c499');r(x-2,67,17,2,'#ead5ae');}
  r(68,47,24,2,'#f0d9ac');r(79,53,1,23,'#d0b28b');r(77,69,2,2,'#f4d77f');r(82,69,2,2,'#f4d77f');r(54,82,52,1,'#e5d8bc');
  bush(9,82);bush(137,82);
 }
}
