const fs = require('fs');
let path = 'src/components/PaymentModal.tsx';
let content = fs.readFileSync(path, 'utf8');

// Remove it again
content = content.replace('if (!isOpen) return null;\n  const [notes, setNotes]', 'const [notes, setNotes]');

// Put it right before `const totalPaid`
content = content.replace('  const totalPaid =', '  if (!isOpen) return null;\n\n  const totalPaid =');

fs.writeFileSync(path, content, 'utf8');
