const fs = require('fs');
const glob = require('glob');

const files = glob.sync('src/**/*.tsx');

let dictDari = {};
let dictEn = {};
let counter = 1;

files.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  
  let newContent = content.replace(/isDari\s*\?\s*(['"`])(.*?)\1\s*:\s*(['"`])(.*?)\3/g, (match, q1, dariStr, q2, enStr) => {
    let key = enStr.replace(/[^a-zA-Z0-9]/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '').substring(0, 30);
    if (!key) key = 'str_' + counter;
    let finalKey = key;
    let suffix = 1;
    while (dictEn[finalKey] && dictEn[finalKey] !== enStr) {
      finalKey = key + '_' + suffix;
      suffix++;
    }
    dictDari[finalKey] = dariStr;
    dictEn[finalKey] = enStr;
    counter++;
    return `t('${finalKey}')`;
  });

  newContent = newContent.replace(/lang\s*===\s*['"]dari['"]\s*\?\s*(['"`])(.*?)\1\s*:\s*(['"`])(.*?)\3/g, (match, q1, dariStr, q2, enStr) => {
    let key = enStr.replace(/[^a-zA-Z0-9]/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '').substring(0, 30);
    if (!key) key = 'str_' + counter;
    let finalKey = key;
    let suffix = 1;
    while (dictEn[finalKey] && dictEn[finalKey] !== enStr) {
      finalKey = key + '_' + suffix;
      suffix++;
    }
    dictDari[finalKey] = dariStr;
    dictEn[finalKey] = enStr;
    counter++;
    return `t('${finalKey}')`;
  });

  if (content !== newContent) {
    fs.writeFileSync(file, newContent, 'utf8');
  }
});

fs.mkdirSync('src/locales', { recursive: true });
fs.writeFileSync('src/locales/dari.ts', 'export const dari: Record<string, string> = ' + JSON.stringify(dictDari, null, 2) + ';\n');
fs.writeFileSync('src/locales/en.ts', 'export const en: Record<string, string> = ' + JSON.stringify(dictEn, null, 2) + ';\n');
