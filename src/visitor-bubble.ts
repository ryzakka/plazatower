import type {VisitorMovement} from './visitor-needs';
import {isBubbleEvent,type BubbleIcon} from './status-bubble-assets';

const destinations={cash:'atm',rest:'tempat-duduk',toilet:'toilet',shop:'belanja'} as const;

export function visitorBubbleIcon(move:VisitorMovement,second:number,close:boolean):BubbleIcon|undefined{
 if(move.event)return close||!isBubbleEvent(move.event)?move.event:undefined;
 if(move.cue&&second<move.cue.until&&(close||!isBubbleEvent(move.cue.icon)))return move.cue.icon;
 if(move.waitingRoom)return 'ruang-tunggu';
 if(move.phase==='wait')return 'mengantre';
 return destinations[move.goal];
}
export function notableVisitorIcon(move:VisitorMovement,second:number,close:boolean){
 return move.event||move.cue&&second<move.cue.until?visitorBubbleIcon(move,second,close):undefined;
}
export function queuedBubbleIcon(serving:boolean,seated:boolean,wait:number,patience:number):BubbleIcon{
 if(serving)return 'belanja';
 if(seated)return 'ruang-tunggu';
 return patience>0&&wait>=patience*.75?'tidak-sabar':'mengantre';
}
