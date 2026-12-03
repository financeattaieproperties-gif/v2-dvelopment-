import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {build} from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import {VitePWA} from 'vite-plugin-pwa';
import {staffReactResolve} from '../../../scripts/staff-react-resolve.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../..');
const output=path.join(root,'test-results/editor-project-cleanup-20261202/builds-role-clean');
const common={configFile:false,envDir:false,publicDir:false,logLevel:'warn',build:{emptyOutDir:false}};
const roles=['callcenter','management','dashboard','ceo','sales-leader','sales','finance','marketing','engineering'];
const key=JSON.parse(fs.readFileSync(path.join(root,'firebase-applet-config.json'),'utf8')).apiKey||'';
const inventory=[];
for(const role of roles){
 const plugins=[react()];
 if(role==='sales')plugins.push(VitePWA({registerType:'autoUpdate',injectRegister:false,includeAssets:['sw-notifications.js','pwa-192x192.png','pwa-512x512.png'],manifest:{name:'Attaie Sales CRM',short_name:'Attaie Sales',scope:'/sales/',start_url:'/sales/leads',display:'standalone',theme_color:'#0072BC',background_color:'#F8FAFC',icons:[{src:'pwa-192x192.png',sizes:'192x192',type:'image/png'},{src:'pwa-512x512.png',sizes:'512x512',type:'image/png'}]},workbox:{globPatterns:['**/*.{js,css,html,png,svg,ttf,woff,woff2,webmanifest}'],navigateFallback:'/sales/index.html',navigateFallbackDenylist:[/^\/staff-api\//,/^\/api\//,/^\/customer-api\//],cleanupOutdatedCaches:true,clientsClaim:true,skipWaiting:true,importScripts:['sw-notifications.js'],runtimeCaching:[],manifestTransforms:[async entries=>({manifest:entries.map(entry=>({...entry,url:entry.url.replace(/(?:^|\/)sales\/index\.html$/,'index.html')}))})]}}));
 const dir=path.join(output,role);
 await build({...common,root:path.join(root,'apps/staff'),plugins,resolve:staffReactResolve,publicDir:role==='sales'?path.join(root,'apps/staff/pwa-assets'):false,base:'/'+role+'/',define:{__STAFF_ROLE__:JSON.stringify(role),__STAFF_PREVIEW_ALLOWED__:'false','import.meta.env.VITE_STAFF_FIREBASE_API_KEY':JSON.stringify(key)},build:{...common.build,outDir:dir,rollupOptions:{input:path.join(root,'apps/staff',role,'index.html')}}});
 fs.renameSync(path.join(dir,role,'index.html'),path.join(dir,'index.html'));fs.rmdirSync(path.join(dir,role));
 fs.copyFileSync(path.join(root,'deployment/staff/dashboard.htaccess'),path.join(dir,'.htaccess'));
 inventory.push(role);console.log('PASS clean staff build /'+role+'/');
}
if(!process.argv.includes('--staff-only')){
const admin=path.join(root,'admin-panel');
await build({...common,root:admin,plugins:[react()],base:'/admin/',resolve:{alias:{react:path.join(admin,'node_modules/react'),'react-dom':path.join(admin,'node_modules/react-dom')},dedupe:['react','react-dom']},build:{...common.build,outDir:path.join(output,'admin')}});fs.copyFileSync(path.join(root,'deployment/staff/dashboard.htaccess'),path.join(output,'admin/.htaccess'));inventory.push('admin');console.log('PASS clean Admin build');
await build({...common,root:path.join(root,'apps/customer'),plugins:[react()],base:'/customer/',build:{...common.build,outDir:path.join(output,'customer')}});fs.copyFileSync(path.join(root,'deployment/staff/dashboard.htaccess'),path.join(output,'customer/.htaccess'));inventory.push('customer');console.log('PASS clean customer build');
await build({...common,root,plugins:[react(),tailwindcss()],resolve:{alias:{'@':path.join(root,'src')}},define:{'process.env.GOOGLE_MAPS_PLATFORM_KEY':JSON.stringify('')},build:{...common.build,outDir:path.join(output,'public-website')}});console.log('PASS isolated public website build');
}
const walk=dir=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(entry=>entry.isDirectory()?walk(path.join(dir,entry.name)):[path.join(dir,entry.name)]);
const banned=['Fictional 7 Staff','sample7@example.invalid','Haji Mirwais Hotak','MKT-2026-001','mock-php-api'];
for(const role of inventory)for(const file of walk(path.join(output,role)).filter(file=>/\.(?:js|html)$/.test(file))){const code=fs.readFileSync(file,'utf8');for(const text of banned)if(code.includes(text))throw new Error('Fixture content in '+role+': '+text);}
console.log('PASS no retired fixture identities/data in '+inventory.length+' dashboard builds');
if(process.argv.includes('--activate-local')){
 const publicRoot=path.resolve(root,'public'),archive=path.join(root,'.workflow/runs/20261202-editor-project-cleanup/previous-public-builds-role-clean');
 fs.mkdirSync(archive,{recursive:true});
 for(const role of inventory){const target=path.resolve(publicRoot,role),saved=path.resolve(archive,role),built=path.resolve(output,role);
  if(!target.startsWith(publicRoot+path.sep)||!saved.startsWith(archive+path.sep)||!built.startsWith(output+path.sep))throw new Error('Unsafe generated build path');
  if(fs.existsSync(saved))throw new Error('Refusing to overwrite previous build backup '+role);
  if(fs.existsSync(target)){if(fs.lstatSync(target).isSymbolicLink())throw new Error('Refusing linked build target');fs.renameSync(target,saved);}
  try{fs.renameSync(built,target);}catch(error){if(fs.existsSync(saved))fs.renameSync(saved,target);throw error;}
 }
 console.log('Activated '+inventory.length+' clean LOCAL dashboard outputs; prior files archived outside public/. No hosted upload.');
}
