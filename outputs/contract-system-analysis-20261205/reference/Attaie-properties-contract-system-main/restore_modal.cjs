const fs = require('fs');
let path = 'src/components/PaymentModal.tsx';
let content = fs.readFileSync(path, 'utf8');

if (!content.includes('if (!isOpen) return null;')) {
  content = content.replace('const [notes, setNotes]', 'if (!isOpen) return null;\n  const [notes, setNotes]');
  fs.writeFileSync(path, content, 'utf8');
}
