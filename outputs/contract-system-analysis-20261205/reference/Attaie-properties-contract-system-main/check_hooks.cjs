const { Project, SyntaxKind } = require('ts-morph');
const project = new Project();
project.addSourceFilesAtPaths('src/**/*.tsx');
project.addSourceFilesAtPaths('src/**/*.ts');

for (const file of project.getSourceFiles()) {
  file.forEachDescendant(node => {
    if (node.getKind() === SyntaxKind.CallExpression) {
      const expr = node.getExpression().getText();
      if (expr === 'useState' || expr === 'useEffect' || expr === 'useMemo' || expr === 'useTranslation') {
        // Walk up to find the enclosing function
        let current = node;
        let foundFunc = false;
        let funcName = null;
        while (current) {
          if (current.getKind() === SyntaxKind.FunctionDeclaration || current.getKind() === SyntaxKind.ArrowFunction || current.getKind() === SyntaxKind.FunctionExpression) {
            foundFunc = true;
            // Get name if possible
            if (current.getKind() === SyntaxKind.FunctionDeclaration) {
               funcName = current.getName();
            } else if (current.getParent().getKind() === SyntaxKind.VariableDeclaration) {
               funcName = current.getParent().getName();
            }
            break;
          }
          current = current.getParent();
        }
        if (!foundFunc) {
          console.log(`Hook ${expr} found OUTSIDE any function in ${file.getFilePath()}`);
        } else {
          // Check if function name starts with uppercase (Component) or 'use' (Hook)
          if (funcName && !/^[A-Z]|^use/.test(funcName)) {
            console.log(`Hook ${expr} found in non-component/non-hook function: ${funcName} in ${file.getFilePath()}`);
          }
        }
      }
    }
  });
}
