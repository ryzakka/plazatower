import {unitArt} from './unit-art';
import {BUILDING_PERMITS,type BuildingPermit} from './building-permits';
import {gameIcon,iconControl,setGameIcon} from './building-ui';
import {roomType} from './catalog';
import {districtCurrency,GLOBAL_CURRENCY,type Currency} from './currency';
import {currencyAmount,currencyLabel} from './currency-ui';
import {playerIdentity,portraitPath,type PlayerIdentity} from './player-identity';
import type {PermitArchive,Projection} from './world';
import './permit-story.css';

type Line={speaker:'official'|'player';text:string};
type Scene={official:string;role:string;portrait:PlayerIdentity['avatarId'];welcome:boolean;location?:string;finishLabel?:string;lines:Line[]};
type Assessment={official:string;role:string;animate:boolean};
const countDuration=420;
const official=(text:string):Line=>({speaker:'official',text});
const player=(text:string):Line=>({speaker:'player',text});
const regulationDate=new Intl.DateTimeFormat('id-ID',{dateStyle:'long',timeZone:'Asia/Jakarta'});

export function welcomeScene(district:string):Scene{
 return {official:'Arman',role:'Petugas Perizinan',portrait:'arsitek-lk',welcome:true,lines:[
  official(`Selamat datang di Distrik ${district}! Saya Arman. Sebelum kita lihat lahannya, sudah terbayang seperti apa menara yang ingin Anda bangun?`),
  player('Saya masih menimbang. Apa bedanya kalau saya membangun mal atau apartemen?'),
  official('Kalau ingin membuka gerai, restoran, dan tempat hiburan, pilih izin Menara Mall. Kalau ingin mengelola apartemen dengan layanan harian seperti penatu dan minimarket, pilih Menara Hunian.'),
  player('Kalau saya pilih hunian, penghuni masih bisa punya ATM dan tempat duduk, kan?'),
  official('Tentu. ATM, toilet, tempat duduk, dan utilitas boleh ada di kedua menara. Satu lahan memakai satu izin supaya akses penghuni, pengunjung, dan pengiriman barang bisa ditata sesuai kapasitas gedung.'),
  player('Berarti pilihan saya juga menentukan apa yang bisa saya bangun dan riset nanti?'),
  official('Betul. Katalog Bangun dan Pasar Riset mengikuti izin yang Anda ambil. Silakan pilih jenis menaranya. Setelah itu, kita cari lahan kosong dan daftarkan identitas gedung Anda.'),
 ]};
}

export function takeoverScene(district:string,stamp:number):Scene{
 const date=regulationDate.format(stamp);
 return {official:'Ratri',role:'Penata Bangunan Distrik',portrait:'polisi-pr',welcome:false,lines:[
  official(`Selamat datang kembali. Saya Ratri dari Dinas Penataan Distrik ${district}. Saya membawa surat mengenai izin menara Anda. Mari kita lihat isinya bersama.`),
  player('Soal izin menara saya? Selama ini saya bisa memadukan berbagai jenis unit dalam satu gedung. Apa yang berubah?'),
  official(`Sejak ${date}, Peraturan Distrik Nomor 01 mewajibkan satu izin per lahan. Audit kami menemukan akses penghuni, antrean pelanggan, dan bongkar muat sering berebut jalur yang sama. Itu menyulitkan penataan layanan, akses malam, dan evakuasi.`),
  player('Satu izin per lahan. Lalu, apa saja yang boleh dibangun dengan tiap izin?'),
  official('Gerai besar dan restoran masuk izin Menara Mall. Apartemen, penatu, dan minimarket lingkungan masuk izin Menara Hunian. Fasilitas umum dan utilitas boleh ada di keduanya.'),
  player('Gedung saya punya unit dari kedua izin. Saya sudah lama membangunnya. Apa yang akan terjadi?'),
  official('Saya tahu keputusan ini berat. Aturan distrik mengharuskan pengambilalihan menara campuran. Pembongkaran dan penutupan kontrak jenama baru dilakukan setelah Anda mengonfirmasi. Setelah lahannya kosong, Anda bisa memilih lahan yang tersedia di distrik ini dan membangun kembali dengan satu izin.'),
  player('Kalau saya setuju, bagaimana dengan biaya yang sudah saya keluarkan dan proyek yang belum selesai?'),
  official('Ganti rugi dibayar dalam mata uang distrik. Penilaiannya mencakup perluasan lahan, struktur, unit, peningkatan, proyek yang sudah dibayar, dan bonus kontrak yang sudah tercapai. Setoran yang masih ditahan dan biaya pekerja internasional pada proyek dikembalikan dalam Global.'),
  player('Lalu, apakah saya masih bisa memakai stok dan hasil riset saya di gedung baru?'),
  official('Bisa. Stok disimpan di cadangan sampai gudang baru punya ruang. Riset, cetak biru, dan barang yang bisa digunakan tetap tersimpan. Bentuk gedung lama dan rincian ganti rugi juga bisa Anda lihat lagi di arsip.'),
  player('Baik. Saya ingin melihat perhitungannya dulu sebelum mengambil keputusan.'),
 ]};
}

