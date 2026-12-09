import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
  const width=Number(process.env.WIDTH||760);
  const page=await browser.newPage({viewport:{width,height:width<500?844:620},hasTouch:width<500});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  await page.goto(process.env.BASE_URL||'http://localhost:5173');await page.click('#flight');await page.click('#launch');
  let lane=0,sample;
  for(let i=0;i<6;i++){
    await page.waitForFunction(n=>document.querySelector('#gateCount').textContent.startsWith(n+' /'),i+1);
    if(i<2){if(width<500)await page.tap('#boost');else await page.keyboard.press('Shift')}
    const label=await page.locator('#gateCount').innerText();
    const target=label.includes('左轨')?-1:label.includes('右轨')?1:0;
    while(lane!==target){
      const sign=Math.sign(target-lane);
      if(width<500)await page.tap(sign>0?'#rightLane':'#leftLane');else await page.keyboard.press(sign>0?'ArrowRight':'ArrowLeft');
      lane+=sign;
    }
    if([2,5].includes(i)){
      await page.waitForFunction(()=>document.querySelector('#pulse').classList.contains('armed'));
      if(width>=500)await page.waitForFunction(()=>parseFloat(document.querySelector('#gateCount').textContent.split('　').at(-1))<=1.48);
      if(width<500)await page.tap('#pulse');else await page.keyboard.press('Space');
    }
    if(i===1){await page.screenshot({path:'evidence/transit-'+width+'.jpg'});sample=await page.evaluate(()=>({fps:document.querySelector('#fps').innerText,heap:performance.memory.usedJSHeapSize}))}
  }
  await page.waitForFunction(()=>document.querySelector('#flightTitle').textContent==='突围成功');
  const result=await page.locator('#flightResult').innerText();assert.match(result,/通过 6\/6/);assert.ok(parseInt(result)>2100);
  await page.click('#launch');await page.waitForFunction(()=>document.querySelector('#flightTitle').textContent==='护盾耗尽',null,{timeout:120000});
  await page.click('#dismiss');await page.reload();await page.click('#flight');assert.match(await page.locator('#flightBest').innerText(),/最佳/);
  await page.click('#launch');await page.click('#flight');assert.equal(await page.locator('#flightHud').isVisible(),false);
  assert.deepEqual(errors,[]);console.log(JSON.stringify({width,result,...sample,defeat:true,replay:true,exit:true}));
}finally{await browser.close()}
