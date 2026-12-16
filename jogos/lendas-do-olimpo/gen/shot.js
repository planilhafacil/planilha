const {chromium}=require('playwright');
(async()=>{const [url,out,w,h]=process.argv.slice(2);
const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:+w,height:+h},deviceScaleFactor:1});const errs=[];
p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto(url);await p.waitForFunction(()=>window.ready,null,{timeout:60000});await p.waitForTimeout(800);
await p.screenshot({path:out});console.log(errs.length?'ERROS: '+errs.join(' | '):'sem erros');await b.close()})();