function el<K extends keyof HTMLElementTagNameMap>(tag:K,text='',cls=''){
 const node=document.createElement(tag);
 node.textContent=text;
 node.className=cls;
 return node;
}
export function permitButton(text:string,action:()=>void,cls=''){
 const button=el('button',text,cls);
 button.type='button';
 button.onclick=action;
 return button;
}
export function renderPermitLine(scene:Scene,index:number,district:string,advance:()=>void,previous:()=>void,skip:()=>void,profile?:Projection['playerProfile']){
 const line=scene.lines[index];
 const stage=el('section','',`permit-stage ${scene.welcome?'permit-morning':'permit-evening'}`);
 stage.dataset.speaker=line.speaker;
 const cast=el('div','','permit-cast');
 cast.setAttribute('aria-hidden','true');
 const portraits={official:scene.portrait,player:playerIdentity(profile).avatarId};
 for(const [speaker,id] of Object.entries(portraits)){
  const portrait=el('img','','permit-portrait');
  portrait.dataset.character=speaker;
  portrait.src=import.meta.env.BASE_URL+'assets/'+portraitPath(id).replace('player/','player/display/');
  portrait.alt='';
  portrait.decoding='async';
  cast.append(portrait);
 }
 cast.append(el('small',scene.location??`Kantor Distrik ${district}`,'permit-location'));
 const dialog=el('div','','permit-speech');
 dialog.id=scene.welcome?'permit-welcome-speech':'permit-takeover-speech';
 const speaker=el('div','','permit-speaker');
 speaker.append(el('strong',line.speaker==='official'?scene.official:'Anda'));
 if(line.speaker==='official')speaker.append(el('span',scene.role));
 dialog.append(speaker,el('p',line.text,'permit-utterance'));

 const move=(action:()=>void,selector:string)=>()=>{
  const modal=stage.closest('dialog');
  action();
  const target=modal?.querySelector<HTMLElement>(selector)
   ??modal?.querySelector<HTMLElement>('.permit-choice, .permit-assessment-heading');
  target?.focus();
 };
 const nav=el('div','','permit-controls');
 const back=iconControl(permitButton('',move(previous,'.permit-previous:enabled'),'permit-previous'),'back','Sebelumnya');
 back.disabled=index===0;
 const next=permitButton(index===scene.lines.length-1?(scene.finishLabel??(scene.welcome?'Pilih izin':'Tinjau penilaian')):'Lanjut bicara',move(advance,'.permit-stage .permit-primary'),'permit-primary');
 back.setAttribute('aria-describedby',dialog.id);
 next.setAttribute('aria-describedby',dialog.id);
 const skipLabel=scene.finishLabel?'Lewati dialog':scene.welcome?'Lewati ke pilihan':'Lewati ke penilaian';
 nav.append(back,next,iconControl(permitButton('',move(skip,'.permit-choice, .permit-assessment-heading'),'permit-skip'),'skip',skipLabel));
 stage.append(cast,dialog,nav);
 return stage;
}

const permitComparison=[
 {id:'housing',unit:'home2',fallback:'home1',difficulty:'Disarankan untuk pemula',
  income:'Sewa unit apartemen',
  routine:'Terima kontrak dan jaga kenyamanan.',
  risk:'Unit kosong menekan pemasukan.'},
 {id:'mall',unit:'toko4_restoran_keluarga',fallback:'restaurant',difficulty:'Lanjutan',
  income:'Penjualan gerai dan restoran',
  routine:'Datangkan pembeli, atur stok dan pegawai.',
  risk:'Biaya berjalan saat gerai sepi atau stok habis.'},
] as const;

let permitChoiceGroup=0;
export function permitChoices(selected:BuildingPermit|undefined,choose:(permit:BuildingPermit)=>void){
 const grid=el('div','','permit-choices');
 const group=++permitChoiceGroup;
 grid.setAttribute('role','group');
 grid.setAttribute('aria-label','Pilihan izin menara');
 for(const {id,unit,fallback,difficulty,income,routine,risk} of permitComparison){
  const button=permitButton('',()=>{
   for(const option of grid.querySelectorAll('button'))option.setAttribute('aria-pressed',String(option===button));
   choose(id);
  },'permit-choice');
  button.dataset.permit=id;
  button.setAttribute('aria-pressed',String(id===selected));
  const heading=el('span','','permit-choice-heading');
  const type=roomType(unit)??roomType(fallback),image=type&&unitArt(type.asset);
  if(image){
   const art=el('img');
   art.src=import.meta.env.BASE_URL+'assets/'+image;
   art.alt='';
   heading.append(art);
  }
  const title=el('span','','permit-choice-title');
  title.id=`permit-title-${group}-${id}`;
  title.append(el('strong',BUILDING_PERMITS[id]),el('small',difficulty,'permit-difficulty'));
  heading.append(title);
  const details=el('span','','permit-choice-details');
  details.id=`permit-details-${group}-${id}`;
  details.append(el('span',income,'permit-choice-income'),el('span',routine),el('span',risk,'permit-choice-risk'));
  button.setAttribute('aria-labelledby',title.id);
  button.setAttribute('aria-describedby',details.id);
  button.append(heading,details);
  grid.append(button);
 }
 return grid;
}

