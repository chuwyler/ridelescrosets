import {execFileSync} from 'node:child_process';
import {cpSync,writeFileSync,readFileSync} from 'node:fs';
const env={...process.env};
delete env.LOCAL_CABIN_AUDIO;
execFileSync(process.execPath,['tools/build-site.mjs','--mountain','ch-les-crosets'],{env,stdio:'inherit'});
cpSync('dist','docs',{recursive:true});
writeFileSync('docs/.nojekyll','');
// The PHP edition polls only the origin serving the game.
writeFileSync('docs/index.html',readFileSync('docs/index.html','utf8').replace("default-src 'none';","default-src 'none'; connect-src 'self';"));
