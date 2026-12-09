import {BUILDING_PERMITS,type BuildingPermit} from './building-permits';
import {roomType} from './catalog';
import {districtCurrency,formatCurrency,GLOBAL_CURRENCY} from './currency';
import {setMoneyText} from './currency-ui';
import {avatar} from './player-identity-ui';
import type {PermitArchive,Projection} from './world';
import './permit-story.css';

type Line={speaker:'official'|'player';text:string};
type Scene={official:string;role:string;welcome:boolean;lines:Line[]};
const official=(text:string):Line=>({speaker:'official',text});
const player=(text:string):Line=>({speaker:'player',text});

export function welcomeScene(district:string):Scene{
 return {official:'Arman',role:'Petugas Perizinan',welcome:true,lines:[
  official(`Selamat datang di Distrik ${district}. Saya Arman dari Dinas Perizinan. Sebelum memilih lahan, mari kita tentukan kegiatan utama menara Anda.`),
  player('Saya ingin membangun menara sendiri. Kenapa izinnya dibagi dua?'),
  official('Pasal 1 menetapkan dua izin untuk lahan yang sama. Menara Mall melayani arus belanja, makan, dan hiburan. Menara Hunian menyediakan tempat tinggal dengan layanan sehari-hari seperti penatu dan minimarket lingkungan.'),
  official('Pasal 2 menjaga agar rute pembeli, pengiriman barang, dan kebutuhan penghuni sesuai dengan daya dukung bangunan. Pasal 3 mengizinkan fasilitas bersama seperti toilet, ATM, tempat duduk, dan utilitas di kedua jenis menara.'),
  player('Setelah memilih, apa yang bisa saya bangun?'),
  official('Katalog Bangun dan Pasar Riset mengikuti izin Anda. Pilih jenis menara yang ingin Anda kelola, lalu ambil satu lahan kosong dan daftarkan identitas gedung.'),
 ]};
}

