import {GROUPS,LABELS,profile,type Group} from './economy';
import {marketOpportunity,marketShare,type DistrictMarket} from './district-market';
import {avatar,showPublicProfile} from './player-identity-ui';
import {CATALOG} from './catalog';
import {RESIDENT_PROFILES,type ResidentProfile} from './tower-operations';
import './district-market.css';
const el=(tag:string,text?:string,cls?:string)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
const fmt=(n:number)=>n.toLocaleString('id-ID',{maximumFractionDigits:1});
const percent=(n:number|null)=>n===null?'—':`${fmt(n)}%`;
let group:Group='food';
export function selectMarketGroup(value:Group){group=value;}
export function renderDistrictMarket(root:HTMLElement,market:DistrictMarket|null,ownId:string,online:boolean){
 const page=el('section',undefined,'district-market-page');root.append(page);
 const title=el('h3',online?'Persaingan usaha distrik':'Analisis pasar gedung uji');page.append(title,el('p',online?'Penduduk berbelanja di seluruh distrik. Usaha sejenis berbagi permintaan yang sama; harga, kualitas, kenyamanan, kapasitas dan segmen pelanggan memengaruhi pembagian transaksi.':'Mode lokal hanya memiliki satu gedung, tidak ada pesaing rekaan.','market-muted'));
 if(!market){page.append(el('p','Belum tersedia laporan pasar. Tunggu satu penutupan hari virtual setelah pembaruan server.','market-muted'));return;}
 page.append(el('small',`Laporan terakhir: ${new Date(market.at).toLocaleString('id-ID')} · bukan transaksi waktu nyata`,'market-muted'));
 const data=market.market;const summary=el('div',undefined,'market-summary');const totals=GROUPS.reduce((a,k)=>({demand:a.demand+(data[k]?.demand??0),sold:a.sold+(data[k]?.sold??0)}),{demand:0,sold:0});const own=market.sellers.find(s=>s.id===ownId);const ownSold=own?GROUPS.reduce((a,k)=>a+own.groups[k].sold,0):null;
 for(const [label,value] of [['Permintaan distrik',fmt(totals.demand)],['Terpenuhi',percent(marketShare(totals.sold,totals.demand))],['Pangsa Anda',ownSold===null?'—':percent(marketShare(ownSold,totals.sold))]]){const item=el('div');item.append(el('small',label),el('strong',value));summary.append(item);}page.append(summary);
 if(market.life){
  const life=market.life,stats=el('div',undefined,'market-summary');
  page.append(el('h3','Hunian dan pekerjaan distrik'),stats);
  for(const [profile,definition] of Object.entries(RESIDENT_PROFILES)){
   const item=el('div');
   item.append(el('small',definition.label),el('strong',fmt(life.profiles[profile as ResidentProfile]??0)));
   stats.append(item);
  }
  page.append(el('p',`Layanan mal memberi hingga +${life.interest}% minat sewa. ${fmt(life.complaints)} penghuni mengeluh dan ${fmt(life.departures)} pindah saat perpanjangan.`,'market-muted'),
   el('p',`${fmt(life.jobs)} posisi kosong · ${fmt(life.agency)} posisi diisi pegawai agensi.`,'market-muted'));
 }
 const heading=el('h3','Peluang & kejenuhan pasar');page.append(heading);const selector=el('div',undefined,'market-category-list');page.append(selector);const detail=el('section',undefined,'market-category-detail');page.append(detail);
 const renderDetail=()=>{detail.replaceChildren();const m=data[group];if(!m){detail.append(el('p','Belum ada data kategori ini.'));return;}const o=marketOpportunity(m);detail.append(el('h3',LABELS[group]));const s=el('div',undefined,'market-summary');for(const [label,value] of ([['Permintaan',m.demand],['Kapasitas',m.capacity],['Terjual',m.sold]] as const)){const n=el('div');n.append(el('small',label),el('strong',fmt(value)));s.append(n);}detail.append(s);
 const note=o.kind==='no-demand'?'Belum ada permintaan. Menambah usaha tidak menjamin pelanggan.':o.shortage>0?`Kapasitas kurang ${fmt(o.shortage)} transaksi. Peluang ekspansi jika warga mampu membeli.`:o.unmet>0?`Masih ada ${fmt(o.unmet)} kebutuhan tidak terpenuhi meski kapasitas cukup. Periksa harga dan daya beli; menambah toko belum tentu membantu.`:'Permintaan saat ini terpenuhi. Usaha baru akan berbagi pelanggan dengan usaha yang sudah ada.';
 detail.append(el('p',note,'market-advice'),el('p',`Kapasitas tak terpakai: ${fmt(o.idle)} · Pemanfaatan: ${percent(o.utilization)}`,'market-muted'));
 if(!market.complete)detail.append(el('p','Rincian anggota belum lengkap atau ada anggota yang keluar setelah laporan. Pangsa tetap memakai total transaksi distrik, tidak dinormalisasi ulang.','market-muted'));
 const ranked=market.sellers.filter(a=>a.groups[group].outlets>0).sort((a,b)=>b.groups[group].sold-a.groups[group].sold||a.identity.name.localeCompare(b.identity.name));
 detail.append(el('h3',online?'Peringkat pangsa pasar':'Usaha Anda'));if(online&&own&&m.sold>0){const rival=ranked.find(p=>p.id!==ownId),a=own.groups[group];if(rival){const other=rival.groups[group].sold,delta=a.sold-other;detail.append(el('p',`${rival.identity.name} · ${percent(marketShare(other,m.sold))} pangsa. ${a.outlets===0?'Anda belum membuka usaha kategori ini.':delta===0?'Anda berada pada posisi seri.':delta>0?`Anda unggul ${fmt(delta)} transaksi.`:`Anda tertinggal ${fmt(-delta)} transaksi.`}`,'market-rival-note'));}}if(!ranked.length)detail.append(el('p','Belum ada usaha aktif dengan laporan kategori ini.','market-muted'));
 for(const p of ranked){const mOwn=p.groups[group],share=marketShare(mOwn.sold,m.sold),rank=ranked.findIndex(x=>x.groups[group].sold===mOwn.sold)+1;const line=el('div',undefined,'market-seller'+(p.id===ownId?' mine':''));const button=el('button') as HTMLButtonElement;button.type='button';button.className='market-seller-name';button.append(avatar(p.playerProfile),el('span',`${p.identity.name}${p.id===ownId?' · Anda':''}`));button.onclick=()=>showPublicProfile(p.playerProfile,p.identity.name,`${LABELS[group]} · ${fmt(mOwn.sold)} transaksi · pangsa ${percent(share)} · ${p.population} penghuni`);const info=el('div',undefined,'market-seller-info');info.append(button,el('small',`${mOwn.outlets} usaha · ${fmt(mOwn.sold)}/${fmt(mOwn.capacity)} transaksi · Indeks harga ${mOwn.capacity?fmt(100*mOwn.priceWeight/mOwn.capacity):'—'}`));const track=el('div',undefined,'market-share-track');const fill=el('span');fill.style.width=`${Math.max(0,Math.min(100,share??0))}%`;fill.style.background=p.identity.color;track.append(fill);info.append(track);line.append(el('strong',m.sold>0?`#${rank}`:'—','market-rank'),info,el('strong',percent(share),'market-share'));detail.append(line);}
 detail.append(el('p','Indeks harga 100 = harga dasar jenis ruangan; 80 = rata-rata 20% lebih murah. Indeks ditimbang kapasitas, bukan laba. Pangsa dihitung berdasarkan jumlah transaksi, bukan pendapatan.','market-muted'));
 if(own){const a=own.groups[group];detail.append(el('h3','Pelanggan usaha Anda'));const classes=el('div',undefined,'market-summary');for(const [i,label] of ['Dasar','Menengah','Premium'].entries()){const col=el('div');col.append(el('small',label),el('strong',fmt(a.classSales[i])));classes.append(col);}detail.append(classes);}
 if(o.shortage>0){const examples=CATALOG.filter(t=>t.kind==='business'&&!profile(t).office&&profile(t).group===group).sort((a,b)=>a.width-b.width).slice(0,4);detail.append(el('p',`Contoh fasilitas: ${examples.map(t=>t.name).join(', ')}. Ketersediaan mengikuti riset dan syarat konstruksi.`,'market-muted'));}
 };
 for(const k of GROUPS){const m=data[k];if(!m)continue;const b=el('button') as HTMLButtonElement;b.type='button';b.dataset.marketGroup=k;b.setAttribute('aria-pressed',String(group===k));const o=marketOpportunity(m);const status=o.kind==='no-demand'?'Belum ada permintaan':o.shortage>0?`Kurang kapasitas ${fmt(o.shortage)}`:o.unmet>0?`Belum terpenuhi ${fmt(o.unmet)}`:m.capacity>m.demand?`Surplus kapasitas ${fmt(m.capacity-m.demand)}`:'Terpenuhi';b.append(el('span',LABELS[k]),el('small',status, o.shortage>0?'market-shortage':'market-muted'));b.onclick=()=>{group=k;selector.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.marketGroup===k)));renderDetail();};selector.append(b);}
 renderDetail();
 const community=el('section',undefined,'market-community');community.append(el('h3','Kehidupan distrik'),el('p','Hunian menyediakan penghuni dan tenaga kerja untuk semua gedung. Usaha menyediakan kebutuhan warga dan pekerjaan. Data berikut menunjukkan peran masing-masing gedung, bukan pelacakan perjalanan individu.','market-muted'));
 for(const p of [...market.sellers].sort((a,b)=>b.population-a.population||a.identity.name.localeCompare(b.identity.name))){const sold=GROUPS.reduce((n,k)=>n+p.groups[k].sold,0),line=el('div',undefined,'market-community-row');line.append(avatar(p.playerProfile),el('strong',p.identity.name+(p.id===ownId?' · Anda':'')),el('small',`${fmt(p.population)} jiwa · ${fmt(p.employed)}/${fmt(p.jobs)} pekerjaan terisi · ${fmt(sold)} transaksi`));community.append(line);}page.append(community);
}
