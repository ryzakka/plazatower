import {setMoneyText} from './currency-ui';
import {districtCurrency,formatCurrency} from './currency';
import {gameIcon,gameImage,type GameIcon} from './building-ui';
import {PROJECTS,PROJECT_VALUE_SCALE,PROJECT_DESIGNS,describeDesign,projectDesign,projectTarget,type ProjectKind} from './district-projects';
import {avatar} from './player-identity-ui';
import type {Projection} from './world';
import './district-projects.css';

const icons:Record<ProjectKind,GameIcon>={park:'relax',monument:'district',library:'overview'};
const fmt=(n:number)=>n.toLocaleString('id-ID');
const timeLabel=(milliseconds:number)=>{
 const seconds=Math.max(0,Math.ceil(milliseconds/1000));
 return `${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`;
};
const make=<T extends keyof HTMLElementTagNameMap>(tag:T,label?:string,cls?:string)=>{
 const e=document.createElement(tag);
 if(label!==undefined)setMoneyText(e,label);
 if(cls)e.className=cls;
 return e;
};
const act=(label:string,run:()=>void)=>{
 const b=make('button',label,'secondary');b.type='button';b.onclick=run;return b;
};
export const projectAsset=(kind:ProjectKind,variant:string)=>`district-projects/${kind}/${variant}.png`;
export function landmarkImage(kind:ProjectKind,variant:string){
 const img=gameImage(projectAsset(kind,variant),'district-project-sprite');
 img.loading='lazy';
 return img;
}

type PublicProject=Projection['projects'][number];
function phase(project:PublicProject){
 if(project.complete)return 'complete';
 if(project.ends!==null)return 'building';
 if(project.variant)return 'funding';
 if(project.voteEnds!==undefined)return 'voting';
 return 'idle';
}
type Dispatch=(op:Record<string,unknown>)=>Promise<boolean>;
export function renderProjectShortcuts(root:HTMLElement,v:Projection|null,open:(kind:ProjectKind)=>void){
 const current=v?.me?.status==='active'?v.projects.filter(p=>['funding','voting'].includes(phase(p))):[];
 const signature=JSON.stringify(current.map(p=>[p.id,phase(p),p.variant]));
 if(root.dataset.state===signature)return;
 root.dataset.state=signature;
 root.replaceChildren();root.hidden=!current.length;
 for(const p of current){
  const def=PROJECTS.find(def=>def.id===p.id);
  if(!def)continue;
  const b=act('',()=>open(def.id));
  b.append(gameIcon(icons[def.id]),make('span',def.id==='monument'?'Monumen':def.id==='library'?'Pustaka':'Taman','campaign-shortcut-text'));
  if(phase(p)==='voting')b.classList.add('campaign-voting');
  b.setAttribute('aria-label',`${phase(p)==='voting'?'Voting':'Urun daya'} ${def.name.toLowerCase()}`);
  b.title=b.getAttribute('aria-label')!;
  root.append(b);
 }
}

