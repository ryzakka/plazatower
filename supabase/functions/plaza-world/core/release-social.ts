import type {BrandStoryEvent} from './brand-licenses.ts';
import {PROJECT_VALUE_SCALE} from './district-projects.ts';
import type {World,Member,Chat} from './world.ts';
import {playerIdentity} from './player-identity.ts';
export type ServerNotice={id:string;message:string;at:number;read:boolean;brandStory?:BrandStoryEvent};
export type Contributor={id:string;name:string;amount:number;localAmount?:number};
export type ModerationReport={reporter:string;messageId:string;at:number;text:string;reason?:string;resolved?:boolean};
export type PendingChat=Chat;
export const NOTICE_TTL=30*86400000;
export function pushNotice(w:World,id:string,message:string,at:number,brandStory?:BrandStoryEvent){const all=w.notices??={};const list=all[id]??=[];list.push({id:crypto.randomUUID(),message,at,read:false,...(brandStory?{brandStory}:undefined)});all[id]=list.slice(-60);}
export function noticesFor(w:World,id:string,now:number){return (w.notices?.[id]??[]).filter(x=>now-x.at<NOTICE_TTL).slice(-60).reverse();}
export function pruneSocial(w:World,now:number){for(const [id,list] of Object.entries(w.notices??{})){const keep=list.filter(x=>now-x.at<NOTICE_TTL).slice(-60);if(keep.length)w.notices![id]=keep;else delete w.notices![id];}for(const [id,at] of Object.entries(w.lastChatAt??{}))if(now-at>=86400000)delete w.lastChatAt![id];for(const x of w.pendingChat??[])if(now-x.at>=86400000)pushNotice(w,x.sender,'Pesan kedaluwarsa sebelum ditinjau moderator.',now);w.pendingChat=(w.pendingChat??[]).filter(x=>now-x.at<86400000);w.reports=w.reports.filter(x=>!x.resolved||now-x.at<7*86400000);}
export function markNotices(w:World,id:string,ids:unknown){if(!Array.isArray(ids)||ids.length>60||!ids.every(x=>typeof x==='string'))return false;const selected=new Set(ids);for(const n of w.notices?.[id]??[])if(selected.has(n.id))n.read=true;return true;}
export function addContribution(w:World,p:Member,project:string,amount:number,local=false){
 const all=w.projectContributors??={},list=all[`${p.district}:${project}`]??=[];
 let item=list.find(x=>x.id===p.id);
 if(!item){item={id:p.id,name:p.identity.name,amount:0};list.push(item);}
 item.name=p.identity.name;
 if(local)item.localAmount=(item.localAmount??0)+amount;
 else item.amount+=amount;
}
export function contributorsFor(w:World,district:number,project:string){return (w.projectContributors?.[`${district}:${project}`]??[]).slice().sort((a,b)=>(b.localAmount??0)+b.amount*PROJECT_VALUE_SCALE-(a.localAmount??0)-a.amount*PROJECT_VALUE_SCALE||a.name.localeCompare(b.name)).map(x=>({name:x.name,amount:x.amount,localAmount:x.localAmount,playerProfile:playerIdentity(w.playerProfiles?.[x.id])}));}
export const REPORT_REASONS=['gangguan','informasi-pribadi','spam','lainnya'] as const;
// Basic screening is incomplete; moderators must review reports and may remove published messages.
export function safeChatText(text:string){const s=text.normalize('NFKC').trim();return s.length>=1&&s.length<=240&&!/[\p{Cc}\p{Cf}]/u.test(s)&&!/(https?:|www\.|\b\S+@\S+\b|(?:\d[\s()+.-]*){7,}|\b(?:whatsapp|telegram|discord|instagram|tiktok)\b)/iu.test(s);}
export function moderationQueue(w:World){return {pending:w.pendingChat??[],recent:w.chat.slice(-80).reverse(),reports:w.reports.filter(x=>!x.resolved),chatEnabled:!!w.chatEnabled,chatMode:w.chatMode??'review'};}
export function moderate(w:World,op:Record<string,unknown>,now:number):{ok:true}|{ok:false;reason:string}{const id=op.id;if(typeof id!=='string')return {ok:false,reason:'ID tidak valid.'};if(op.action==='approveChat'||op.action==='rejectChat'){const msg=w.pendingChat?.find(x=>x.id===id);if(!msg)return {ok:false,reason:'Pesan tidak tersedia.'};if(op.action==='approveChat'&&(!w.chatEnabled||!w.members.some(p=>p.id===msg.sender&&p.status==='active'&&(msg.district===null||p.district===msg.district))))return {ok:false,reason:'Chat belum aktif atau pengirim tidak lagi berada di wilayah tersebut.'};w.pendingChat=w.pendingChat!.filter(x=>x.id!==id);if(op.action==='approveChat'){w.chat.push(msg);w.chat=w.chat.slice(-300);}pushNotice(w,msg.sender,op.action==='approveChat'?'Pesan disetujui moderator.':'Pesan tidak disetujui moderator.',now);return {ok:true};}if(op.action==='removeChat'||op.action==='dismissReport'){if(!w.reports.some(x=>x.messageId===id&&!x.resolved)&&!w.chat.some(x=>x.id===id))return {ok:false,reason:'Pesan tidak tersedia.'};if(op.action==='removeChat')w.chat=w.chat.filter(x=>x.id!==id);for(const r of w.reports)if(r.messageId===id)r.resolved=true;return {ok:true};}return {ok:false,reason:'Tindakan moderator tidak dikenal.'};}

export function migrateModeration(w:World){if(w.moderationVersion===1)return;w.pendingChat=(w.pendingChat??[]).concat(w.chat.filter(x=>safeChatText(x.text))).slice(-100);w.chat=[];w.moderationVersion=1;}
