// Run only on a trusted moderator's computer; never bundle in browser code.
const url=(process.env.PLAZA_MODERATOR_URL??'').replace(/\/$/,'');
const secret=process.env.PLAZA_MODERATOR_SECRET??'';
const [action='moderationQueue',id]=process.argv.slice(2);
if(!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url)||secret.length<32||!['moderationQueue','approveChat','rejectChat','removeChat','dismissReport'].includes(action)||(action!=='moderationQueue'&&!id)){
 console.error('Set PLAZA_MODERATOR_URL and PLAZA_MODERATOR_SECRET in a trusted terminal; use moderationQueue, approveChat ID, rejectChat ID, removeChat ID or dismissReport ID.');process.exit(1);
}
try{const r=await fetch(url+'/functions/v1/plaza-world',{method:'POST',headers:{'Content-Type':'application/json','x-plaza-moderator':secret},body:JSON.stringify({action,id}),signal:AbortSignal.timeout(20000)});const out=await r.json();console.log(JSON.stringify(out,null,2));if(!r.ok||!out.ok)process.exitCode=1;}catch{console.error('Koneksi moderator gagal; periksa URL, rahasia dan log server.');process.exitCode=1;}
