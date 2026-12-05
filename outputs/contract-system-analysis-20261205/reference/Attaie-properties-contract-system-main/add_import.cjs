const fs = require('fs');
const glob = require('glob');

const files = glob.sync('src/**/*.tsx');

files.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  
  if (content.includes("t('") && !content.includes("useTranslation")) {
    // import useTranslation
    // find relative path to src/i18n.ts
    const depth = file.split('/').length - 2;
    const relativePath = depth === 0 ? './i18n' : '../'.repeat(depth) + 'i18n';
    
    // add import at top
    content = `import { useTranslation } from '${relativePath}';\n` + content;
    
    // add hook inside component. Where to add it?
    // find the first component definition
    // simple heuristic: find `const ComponentName: React.FC<...>` or `const ComponentName = ...`
    // and insert `const { t } = useTranslation(lang || 'dari');` inside.
    // wait, we need `lang` in the hook.
    // In our app, lang is passed down as a prop, or is accessible.
    // Most components in this app receive `lang` as prop, or use `isDari = lang === 'dari'`.
    // Let's replace `const isDari = lang === 'dari';` with `const isDari = lang === 'dari';\n  const { t } = useTranslation(lang);`
    
    content = content.replace(/const isDari\s*=\s*lang === ['"]dari['"];/g, `const isDari = lang === 'dari';\n  const { t } = useTranslation(lang);`);
    
    // For files without isDari, we might need a custom approach or skip if they don't have isDari.
    fs.writeFileSync(file, content, 'utf8');
  }
});
