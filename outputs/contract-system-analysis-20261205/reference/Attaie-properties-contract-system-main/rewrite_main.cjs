const fs = require('fs');
let main = fs.readFileSync('src/main.tsx', 'utf8');
main = `import { ErrorBoundary } from './ErrorBoundary';\n` + main;
main = main.replace('<App />', '<ErrorBoundary><App /></ErrorBoundary>');
fs.writeFileSync('src/main.tsx', main, 'utf8');
