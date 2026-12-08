import {shopButton,shopNode} from './storefront-ui';

let sequence=0;
export function confirmMoneyAction(title:string,message:string,label:string){
 return new Promise<boolean>(resolve=>{
  const dialog=shopNode('dialog',undefined,'store-detail');
  const heading=shopNode('h2',title);
  heading.id='money-confirm-'+ ++sequence;
  dialog.setAttribute('aria-labelledby',heading.id);
  const header=shopNode('header',undefined,'store-detail-header');
  const body=shopNode('div',undefined,'store-detail-scroll money-confirm-body');
  const footer=shopNode('footer',undefined,'store-detail-footer');
  const actions=shopNode('div',undefined,'store-detail-actions');
  const cancel=shopButton('Batal',()=>dialog.close());
  header.append(heading);
  body.append(shopNode('p',message));
  actions.append(cancel,shopButton(label,()=>dialog.close('yes')));
  footer.append(actions);
  dialog.append(header,body,footer);
  dialog.addEventListener('close',()=>{
   dialog.remove();
   resolve(dialog.returnValue==='yes');
  },{once:true});
  (document.getElementById('app')??document.body).append(dialog);
  dialog.showModal();
  cancel.focus();
 });
}
