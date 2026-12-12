const {chromium}=require('playwright');const S=__dirname+'/';
(async()=>{const b=await chromium.launch();
for(const [n,w,h] of [['m-pc',1440,900],['m-movil',390,844]]){const p=await b.newPage({viewport:{width:w,height:h}});const er=[];p.on('pageerror',e=>er.push(e.message));await p.goto('file://'+S+'mock.html');await p.waitForTimeout(5500);await p.screenshot({path:S+n+'.png'});
 if(n==='m-pc'){await p.evaluate(()=>window.__abre('cuchillo'));await p.waitForTimeout(2500);await p.screenshot({path:S+'m-cajon.png'})}console.log(n,er.join(';')||'ok')}
await b.close()})();
