import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../../',import.meta.url));
const dest=root+'supabase/functions/plaza-world/core/';mkdirSync(dest,{recursive:true});
for(const f of ['building-effect-shop','building-effect-orders','pack-catalog','specialty-stores','brand-licenses','facility-category','facility-catalog-category','blueprints','manager-catalog','currency','finance','district-projects','people','tutorial','transport-role','resources','customer-queue','day-clock','supply-chain','district-mobility','economic-policy','district-market','competitive-history','release-social','player-identity','facilities','room-profile','transport-comfort','building','catalog','construction','management','economy','world','competition','achievements']){const s=readFileSync(root+'src/'+f+'.ts','utf8').replace(/from '\.\/([\w-]+)'/g,"from './$1.ts'");writeFileSync(dest+f+'.ts',s);}
