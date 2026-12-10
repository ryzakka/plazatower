import {PORTRAITS,BACKGROUNDS,playerIdentity,portraitPath,backgroundPath,type PlayerIdentity} from './player-identity';
import {presenceBadge} from './player-presence-ui';
import './player-profile.css';

const asset=(path:string)=>import.meta.env.BASE_URL+'assets/'+path;

function img(path:string){
 const element=document.createElement('img');
 element.src=asset(path.replace('player/','player/display/'));
 element.alt='';
 element.decoding='async';
 element.loading='lazy';
 return element;
}

export function avatar(value:unknown,size='small',playerId?:string){
 const profile=playerIdentity(value);
 const portrait=document.createElement('span');
 portrait.className=`player-avatar avatar-${size}`;
 portrait.append(img(backgroundPath(profile.avatarBackgroundId)),img(portraitPath(profile.avatarId)));
 if(playerId)portrait.append(presenceBadge(playerId));
 else portrait.setAttribute('aria-hidden','true');
 return portrait;
}

const portraitLabels=['Arsitek pria','Arsitek wanita','Dokter pria','Dokter wanita','Koki pria','Koki wanita','Petugas keamanan pria','Petugas keamanan wanita','Profesor pria','Profesor wanita'];
const backgroundLabels=['Boulevard kota','Pintu masuk plaza','Taman kota','Gerbang bunga','Hutan','Tepi danau','Teras plaza','Pustaka','Jalan pertokoan','Plaza senja'];

function profileButton(label:string,activate:()=>void){
 const button=document.createElement('button');
 button.type='button';
 button.textContent=label;
 button.onclick=activate;
 return button;
}

