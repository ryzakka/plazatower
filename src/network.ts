// Transport errors distinguish a rejected action from an uncertain delivery.
export class OnlineFailure extends Error {
 constructor(message:string,public readonly uncertain=false){super(message);this.name='OnlineFailure';}
}
export function readEnvelope(status:number,body:string):Record<string,unknown>{
 let data:unknown;
 try{data=JSON.parse(body);}catch{throw new OnlineFailure(`Server mengirim respons bukan JSON (HTTP ${status}). Periksa Logs plaza-world.`,status>=500||status===200);}
 if(!data||typeof data!=='object'||Array.isArray(data))throw new OnlineFailure(`Respons server tidak valid (HTTP ${status}).`,true);
 const out=data as Record<string,unknown>;
 if(status<200||status>=300){const msg=typeof out.error==='string'?out.error:status===401?'Sesi tidak valid. Masuk kembali.':status===404?'Fungsi plaza-world belum ditemukan.':status===429?'Server membatasi permintaan. Coba kembali.':'Permintaan gagal.';throw new OnlineFailure(`${msg} (HTTP ${status})`,status>=500);}
 if(typeof out.ok!=='boolean')throw new OnlineFailure('Respons server tidak memiliki status tindakan.',true);
 return out;
}
export function describeFailure(e:unknown,mutation:boolean){
 let message=e instanceof OnlineFailure?e.message:e instanceof Error&&e.name==='AbortError'?'Server tidak merespons dalam 20 detik.':e instanceof TypeError?'Koneksi gagal. Periksa internet, URL, CORS dan deploy plaza-world.':e instanceof Error?e.message:'Koneksi gagal.';
 const uncertain=e instanceof OnlineFailure?e.uncertain:e instanceof TypeError||(e instanceof Error&&e.name==='AbortError');
 if(mutation&&uncertain)message+=' Hasil tindakan belum pasti. Segarkan data sebelum mengulang; jangan kirim tindakan yang sama dua kali.';
 return message;
}
