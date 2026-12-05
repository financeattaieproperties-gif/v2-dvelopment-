const fs = require('fs');

function fixModal(path, anchor) {
  let content = fs.readFileSync(path, 'utf8');
  if (content.includes('if (!isOpen) return null;')) {
    console.log(`Fixing ${path}`);
    content = content.replace(/[\t ]*if \(!isOpen\) return null;\n/, '');
    content = content.replace(anchor, 'if (!isOpen) return null;\n\n  ' + anchor);
    fs.writeFileSync(path, content, 'utf8');
  }
}

fixModal('src/components/ContractVerificationModal.tsx', '// Find targeted contract');
fixModal('src/components/LoginModal.tsx', 'const handleLogin =');
