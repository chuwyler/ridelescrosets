import {execFileSync} from 'node:child_process';
import {cpSync,writeFileSync} from 'node:fs';
const env={...process.env};
delete env.LOCAL_CABIN_AUDIO;
execFileSync(process.execPath,['tools/build-site.mjs','--mountain','ch-les-crosets'],{env,stdio:'inherit'});
cpSync('dist','docs',{recursive:true});
writeFileSync('docs/.nojekyll','');
