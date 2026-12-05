const fs = require('fs');
const glob = require('glob');

const files = glob.sync('src/**/*.tsx');

let dictDari = {};
let dictEn = {};
let counter = 1;

files.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  
  // Safely extract (isDari ? '...' : '...') or (isDari ? "..." : "...")
  // Exclude strings containing backticks or template variable ${}
  let newContent = content.replace(/\(isDari \? (['"])(.*?)\1 : (['"])(.*?)\3\)/g, (match, q1, dariStr, q2, enStr) => {
    
    // Safety check: if it contains $ or ` or is overly complex, skip
    if (dariStr.includes('$') || enStr.includes('$') || dariStr.includes('`') || enStr.includes('`')) {
      return match; // Skip
    }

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

// also process lang === 'dari' ? '...' : '...'
files.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  
  let newContent = content.replace(/\(lang === 'dari' \? (['"])(.*?)\1 : (['"])(.*?)\3\)/g, (match, q1, dariStr, q2, enStr) => {
    
    if (dariStr.includes('$') || enStr.includes('$') || dariStr.includes('`') || enStr.includes('`')) {
      return match; // Skip
    }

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
