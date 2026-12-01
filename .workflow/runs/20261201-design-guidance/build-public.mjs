import {build} from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';
import path from 'node:path';
const root=process.cwd();
await build({configFile:false,envDir:false,root,plugins:[react(),tailwind()],resolve:{alias:{'@':path.join(root,'src')},dedupe:['react','react-dom','react-router','react-router-dom']},define:{'process.env.GOOGLE_MAPS_PLATFORM_KEY':'""'},build:{outDir:'.workflow/runs/20261201-design-guidance/public-build',emptyOutDir:true,copyPublicDir:false,chunkSizeWarningLimit:2500}});
