import {build} from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import {staffReactResolve} from '../../../scripts/staff-react-resolve.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../..');
const out=path.join(root,'test-results/review-fixes-20261202/builds');
fs.mkdirSync(out,{recursive:true});
const common={configFile:false,envDir:false,publicDir:false,logLevel:'warn',build:{emptyOutDir:false}};
for(const role of ['callcenter','management','dashboard','sales']){
 await build({...common,root:path.join(root,'apps/staff'),plugins:[react()],resolve:staffReactResolve,base:'/'+role+'/',define:{__STAFF_ROLE__:JSON.stringify(role),__STAFF_PREVIEW_ALLOWED__:'false'},build:{...common.build,outDir:path.join(out,role),rollupOptions:{input:path.join(root,'apps/staff',role==='sales'?'dashboard':role,'index.html')}}});
 console.log('PASS staff production build '+role);
}
if(!process.argv.includes('--staff-only')){
await build({...common,root:path.join(root,'admin-panel'),plugins:[react()],base:'/admin/',resolve:{alias:{react:path.join(root,'admin-panel/node_modules/react'),'react-dom':path.join(root,'admin-panel/node_modules/react-dom')},dedupe:['react','react-dom']},build:{...common.build,outDir:path.join(out,'admin')}});
console.log('PASS admin production build');
await build({...common,root:path.join(root,'apps/customer'),plugins:[react()],base:'/customer/',build:{...common.build,outDir:path.join(out,'customer')}});
console.log('PASS customer production build');

}
