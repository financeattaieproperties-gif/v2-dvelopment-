const { Project, SyntaxKind } = require('ts-morph');
const project = new Project();
project.addSourceFilesAtPaths('src/**/*.tsx');

for (const file of project.getSourceFiles()) {
  file.forEachDescendant(node => {
    if (node.getKind() === SyntaxKind.FunctionDeclaration || node.getKind() === SyntaxKind.ArrowFunction) {
      let hasReturn = false;
      let hookAfterReturn = false;
      const body = node.getBody();
      if (body && body.getKind() === SyntaxKind.Block) {
        body.getStatements().forEach(stmt => {
          if (stmt.getKind() === SyntaxKind.IfStatement) {
            const thenStmt = stmt.getThenStatement();
            if (thenStmt.getKind() === SyntaxKind.ReturnStatement) {
              hasReturn = true;
            } else if (thenStmt.getKind() === SyntaxKind.Block) {
              if (thenStmt.getStatements().some(s => s.getKind() === SyntaxKind.ReturnStatement)) {
                hasReturn = true;
              }
            }
          }
          if (stmt.getKind() === SyntaxKind.ReturnStatement) {
            hasReturn = true;
          }
          
          if (hasReturn && stmt.getKind() === SyntaxKind.VariableStatement) {
             const decls = stmt.getDeclarations();
             decls.forEach(d => {
               const init = d.getInitializer();
               if (init && init.getKind() === SyntaxKind.CallExpression) {
                  const expr = init.getExpression().getText();
                  if (expr === 'useState' || expr === 'useEffect' || expr === 'useMemo') {
                    console.log(`Early return BEFORE hook ${expr} in ${file.getFilePath()}`);
                  }
               }
             });
          }
        });
      }
    }
  });
}
