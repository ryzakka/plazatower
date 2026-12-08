export const BRAND_LINES={
 computers:{name:'Komputer & laptop',profile:'toko4_toko_elektronik'},
 fashion:{name:'Butik fesyen',profile:'toko4_toko_pakaian'},
 sports:{name:'Toko olahraga',profile:'toko4_toko_sepatu'},
} as const;
export type BrandLine=keyof typeof BRAND_LINES;

const names={
 computers:[['asus_rog','ASUS ROG'],['acer','Acer'],['lenovo','Lenovo'],['msi','MSI'],['hp','HP'],['dell','Dell']],
 fashion:[['chanel','Chanel'],['gucci','Gucci'],['hm','H&M'],['louis_vuitton','Louis Vuitton'],['uniqlo','Uniqlo'],['zara','Zara']],
 sports:[['adidas','Adidas'],['asics','ASICS'],['new_balance','New Balance'],['nike','Nike'],['puma','Puma'],['under_armour','Under Armour']],
} as const;

export const LICENSED_STORES=(Object.keys(names) as BrandLine[]).flatMap(line=>
 names[line].map(([slug,brand])=>({
  id:'license_'+slug,brand,line,name:(line==='fashion'?'Butik ':'Toko ')+brand,
  width:4,kind:'business' as const,asset:`specialty-stores/brand/${slug}.webp`,
 })));
export type LicensedStore=typeof LICENSED_STORES[number];
const byBrand=new Map(LICENSED_STORES.map(store=>[store.id,store]));
export const licensedStore=(id:string)=>byBrand.get(id);
export const licensedStoreIds=(line:BrandLine)=>LICENSED_STORES.filter(store=>store.line===line).map(store=>store.id);

const cuisines=[['indonesia','Indonesia'],['jepang','Jepang'],['prancis','Prancis'],['thailand','Thailand'],['tiongkok','Tiongkok']] as const;
export const NATIONAL_RESTAURANTS=cuisines.flatMap(([country,label])=>
 ([2,4] as const).map(width=>{
  const size=width===2?'kecil':'besar';
  return {
   id:`restoran_spesialis_${country}_${size}`,
   country,name:`Restoran ${label} ${width===2?'Kecil':'Besar'}`,width,
   kind:'business' as const,asset:`specialty-stores/restaurant/${country}_${size}.webp`,
   prerequisite:width===4?`restoran_spesialis_${country}_kecil`:null,
  };
 }));
const byCuisine=new Map(NATIONAL_RESTAURANTS.map(store=>[store.id,store]));
export const nationalRestaurant=(id:string)=>byCuisine.get(id);


export const NIGHT_CAFE={
 id:'paket_kedai_tengah_malam',name:'Kedai Tengah Malam',kind:'business' as const,width:2,
 asset:'paket_aset_toko_2_blok_78/256x128/kedai_kopi.png',
};
