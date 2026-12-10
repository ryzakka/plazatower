import {OPERATIONS_OFFICE,TECHNICIAN_WORKSHOP,type RoomType} from './catalog.ts';
import {facility} from './facilities.ts';
import {roomProfile} from './room-profile.ts';

export const FACILITY_CATEGORIES={
 housing:'Hunian',business:'Usaha',public:'Fasilitas umum',relaxation:'Taman & relaksasi',
 operations:'Operasional',access:'Akses',transport:'Transportasi',
} as const;
export const BUSINESS_CATEGORIES={
 food:'Kuliner',daily:'Kebutuhan harian',shopping:'Belanja & gaya hidup',
 health:'Kesehatan',services:'Jasa & kantor',leisure:'Hiburan & pendidikan',
} as const;
export const OPERATION_CATEGORIES={
 power:'Kelistrikan',water:'Pengairan',clean:'Kebersihan',security:'Keamanan',logistics:'Logistik',staff:'Petugas gedung',
} as const;
type Category=keyof typeof FACILITY_CATEGORIES;
type Classification=
 |{category:'business';subcategory:keyof typeof BUSINESS_CATEGORIES}
 |{category:'operations';subcategory:keyof typeof OPERATION_CATEGORIES}
 |{category:Exclude<Category,'business'|'operations'>;subcategory?:undefined};

export function classifyFacility(t:RoomType):Classification{
 const support=facility(t);
 if(support?.kind==='transit')return {category:'transport'};
 if(support)return {category:'operations',subcategory:'logistics'};
 if(t.kind==='lift'||t.kind==='stairs'||t.kind==='escalator')return {category:'access'};
 if(t.kind==='entry'||/_(?:[^_]*_)?(?:toilet|informasi)(?:_|$)/.test(t.id))return {category:'public'};
 if(t.kind==='utility'){
  if(t.id===OPERATIONS_OFFICE||t.id===TECHNICIAN_WORKSHOP)return {category:'operations',subcategory:'staff'};
  const subcategory=t.id==='water'?'water':t.id==='security'?'security':t.id==='clean'||/sampah|incinerator|daur_ulang/.test(t.id)?'clean':'power';
  return {category:'operations',subcategory};
 }
 if(t.kind==='business'){
  const p=roomProfile(t);
  const subcategory=p.office?'services':p.group==='luxury'?'shopping':p.group;
  return {category:'business',subcategory};
 }
 return {category:t.kind};
}

export function facilityCategoryName(t:RoomType){
 const {category,subcategory}=classifyFacility(t);
 const sub=category==='business'?BUSINESS_CATEGORIES[subcategory]
  :category==='operations'?OPERATION_CATEGORIES[subcategory]:undefined;
 return sub?`${FACILITY_CATEGORIES[category]} · ${sub}`:FACILITY_CATEGORIES[category];
}

export function facilityTheme(t:RoomType){
 const {category,subcategory}=classifyFacility(t);
 if(category==='business')return BUSINESS_CATEGORIES[subcategory];
 if(category==='housing'||category==='operations'||category==='relaxation')return FACILITY_CATEGORIES[category];
 return '';
}
