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
] as const;

export type FacadeId=(typeof catalog)[number][0];
export type FacadeModule={id:FacadeId;name:string;category:FacadeCategory;width:number;height:number;price:number;asset:string};
export const FACADE_MODULES:readonly FacadeModule[]=catalog.map(([id,name,category,width,height,price])=>({
 id,name,category,width,height,price,asset:`exterior/facades/${id}.png`,
}));
const modules=new Map<string,FacadeModule>(FACADE_MODULES.map(module=>[module.id,module]));
export const facadeModule=(id:unknown)=>typeof id==='string'?modules.get(id):undefined;