export function permitDistrictContext(district:Projection['districts'][number]){
 const residents=district.population??(district.count===0?0:undefined);
 const context=el('aside','','permit-district-context');
 const summary=el('span','','permit-district-copy');
 const name=residents===undefined?district.name
  :`${district.name} · ${residents?new Intl.NumberFormat('id-ID').format(residents)+' penghuni tercatat':'belum ada penghuni tercatat'}`;
 const tip=residents===0?'Untuk Mal, siapkan akses pengunjung seperti Halte Kota sejak awal.'
  :residents===undefined?'Untuk Mal, cek kondisi distrik dan siapkan akses pengunjung.'
  :'Warga distrik berpotensi menjadi pembeli dan pekerja Mal.';
 summary.append(el('strong',name),el('small',tip));
 context.append(gameIcon('district'),summary);
 return context;
}

function countPermitTotal(amount:HTMLElement,value:number,currency:Currency){
 const digits=amount.lastChild;
 if(!(digits instanceof Text))return;
 const started=performance.now();
 digits.data=currencyLabel(0,currency);
 const frame=(now:number)=>{
  if(!amount.isConnected)return;
  const progress=Math.max(0,Math.min(1,(now-started)/countDuration));
  digits.data=currencyLabel(Math.round(value*progress),currency);
  if(progress<1)requestAnimationFrame(frame);
 };
 requestAnimationFrame(frame);
}

export function permitArchivePanel(archive:PermitArchive,district:string,assessment?:Assessment){
 const section=el('section','','permit-archive');
 if(assessment)section.classList.add('permit-assessment');
 if(assessment?.animate)section.classList.add('permit-assessment-animated');
 const art=el('div','','permit-silhouette');
 art.setAttribute('aria-hidden','true');
 const height=Math.max(1,archive.floors);
 for(const h of archive.heights){
  const column=el('span');
  column.style.height=`${h*100/height}%`;
  art.append(column);
 }
 section.append(art,el('div',`${archive.identity.name} · Distrik ${district} · Lahan ${archive.slot+1} · ${archive.floors} lantai · ${archive.rooms} unit`));
 const rows=el('dl','','permit-values');
 const local=districtCurrency(archive.district);
 const c=archive.compensation;
 let rowAt=80;
 const add=(label:string,value:number,currency:Currency,variant='')=>{
  const term=el('dt',label,variant);
  const amount=el('dd','',variant);
  const formatted=currencyAmount(value,currency);
  amount.append(formatted);
  if(assessment?.animate){
   for(const cell of [term,amount])cell.style.setProperty('--permit-at',`${rowAt}ms`);
   if(variant==='permit-total')amount.addEventListener('animationstart',()=>countPermitTotal(formatted,value,currency),{once:true});
   rowAt+=variant==='permit-total'?countDuration+80:125;
  }
  rows.append(term,amount);
 };
 add('Perluasan lahan',c.land,local);
 add('Struktur',c.structure,local);
 add('Unit terbangun',c.rooms,local);
 add('Peningkatan unit',c.upgrades,local);
 add('Proyek berjalan',c.projects,local);
 add('Bonus jenama tercapai',c.bonus,local);
 add('Total ganti rugi',c.local,local,'permit-total');
 if(c.deposit)add('Pengembalian setoran jenama',c.deposit,GLOBAL_CURRENCY);
 if(archive.workerRefund)add('Pengembalian pekerja internasional',archive.workerRefund,GLOBAL_CURRENCY);
 section.append(rows);
 if(assessment){
  const marks=el('footer','','permit-assessment-marks');
  marks.style.setProperty('--permit-sign-at',`${rowAt+80}ms`);
  const signature=el('div','','permit-signature');
  signature.append(el('span',assessment.official,'permit-signature-ink'),el('small',assessment.role));
  const stamp=el('div','','permit-assessment-stamp');
  stamp.append(el('small','Dinas Penataan'),el('strong','Penilaian'));
  marks.append(signature,stamp);
  section.append(marks);
 }
 return section;
}

