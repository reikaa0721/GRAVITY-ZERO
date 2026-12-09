import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try{
  const width=Number(process.env.VIEWPORT_WIDTH||620);
  const page=await browser.newPage({viewport:{width,height:width<450?844:520}});
  const faults=[];page.on('pageerror',err=>faults.push(err.message));
  await page.goto(process.env.BASE_URL||'http://localhost:5173');
  await page.click('#mission');
  for(let i=0;i<3;i++){
    if(i>0){
      await page.waitForFunction(()=>document.querySelector("#tractor").disabled);
      await page.keyboard.down('KeyW');
      await page.waitForFunction(()=>!document.querySelector('#tractor').disabled);
      await page.keyboard.up('KeyW');
    }
    await page.click('#tractor');
    if(i===1)await page.screenshot({path:'evidence/rescue-'+width+'.jpg'});
    if(i===0){
      await page.waitForFunction(()=>document.querySelector('#tractor').textContent.includes('断开'));
      await page.keyboard.press('f');await page.waitForFunction(()=>document.querySelector('#tractor').textContent.includes('牵引'));
      await page.keyboard.press('f');
    }
    await page.waitForFunction(n=>document.querySelector('#missionStatus').textContent.includes(n+' / 3'),i+1,{timeout:90000});
  }
  console.log(await page.locator('#rescue').innerText());
  console.log(await page.evaluate(()=>({fps:document.querySelector('#fps').innerText,heapBytes:performance.memory.usedJSHeapSize,finite:window.measure().finite})));
  await page.click('#evacuate');
  assert.equal(await page.locator('#flightTitle').innerText(),'护送幸存者撤离');
  await page.click('#launch');
  await page.waitForFunction(()=>!document.querySelector('#flightHud').hidden);
  await page.click('#flight');
  await page.click('#mission');
  await page.waitForFunction(()=>document.querySelector('#missionStatus').textContent.includes('0 / 3'));
  await page.click('#mission');
  assert.equal(await page.locator('#missionStatus').innerText(),'任务已撤离');
  assert.deepEqual(faults,[]);
  console.log('重开、撤离、键盘断开及恢复牵引通过；无页面异常');
}finally{await browser.close()}