export function takeoverScene(district:string,stamp:number):Scene{
 const date=new Intl.DateTimeFormat('id-ID',{dateStyle:'long',timeZone:'Asia/Jakarta'}).format(stamp);
 return {official:'Ratri',role:'Penata Bangunan Distrik',welcome:false,lines:[
  official(`Selamat datang kembali. Saya Ratri, dari Dinas Penataan Distrik ${district}. Saya membawa surat penataan untuk lahan Anda. Peraturan Distrik Nomor 01 tentang Izin Menara mulai berlaku pada ${date}.`),
  player('Saya sudah lama membangun di sini. Apa yang berubah?'),
  official('Dalam audit distrik, jalur penghuni, antrean usaha, dan bongkar muat pada menara campuran sering bertemu di akses yang sama. Distrik kesulitan menetapkan kapasitas layanan, akses penghuni pada malam hari, dan jalur evakuasi yang layak.'),
  official('Pasal 1 menetapkan satu izin pada setiap lahan, Menara Mall atau Menara Hunian. Pasal 2 menetapkan fungsi tiap izin. Gerai besar dan restoran masuk izin Mall, sedangkan apartemen, penatu, dan minimarket lingkungan masuk izin Hunian. Pasal 3 mengizinkan utilitas dan fasilitas umum di keduanya.'),
  player('Menara saya sudah memuat unit dari kedua izin. Apa yang terjadi pada gedungnya?'),
  official('Pasal 4 memerintahkan pengambilalihan menara campuran. Ketika Anda menandatangani berita acara, gedung dibongkar, kontrak jenama ditutup, dan lahannya kembali kosong. Anda berhak memilih lahan yang tersedia di distrik ini dan memulai dengan satu izin.'),
  player('Bagaimana dengan biaya pembangunan, proyek belum selesai, dan persediaan saya?'),
  official('Pasal 5 menetapkan ganti rugi dalam mata uang lokal distrik. Lembar penilaian menghitung lahan tambahan, struktur, unit, peningkatan, proyek yang sudah dibayar, dan bonus kontrak yang telah tercapai. Setoran Global yang masih ditahan dan biaya pekerja internasional dalam proyek dikembalikan dalam Global.'),
  official('Persediaan pindah ke cadangan sampai gudang baru memiliki ruang. Cetak biru, riset, dan barang yang bisa digunakan tetap tersimpan. Arsip gedung mencatat bentuk menara dan rincian penilaian agar Anda bisa melihatnya kembali.'),
  player('Baik. Saya mau memeriksa rincian sebelum mengambil keputusan.'),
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
 stage.style.setProperty('--permit-camera',`${(index%3-1)*9}px`);
 const location=el('small',`Kantor Distrik ${district}`,'permit-location');
 const dialog=el('div','','permit-speech');
 dialog.setAttribute('aria-live','polite');
 const officer={avatarId:scene.welcome?'arsitek-lk':'polisi-pr',avatarBackgroundId:scene.welcome?'03':'06'};
 const portrait=avatar(line.speaker==='player'?profile:officer,'large');
 const speech=el('div');
 speech.append(el('strong',line.speaker==='official'?`${scene.official} · ${scene.role}`:'Anda'),el('p',line.text));
 dialog.append(portrait,speech);
 const nav=el('div','','permit-controls');
 const back=permitButton('Sebelumnya',previous);
 back.disabled=index===0;
 const next=permitButton(index===scene.lines.length-1?(scene.welcome?'Pilih izin':'Tinjau penilaian'):'Lanjut bicara',advance,'permit-primary');
 nav.append(back,next,permitButton(scene.welcome?'Lewati ke pilihan':'Lewati ke penilaian',skip,'permit-skip'));
 stage.append(location,dialog,nav);
 return stage;
}

export function permitChoices(selected:BuildingPermit|undefined,choose:(permit:BuildingPermit)=>void){
 const grid=el('div','','permit-choices');
 const options=[
  {id:'mall',unit:'toko4_restoran_keluarga',fallback:'restaurant',text:'Restoran, gerai, hiburan, dan toko berlisensi.'},
  {id:'housing',unit:'home2',fallback:'home2',text:'Apartemen, penatu, dan minimarket lingkungan.'},
 ] as const;
 for(const {id,unit,fallback,text} of options){
  const button=permitButton('',()=>choose(id),'permit-choice');
  button.setAttribute('aria-pressed',String(id===selected));
  const art=el('img');
  const image=roomType(unit)?.asset??roomType(fallback)?.asset;
  if(image){
   art.src=import.meta.env.BASE_URL+'assets/'+image;
   art.alt='';
   button.append(art);
  }
  button.append(el('strong',BUILDING_PERMITS[id]),el('small',text));
  grid.append(button);
 }
 return grid;
}

export function permitArchivePanel(archive:PermitArchive,district:string){
 const section=el('section','','permit-archive');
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
 const add=(label:string,value:string,variant='')=>{
  const amount=el('dd','',variant);
  setMoneyText(amount,value);
  rows.append(el('dt',label,variant),amount);
 };
 add('Perluasan lahan',formatCurrency(c.land,local));
 add('Struktur',formatCurrency(c.structure,local));
 add('Unit terbangun',formatCurrency(c.rooms,local));
 add('Peningkatan unit',formatCurrency(c.upgrades,local));
 add('Proyek berjalan',formatCurrency(c.projects,local));
 add('Bonus jenama tercapai',formatCurrency(c.bonus,local));
 add('Total ganti rugi',formatCurrency(c.local,local),'permit-total');
 if(c.deposit)add('Pengembalian setoran jenama',formatCurrency(c.deposit,GLOBAL_CURRENCY));
 if(archive.workerRefund)add('Pengembalian pekerja internasional',formatCurrency(archive.workerRefund,GLOBAL_CURRENCY));
 section.append(rows);
 return section;
}

export function renderPermitNotice(root:HTMLElement,getView:()=>Projection|null,submit:(op:Record<string,unknown>)=>Promise<boolean>,close:()=>void,errorText:()=>string){
 let beat=0;
 let accept=false;
 let selected:BuildingPermit|undefined;
 let saving=false;
 function draw(error=''){
  const view=getView(),p=view?.me,notice=view?.permitCase;
  if(!view||!p||!notice||view.permitsAt===undefined){close();return;}
  const district=view.districts.find(d=>d.id===p.district)?.name??'';
  root.replaceChildren();
  const status=el('p',error,'permit-status');
  status.setAttribute('role','status');
  if(notice.kind==='unassigned'){
   root.append(el('p','Pilih izin untuk lahan Anda. Fasilitas umum yang sudah dibangun tetap dapat digunakan.'));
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
  root.append(el('h3',accept?'Konfirmasi pengambilalihan':'Penilaian ganti rugi'));
  root.append(permitArchivePanel({identity:p.identity,district:p.district,slot:notice.plot,at:view.now,rooms:b.rooms.length,
   floors:Math.max(0,...heights),heights,compensation:notice.compensation,workerRefund:notice.workerRefund},district));
  const controls=el('div','','permit-controls');
  if(accept){
   root.append(el('p',`Lahan ${notice.plot+1} akan dikosongkan dan segera tersedia bagi pemain lain. Pembongkaran permanen. Saldo lama dan ganti rugi dapat digunakan ketika Anda membuka menara baru di distrik ini.`,'permit-warning'));
   controls.append(permitButton('Kembali ke penilaian',()=>{accept=false;draw();}),permitButton('Ambil ganti rugi & kosongkan lahan',()=>void send({
    action:'claimPermitCompensation',confirm:true,plot:notice.plot,expectedLocal:notice.compensation.local,
    expectedGlobal:notice.compensation.deposit+notice.workerRefund,
   }),'permit-primary'));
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
