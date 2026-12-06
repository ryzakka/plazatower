import {sampleJourney,type Journey} from './tower-motion';
/** Cosmetic approach to an already valid entry route. Never adds a transport edge. */
export function sampleEntryJourney(j:Journey,elapsed:number,street:boolean,side:1|-1){
 const approach=street?1350:0,cycle=j.cycle+approach*2;
 const e=((elapsed%cycle)+cycle)%cycle,origin=j.route[0];
 if(approach&&origin&&(e<approach||e>=approach+j.cycle)){
  const returning=e>=approach+j.cycle,p=returning?(e-approach-j.cycle)/approach:1-e/approach;
  const door=p<.42;
  const base=sampleJourney(j,0);return {...base,x:origin.x+side*.85*Math.max(0,(p-.42)/.58),f:origin.f,kind:'walk' as const,leg:undefined,standing:false,arrived:false,atOrigin:false,back:returning,streetOffset:25*Math.min(1,p/.42),direction:door?0:side*(returning?1:-1),outside:p>.16,door};
 }
 const result=sampleJourney(j,e-approach);return {...result,streetOffset:0,direction:0,outside:false,door:false};
}
