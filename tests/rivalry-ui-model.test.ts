import {memberShares,rankedDistricts} from '../src/rivalry-ui-model';
import type {RankRow,Scores} from '../src/competition';
const zero:Scores={height:0,population:0,economy:0,development:0,prestige:0,tax:0,research:0,contribution:0};
const row=(name:string,district:number,values:Partial<Scores>,overall=0,seasonal=0):RankRow=>({name,district,values:{...zero,...values},growth:zero,overall,seasonal});
const districts=[row('A',0,{height:20,population:100,development:40,prestige:3},50,1),row('B',1,{height:40,population:100,development:80},60,0)];
const members=[row('a',0,{height:5,population:25,development:10,tax:99999}),row('b',0,{height:15,population:75,development:30}),row('c',1,{height:40,population:100,development:80})];
const ok=(v:unknown,m:string)=>{if(!v)throw Error(m);console.log('OK rivalry globe '+m);};
const a=memberShares(members,districts,0);ok(a.length===2,'district filtering');ok(a[0].player.name==='b'&&a[0].percent===75&&a[1].percent===25,'weighted member share');ok(a.reduce((n,m)=>n+(m.percent??0),0)===100,'shares total 100');ok(memberShares(members,districts,1)[0].percent===100,'single member');ok(memberShares(members,districts,2).length===0,'empty district');ok(memberShares([row('zero',0,{prestige:100})],districts,0)[0].percent===null,'zero denominator and collective prestige');ok(rankedDistricts(districts)[0].row.district===1,'overall ranking');ok(rankedDistricts(districts,'seasonal')[0].row.district===0,'season ranking');ok(rankedDistricts([districts[0],{...districts[1],overall:50}]).every(r=>r.rank===1),'ties share rank');
