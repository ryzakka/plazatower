import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';import {join} from 'node:path';import {execFileSync} from 'node:child_process';
const dir=mkdtempSync(join(tmpdir(),'plaza-balance-'));
try{execFileSync(process.execPath,[join(process.cwd(),'node_modules','typescript','bin','tsc'),'--strict','--target','ES2022','--module','commonjs','--skipLibCheck','--outDir',dir,'tests/balance-scenarios.ts'],{stdio:'inherit'});writeFileSync(join(dir,'package.json'),' {"type":"commonjs"}');execFileSync(process.execPath,[join(dir,'tests','balance-scenarios.js')],{stdio:'inherit'});}finally{rmSync(dir,{recursive:true,force:true});}
