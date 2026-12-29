// Run with node tests/order.js. Moves synthetic rows with the pointer handlers,
// including a list where some rows are not on the page.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const listeners={},dom={open:false,querySelectorAll:()=>[],getBoundingClientRect:()=>({bottom:60})};
const ctx={
  window:{},document:{querySelector:()=>dom,querySelectorAll:()=>[],addEventListener:(k,fn)=>listeners[k]=fn,scrollingElement:{},documentElement:{classList:{add(){},remove(){}}}},
  navigator:{languages:[]},localStorage:{getItem:()=>null},
  innerHeight:800,cancelAnimationFrame(){},setTimeout,clearTimeout,console
};
vm.createContext(ctx);
const run=code=>vm.runInContext(code,ctx);
run(fs.readFileSync('web/icons.js','utf8'));
run(fs.readFileSync('web/languages.js','utf8'));
run(fs.readFileSync('web/app.js','utf8'));
run(fs.readFileSync('web/calendar.js','utf8'));
run(`render=()=>{};request=async(route,{record})=>({...find(record.id),...record,version:(record.version||0)+1});report=err=>{throw err};db=['a','b','c','d'].map(id=>({id,title:id,kind:'task',status:'todo'}))`);
const classes={add(){},remove(){}};
const area={querySelectorAll:()=>lines,classList:classes,getBoundingClientRect:()=>({top:100})};
const lines=['a','b','d'].map((order,i)=>({
  dataset:{order},classList:classes,style:{},parentElement:area,
  getBoundingClientRect:()=>({top:100+i*60,bottom:160+i*60,height:60})
}));
const seq=()=>run("manual(db).map(x=>x.id).join('')");
async function drag(index,y,finish='pointerup'){
  const actions={};
  const handle={setPointerCapture(){},focus(){},closest:()=>lines[index],
    addEventListener:(name,fn)=>actions[name]=fn,removeEventListener:name=>delete actions[name]};
  listeners.pointerdown({target:{closest:()=>handle},button:0,pointerId:1,clientY:130+index*60,preventDefault(){}});
  actions.pointermove({pointerId:1,clientY:y});
  actions[finish]({pointerId:1,type:finish});
  await new Promise(resolve=>setTimeout(resolve,5));
}
(async()=>{
  await drag(0,255,'pointercancel');assert.equal(seq(),'abcd');
  await drag(0,255);assert.equal(seq(),'bcda');
  assert.ok(lines.every(line=>!line.style.transform));
  lines.forEach((line,i)=>line.dataset.order='bda'[i]);
  await drag(1,106);assert.equal(seq(),'dbca');
  console.log('Reordering and interrupted drags OK');
})().catch(err=>{console.error(err);process.exitCode=1});
