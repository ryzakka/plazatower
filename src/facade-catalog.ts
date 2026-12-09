export const FACADE_CATEGORIES={
 material:'Bahan dinding',glass:'Panel kaca',trim:'Lis antarlantai',
 canopy:'Kanopi',light:'Lampu',planter:'Balkon tanaman',
} as const;
export type FacadeCategory=keyof typeof FACADE_CATEGORIES;

const catalog=[
 ['dinding-bata-terakota','Bata Terakota','material',1,1,160],
 ['dinding-batu-kapur','Batu Kapur','material',1,1,220],
 ['dinding-beton','Beton Abu','material',1,1,120],
 ['dinding-logam-hijau','Panel Logam Hijau','material',1,1,260],
 ['kaca-bening-1x1','Kaca Bening','glass',1,1,145],
 ['kaca-gelap-1x1','Kaca Gelap','glass',1,1,175],
 ['kaca-rangka-perunggu-1x1','Kaca Rangka Perunggu','glass',1,1,185],
 ['kaca-lebar-2x1','Kaca Lebar','glass',2,1,280],
 ['kaca-vertikal-1x2','Kaca Vertikal','glass',1,2,310],
 ['lis-batu-1x1','Lis Batu','trim',1,1,55],
 ['lis-logam-1x1','Lis Logam','trim',1,1,90],
 ['lis-art-deco-2x1','Lis Art Deco','trim',2,1,150],
 ['kanopi-kain-2x1','Kanopi Kain','canopy',2,1,320],
 ['kanopi-perunggu-2x1','Kanopi Perunggu','canopy',2,1,440],
 ['lampu-lentera-1x1','Lampu Lentera','light',1,1,105],
 ['lampu-panel-1x1','Lampu Panel','light',1,1,95],
 ['balkon-tanaman-1x1','Balkon Tanaman','planter',1,1,180],
 ['balkon-tanaman-lebar-2x1','Balkon Tanaman Lebar','planter',2,1,330],
 ['dinding-kayu-jati','Kayu Jati','material',1,1,240],
 ['dinding-plester-gading','Plester Gading','material',1,1,135],
 ['dinding-bata-arang','Bata Arang','material',1,1,195],
 ['dinding-ubin-giok','Ubin Giok','material',1,1,280],
 ['kaca-jalusi-tropis-1x1','Kaca Jalusi Tropis','glass',1,1,165],
 ['kaca-lengkung-klasik-1x1','Kaca Lengkung Klasik','glass',1,1,215],
 ['kaca-pabrik-panoramik-3x1','Kaca Pabrik Panoramik','glass',3,1,425],
 ['kaca-atrium-emas-2x2','Kaca Atrium Emas','glass',2,2,620],
 ['lis-jati-1x1','Lis Jati','trim',1,1,65],
 ['lis-ukir-gading-2x1','Lis Ukir Gading','trim',2,1,155],
 ['lis-baja-keling-1x1','Lis Baja Paku Keling','trim',1,1,90],
 ['lis-geometri-emas-3x1','Lis Geometri Emas','trim',3,1,235],
 ['kanopi-atap-tropis-2x1','Kanopi Atap Tropis','canopy',2,1,350],
 ['kanopi-portiko-klasik-2x1','Kanopi Portiko Klasik','canopy',2,1,420],
 ['kanopi-baja-gelombang-2x1','Kanopi Baja Gelombang','canopy',2,1,365],
 ['kanopi-kipas-art-deco-2x1','Kanopi Kipas Art Deco','canopy',2,1,495],
 ['lampu-anyaman-bambu-1x1','Lampu Anyaman Bambu','light',1,1,120],
 ['lampu-bola-opal-1x1','Lampu Bola Opal','light',1,1,140],
 ['lampu-sangkar-baja-1x1','Lampu Sangkar Baja','light',1,1,125],
 ['lampu-tiga-tabung-1x1','Lampu Tiga Tabung','light',1,1,165],
 ['balkon-monstera-2x1','Balkon Monstera','planter',2,1,335],
 ['balkon-lavender-1x1','Balkon Lavender','planter',1,1,235],
 ['balkon-palung-baja-2x1','Balkon Palung Baja','planter',2,1,345],
 ['balkon-anggrek-emas-2x1','Balkon Anggrek Emas','planter',2,1,440],
] as const;

export type FacadeId=(typeof catalog)[number][0];
export type FacadeModule={id:FacadeId;name:string;category:FacadeCategory;width:number;height:number;price:number;asset:string};
export const FACADE_MODULES:readonly FacadeModule[]=catalog.map(([id,name,category,width,height,price])=>({
 id,name,category,width,height,price,asset:`exterior/facades/${id}.png`,
}));
const modules=new Map<string,FacadeModule>(FACADE_MODULES.map(module=>[module.id,module]));
export const facadeModule=(id:unknown)=>typeof id==='string'?modules.get(id):undefined;