type ProfileAction={label:string;run:()=>void;secondary?:boolean};
function openProfile(value:unknown,name:string,stats:string,self:boolean,save?:(profile:PlayerIdentity)=>Promise<boolean>,actions?:ProfileAction[],playerId?:string){
 if(document.getElementById('playerProfileDialog'))return;
 const opener=document.activeElement instanceof HTMLElement?document.activeElement:null;
 const dialog=document.createElement('dialog');
 dialog.id='playerProfileDialog';
 dialog.className='player-profile-dialog';
 dialog.setAttribute('aria-labelledby','playerProfileTitle');
 let profile=playerIdentity(value);
 let saving=false;

 const header=document.createElement('header');
 const title=document.createElement('h2');
 title.id='playerProfileTitle';
 title.tabIndex=-1;
 title.textContent=self?'Profil saya':'Profil pemain';
 const close=profileButton('×',()=>{if(!saving)dialog.close();});
 close.setAttribute('aria-label','Tutup profil');
 header.append(title,close);

 const body=document.createElement('div');
 body.className='player-profile-body';
 const hero=document.createElement('section');
 hero.className='player-profile-hero';
 const portrait=document.createElement('div');
 portrait.className='player-profile-portrait';
 const identity=document.createElement('div');
 const heading=document.createElement('h3');
 heading.textContent=name;
 const facts=document.createElement('ul');
 facts.className='player-profile-facts';
 for(const fact of stats.split(' · ').filter(Boolean)){
  const item=document.createElement('li');
  item.textContent=fact;
  facts.append(item);
 }
 identity.append(heading);
 if(playerId)identity.append(presenceBadge(playerId,true));
 identity.append(facts);
 hero.append(portrait,identity);
 body.append(hero);
 dialog.append(header,body);
 const preview=(current:PlayerIdentity)=>portrait.replaceChildren(avatar(current,'large'));
 preview(profile);
 if(actions?.length){
  const footer=document.createElement('footer');
  for(const action of actions){
   const control=profileButton(action.label,()=>{dialog.close();action.run();});
   if(action.secondary)control.className='secondary';
   footer.append(control);
  }
  dialog.append(footer);
 }

 if(save){
  let draft={...profile};
  let tab:'portrait'|'background'='portrait';
  const editor=document.createElement('section');
  editor.className='player-profile-editor';
  const tabs=document.createElement('nav');
  tabs.className='player-profile-tabs';
  tabs.setAttribute('aria-label','Bagian avatar');
  const fieldset=document.createElement('fieldset');
  fieldset.className='player-profile-options';
  fieldset.id='playerProfileChoices';
  const legend=document.createElement('legend');
  const choices=document.createElement('div');
  choices.className='player-profile-choices';
  fieldset.append(legend,choices);
  const controls={
   portrait:profileButton('Karakter',()=>selectTab('portrait')),
   background:profileButton('Latar',()=>selectTab('background')),
  };
  for(const control of Object.values(controls))control.setAttribute('aria-controls',fieldset.id);
  tabs.append(controls.portrait,controls.background);
  editor.hidden=true;
  editor.append(tabs,fieldset);
  body.append(editor);

  const status=document.createElement('p');
  status.className='player-profile-feedback';
  status.setAttribute('role','status');
  const footer=document.createElement('footer');
  footer.append(status);
  const edit=profileButton('Ubah avatar',()=>{
   draft={...profile};
   status.textContent='';
   setEditing(true);
   selectTab('portrait');
   controls.portrait.focus({preventScroll:true});
  });
  const back=profileButton('Batal',()=>{
   preview(profile);
   status.textContent='';
   setEditing(false);
   edit.focus({preventScroll:true});
  });
  back.className='secondary';
  const submit=profileButton('Simpan avatar',async()=>{
   if(saving||submit.disabled)return;
   saving=true;
   updateControls();
   status.textContent='Menyimpan avatar…';
   try{
    if(await save({...draft})){
     profile={...draft};
     setEditing(false);
     status.textContent='Avatar tersimpan.';
     edit.focus({preventScroll:true});
    }else status.textContent='Avatar belum tersimpan. Coba lagi.';
   }catch{
    status.textContent='Avatar belum tersimpan. Coba lagi.';
   }finally{
    saving=false;
    updateControls();
   }
  });
  footer.append(edit,back,submit);
  dialog.append(footer);
  setEditing(false);

  function setEditing(editing:boolean){
   dialog.classList.toggle('editing-avatar',editing);
   title.textContent=editing?'Ubah avatar':'Profil saya';
   editor.hidden=back.hidden=submit.hidden=!editing;
   edit.hidden=editing;
  }
  function updateControls(){
   close.disabled=back.disabled=fieldset.disabled=saving;
   for(const control of Object.values(controls))control.disabled=saving;
   submit.disabled=saving||(draft.avatarId===profile.avatarId&&draft.avatarBackgroundId===profile.avatarBackgroundId);
  }
  function selectTab(next:typeof tab){
   tab=next;
   const character=tab==='portrait';
   controls.portrait.setAttribute('aria-pressed',String(character));
   controls.background.setAttribute('aria-pressed',String(!character));
   legend.textContent=character?'Pilih karakter':'Pilih latar';
   choices.replaceChildren();
   if(character){
    PORTRAITS.forEach((id,index)=>appendChoice(portraitLabels[index],portraitPath(id),draft.avatarId===id,()=>{
     draft.avatarId=id;
    }));
   }else{
    BACKGROUNDS.forEach((id,index)=>appendChoice(backgroundLabels[index],backgroundPath(id),draft.avatarBackgroundId===id,()=>{
     draft.avatarBackgroundId=id;
    }));
   }
   updateControls();
  }
  function appendChoice(label:string,path:string,checked:boolean,select:()=>void){
   const option=document.createElement('label');
   const radio=document.createElement('input');
   radio.type='radio';radio.name='profileAvatarChoice';radio.checked=checked;
   const caption=document.createElement('span');
   caption.textContent=label;
   radio.onchange=()=>{
    select();
    preview(draft);
    status.textContent='';
    updateControls();
   };
   option.append(radio,img(path),caption);
   choices.append(option);
  }
 }

 dialog.addEventListener('cancel',event=>{if(saving)event.preventDefault();});
 dialog.addEventListener('close',()=>{
  dialog.remove();
  if(opener?.isConnected)opener.focus({preventScroll:true});
  else if(opener?.id)document.getElementById(opener.id)?.focus({preventScroll:true});
 });
 document.body.append(dialog);
 dialog.showModal();
 title.focus({preventScroll:true});
}

export function showOwnProfile(value:unknown,name:string,stats:string,save?:(profile:PlayerIdentity)=>Promise<boolean>,playerId?:string){
 openProfile(value,name,stats,true,save,undefined,playerId);
}

export function showPublicProfile(value:unknown,name:string,stats:string,actions?:ProfileAction[],playerId?:string){
 openProfile(value,name,stats,false,undefined,actions,playerId);
}
