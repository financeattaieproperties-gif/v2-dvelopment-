const { Project, SyntaxKind } = require('ts-morph');
const fs = require('fs');

const project = new Project();
project.addSourceFilesAtPaths('src/**/*.tsx');
project.addSourceFilesAtPaths('src/**/*.ts');

let dictDari = {};
let dictEn = {};
let counter = 1;

function generateKey(enStr) {
  let key = enStr.replace(/[^a-zA-Z0-9]/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '').substring(0, 30);
  if (!key) key = 'str_' + counter;
  let finalKey = key;
  let suffix = 1;
  while (dictEn[finalKey] && dictEn[finalKey] !== enStr) {
    finalKey = key + '_' + suffix;
    suffix++;
  }
  return finalKey;
}

for (const sourceFile of project.getSourceFiles()) {
  let modified = false;

  sourceFile.forEachDescendant(node => {
    if (node.getKind() === SyntaxKind.ConditionalExpression) {
      const condition = node.getCondition().getText();
      if (condition === 'isDari' || condition === "lang === 'dari'") {
        const whenTrue = node.getWhenTrue();
        const whenFalse = node.getWhenFalse();
        
        // We only handle simple StringLiteral or NoSubstitutionTemplateLiteral
        if ((whenTrue.getKind() === SyntaxKind.StringLiteral || whenTrue.getKind() === SyntaxKind.NoSubstitutionTemplateLiteral) &&
            (whenFalse.getKind() === SyntaxKind.StringLiteral || whenFalse.getKind() === SyntaxKind.NoSubstitutionTemplateLiteral)) {
          
          const dariStr = whenTrue.getLiteralValue();
          const enStr = whenFalse.getLiteralValue();
          
          const key = generateKey(enStr);
          dictDari[key] = dariStr;
          dictEn[key] = enStr;
          counter++;
          
          // Replace with t('key')
          node.replaceWithText(`t('${key}')`);
          modified = true;
        }
      }
    }
  });

  if (modified) {
    // Add import { useTranslation } from '...'; if not exists
    const filePath = sourceFile.getFilePath();
    if (!sourceFile.getImportDeclaration(dec => dec.getModuleSpecifierValue().endsWith('i18n'))) {
      const depth = filePath.split('/').length - 4; // /app/applet/src/components/File.tsx -> 6. src is at 3. depth = 6 - 4 = 2
      // Wait, let's just do relative path simply.
      const isRootSrc = filePath.split('/').slice(-2)[0] === 'src';
      const relativePath = isRootSrc ? './i18n' : '../i18n';
      sourceFile.addImportDeclaration({
        namedImports: ['useTranslation'],
        moduleSpecifier: relativePath,
      });
    }

    // Add const { t } = useTranslation(lang); inside the React component
    // Find the first function component that has `isDari`
    const varDecls = sourceFile.getVariableDeclarations();
    for (const varDecl of varDecls) {
      if (varDecl.getName() === 'isDari') {
        const statement = varDecl.getStatement(); // The VariableStatement
        // Insert after it
        if (statement) {
          const parent = statement.getParent();
          if (parent && parent.getKind() === SyntaxKind.Block) {
             const index = statement.getChildIndex();
             // It's safer to just let the developer do it or we add it safely.
             // We'll add it right after `const isDari = ...;`
          }
        }
      }
    }
    
    // Instead of complex insertion, we can just do string replace on the file text for `isDari = lang === 'dari';`
    sourceFile.saveSync();
    
    let text = fs.readFileSync(filePath, 'utf8');
    if (!text.includes('useTranslation(lang)')) {
       text = text.replace(/const isDari = lang === 'dari';/g, "const isDari = lang === 'dari';\n  const { t } = useTranslation(lang);");
       fs.writeFileSync(filePath, text, 'utf8');
    }
  }
}

fs.mkdirSync('src/locales', { recursive: true });
fs.writeFileSync('src/locales/dari.ts', 'export const dari: Record<string, string> = ' + JSON.stringify(dictDari, null, 2) + ';\n');
fs.writeFileSync('src/locales/en.ts', 'export const en: Record<string, string> = ' + JSON.stringify(dictEn, null, 2) + ';\n');

