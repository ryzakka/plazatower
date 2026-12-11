import type {RoomStatus} from './management';
import {hasAccessIssue} from './unit-access';

export type IssueKind='repair'|'access'|'stock'|'queue'|'power'|'water'|'hours'|'technician'|'operator'
 |'clean'|'security'|'waste'|'shipment'|'unload'|'renewed'|'departed'|'contract'|'vacant'|'disabled'|'inactive';

type Conditions={
 state?:RoomStatus;disabled?:boolean;stock?:boolean;queue?:boolean;closed?:boolean;
 waste?:boolean;shipment?:boolean;unload?:boolean;renewed?:boolean;departed?:boolean;
 patrol?:readonly ('clean'|'security'|'waste')[];
};
export function unitBubbleIssues(condition:Conditions):IssueKind[]{
 const {state}=condition;
 if(!state)return [];
 const issues:IssueKind[]=[];
 if(condition.disabled)issues.push('disabled');
 if(state.repairing)issues.push('technician');
 else if(state.condition===0)issues.push('repair');
 if(hasAccessIssue(state))issues.push('access');
 if(state.shortages?.includes('power')||state.reason==='Butuh listrik untuk pompa')issues.push('power');
 if(state.shortages?.includes('water'))issues.push('water');
 if(state.reason==='Butuh operator')issues.push('operator');
 for(const issue of condition.patrol??[])if(!issues.includes(issue))issues.push(issue);
 if(!state.active&&!issues.length)issues.push('inactive');
 if(condition.waste&&!issues.includes('waste'))issues.push('waste');
 if(condition.stock)issues.push('stock');
 if(condition.queue)issues.push('queue');
 if(condition.closed)issues.push('hours');
 if(condition.unload)issues.push('unload');
 if(condition.shipment)issues.push('shipment');
 if(condition.departed)issues.push('departed');
 if(condition.renewed)issues.push('renewed');
 return issues;
}
