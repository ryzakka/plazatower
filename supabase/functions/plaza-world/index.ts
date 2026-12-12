import {readWorldSettings,seedWorldSettings} from './settings.ts';
import {recordCompetition} from './core/competitive-history.ts';
import {moderate,moderationQueue,migrateModeration} from './core/release-social.ts';
import { createClient } from 'npm:@supabase/supabase-js@2.49.0';
import {createWorld,advanceWorld,command,projection,hasRequest,rememberRequest} from './core/world.ts';
const url=Deno.env.get('SUPABASE_URL')!;
const key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const admin=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization, apikey, content-type, x-client-info, x-plaza-cron','Access-Control-Allow-Methods':'POST, OPTIONS','Content-Type':'application/json','Cache-Control':'no-store'};
const response=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers});
Deno.serve(async req=>{
 if(req.method==='OPTIONS')return new Response(null,{headers});
 if(req.method!=='POST')return response({error:'Method not allowed'},405);
 try{
  const cron=Deno.env.get('PLAZA_CRON_SECRET');const cronCall=!!cron&&cron.length>=32&&req.headers.get('x-plaza-cron')===cron;
  const moderatorSecret=Deno.env.get('PLAZA_MODERATOR_SECRET');const moderatorCall=!!moderatorSecret&&moderatorSecret.length>=32&&req.headers.get('x-plaza-moderator')===moderatorSecret;
  let id='';if(!cronCall&&!moderatorCall){const token=req.headers.get('Authorization')?.match(/^Bearer (.+)$/i)?.[1];if(!token)return response({error:'Masuk dahulu.'},401);const {data,error}=await admin.auth.getUser(token);if(error||!data.user||!data.user.email_confirmed_at)return response({error:'Sesi atau verifikasi email tidak valid.'},401);id=data.user.id;}
  const raw=await req.text();if(raw.length>65536)return response({error:'Permintaan terlalu besar.'},413);let op;try{op=JSON.parse(raw||'{}');}catch{return response({error:'JSON tidak valid.'},400);}if(!op||typeof op!=='object'||Array.isArray(op))return response({error:'Permintaan tidak valid.'},400);
  if(raw.length>8192&&op.action!=='setFacadeFinish')return response({error:'Permintaan terlalu besar.'},413);
  if(cronCall&&op.action!=='tick')return response({error:'Cron hanya boleh tick.'},403);if(!cronCall&&op.action==='tick')return response({error:'Tidak diizinkan.'},403);
  const moderatorActions=['moderationQueue','approveChat','rejectChat','removeChat','dismissReport'];if(moderatorCall&&!moderatorActions.includes(op.action))return response({error:'Tindakan moderator tidak diizinkan.'},403);if(!moderatorCall&&moderatorActions.includes(op.action))return response({error:'Tidak diizinkan.'},403);
  const requestId=op.requestId;if(!cronCall&&!moderatorCall&&op.action!=='snapshot'&&(typeof requestId!=='string'||!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(requestId)))return response({error:'ID permintaan tidak valid.'},400);
  for(let attempt=0;attempt<5;attempt++){
   const settings=await readWorldSettings(admin);
   if(!settings){await seedWorldSettings(admin,name=>Deno.env.get(name));continue;}
   const row=settings.world;
   if(!row){const init=await admin.from('plaza_world_v1').upsert({id:1,state:createWorld(Date.now())},{onConflict:'id',ignoreDuplicates:true});if(init.error)throw init.error;continue;}
   const world=row.state,now=Date.now(),before=JSON.stringify(world),game=settings.game;
   world.centralResources=true;
   world.permitRulesAt??=now;
   world.supplyEnabled=game.supply_enabled;
   world.liveSalesEnabled=game.live_sales_enabled;
   world.customerExperienceEnabled=game.customer_experience_enabled;
   world.mobilityPolicy={enabled:game.mobility_enabled,density:game.npc_density,historyDays:game.mobility_history_days};
   for(const district of world.districts){
    if(district.mobility)district.mobility=district.mobility.slice(-game.mobility_history_days);
   }
   world.openDistricts=settings.openDistricts;
   world.chatEnabled=game.chat_enabled&&!!moderatorSecret&&moderatorSecret.length>=32;
   world.chatMode=game.chat_mode;
   migrateModeration(world);
   const pending=advanceWorld(world,now,undefined,settings.economy);
   if(!pending)world.economicPolicy=settings.economy.policy;
   let result:{ok:true}|{ok:false;reason:string}={ok:true};
   if(moderatorCall){if(op.action!=='moderationQueue')result=moderate(world,op,now);}else if(!cronCall&&!pending){const member=world.members.find(x=>x.id===id);if(op.action!=='snapshot'&&hasRequest(world,id,requestId,now)){/* retry already committed */}else if(op.action!=='snapshot'&&member&&now-member.lastAction<500){result={ok:false,reason:'Tunggu sebentar sebelum tindakan berikutnya.'};}else{result=command(world,id,op,now,settings.pricing);if(result.ok&&op.action!=='snapshot'){rememberRequest(world,id,requestId,now);const p=world.members.find(x=>x.id===id);if(p){p.lastAction=now;p.receipts=[...p.receipts,requestId].slice(-128);}}}}
   recordCompetition(world,now,pending);
   const output=()=>(moderatorCall?{...result,moderation:moderationQueue(world)}:cronCall?{ok:true,pending}:{ok:result.ok&&!pending,reason:pending?'Server sedang mengejar waktu ekonomi. Coba kembali.':result.ok?undefined:result.reason,pending,view:projection(world,id,now,typeof op.historyAfter==='number'&&Number.isSafeInteger(op.historyAfter)?op.historyAfter:undefined,op.browseDistrict,settings.pricing)});
   // Read-only requests that changed nothing do not increment the shared revision.
   if(before===JSON.stringify(world))return response(output());
   const {data:updated,error:writeError}=await admin.from('plaza_world_v1').update({revision:Number(row.revision)+1,state:world,updated_at:new Date(now).toISOString()}).eq('id',1).eq('revision',row.revision).select('revision').maybeSingle();if(writeError)throw writeError;if(!updated)continue;
   // A signal contains only revision metadata. Never broadcast the authoritative state.
   // Snapshot does not signal (prevents a feedback loop). Polling remains the fallback.
   if(cronCall||(moderatorCall&&op.action!=='moderationQueue'&&result.ok)||(!moderatorCall&&!pending&&result.ok&&op.action!=='snapshot')){try{const signal=await admin.from('plaza_signal_v1').update({revision:Number(updated.revision)}).eq('id',1).lt('revision',Number(updated.revision));if(signal.error)console.warn('plaza signal unavailable',signal.error.code);}catch{console.warn('plaza signal unavailable');}}
   return response(output());
  }
  return response({error:'Server sedang sibuk. Coba kembali.'},409);
 }catch(err){console.error('plaza-world',err instanceof Error?err.message:'request failed');return response({error:'Server gagal memproses permintaan.'},500);}
});
