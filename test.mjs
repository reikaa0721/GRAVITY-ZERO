import {chromium} from 'playwright';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
for(const [width,height] of [[1280,800],[390,844]]){
const p=await browser.newPage({viewport:{width,height}});p.on('pageerror',console.error);p.on('console',m=>{if(m.type()==='error')console.error(m.text())});
await p.goto('http://localhost:5173');await p.waitForFunction(()=>window.measure);await p.waitForTimeout(2200);await p.click('#explore');await p.keyboard.down('KeyW');await p.waitForTimeout(500);await p.keyboard.up('KeyW');await p.mouse.move(220,210);await p.mouse.down();await p.mouse.move(305,235);await p.mouse.up();await p.click('#settings');await p.selectOption('#direction',{index:1});await p.click('#rupture');await p.click('#cam');await p.waitForTimeout(1200);
console.log(JSON.stringify(await p.evaluate(()=>({width:innerWidth,mode:document.querySelector('#cam').textContent,fps:document.querySelector('#fps').textContent,heap:performance.memory.usedJSHeapSize,...window.measure()}))));await p.close()}await browser.close();
