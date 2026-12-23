import puppeteer from 'puppeteer-core'; import fs from 'node:fs';
const SC=process.env.SC; const b=await puppeteer.launch({executablePath:'/opt/pw-browsers/chromium-1194/chrome-linux/chrome',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'],headless:true,protocolTimeout:280000});
const p=await b.newPage(); p.on('console',m=>console.log(m.text().slice(0,200))); p.on('pageerror',e=>console.log(e.message)); await p.goto('http://localhost:8971/'+(process.env.PAG||'tab.html'),{waitUntil:'domcontentloaded',timeout:120000}).catch(e=>console.log(e.message)); await p.waitForFunction('window.OUT',{timeout:270000});
fs.writeFileSync(SC+'/'+(process.env.SAL||'app.png'),Buffer.from((await p.evaluate(()=>OUT)).split(',')[1],'base64')); await b.close();
