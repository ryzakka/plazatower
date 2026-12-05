import {mkdtempSync,rmSync,readdirSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';import {join} from 'node:path';import {execFileSync} from 'node:child_process';
const dir=mkdtempSync(join(tmpdir(),'plaza-models-'));
try{const tsc=join(process.cwd(),'node_modules','typescript','bin','tsc');const testFiles=readdirSync('tests').filter(f=>f.endsWith('.test.ts'));execFileSync(process.execPath,[tsc,'--strict','--target','ES2022','--module','commonjs','--skipLibCheck','--outDir',dir,...testFiles.map(f=>'tests/'+f)],{stdio:'inherit'});writeFileSync(join(dir,'package.json'),'{"type":"commonjs"}');for(const f of testFiles)execFileSync(process.execPath,[join(dir,'tests',f.replace(/\.ts$/,'.js'))],{stdio:'inherit'});}finally{rmSync(dir,{recursive:true,force:true});}
