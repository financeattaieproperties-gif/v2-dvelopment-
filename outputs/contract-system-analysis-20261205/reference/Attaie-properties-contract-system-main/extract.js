const fs = require('fs');
const glob = require('glob');

const files = glob.sync('src/**/*.tsx');

let dictDari = {};
let dictEn = {};
let counter = 1;

files.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  
  // Regex to match `isDari ? 'str1' : 'str2'` and similar patterns
  // Also need to handle template literals if possible, but let's start with single quotes and double quotes strings.
  
  // This is a naive regex for the simplest cases
  // isDari \? ('[^']*'|"[^"]*") : ('[^']*'|"[^"]*")
  
  let newContent = content.replace(/isDari\s*\?\s*(['"`])(.*?)\1\s*:\s*(['"`])(.*?)\3/g, (match, q1, dariStr, q2, enStr) => {
    // Generate a key based on the english string (camelCase or just a generic key)
    let key = enStr.replace(/[^a-zA-Z0-9]/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '').substring(0, 30);
    if (!key) key = 'str_' + counter;
    
    // Ensure uniqueness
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

  // What about lang === 'dari' ? '...' : '...' ?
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

fs.writeFileSync('src/locales/dari.ts', 'export const dari = ' + JSON.stringify(dictDari, null, 2) + ';\n');
fs.writeFileSync('src/locales/en.ts', 'export const en = ' + JSON.stringify(dictEn, null, 2) + ';\n');
