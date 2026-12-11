import type {BuildingPermit} from './building-permits';
import type {TutorialScene} from './tutorial';
import './tutorial-story.css';

const portraits={
 arman:['Arman','Petugas Perizinan','petugas-distrik-arman'],
 foreperson:['Mandor','Konstruksi lantai dasar','mandor-bangunan'],
 electrician:['Teknisi listrik','Kelistrikan gedung','teknisi-listrik'],
 water:['Petugas pompa','Pasokan air','petugas-pompa'],
 operations:['Kepala operasional','Penempatan petugas','kepala-operasional'],
 leases:['Petugas kontrak','Layanan hunian','petugas-kontrak'],
 seller:['Pengelola kedai','Operasional gerai','pengelola-kedai'],
 courier:['Kurir pemasok','Pasokan barang','kurir-pemasok'],
 stop:['Petugas Halte Kota','Akses pengunjung','petugas-halte-kota'],
 terminal:['Petugas Terminal','Angkutan distrik','petugas-terminal'],
 premium:['Calon penyewa','Kelas Premium','calon-penyewa-premium'],
 basic:['Calon penyewa','Kelas Dasar','calon-penyewa-dasar'],
} as const;
type Portrait=keyof typeof portraits;
type Line={actor:Portrait;title:string;text:string};
const shared={
 welcome:{actor:'arman',title:'Lahan pertamamu',text:'Izin sudah beres. Sekarang kita siapkan lantai dasar, air, dan listrik. Setelah itu, baru kita buka unit pertamamu.'},
 land:{actor:'foreperson',title:'Siapkan lebar lantai dasar',text:'Kita butuh delapan blok untuk rancangan awal. Dua blok tambahan memberi cukup ruang untuk lobi, utilitas, dan unit pertama.'},
 structure:{actor:'foreperson',title:'Bangun struktur L1',text:'Tarik dari blok 1 sampai 8 untuk memesan struktur lantai dasar sekaligus. Di situlah kita akan menempatkan ruang pertama.'},
 lobby:{actor:'foreperson',title:'Buka akses gedung',text:'Letakkan lobi di dua blok paling kiri. Dari sini, penghuni, pembeli, dan petugas bisa mencapai ruang di sebelahnya.'},
 office:{actor:'operations',title:'Bangun Kantor Operasional',text:'Saya menyiapkan operator dari kantor ini. Ruang genset dan pompa masing-masing perlu satu petugas saat mulai bekerja.'},
 power:{actor:'electrician',title:'Pasang genset',text:'Genset memasok listrik untuk unitmu. Setelah ruangnya selesai dibangun, kita akan menugaskan operatornya.'},
 water:{actor:'water',title:'Pasang pompa air',text:'Air bersih berasal dari pompa. Tempatkan ruang pompa di lantai dasar yang sudah terhubung ke lobi.'},
 crew:{actor:'operations',title:'Tempatkan operator',text:'Tugaskan satu operator ke genset dan satu lagi ke pompa. Cek keduanya di Kelola gedung agar listrik dan air siap dipakai.'},
 premium:{actor:'premium',title:'Kunjungan calon penyewa',text:'Unitnya terang. Saya sering bekerja dari rumah dan sedang mencari tempat yang lebih tenang. Saya lihat pilihan lain dulu, ya.'},
 classes:{actor:'leases',title:'Kelas penyewa dan kenyamanan',text:'Kelas Dasar mempertimbangkan tarif dan kebutuhan pokok. Kelas Menengah menimbang harga dan fasilitas. Kelas Premium biasanya mencari kenyamanan lebih tinggi. Ikon ❤️ di detail unit menunjukkan kenyamanan yang bisa ditingkatkan.'},
 contract:{actor:'leases',title:'Tinjau kontrak pertama',text:'Tawaran masuk pada pergantian hari. Saat ada yang cocok, buka Kontrak masuk untuk melihat penghuni, tarif, dan lama sewanya.'},
 stock:{actor:'seller',title:'Periksa stok siap jual',text:'Kedai sudah punya bekal awal. Buka tab Stok untuk melihat barang siap jual dan persediaan yang bisa mengisi rak kembali.'},
 supply:{actor:'courier',title:'Kenali alur penyetokan',text:'Satu Kedai Minuman bisa menerima paket kecil lewat lobi. Kiriman truk datang lewat loading dock dan disimpan di gudang. Cek permintaan sebelum memesan, lalu pantau barang di Inventaris.'},
 halte:{actor:'stop',title:'Kapan perlu Halte Kota?',text:'Halte Kota membantu mendatangkan pembeli dari luar distrik. Kalau kunjungan masih rendah, lihat arus pengunjung dulu, lalu timbang biaya membuka halte.'},
 terminal:{actor:'terminal',title:'Kapan perlu terminal?',text:'Terminal menyediakan lebih banyak akses saat arus penumpang tumbuh. Bandingkan kebutuhan akses dengan kapasitas dan biaya fasilitas sebelum menambahnya.'},
} satisfies Partial<Record<TutorialScene,Line>>;
export function tutorialLine(scene:TutorialScene,permit:BuildingPermit,basicApplicant:boolean,hasContract:boolean):Line{
 if(scene==='unit')return permit==='housing'
  ?{actor:'leases',title:'Buka hunian pertama',text:'Letakkan Hunian Sederhana di petak yang tersambung ke lobi, listrik, dan air. Penghuni baru bisa menawar setelah unitnya aktif.'}
  :{actor:'seller',title:'Buka kedai pertama',text:'Letakkan Kedai Minuman di petak yang tersambung ke lobi dan utilitas. Setelah siap, kita cek bekal yang bisa dijual.'};
 if(scene==='finish')return permit==='housing'
  ?{actor:'arman',title:'Kelola hunianmu',text:'Sasaran gedung akan menunjukkan perkiraan jumlah penghuni untuk impas. Pantau kontrak berikutnya dan cek laporan saat hari ditutup.'}
  :{actor:'arman',title:'Kelola malmu',text:'Buka sasaran gedung untuk membandingkan biaya, kunjungan, dan penjualan. Perbandingan itu membantumu memutuskan kapan masuk akal mengisi stok lagi.'};
 if(scene==='contract'&&hasContract)return basicApplicant
  ?{actor:'basic',title:'Tawaran kontrak pertama',text:'Ukuran unit ini pas buat saya dan sewanya masuk anggaran. Boleh saya ajukan kontrak?'}
  :{actor:'leases',title:'Tinjau kontrak hunian',text:'Buka Kontrak masuk dan periksa tarif serta masa sewanya. Anda bisa menerima tawaran atau menunggu calon berikutnya.'};
 return shared[scene];
}