let selected:ProjectKind='monument';
export function selectDistrictProject(kind?:ProjectKind){if(kind)selected=kind;}
export function renderDistrictProjects(root:HTMLElement,view:Projection,dispatch:Dispatch){
 const member=view.me!;
 const currency=districtCurrency(member.district),money=(n:number)=>formatCurrency(n,currency);
 const def=PROJECTS.find(p=>p.id===selected)!;
 const project=view.projects.find(p=>p.id===selected);
 const nav=make('nav',undefined,'campaign-nav');
 nav.setAttribute('aria-label','Jenis proyek distrik');
 for(const item of PROJECTS){
  const b=act(item.id==='library'?'Pustaka':item.id==='park'?'Taman':'Monumen',()=>{
   selected=item.id;renderDistrictProjects(root,view,dispatch);root.querySelector<HTMLElement>('[aria-pressed=true]')?.focus();
  });
  b.prepend(gameIcon(icons[item.id]));b.setAttribute('aria-pressed',String(item.id===selected));nav.append(b);
 }
 const box=make('section',undefined,'campaign-body');
 const oldScroll=root.querySelector('.campaign-designs')?.scrollLeft??0;
 root.replaceChildren(nav,box);
 if(!project){box.append(make('p','Proyek belum tersedia di distrik ini.','manage-note'));return;}
 const state=phase(project),variant=projectDesign(def.id,project.variant);
 const target=projectTarget(def.id),funded=project.fundedLocal??project.funded*PROJECT_VALUE_SCALE;
 const status=make('p',undefined,'campaign-feedback');status.setAttribute('role','status');
 const send=async(op:Record<string,unknown>,button:HTMLButtonElement)=>{
  if(button.disabled)return;
  button.disabled=true;
  try{
   if(!await dispatch({id:project.id,...op}))status.textContent='Perubahan belum tersimpan. Periksa pesan server dan keadaan proyek.';
  }finally{button.disabled=false;}
 };
 const title=make('h3',variant?.name??def.name);
 title.prepend(gameIcon(icons[def.id]));box.append(title);
 if(state==='idle'||state==='voting'){
  if(state==='idle'){
   box.append(make('p','Pilih desain untuk membuka voting distrik selama 5 menit. Jika seri, pilihan pertama di daftar menang.','manage-note'));
   if(project.funded)box.append(make('p',`Dana sebelumnya setara ${money(funded)} dan masuk ke target ini.`,'manage-note'));
  }else{
   const timer=make('strong',timeLabel(project.voteEnds!-view.now),'campaign-clock');
   timer.dataset.campaignEnds=String(project.voteEnds);timer.dataset.campaignCaption='Voting';
   timer.textContent=`Voting · ${timeLabel(project.voteEnds!-view.now)}`;
   const votes=Object.values(project.tally??{}).reduce((n,total)=>n+total,0);
   box.append(timer,make('p',`${fmt(votes)} suara · Pilihan bisa diubah sampai voting ditutup.`,'manage-note'));
  }
  box.append(make('p',`Target urun daya ${money(target)}`,'campaign-target'));
  const grid=make('div',undefined,'campaign-designs');
  for(const design of PROJECT_DESIGNS[def.id]){
   const item=make('article',undefined,'campaign-design');
   item.append(landmarkImage(def.id,design.id),make('strong',design.name),make('small',describeDesign(design)));
   const button=act(state==='idle'?'Buka voting':project.ownVote===design.id?'Pilihan Anda':'Pilih desain',()=>void send({
    action:state==='idle'?'openProjectVote':'voteProject',variant:design.id,
   },button));
   button.setAttribute('aria-label',`${button.textContent} · ${design.name}`);
   if(state==='voting'){
    button.setAttribute('aria-pressed',String(project.ownVote===design.id));
    item.append(make('span',`${fmt(project.tally?.[design.id]??0)} suara`,'campaign-tally'));
   }
   item.append(button);grid.append(item);
  }
  box.append(grid,status);grid.scrollLeft=oldScroll;
  return;
 }
 const hero=make('div',undefined,'campaign-progress');
 if(variant)hero.append(landmarkImage(def.id,variant.id));
 const data=make('div',undefined,'campaign-progress-data');
 if(variant)data.append(make('p',describeDesign(variant),'manage-note'));
 else data.append(make('p',def.description,'manage-note'));
 const tally=Object.entries(project.tally??{}).sort((a,b)=>b[1]-a[1]);
 if(variant&&tally.length){
  const results=make('details',undefined,'campaign-tally-details');
  results.append(make('summary','Hasil voting'));
  for(const [id,total] of tally){
   const design=projectDesign(def.id,id);
   if(design)results.append(make('p',`${design.name} · ${fmt(total)} suara`));
  }
  data.append(results);
 }
 const meter=make('progress');meter.max=target;meter.value=project.complete?target:funded;
 meter.setAttribute('aria-label',`Dana terkumpul untuk ${def.name}`);
 data.append(meter,make('strong',`${money(funded)} / ${fmt(target)}`));
 if(state==='complete')data.append(make('p','Selesai · manfaat aktif untuk distrik.'));
 if(state==='building'){
  const timer=make('p',`Pembangunan · ${timeLabel(project.ends!-view.now)}`,'campaign-clock');
  timer.dataset.campaignEnds=String(project.ends);timer.dataset.campaignCaption='Pembangunan';data.append(timer);
 }
 hero.append(data);box.append(hero);
 if(state==='funding'){
  const left=Math.max(0,target-funded),max=Math.max(0,Math.min(left,member.game.local));
  const form=make('form',undefined,'campaign-form');
  const label=make('label','Jumlah '+currency.code);
  const input=make('input');input.type='number';input.min='1';input.max=String(max);input.step='1';input.required=true;input.disabled=!max;
  input.value=max?String(Math.min(max,1000)):'';
  label.append(input);
  const submit=make('button','Ikut urun daya');submit.type='submit';submit.disabled=!max;
  form.onsubmit=event=>{
   event.preventDefault();
   const amount=input.valueAsNumber;
   if(!Number.isSafeInteger(amount)||amount<1||amount>max)return;
   void send({action:'contributeLocalProject',amount,variant:variant?.id},submit);
  };
  const rest=make('p',`Sisa target ${money(left)} · Saldo Anda ${money(member.game.local)}`,'manage-note');
  form.append(label,submit);box.append(rest,form,status);
 }
 if(project.contributors.length){
  const contributors=make('details',undefined,'campaign-contributors');
  contributors.append(make('summary',`Kontributor · ${fmt(project.contributors.length)} pemain`));
  for(const person of project.contributors){
   const row=make('div',undefined,'release-contributor');
   const amount=[person.localAmount?money(person.localAmount):'',person.amount?`G ${fmt(person.amount)} sebelumnya`:''].filter(Boolean).join(' · ');
   row.append(avatar(person.playerProfile),make('span',person.name),make('strong',amount));
   contributors.append(row);
  }
  box.append(contributors);
 }
}
export function updateProjectCountdowns(now:number){
 for(const e of document.querySelectorAll<HTMLElement>('[data-campaign-ends]')){
  const left=Number(e.dataset.campaignEnds)-now;
  e.textContent=left>0?`${e.dataset.campaignCaption} · ${timeLabel(left)}`:'Menunggu pembaruan server';
 }
}
