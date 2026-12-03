const fs=require('node:fs'),{spawn}=require('node:child_process');
const log=fs.openSync('.workflow/runs/20261202-main-domain-release/package-build.log','w');
const child=spawn(process.execPath,['scripts/package-dashboard-completion.mjs','--production','releases/manual-production-dashboard-completion-20261202-release'],{cwd:process.cwd(),stdio:['ignore',log,log],windowsHide:true});
child.on('exit',code=>{fs.writeFileSync('.workflow/runs/20261202-main-domain-release/package-exit.json',JSON.stringify({exitCode:code,finishedAt:new Date().toISOString()}));console.log('Package builder exit '+code);process.exitCode=code??1;});
