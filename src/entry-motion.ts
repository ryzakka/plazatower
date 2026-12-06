import {sampleJourney,type Journey} from './tower-motion';
/** Cosmetic approach to an already valid entry route. Never adds a transport edge. */
export function sampleEntryJourney(j:Journey,elapsed:number,streetEnd?:number){
 const origin=j.route[0];
 const distance=streetEnd!==undefined&&origin?streetEnd-origin.x:0;
 const approach=distance?750+Math.abs(distance)*365:0,cycle=j.cycle+approach*2;
 const e=((elapsed%cycle)+cycle)%cycle;
 if(approach&&origin&&(e<approach||e>=approach+j.cycle)){
  const returning=e>=approach+j.cycle;
  const fromDoor=returning?e-approach-j.cycle:approach-e;
  const crossing=Math.min(1,fromDoor/750),walk=Math.max(0,(fromDoor-750)/(approach-750));
  const door=crossing<1;
  return {...sampleJourney(j,0),x:origin.x+distance*walk,f:origin.f,kind:'walk' as const,leg:undefined,
   standing:false,arrived:false,atOrigin:false,back:returning,streetOffset:25*crossing,
   direction:door?0:Math.sign(distance)*(returning?1:-1),outside:crossing>.45,door,
   alpha:Math.min(1,(approach-fromDoor)/280)};
 }
 return {...sampleJourney(j,e-approach),streetOffset:0,direction:0,outside:false,door:false,alpha:1};
}