export function renderPermitNotice(root:HTMLElement,getView:()=>Projection|null,submit:(op:Record<string,unknown>)=>Promise<boolean>,close:()=>void,errorText:()=>string){
 let beat=0;
 let accept=false;
 let assessmentShown=false;
 let selected:BuildingPermit|undefined;
 let saving=false;
 function draw(error=''){
  const view=getView(),p=view?.me,notice=view?.permitCase??view?.permitRegulation;
  if(!view||!p||!notice||view.permitsAt===undefined){close();return;}
  const district=view.districts.find(d=>d.id===p.district)?.name??'';
  root.replaceChildren();
  const status=el('p',error,'permit-status');
  status.setAttribute('role','status');
  if(notice.kind==='classified'){
   const permit=BUILDING_PERMITS[notice.permit];
   const letter=el('section','','permit-regulation');
   letter.append(el('small',`Dinas Penataan Distrik ${district}`),
    el('h3',p.identity.name),
    el('p',`Peraturan Distrik Nomor 01 tentang Izin Menara berlaku sejak ${regulationDate.format(view.permitsAt)}. Setiap lahan kini memakai satu izin sesuai peruntukan gedungnya.`),
    el('p','Peruntukan gedung Anda','permit-regulation-label'),el('strong',permit,'permit-regulation-class'),
    el('p','Unit yang sudah ada sesuai dengan izin ini. Anda dapat melanjutkan kegiatan di gedung seperti biasa.'));
   root.append(letter,permitButton('Mengerti',()=>void send({action:'acknowledgePermitRegulation',permitsAt:view.permitsAt}),'permit-primary'),status);
   return;
  }
  if(notice.kind==='unassigned'){
   root.append(el('p',`Sejak ${regulationDate.format(view.permitsAt)}, setiap lahan memakai satu izin menara. Gedung Anda baru berisi fasilitas umum yang bisa dipakai oleh kedua izin. Pilih peruntukan untuk melanjutkan permainan.`));
   root.append(permitChoices(selected,permit=>{selected=permit;draw();}));
   const button=permitButton('Tetapkan izin',()=>void send({action:'chooseBuildingPermit',permit:selected}),'permit-primary');
   button.disabled=!selected;
   root.append(button,status);
   return;
  }
  const scene=takeoverScene(district,view.permitsAt);
  if(beat<scene.lines.length){
   root.append(renderPermitLine(scene,beat,district,()=>{beat++;draw();},()=>{beat--;draw();},()=>{beat=scene.lines.length;draw();},view.playerProfile));
   return;
  }
  const b=p.game.building;
  const heights=Array<number>(b.land).fill(0);
  for(const cell of b.cells)heights[cell.x]=Math.max(heights[cell.x],cell.f+1);
  const heading=el('h3',accept?'Konfirmasi pengambilalihan':'Penilaian ganti rugi','permit-assessment-heading');
  heading.tabIndex=-1;
  root.append(heading);
  root.append(permitArchivePanel({identity:p.identity,district:p.district,slot:notice.plot,at:view.now,rooms:b.rooms.length,
   floors:Math.max(0,...heights),heights,compensation:notice.compensation,workerRefund:notice.workerRefund},district,
   {official:scene.official,role:scene.role,animate:!assessmentShown}));
  assessmentShown=true;
  const controls=el('div','','permit-controls');
  if(accept){
   root.append(el('p',`Lahan ${notice.plot+1} akan dikosongkan dan segera tersedia bagi pemain lain. Pembongkaran permanen. Saldo lama dan ganti rugi dapat digunakan ketika Anda membuka menara baru di distrik ini.`,'permit-warning'));
   const claim=permitButton('Ambil ganti rugi & kosongkan lahan',()=>void send({
    action:'claimPermitCompensation',confirm:true,plot:notice.plot,expectedLocal:notice.compensation.local,
    expectedGlobal:notice.compensation.deposit+notice.workerRefund,
   }),'permit-primary');
   setGameIcon(claim,'sign');
   controls.append(iconControl(permitButton('',()=>{accept=false;draw();}),'back','Kembali ke penilaian'),claim);
  }else{
   controls.append(permitButton('Baca surat',()=>{beat=0;draw();}),permitButton('Tinjau pengosongan lahan',()=>{accept=true;draw();},'permit-primary'));
  }
  root.append(controls,status);
  async function send(op:Record<string,unknown>){
   if(saving)return;
   saving=true;
   root.querySelectorAll('button').forEach(button=>{button.disabled=true;});
   status.textContent='Menghubungi kantor distrik…';
   try{
    if(await submit(op)){close();return;}
    accept=false;
    draw(errorText()||'Permintaan belum berhasil. Periksa kembali lalu coba lagi.');
   }finally{saving=false;}
  }
 }
 draw();
}
