import type {regionKey} from './immersion';
import shared from './district-transit-arunika.json';
import regional from './district-transit-regional.json';

export type TransitRegion=ReturnType<typeof regionKey>;
type Ornament=keyof typeof shared.ornamen;
type TransitImage={file:string;width:number;height:number};
type RegionalOrnaments=Partial<Record<Ornament,TransitImage>>;
const regions:Partial<Record<TransitRegion,RegionalOrnaments>>=regional;

const streetSets={
 arunika:shared.variasiAntarLahan as Ornament[][],
 embun:[['pot-pohon','lentera'],['lentera','bangku'],['pot-pohon','bangku','lentera']],
 nirmala:[['lentera','planter-bunga'],['planter-bunga','lentera','bangku'],['lentera','pot-pohon']],
 savana:[['lentera','pot-pohon'],['bangku','lentera'],['lentera','planter-bunga']],
 cakrawala:[['pot-pohon','lentera'],['bangku','lentera','planter-bunga'],['lentera','pot-pohon','bangku']],
 pendar:[['lentera','planter-bunga'],['bangku','lentera'],['pot-pohon','lentera','bangku']],
} satisfies Record<TransitRegion,Ornament[][]>;

export const transitTrains=shared.kereta;

export function transitImage({file,width,height}:TransitImage,region:TransitRegion='arunika'){
 const image=document.createElement('img');
 image.src=`${import.meta.env.BASE_URL}assets/district-transit/${region}/${file}`;
 image.width=width;
 image.height=height;
 image.alt='';
 image.draggable=false;
 return image;
}

export function transitOrnamentImage(name:Ornament,region:TransitRegion){
 const variant=regions[region]?.[name];
 return variant?transitImage(variant,region):transitImage(shared.ornamen[name]);
}

export function transitProp(name:Ornament,region:TransitRegion){
 const prop=document.createElement('span');
 prop.className='district-transit-prop is-'+name;
 prop.append(transitOrnamentImage(name,region));
 if(name in shared.titikCahayaRelatif){
  const [x,y]=region==='pendar'&&name==='lentera'?[.77,.25]:shared.titikCahayaRelatif[name as keyof typeof shared.titikCahayaRelatif];
  prop.classList.add('has-lantern');
  prop.style.setProperty('--lantern-x',x*100+'%');
  prop.style.setProperty('--lantern-y',y*100+'%');
 }
 return prop;
}

export function districtStreetProps(index:number,region:TransitRegion){
 const group=document.createElement('div');
 group.className='district-street-props';
 group.setAttribute('aria-hidden','true');
 const groups=streetSets[region];
 group.append(...groups[index%groups.length].map(name=>transitProp(name,region)));
 return group;
}
