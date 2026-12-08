import {INVENTORY_ICON_GROUPS} from './inventory-icon-catalog.ts';

export const CUISINE_LABELS={indonesia:'Indonesia',jepang:'Jepang',prancis:'Prancis',tiongkok:'Tiongkok'} as const;
export type DishCountry=keyof typeof CUISINE_LABELS;
export const DISH_CATEGORIES={main:'Hidangan utama',side:'Camilan & pendamping',dessert:'Hidangan penutup',drink:'Minuman'} as const;
type DishCategory=keyof typeof DISH_CATEGORIES;
type DishId=typeof INVENTORY_ICON_GROUPS[DishCountry][number];
type Dish={id:DishId;label:string;price:number;country:DishCountry;category:DishCategory};

const groups={
 side:[
  'arem_arem','bakwan_sayur','batagor','cilok','lemper_ayam','orek_tempe','perkedel_kentang','pisang_goreng',
  'sambal_goreng_kentang','singkong_goreng','siomay','tahu_bacem','tahu_gejrot','tempe_bacem','tempe_mendoan','ubi_goreng','urap_sayur',
  'gyoza','onigiri','takoyaki','tempura','yakitori',
  'baguette','brioche','charcuterie','chouquettes','croissant','croissant_aux_amandes','escargots','flamiche','foie_gras',
  'galettes_de_pommes_de_terre','gratin_dauphinois','pain_au_chocolat','pain_de_campagne','plateau_de_fromages',
  'akar_teratai','char_siu_bao','cheung_fun','chun_juan','cong_you_bing','gan_bian_si_ji_dou','gua_bao',
  'guotie','har_gow','jiaozi','lo_bak_go','luo_han_zhai','pakcoy_tumis','siu_mai','tahu_goreng_pedas',
  'tahu_telur_pidan','xiao_long_bao','zongzi',
 ],
 dessert:[
  'bubur_kacang_hijau','bubur_sumsum','dadar_gulung','klepon','kue_lapis','nagasari','putu_ayu','rujak_buah','serabi',
  'hanami_dango','taiyaki',
  'canele','creme_brulee','eclairs_au_chocolat','fraisier','gateau_opera','ile_flottante','macarons','madeleines',
  'mille_feuille','mousse_au_chocolat','paris_brest','profiteroles','religieuse','souffle','tarte_au_citron',
  'tarte_aux_fraises','tarte_aux_fruits_rouges','tarte_tatin','dan_tat','douhua','jian_dui','kue_bulan','mango_sago',
  'puding_almond','qingtuan','sup_kacang_merah_tangyuan','tanghulu',
 ],
 drink:['es_campur','es_cendol','es_doger','champagne','vin_blanc','vin_rouge','cincau_hitam','set_teh_tiongkok'],
} as const satisfies Record<Exclude<DishCategory,'main'>,readonly DishId[]>;
const categories=new Map<DishId,DishCategory>();
for(const category of ['side','dessert','drink'] as const){
 for(const id of groups[category])categories.set(id,category);
}

const labels:Partial<Record<DishId,string>>={
 boeuf_bourguignon:'Bœuf bourguignon',canele:'Canelé',creme_brulee:'Crème brûlée',
 eclairs_au_chocolat:'Éclairs au chocolat',flamiche:'Flamiche',galette_complete:'Galette complète',
 gateau_opera:'Gâteau opéra',ile_flottante:'Île flottante',mille_feuille:'Mille-feuille',
 paris_brest:'Paris-Brest',poulet_a_la_creme:'Poulet à la crème',salade_nicoise:'Salade niçoise',
 saumon_en_croute:'Saumon en croûte',souffle:'Soufflé',soupe_a_l_oignon:"Soupe à l’oignon",
 coq_au_vin:'Coq au vin',confit_de_canard:'Confit de canard',blanquette_de_veau:'Blanquette de veau',
 galettes_de_pommes_de_terre:'Galettes de pommes de terre',mousse_au_chocolat:'Mousse au chocolat',
 pain_au_chocolat:'Pain au chocolat',pain_de_campagne:'Pain de campagne',plateau_de_fromages:'Plateau de fromages',
 pot_au_feu:'Pot-au-feu',magret_de_canard:'Magret de canard',
 tarte_au_citron:'Tarte au citron',tarte_aux_fraises:'Tarte aux fraises',tarte_aux_fruits_rouges:'Tarte aux fruits rouges',
 croissant_aux_amandes:'Croissant aux amandes',kung_pao_chicken:'Ayam kung pao',
};
const featured:Record<DishCountry,DishId>={
 indonesia:'nasi_goreng',jepang:'ramen',prancis:'steak_frites',tiongkok:'nasi_goreng_yangzhou',
};
const countries=Object.keys(CUISINE_LABELS) as DishCountry[];
const menus=new Map(countries.map(country=>{
 const first=featured[country];
 const menu=[first,...INVENTORY_ICON_GROUPS[country].filter(id=>id!==first)].map((id):Dish=>({
  id,label:labels[id]??id[0].toUpperCase()+id.slice(1).replaceAll('_',' '),price:5,country,category:categories.get(id)??'main',
 }));
 return [country as string,menu] as const;
}));
const dishes=new Map<string,Dish>([...menus.values()].flat().map(dish=>[dish.id,dish]));
export const restaurantMenu=(country:string)=>menus.get(country);
export const restaurantDish=(id:string)=>dishes.get(id);
