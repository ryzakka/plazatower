import type {RankRow,Metric} from './competition';
const keys:Metric[]=['height','population','economy','development'];
/** Decomposes the member-generated portion of the existing district overall score.
 * Collective prestige is deliberately excluded; no new ranking or economic effect. */
export function memberShares(players:readonly RankRow[],districts:readonly RankRow[],district:number){
 const maxima=keys.map(k=>Math.max(1,...districts.map(r=>r.values[k])));
 const members=players.filter(p=>p.district===district).map(player=>({player,weight:keys.reduce((n,k,i)=>n+Math.max(0,player.values[k])/maxima[i],0)}));
 const total=members.reduce((n,m)=>n+m.weight,0);
 return members.map(m=>({...m,percent:total>0?100*m.weight/total:null})).sort((a,b)=>b.weight-a.weight||b.player.overall-a.player.overall||a.player.name.localeCompare(b.player.name));
}
export function rankedDistricts(rows:readonly RankRow[],period:'overall'|'seasonal'='overall'){
 return [...rows].sort((a,b)=>b[period]-a[period]||a.district-b.district).map(r=>({row:r,rank:1+rows.filter(x=>x[period]>r[period]).length}));
}
