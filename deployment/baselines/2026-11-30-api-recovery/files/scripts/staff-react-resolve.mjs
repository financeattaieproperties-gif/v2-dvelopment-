import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Staff and shared chart modules must use one React 19 runtime. Admin owns React 18 separately.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const staffReactResolve = {
  alias: { react: path.join(root, 'node_modules/react'), 'react-dom': path.join(root, 'node_modules/react-dom') },
  dedupe: ['react', 'react-dom'],
};
