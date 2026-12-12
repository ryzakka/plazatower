// Read-only preflight. Compile the catalogue to obtain actual paths rather than
// guessing from filenames; also scan literal UI references and dynamic textures.
import {existsSync,readFileSync,readdirSync,mkdtempSync,rmSync,writeFileSync,statSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {tmpdir} from 'node:os';
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
const root=process.cwd(), dir=mkdtempSync(join(tmpdir(),'plaza-asset-check-'));
const references=new Set();const add=p=>references.add(p.replace(/^\/?assets\//,''));
function imageSize(image,webp){
 if(!webp){
  return image.length>=24&&image.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))
   ?[image.readUInt32BE(16),image.readUInt32BE(20)]:[];
 }
 if(image.length<30||image.toString('ascii',0,4)!=='RIFF'||image.toString('ascii',8,12)!=='WEBP')return [];
 const chunk=image.toString('ascii',12,16);
 if(chunk==='VP8X')return [image.readUIntLE(24,3)+1,image.readUIntLE(27,3)+1];
 if(chunk==='VP8L'&&image[20]===0x2f){
  const bits=image.readUInt32LE(21);
  return [(bits&0x3fff)+1,((bits>>>14)&0x3fff)+1];
 }
 if(chunk==='VP8 '&&image.readUIntLE(23,3)===0x2a019d)
  return [image.readUInt16LE(26)&0x3fff,image.readUInt16LE(28)&0x3fff];
 return [];
}
try{
 const tsc=join(root,'node_modules/typescript/bin/tsc');
 if(!existsSync(tsc))throw Error('TypeScript belum terpasang. Jalankan npm install terlebih dahulu.');
 execFileSync(process.execPath,[tsc,'--strict','--target','ES2022','--module','commonjs','--skipLibCheck','--outDir',dir,'src/catalog.ts','src/transport-style.ts','src/resources.ts','src/inventory-item-icons.ts','src/pack-catalog.ts','src/activity-icons.ts','src/exterior-layout.ts','src/facade-catalog.ts','src/status-bubble-assets.ts','src/ui-icon-catalog.ts','src/tower-shutters.ts','src/district-facade.ts','src/unit-art.ts'],{stdio:'inherit'});
 writeFileSync(join(dir,'package.json'),'{"type":"commonjs"}');const require=createRequire(import.meta.url);
 const {CATALOG,STRUCTURE_ASSET}=require(join(dir,'catalog.js'));
 const {PUBLIC_LIFT_TEXTURES,TRANSPORT_TEXTURES}=require(join(dir,'transport-style.js'));
 const transportVariants=[...Object.values(TRANSPORT_TEXTURES),...Object.values(PUBLIC_LIFT_TEXTURES)];
 for(const room of CATALOG)add(room.asset);add(STRUCTURE_ASSET);for(const p of transportVariants)add(p);
 const {PACK_OFFERS,GOLD_PACK_ART}=require(join(dir,'pack-catalog.js'));
 for(const pack of Object.values(PACK_OFFERS))add(pack.asset);
 add(GOLD_PACK_ART);
 const {BUILDING_EFFECT_ICONS,LICENSE_STAGE_ICONS,RESEARCH_ACTIVITY_ICON,SHIPMENT_ICON}=require(join(dir,'activity-icons.js'));
 for(const path of [...Object.values(BUILDING_EFFECT_ICONS),...Object.values(LICENSE_STAGE_ICONS),RESEARCH_ACTIVITY_ICON,SHIPMENT_ICON])add(path);
 const {GAME_ICONS}=require(join(dir,'ui-icon-catalog.js'));
 const {ARUNIKA_FACADE_ASSET,ARUNIKA_MATERIALS_ASSET}=require(join(dir,'district-facade.js'));
 const {ARUNIKA_INTERIOR_ASSET,PAINTED_OTHER_UNITS,PAINTED_STOREFRONTS}=require(join(dir,'district-interiors.js'));
 const {classicUnitArt}=require(join(dir,'unit-art.js'));
 add(ARUNIKA_FACADE_ASSET);
 add(ARUNIKA_INTERIOR_ASSET);
 add(ARUNIKA_MATERIALS_ASSET);
 const [wallWidth,wallHeight]=imageSize(readFileSync(join(root,'public/assets',ARUNIKA_MATERIALS_ASSET)),true);
 if(wallWidth!==384||wallHeight!==128)throw Error('Ukuran tekstur dinding Arunika harus 384 × 128 piksel.');
 const paintedStores=new Set(PAINTED_STOREFRONTS);
 for(const id of [...paintedStores,...PAINTED_OTHER_UNITS]){
  const room=CATALOG.find(room=>room.id===id);
  if(!room||(room.kind==='business')!==paintedStores.has(id))throw Error(`Aset ilustrasi tidak terhubung ke jenis unit yang sesuai: ${id}`);
  const classic=classicUnitArt(room.asset);
  if(!classic)throw Error(`Ilustrasi lawas belum terdaftar untuk ${id}`);
  add(classic);
  for(const artwork of [room.asset,classic]){
   const path=join(root,'public/assets',artwork);
   if(!existsSync(path))continue;
   const webp=artwork.endsWith('.webp');
   const [width,height]=imageSize(readFileSync(path),webp);
   const cellSize=webp?256:128;
   if(width!==cellSize*room.width||height!==cellSize*(room.height??1))
    throw Error(`Ukuran ilustrasi unit tidak sesuai petak: ${artwork}`);
  }
 }
 for(const path of transportVariants){
  const classic=classicUnitArt(path);
  if(!classic)throw Error(`Varian transportasi lawas belum terdaftar: ${path}`);
  add(classic);
  const files=[path,classic].map(artwork=>join(root,'public/assets',artwork));
  if(!files.every(existsSync))continue;
  const [[width,height],[classicWidth,classicHeight]]=files.map(file=>imageSize(readFileSync(file),false));
  if(!width||!height||width!==classicWidth||height!==classicHeight)
   throw Error(`Ukuran varian transportasi berbeda dari aset lawas: ${path}`);
 }
 for(const path of Object.values(GAME_ICONS))add(path);
 for(const [,key] of readFileSync('index.html','utf8').matchAll(/\bdata-game-icon="([\w-]+)"/g)){
  if(!Object.hasOwn(GAME_ICONS,key))throw Error('Ikon antarmuka tidak terdaftar: '+key);
 }
 const {BUILDING_EFFECTS}=require(join(dir,'building-effect-shop.js'));
 for(const effect of Object.values(BUILDING_EFFECTS))add(effect.icon);
 const {BILLBOARD_MODELS,brandBanner}=require(join(dir,'exterior-catalog.js'));
 const {STREET_SIGN_POSTERS}=require(join(dir,'exterior-layout.js'));
 const {LICENSED_STORES}=require(join(dir,'specialty-stores.js'));
 for(const model of BILLBOARD_MODELS){add(model.blank);add(model.frame);}
 for(const poster of Object.values(STREET_SIGN_POSTERS))add(poster);
 for(const store of LICENSED_STORES){
  const banner=brandBanner(store.id);
  if(!banner)throw Error('Pemetaan banner jenama hilang: '+store.id);
  add(banner);
 }
 const {FACADE_MODULES}=require(join(dir,'facade-catalog.js'));
 const facadeManifest=JSON.parse(readFileSync(join(root,'public/assets/exterior/facades/manifest.json'),'utf8'));
 if(FACADE_MODULES.length!==facadeManifest.assets.length)throw Error('Jumlah modul fasad berbeda dari manifest.');
 for(const module of FACADE_MODULES){
  const entry=facadeManifest.assets.find(entry=>entry.id===module.id);
  if(!entry||entry.category!==module.category||entry.cells[0]!==module.width||entry.cells[1]!==module.height
   ||module.asset!==`exterior/facades/${entry.asset}`)throw Error('Data modul fasad berbeda dari manifest: '+module.id);
  const png=readFileSync(join(root,'public/assets',module.asset));
  if(png.readUInt32BE(16)!==128*module.width||png.readUInt32BE(20)!==128*module.height)
   throw Error('Ukuran gambar fasad tidak sesuai: '+module.id);
  add(module.asset);
 }
 const {SHUTTER_SHEETS,SHUTTER_COLUMNS,SHUTTER_ROWS,SHUTTER_FRAME_HEIGHT}=require(join(dir,'tower-shutters.js'));
 for(const {path,frameWidth} of SHUTTER_SHEETS){
  const png=readFileSync(join(root,'public/assets',path));
  if(png.readUInt32BE(16)!==frameWidth*SHUTTER_COLUMNS||png.readUInt32BE(20)!==SHUTTER_FRAME_HEIGHT*SHUTTER_ROWS)
   throw Error('Ukuran spritesheet pintu gulung tidak sesuai: '+path);
  add(path);
 }
 const {INVENTORY_ICON_GROUPS}=require(join(dir,'inventory-icon-catalog.js'));
 const {INVENTORY_ICON_PATHS,inventoryItemIcon}=require(join(dir,'inventory-item-icons.js'));
 const {merchandise}=require(join(dir,'resources.js'));
 const iconIds=Object.values(INVENTORY_ICON_GROUPS).flat();
 if(iconIds.length!==INVENTORY_ICON_PATHS.size)throw Error('ID ikon inventaris ganda.');
 const iconFiles=new Set(INVENTORY_ICON_PATHS.values());
 const iconHashes=new Map();
 const iconRoot=resolve(root,'public/assets/inventory-items');
 for(const group of readdirSync(iconRoot,{withFileTypes:true})){
  if(!group.isDirectory())throw Error('Berkas ikon di luar kelompok: '+group.name);
  for(const file of readdirSync(join(iconRoot,group.name))){
   const path=`inventory-items/${group.name}/${file}`;
   if(!iconFiles.has(path))throw Error('Ikon inventaris tidak terpetakan: '+path);
   const hash=createHash('sha256').update(readFileSync(resolve(root,'public/assets',path))).digest('hex');
   const duplicate=iconHashes.get(hash);
   if(duplicate)throw Error('Isi ikon inventaris ganda: '+duplicate+' dan '+path);
   iconHashes.set(hash,path);
  }
 }
 for(const [id,path] of INVENTORY_ICON_PATHS){
  if(inventoryItemIcon(id)!==path)throw Error('Pemetaan ikon menimpa ID inventaris: '+id);
  add(path);
 }
 const products=new Set(CATALOG.flatMap(room=>(merchandise(room.id)?.products??[]).map(product=>product.id)));
 for(const sku of products)add(inventoryItemIcon(sku));
 console.log(`Ikon inventaris: ${iconFiles.size} ID unik · Barang aktif: ${products.size}`);

 for(const f of ['index.html',...readdirSync('src').filter(n=>/\.(css|ts)$/.test(n)).map(n=>'src/'+n)]){
  const content=readFileSync(f,'utf8');for(const m of content.matchAll(/(?:\/assets\/|\basset\(['"])([^'"`\s)]+\.(?:png|webp|jpe?g|svg|woff2?|mp3|ogg|wav))/gi))if(!m[1].includes('${'))add(m[1]);
 }
 const main=readFileSync('src/main.ts','utf8');
 // Explicitly resolve loop-generated references in the Phaser preloader.
 for(let i=0;i<6;i++)add('paket_transportasi_vertikal/standar/lift/biasa/frame/pintu_0'+i+'.png');
 for(const [prefix,suffix,anchor] of [['paket_dasar_lantai_1_blok_22/128x128/','.png',"this.load.image('floor-'"],['paket_ui_apartemen_jilid5/penanda/','.png',"this.load.image('marker-'"],['paket_partikel_apartemen_vol1/spritesheet_64/','.png',"this.load.spritesheet('fx-'"],['paket_ui_apartemen_jilid2_HUD/ikon/','.png',"this.load.image('thought-'"]]){
  const end=main.indexOf(anchor);const start=main.lastIndexOf('for(const n of [',end);if(start<0||end<0)throw Error('Tidak dapat membaca daftar aset '+prefix);for(const m of main.slice(start,end).matchAll(/'([^']+)'/g))add(prefix+m[1]+suffix);
 }
 for(const n of ['arunika','embun','nirmala','savana','cakrawala']){for(const k of ['icon','logo'])add(`immersion/${k}-${n}.webp`);for(const k of ['far','grove','grass','island'])add(`immersion/${k}-${n}.png`);}for(const k of ['soil','paving','road','clouds','lamp','car-0','car-1'])add(`immersion/${k}.png`);
 for(const p of ['arsitek','dokter','koki','polisi','profesor'])for(const suffix of ['lk','pr']){add(`player/portrait/avatar-${p}-${suffix}.webp`);add(`player/display/portrait/avatar-${p}-${suffix}.webp`);}for(let i=1;i<=10;i++){add(`player/background/avatarbg-${String(i).padStart(2,'0')}.webp`);add(`player/display/background/avatarbg-${String(i).padStart(2,'0')}.webp`);}
 const {BUBBLE_ICONS,BUBBLE_FRAMES}=require(join(dir,'status-bubble-assets.js'));
 for(const icon of BUBBLE_ICONS)add(`status-bubbles/icons/${icon}.png`);
 for(const frame of Object.values(BUBBLE_FRAMES))add(`status-bubbles/frames/${frame}.png`);
 const missing=[...references].filter(p=>{const file=resolve(root,'public/assets',p);return !existsSync(file)||!statSync(file).isFile()||statSync(file).size===0;}).sort();
 console.log(`Katalog: ${CATALOG.length} · Referensi gambar/audio/font yang diperiksa: ${references.size} · Hilang/kosong: ${missing.length}`);
 if(missing.length){for(const p of missing)console.error('HILANG '+p);process.exitCode=1;}else console.log('OK Semua referensi yang diperiksa tersedia.');
 console.log('Catatan: pemeriksaan keberadaan berkas; bukan validasi rendering, dimensi, atau seluruh path dinamis. Tidak mengubah data.');
}catch(e){console.error(e.message);process.exitCode=1;}finally{rmSync(dir,{recursive:true,force:true});}
