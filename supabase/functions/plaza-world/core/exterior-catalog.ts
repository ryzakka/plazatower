export const EXTERIOR_COLLECTIONS={
 minimal:'Minimalis',
 iron:'Besi berornamen',
 city:'Variasi kota',
};
export type ExteriorCollection=keyof typeof EXTERIOR_COLLECTIONS;
const art=[
 ['01_tempel_dinding','minimal','Tempel dinding',346,619,53,58,true],
 ['02_braket_samping','minimal','Braket samping',464,621,168,59,true],
 ['03_gantung_balok','minimal','Gantung balok',384,716,66,155,true],
 ['04_berdiri_alas','minimal','Berdiri alas',378,744,61,58,false],
 ['05_berdiri_dua_tiang','minimal','Berdiri dua tiang',509,782,123,80,false],
 ['06_gantung_dua_dudukan','minimal','Gantung dua dudukan',331,719,38,161,true],
 ['07_tempel_klasik','iron','Tempel klasik',365,624,73,57,true],
 ['08_braket_liuk','iron','Braket liuk',495,628,197,59,true],
 ['09_gantung_balok_liuk','iron','Gantung balok liuk',381,719,71,150,true],
 ['10_alas_liuk','iron','Alas liuk',373,734,61,59,false],
 ['11_gerbang_liuk','iron','Gerbang liuk',480,820,110,137,false],
 ['12_gantung_liuk_ganda','iron','Gantung liuk ganda',324,694,34,141,true],
 ['13_dinding_batu','city','Dinding batu',512,693,217,107,true],
 ['14_dinding_lampu','city','Dinding lampu',512,723,214,135,true],
 ['15_gantung_liuk_emas','city','Gantung liuk emas',551,748,227,186,true],
 ['16_gantung_panji','city','Gantung panji',563,713,160,152,true],
 ['17_gantung_balok_kayu','city','Gantung balok kayu',488,731,144,171,true],
 ['18_gantung_lentera','city','Gantung lentera',619,790,180,223,true],
 ['19_lentera_ganda','city','Lentera ganda',488,668,114,118,true],
 ['20_mahkota_emas','city','Mahkota emas',476,678,175,126,true],
 ['21_kanopi_kain','city','Kanopi kain',496,718,127,165,true],
 ['22_kanopi_lampu','city','Kanopi lampu',407,693,77,143,true],
 ['23_lampu_biru','city','Lampu biru',410,678,94,128,true],
 ['24_lampu_emas','city','Lampu emas',396,691,80,121,true],
 ['25_dua_tiang_besi','city','Dua tiang besi',525,702,148,95,false],
 ['26_dua_tiang_emas','city','Dua tiang emas',499,725,129,119,false],
 ['27_dua_tiang_kayu','city','Dua tiang kayu',534,691,127,84,false],
 ['28_pilar_batu','city','Pilar batu',643,709,188,101,false],
 ['29_pilar_bata_lentera','city','Pilar bata lentera',585,714,163,104,false],
 ['30_pilar_tanaman','city','Pilar tanaman',619,713,166,109,false],
 ['31_pedestal_tunggal','city','Pedestal tunggal',325,770,32,75,false],
 ['32_pedestal_ganda','city','Pedestal ganda',336,746,37,69,false],
 ['33_pedestal_marquee','city','Pedestal marquee',413,829,76,125,false],
 ['34_pedestal_neon','city','Pedestal neon',379,751,64,79,false],
 ['35_pedestal_lampu','city','Pedestal lampu',363,761,48,88,false],
 ['36_rangka_kayu_tanaman','city','Rangka kayu tanaman',501,735,120,108,false],
] as const;
export const BILLBOARD_MODELS=art.map(([id,collection,name,width,height,x,y,mounted])=>({
 id,collection,name,width,height,x,y,mounted,
 blank:`exterior/signs/${id}-blank.webp`,
 frame:`exterior/signs/${id}-frame.webp`,
}));
export type BillboardModel=typeof BILLBOARD_MODELS[number];
export type BillboardModelId=BillboardModel['id'];
export const BILLBOARD_DEFAULT='05_berdiri_dua_tiang';
export const EXTERIOR_SLOTS={
 transit:'Trotoar dekat halte',
 right:'Trotoar sisi kanan',
 front:'Di depan pintu masuk',
 facadeLeft:'Fasad kiri',
 facadeRight:'Fasad kanan',
};
export type ExteriorSlot=keyof typeof EXTERIOR_SLOTS;
export type ExteriorSettings={model:BillboardModelId;slot:ExteriorSlot};
export const DEFAULT_EXTERIOR:ExteriorSettings={model:BILLBOARD_DEFAULT,slot:'transit'};
const models=new Map<string,BillboardModel>(BILLBOARD_MODELS.map(model=>[model.id,model]));
export const billboardModel=(id:string)=>models.get(id);
export function fitsExteriorSlot(model:BillboardModel,slot:ExteriorSlot){
 return model.mounted===slot.startsWith('facade');
}
export function readExterior(raw:unknown):ExteriorSettings|undefined{
 if(!raw||typeof raw!=='object')return;
 const {model,slot}=raw as Partial<ExteriorSettings>;
 const art=typeof model==='string'?billboardModel(model):undefined;
 if(!art||typeof slot!=='string'||!Object.hasOwn(EXTERIOR_SLOTS,slot)||!fitsExteriorSlot(art,slot))return;
 return {model:art.id,slot};
}

const banners=new Set([
 'asus_rog',
 'acer',
 'lenovo',
 'msi',
 'hp',
 'dell',
 'chanel',
 'gucci',
 'hm',
 'louis_vuitton',
 'uniqlo',
 'zara',
 'adidas',
 'under_armour',
 'new_balance',
 'asics',
 'nike',
 'puma',
]);
export function brandBanner(id:string){
 if(!id.startsWith('license_'))return;
 const name=id.slice('license_'.length);
 if(banners.has(name))return `exterior/banners/${name}.webp`;
}
