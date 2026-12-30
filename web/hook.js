'use strict';
/* When a task on the timeline is done, the figure reaches for it with the handle of the umbrella, coaxes it loose and flings it away.
   The task is already saved and gone from the plan by then. This is only a picture that is laid over it for a moment, and nothing waits for it. */
let unhook=()=>{};
// What is seen of a task on the timeline, asked for before it is gone.
function seenTask(id){
 if(calm()||!beside()||!shows('game')||view!=='plan'||panelId||!ride.hand())return null;
 const key=CSS.escape(id),strip=$('.strip')?.getBoundingClientRect(),left=strip&&strip.left+namesWide();
 for(const el of document.querySelectorAll(`.strip .app[data-of="${key}"],.strip .task[data-order="${key}"]>.t`)){
   const mark=el.querySelector(':scope>:is(.dot,.due,.mon)'),name=el.querySelector('.name'),a=mark?.getBoundingClientRect(),b=name?.getBoundingClientRect(),box=a||b;
   if(!box?.height||getComputedStyle(el).visibility==='hidden')continue;
   const x=mark?.matches('.mon')?box.left+6:a?box.left+box.width/2:box.left,y=box.top+box.height/2;
   if(x<left-2||x>strip.right-8||y<60||y>innerHeight-8)continue;
   return {x,y:y+scrollY,look:mark?.matches('.due')?'due':'dot',text:name&&name.style.visibility!=='hidden'?name.innerHTML:'',gap:b?b.left-x:0};
 }
 return null;
}
function hookOff(task){
 if(!task)return;
 unhook();
 const root=document.documentElement.classList,over=document.createElement('div');
 over.className='hooking';over.setAttribute('aria-hidden','true');
 over.innerHTML=`<svg><path/></svg><div class="flung"><i class="${task.look}"></i>${task.text?`<span style="left:${task.gap}px">${task.text}</span>`:''}</div>`;
 document.body.append(over);root.add('wielding');
 const rod=over.querySelector('path'),thing=over.querySelector('.flung'),ease=k=>{k=Math.max(0,Math.min(1,k));return k*k*(3-2*k)},mix=(a,b,k)=>a+(b-a)*k,crook=6,began=performance.now();
 // First it swings out, then it wriggles, winds up and flings, and at last it is the line of today again.
 const out=.42,coax=.95,wind=1.1,fling=1.24,back=1.75;
 let frame=0,loose=null;
 unhook=()=>{cancelAnimationFrame(frame);over.remove();root.remove('wielding');ride.wield(null);unhook=()=>{}};
 function draw(){
   const t=(performance.now()-began)/1000,hand=ride.hand(task.x);
   if(!hand||view!=='plan'||t>back+.35)return unhook();
   const dx=task.x-hand.x,dy=task.y-scrollY-hand.y,side=dx<-1?-1:1,far=Math.max(crook+1,Math.hypot(dx,dy)),long=Math.sqrt(far*far-crook*crook);
   // Straight down is no turn at all. The crook lies beside the rod, and its middle is where it takes hold.
   const to=-Math.atan2(Math.abs(dx),dy)+Math.atan2(crook,long),down=innerHeight-hand.y+20,swing=Math.min(.75,260/long);
   let turn,reach,hook=1;
   if(t<out){const k=ease(t/out);turn=to*k;reach=mix(down,long,ease(t/out*1.15));hook=k}
   else if(t<coax){const k=(t-out)/(coax-out),pull=Math.sin(k*Math.PI*5)*(.35+.65*k);turn=to+pull*Math.min(.05,6/long);reach=long-Math.abs(pull)*4}
   else if(t<wind){const k=ease((t-coax)/(wind-coax));turn=to+k*swing*.16;reach=long+k*5}
   else if(t<fling){const k=(t-wind)/(fling-wind);turn=mix(to+swing*.16,to-swing,k*k);reach=mix(long+5,long*.94,k)}
   else{const k=(t-fling)/(back-fling),e=ease(k);turn=mix(to-swing,0,e)+Math.sin(Math.max(0,k-.75)*12)*Math.exp(-Math.max(0,k-.75)*5)*.012*(k>.75);reach=mix(long*.94,down,e);hook=1-e}
   const cos=Math.cos(turn),sin=Math.sin(turn),at=(u,v)=>[hand.x+side*(u*cos-v*sin),hand.y+u*sin+v*cos];
   const r=crook*hook,p=n=>n.map(v=>v.toFixed(1)).join(' ');
   rod.setAttribute('d',`M${p(at(0,0))}L${p(at(0,reach))}`+(r>.5?`A${r.toFixed(1)} ${r.toFixed(1)} 0 0 ${side>0?0:1} ${p(at(2*r,reach))}`:''));
   let [x,y]=at(crook,reach),angle=0,seen=1;
   if(t<out){x=task.x;y=task.y-scrollY}
   else if(t<fling)angle=(turn-to)*side*(t<coax?4:1.2);
   else{
     loose??={x,y,vx:side*(Math.cos(to)*620+260),vy:Math.sin(to)*620-330,angle:(turn-to)*side*1.2};
     const s=t-fling;x=loose.x+loose.vx*s;y=loose.y+loose.vy*s+650*s*s;angle=loose.angle+side*s*8;seen=1-ease((s-.2)/.38);
   }
   thing.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${angle.toFixed(3)}rad)`;thing.style.opacity=seen;
   ride.wield(turn*side,task.x,t>fling);
   frame=requestAnimationFrame(draw);
 }
 draw();
}