type Control={label:string;run:()=>void};
export type StoryView={
 key:string;line:Line;step:string;ready:boolean;detail?:string;waitUntil?:number;
 nextLabel?:string;
 work?:Control;inspect?:Control;peek?:Control;advance:(skip:boolean)=>Promise<boolean>;
};
const node=<K extends keyof HTMLElementTagNameMap>(tag:K,cls='')=>{
 const item=document.createElement(tag);
 if(cls)item.className=cls;
 return item;
};
const control=(text:string,action:()=>void,cls='')=>{
 const button=node('button',cls);
 button.type='button';button.textContent=text;button.onclick=action;
 return button;
};
const ACTION_DELAY=550;

export function mountTutorialStory(dialog:HTMLDialogElement,dock:HTMLElement,canRun:()=>boolean){
 const stage=node('div','rpg-story-stage');
 const backdrop=node('div','rpg-story-cast');
 const stagePortrait=node('div','rpg-story-portrait');
 const step=node('span','rpg-story-step');
 backdrop.append(stagePortrait,step);
 const bubble=node('section','rpg-story-speech');
 const speaker=node('p','rpg-story-speaker');
 const title=node('h2');title.id='rpgTutorialTitle';
 const text=node('p','rpg-story-copy'),controls=node('div','rpg-story-controls');
 const error=node('p','rpg-story-error');error.setAttribute('role','status');error.hidden=true;
 bubble.append(speaker,title,text,controls,error);stage.append(backdrop,bubble);dialog.append(stage);
 dialog.addEventListener('cancel',event=>event.preventDefault());
 const dockTitle=node('strong'),dockHint=node('p'),dockTime=node('time'),dockActions=node('div','rpg-story-controls');
 dock.append(dockTitle,dockHint,dockTime,dockActions);
 let current:StoryView|undefined,mode:'dialog'|'work'|'inspect'|'peek'='dialog';
 let pending=false,attempted=false,controlsKey='',failure=false,opening=false;
 let readySince:number|undefined,interactionReadyAt=0;

 function portrait(actor:Portrait){
  const [name,role,id]=portraits[actor];
  speaker.textContent=name+' · '+role;
  const prefix=import.meta.env.BASE_URL+'assets/tutorial/portraits/'+id;
  const calm=node('img','rpg-portrait-calm'),reaction=node('img','rpg-portrait-reaction');
  calm.src=prefix+'-santai.webp';reaction.src=prefix+'-reaksi.webp';
  for(const image of [calm,reaction]){image.alt='';image.width=384;image.height=384;image.decoding='async';}
  const motion=node('div','rpg-portrait-motion');
  motion.dataset.actor=actor;
  motion.append(calm,reaction);stagePortrait.replaceChildren(motion);
 }

 function begin(next:'work'|'inspect'|'peek',action:Control){
  mode=next;
  attempted=false;
  readySince=undefined;
  dialog.close();
  opening=true;
  try{action.run();}finally{opening=false;}
  sync();
 }

 async function send(skip=false){
  const view=current;
  if(!view||pending||!canRun())return;
  pending=true;
  attempted=true;
  failure=false;
  sync();
  try{
   const ok=await view.advance(skip);
   failure=!ok&&current?.key===view.key;
   if(ok&&current){
    interactionReadyAt=performance.now()+ACTION_DELAY;
    window.setTimeout(sync,ACTION_DELAY+10);
   }
  }
  finally{pending=false;sync();}
 }

 function sync(){
  const view=current;
  if(!view){if(dialog.open)dialog.close();dock.hidden=true;return;}
  const anotherDialog=!!document.querySelector('dialog[open]:not(#rpgTutorialDialog)');
  const waiting=performance.now()<interactionReadyAt;
  const available=canRun()&&!anotherDialog&&!opening&&!waiting;
  if(available&&mode==='peek')mode='dialog';
  if(available&&mode==='work'&&view.ready&&view.inspect)mode='dialog';
  const autoAdvance=available&&!pending&&!attempted&&view.ready&&(mode==='inspect'||mode==='work'&&!view.inspect);
  if(autoAdvance){
   // Construction and the tutorial acknowledgement use the same server mutation limit.
   readySince??=performance.now();
   if(performance.now()-readySince>=ACTION_DELAY){void send();return;}
  }else readySince=undefined;
  dock.hidden=mode==='dialog';
  if(mode!=='dialog'&&dialog.open)dialog.close();
  if(!dock.hidden){
   dockTitle.textContent=view.line.title;
   dockHint.textContent=failure?'Progres belum tersimpan. Coba lanjut lagi.':view.detail??'Selesaikan langkah ini untuk melanjutkan.';
   dockTime.hidden=view.waitUntil===undefined||view.ready;
   if(view.waitUntil!==undefined){
    const seconds=Math.max(0,Math.ceil((view.waitUntil-Date.now())/1000));
    dockTime.textContent=seconds?Math.floor(seconds/60)+' mnt '+seconds%60+' dtk':'Menunggu sinkronisasi';
   }
  }
  error.hidden=!failure;error.textContent=failure?'Progres belum tersimpan. Coba lagi.':'';
  const disabled=pending||waiting;
  const key=JSON.stringify([view.key,view.ready,view.work?.label,view.inspect?.label,view.peek?.label,mode,disabled]);
  if(key!==controlsKey){
   controlsKey=key;
   const target=mode==='dialog'?controls:dockActions;
   const hadFocus=target.contains(document.activeElement);
   const options:HTMLButtonElement[]=[];
   if(view.ready&&view.inspect&&mode!=='inspect')options.push(control(view.inspect.label,()=>begin('inspect',current!.inspect!)));
   else if(view.ready)options.push(control(view.nextLabel??'Lanjut',()=>void send()));
   else if(view.work)options.push(control(view.work.label,()=>begin('work',current!.work!)));
   else if(mode==='dialog')options.push(control('Tunggu tawaran',()=>begin('work',{label:'',run:()=>{}})));
   if(mode==='dialog'&&view.peek)options.push(control(view.peek.label,()=>begin('peek',current!.peek!),'secondary'));
   options.push(control('Lewati tutorial',()=>void send(true),'secondary rpg-story-skip'));
   options.forEach(button=>button.disabled=disabled);
   target.replaceChildren(...options);
   if(!disabled&&(hadFocus||mode==='dialog'&&dialog.open&&!dialog.querySelector(':focus')))options[0].focus();
  }
  if(mode==='dialog'&&available&&!dialog.open)dialog.showModal();
 }

 function render(view?:StoryView){
  const previous=current;
  current=view;
  if(!view){sync();return;}
  if(previous?.key!==view.key){
   mode='dialog';attempted=false;failure=false;
   step.textContent=view.step;
  }
  if(previous?.key!==view.key||previous.line.actor!==view.line.actor)portrait(view.line.actor);
  if(title.textContent!==view.line.title)title.textContent=view.line.title;
  if(text.textContent!==view.line.text)text.textContent=view.line.text;
  sync();
 }
 return {render,sync};
}
