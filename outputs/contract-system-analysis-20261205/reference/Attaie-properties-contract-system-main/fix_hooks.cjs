const fs = require('fs');

function fixPaymentModal() {
  let path = 'src/components/PaymentModal.tsx';
  let content = fs.readFileSync(path, 'utf8');
  // move `if (!isOpen) return null;` below all state definitions
  // State definitions end around line 43
  
  // Remove `if (!isOpen) return null;`
  content = content.replace('  if (!isOpen) return null;\n', '');
  
  // Insert it right before `const handleRecordPayment = () => {`
  content = content.replace('  const handlePaymentSubmit', '  if (!isOpen) return null;\n\n  const handlePaymentSubmit');
  
  fs.writeFileSync(path, content, 'utf8');
}

fixPaymentModal();
