'use strict';
/* A small game in the landscape over the plan. Someone sleeps standing, and holds an umbrella whose pole is the line of today. A click, and the line is drawn up into the pole, they turn the umbrella over and jump in, and hills grow up to ride on.
   Press to jump, and keep holding to turn a somersault. Press anew in the air and hold, and the umbrella is a parachute that all hang from. There is nothing to lose and nothing to count.
   Friends wait along the way and all come along, until there is a heap in the umbrella. Afterwards they stand on the hill to the left of today, until the app is started anew.
   When the pointer leaves, the hills sink back, everyone hops out and the umbrella is the line of today again.
   It is drawn with thin lines on the paper of the page, so that it never takes over from the plan. */
const ride=(()=>{
 const tall=156,floor=220,turn=Math.PI*2,deep=.152,stretch=1700,railFrom=900,railLong=470,railHigh=46,zoom=.56,small=.5,low=40,steepness=.05;
 // The cloth gives way: pressed together it is wide and flat below, and springs back narrow and deep.
 const top=f=>{const w=306*(1+.13*f),t=-80*f,m=169*(1+.7*f),i=t*.45;return new Path2D(`M${w} ${t}C${w} ${t-150} ${m} -306 0 -306C${-m} -306 ${-w} ${t-150} ${-w} ${t}C${-w*.84} ${t-66} -152 ${i-66} -102 ${i}C-52 ${i-66} 52 ${i-66} 102 ${i}C152 ${i-66} ${w*.84} ${t-66} ${w} ${t}Z`)};
 const pole=long=>new Path2D(`M0 -340v${440+long}a58 58 0 0 0 116 0`);
 // Where the figure stands at rest: on today, which may be scrolled away.
 const rest=()=>Number(canvas.parentElement?.dataset.at??wide*.5);
 let canvas,pen,moved=0,byKeys=false,wide=0,last=0,frame=0,clock=0,looked=0;
 // How far the change from rest to ride has come, from 0 to 1, and whether someone is there to play or only to look.
 let change=0,playing=false,near=false,wake=0;
 // How much of the line of today has been drawn up into the pole. Not until all of it is there is the umbrella lifted.
 let drawn=0,shown=0;
 // How far the umbrella is turned when its handle is used to reach for something on the timeline.
 let wielded=null;
 let x=0,y=floor+7,vx=0,vy=0,air=0,onRail=false,spin=0,tilt=0,camera=0,rise=0,held=false,wants=0,joy=0,dizzy=0,squash=0,spring=0,hop=false,trick=false,pull=0,chute=0,rush=0,safe=0;
 let bits=[],surface=[];
 const met=new Map(),cheered=new Set();
 // The first is always there. The others wait along the way, and stay when they have been picked up. They are a few more than there is room for.
 const crew=[[1.2,'bear',0],[.8,'bear',1],[.64,'bear',2],[.7,'rabbit',2],[.62,'cat',3],[.56,'bird',4],[.74,'mouse',1],[.66,'bear',5],[.54,'rabbit',0]]
   .map(([size,kind,coat],n)=>({n,size,kind,coat,joined:n?0:1,at:0,thrown:0,blink:2+Math.random()*3,sx:0,sd:0,ox:0,od:0,vox:0,vod:0}));
 // Those who are along, in the order they came. The first three have a seat, and the rest are a heap on top of them, from the middle and out. A seat is how far to the side and how far down it is.
 const aboard=[crew[0]],heap=[[-8,[0,-24,24]],[-25,[12,-12]],[-42,[0]]].flatMap(([down,all])=>all.map(side=>[side,down]));
 const seatOf=(c,n)=>n<3?[[-13,20,-31][n],16-(1.2-c.size)*16]:heap[n-3];
 // How much the first one lifts the arms around the nearest, to keep them in.
 let grip=0;
 let whirl=0;
 const between=(a,b)=>a+Math.random()*(b-a),mix=(a,b,k)=>a+(b-a)*k,bound=(v,a,b)=>Math.max(a,Math.min(b,v)),toward=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt)),smooth=k=>{k=bound(k,0,1);return k*k*(3-2*k)};
 const chance=n=>{const s=Math.sin(n*127.1+31.7)*43758.5453;return s-Math.floor(s)};
 // At rest they are a small figure at the bottom of the page. The width and all drawing are in the measures of the world.
 const scale=()=>mix(small,zoom,smooth(change)),span=()=>wide/scale();
 const grown=()=>smooth((change-.3)/.7);

 /* The hills lie on a long slope, and are flatter where there is a rail to ride on. */
 const fallen=at=>at>0?steepness*at*at/(at+400):0;
 const beginOf=at=>Math.floor((at-railFrom+300)/stretch)*stretch+railFrom,flat=at=>{const from=beginOf(at);return from<0?0:smooth((at-from+260)/220)*smooth((from+railLong+260-at)/220)};
 function high(at){
   const hills=36+20*Math.sin(at*.0098)+12*Math.sin(at*.0051+1.3)+9*Math.sin(at*.0187+.5);
   return mix(hills,34,.9*flat(at))*smooth((at+60)/520);
 }
 const ground=at=>floor+7+(fallen(at)-high(at))*grown(),slope=at=>(ground(at+3)-ground(at-3))/6;
 const railAt=at=>{const from=beginOf(at);return from>0&&at>=from&&at<=from+railLong?floor+7+(fallen(at)-34-railHigh)*grown():null};

 // What lies along the way: stones and hedgehogs to jump over, clouds to stay under, and gusts of wind to be carried by.
 // The umbrella is also what it is made for: turned towards a cloud it keeps everyone dry.
 // A cloud never hangs next to something that has to be jumped over.
 function thing(n,alone=false){
   const at=n*330+chance(n+.21)*110,luck=chance(n+.55),hard=.42+.16*bound(at/14000,0,1);
   if(at<760||flat(at)>.04)return null;
   const kind=luck<hard*.38?'stone':luck<hard*.7?'hedgehog':luck<hard?'cloud':luck>.7?'gust':'';
   if(kind==='cloud'&&!alone&&[-1,1].some(k=>['stone','hedgehog'].includes(thing(n+k,true)?.kind)))return null;
   return kind&&{n,at,kind};
 }
 const known=new Map(),placed=n=>{if(!known.has(n))known.set(n,thing(n));return known.get(n)};
 const things=(from,to)=>{const list=[];for(let n=Math.floor(from/330)-1;n<=to/330;n++){const t=placed(n);if(t)list.push(t)}return list};
 const woods=new Map();
 function wood(n){
   if(!woods.has(n)){
     const at=n*118+chance(n)*70,none=at<150||chance(n+.37)>.62||flat(at)>.25||things(at-70,at+70).some(t=>t.kind!=='cloud'&&Math.abs(t.at-at)<62);
     woods.set(n,none?null:{at,kind:Math.floor(chance(n+.13)*3),size:mix(.62,.95,chance(n+.71))});
   }
   return woods.get(n);
 }

 function make(){
   canvas=document.createElement('canvas');canvas.className='drizzle';canvas.tabIndex=0;canvas.setAttribute('role','img');
   canvas.setAttribute('aria-label',tr('A small game: click to ride the umbrella over the hills. Press to jump, and keep holding to turn a somersault. Press again in the air to glide. The space bar works too.'));
   pen=canvas.getContext('2d');
   const at=e=>e.clientX-canvas.getBoundingClientRect().left;
   // The row is as wide as the page, but only the figure in the middle of it wakes and can be pressed.
   const touches=e=>Math.abs(at(e)-rest())<27;
   canvas.addEventListener('pointermove',e=>{
     looked=at(e);moved=performance.now();
     if(playing)return;
     const here=e.pointerType!=='touch'&&looked-rest()<Math.max(110,camp().right*small+30)&&looked-rest()>Math.min(-110,camp().left*small-30);
     canvas.style.cursor=touches(e)?'pointer':'';
     if((here||near)&&!calm()){near=here;run()}
   });
   // A finger leaves every time it is lifted. There a touch somewhere else ends the ride.
   canvas.addEventListener('pointerleave',e=>{if(e.pointerType!=='touch')leave()});
   document.addEventListener('pointerdown',e=>{if(e.target!==canvas)leave()});
   canvas.addEventListener('pointerdown',e=>{if(e.button===0&&(playing||touches(e))){byKeys=false;looked=at(e);press()}});
   // A phone takes a finger that is held down for a wish to mark something.
   canvas.addEventListener('touchstart',e=>{if(playing&&e.cancelable)e.preventDefault()},{passive:false});
   canvas.addEventListener('contextmenu',e=>{if(playing)e.preventDefault()});
   for(const name of ['pointerup','pointercancel'])document.addEventListener(name,()=>{held=false});
   // The page may be drawn anew in the middle of a ride. Then the focus is only gone for a moment.
   canvas.addEventListener('blur',()=>setTimeout(()=>{if(byKeys&&document.activeElement!==canvas)leave()}));
   window.addEventListener('blur',leave);
   // When the plan is scrolled sideways they follow at once, and do not wait for the next picture.
   window.addEventListener('scene',()=>{if(wide&&!change)draw()});
   canvas.addEventListener('keydown',e=>{
     if(e.key==='Escape'&&playing){e.stopPropagation();return leave()}
     if(![' ','ArrowUp','Enter'].includes(e.key))return;
     e.preventDefault();byKeys=true;if(!e.repeat)press();
   });
   canvas.addEventListener('keyup',()=>{held=false});
   new ResizeObserver(fitIn).observe(canvas);
   document.addEventListener('visibilitychange',()=>{if(document.hidden)leave()});
 }
 function fitIn(){
   const w=canvas.clientWidth;
   if(!w)return;
   wide=w;fine();
   if(!frame)draw();
 }
 // The row grows with the hills, and the page follows so that they are seen.
 function room(){
   const slot=canvas.parentElement;
   if(!slot)return;
   slot.parentElement?.classList.toggle('riding',playing&&drawn===1||change>.3);
   canvas.style.top=Number(slot.dataset.ground)-tall+14+'px';
   // What is seen and can be pressed at rest is no more than where they stand, so that the signs can be reached.
   const now=camp();if(now!==fenced){fenced=now;canvas.style.setProperty('--west',Math.max(54,-now.left*small+16)+'px');canvas.style.setProperty('--east',Math.max(54,now.right*small+16)+'px')}
   // The line is only touched when more or less of it is to be seen, or when the plan has been drawn anew under it.
   if(drawn!==shown){drawUpLine(drawn**2.1,canvas.getBoundingClientRect().top+tall-8);shown=drawn}
 }
 function fine(){
   const sharp=Math.min(2,devicePixelRatio||1);
   canvas.width=Math.round(wide*sharp);canvas.height=Math.round(tall*sharp);pen.setTransform(sharp,0,0,sharp,0,0);
 }
 function run(){if(!frame){last=performance.now();frame=requestAnimationFrame(tick)}}
 function leave(){playing=near=held=false;pull=0}
 // They are met now and then, and always one at a time.
 const further=()=>between(3500,6000);
 const wait=c=>{c.at=Math.max(x+2600,...crew.filter(o=>o!==c&&!o.joined).map(o=>o.at))+further()};
 function join(c){c.joined=.01;c.lx=undefined;[c.sx,c.sd]=seatOf(c,aboard.length);c.ox=c.od=c.vox=c.vod=0;aboard.push(c);joy=1.3;burst(8,'gold',screen(c.at),ground(c.at)+camera-25,60)}
 function press(){
   if(playing){held=true;wants=.14;trick=false;pull=air&&!hop?.001:0}
   else{playing=near=true;canvas.style.cursor='pointer';if(change<.05){x=0;vx=vy=air=spin=tilt=0;y=ground(0);onRail=hop=false;rush=safe=chute=0;met.clear();cheered.clear();whirl=0;let at=300;for(const c of crew)if(!c.joined){c.thrown=0;c.at=at+=further()}}}
   run();
 }
 function tick(now){
   // Someone who only stands there and looks is drawn a few times a second, and not at all once the pointer lies still.
   const still=!change&&!playing&&!drawn,since=now-last;
   const dt=Math.min(.05,since/1000);
   last=now;
   for(let i=0;i<4;i++)move(dt/4);
   room();draw();
   if(!canvas.isConnected||still&&near&&now-moved>1500||!near&&!change&&!drawn&&wake<.01&&!bits.length){frame=0;if(!canvas.isConnected)leave();return}
   // Most of the work is in showing each picture, whatever is in it. Thirty in a second are enough for hills that roll by.
   setTimeout(()=>{frame=requestAnimationFrame(tick)},Math.max(0,now+(still&&near&&wake>.95?95:28)-performance.now()));
 }
 function burst(n,kind,sx,sy,speed){for(let i=0;i<n;i++)bits.push({x:sx,y:sy,vx:between(-speed,speed),vy:between(-speed*1.3,-speed*.2),life:kind==='leaf'?between(.7,1.4):between(.3,.7),kind,shade:Math.random()})}

 function move(dt){
   clock+=dt;
   if(playing&&drawn<1){drawn=Math.min(1,drawn+dt/.62);if(drawn===1){squash=-.34;spring=-3}}
   else if(!playing&&!change)drawn=Math.max(0,drawn-dt/.5);
   change=bound(change+(playing?drawn===1?dt/1.15:0:-dt/.95),0,1);
   wake=toward(wake,near?1:0,6,dt);if(!near&&wake<.012)wake=0;
   joy=Math.max(0,joy-dt);dizzy=Math.max(0,dizzy-dt);wants=Math.max(0,wants-dt);spring+=(-300*squash-11*spring)*dt;squash=bound(squash+spring*dt,-.8,.8);rush=Math.max(0,rush-dt);safe=Math.max(0,safe-dt);
   for(const [n,ago] of met)met.set(n,ago+dt);
   for(const c of crew){c.blink-=dt;if(c.blink<-.13)c.blink=between(1.5,5);c.thrown=Math.max(0,c.thrown-dt/1.1)}
   const before=x;
   if(change>0){skate(dt);jostle(dt);trail(dt)}
   scatter(dt,x-before);
 }
 function jump(steep){wants=pull=0;vy=steep*vx*.6-345;air=.001;onRail=hop=false;trick=true;squash=-.5}
 function skate(dt){
   const pace=smooth((change-.55)/.45),floorAt=ground(x),steep=slope(x),rail=railAt(x);
   if(hop&&wants&&pace>.6)jump(steep);
   if(!air){
     const lean=onRail?.12:Math.atan(steep);
     vx+=(900*Math.sin(lean)*.9-(vx-325)*.42)*dt;vx=bound(vx,175*pace,680*Math.max(pace,.05));
     if(wants&&pace>.6)jump(onRail?0:steep);
   }
   x+=vx*pace*dt;
   if(air){
     air+=dt;vy+=940*dt;
     // A new press in the air, that is not just a jump asked for a little early, turns the umbrella over their heads.
     if(pull&&held)pull+=dt;else pull=0;
     if(chute>.4&&vy>52)vy=toward(vy,52,11,dt);
     const old=y;
     y+=vy*dt;
     whirl=toward(whirl,held&&trick&&!hop&&air>.16?-turn/.58:0,10,dt);
     if(held&&trick&&!hop&&air>.16)spin-=turn/.58*dt;else spin=toward(spin,Math.round(spin/turn)*turn,8,dt);
     const now=railAt(x);
     if(now!==null&&vy>0&&old<=now&&y>=now)land(now,true);
     else if(y>=ground(x))land(ground(x),false);
   }else if(onRail){
     if(rail===null){onRail=false;air=.001;vy=steepness*vx}
     else{y=rail;if(Math.random()<dt*46)bits.push({x:screen(x)-8,y:y+camera,vx:between(-170,-60),vy:between(-90,10),life:between(.2,.45),kind:'gold'})}
   }else{
     // The ground falls away faster than they do, and they fly.
     vy=(floorAt===y?steep*vx*pace:vy)+940*dt;
     const next=ground(x);
     if(change===1&&next-y-vy*dt>50*dt*dt){air=.001;y+=vy*dt}
     else{y=next;vy=slope(x)*vx*pace}
     if(pace>.9&&Math.random()<dt*vx*.09)bits.push({x:screen(x)-14,y:y+camera-2,vx:between(-90,-20),vy:between(-80,-15),life:between(.25,.5),kind:'grass'});
   }
   if(!air){spin=toward(spin,0,9,dt);whirl=toward(whirl,0,10,dt);pull=0}
   // The cloth fills and lifts them a little.
   if(!chute&&pull>.1&&floorAt-y>22){vy=Math.min(vy,0)-60;spring=-5}
   chute=bound(chute+(pull>.1&&(chute||floorAt-y>22)?dt/.2:-dt/.24),0,1);
   tilt=toward(tilt,chute>.3?Math.sin(clock*2.8)*.13:air?bound(vy*.0007,-.4,.4):onRail?Math.atan(steepness):Math.atan(slope(x)),air?4:16,dt);
   const drop=fallen(x)*grown();
   // A high heap needs more of the sky.
   rise=toward(rise,Math.max(0,158+Math.min(34,aboard.length*1.6)-(y-drop)),5,dt)*smooth(change*2);camera=rise-drop;
   if(change===1)meet();
   // Those who hang furthest down can reach someone too.
   for(const c of crew)if(!c.joined&&change===1&&!c.thrown&&(Math.abs(x-c.at)<26&&ground(c.at)-y<60||chute>.5&&aboard.some(o=>o.lx!==undefined&&Math.abs(o.lx-c.at)<20&&ground(c.at)-o.ly<42)))join(c);
   // Whoever is flown past waits a good way further on.
   for(const c of crew)if(!c.joined&&!c.thrown&&change===1&&x>c.at+500)wait(c);
   for(const c of crew)if(c.joined&&c.joined<1)c.joined=Math.min(1,c.joined+dt*2);
 }
 // The heap is not tied down. It is left behind in a turn, lifts when they fall and is pressed together when they land, the most at the top.
 function jostle(dt){
   for(const [n,c] of aboard.entries()){
     const [side,down]=seatOf(c,n),loose=n<3?(n?.3:0):.75+.5*chance(c.n+.3),h=n<3?20:14-down;
     c.sx=toward(c.sx,side,7,dt);c.sd=toward(c.sd,down,7,dt);
     const left=(-whirl*h*-.028-vx/500*h*.13+Math.sin(clock*9+c.n*2)*vx*.0022)*loose,lift=(air?bound(vy,-260,480)*h*.0013:0)*loose+Math.abs(whirl)*h*.022*loose;
     c.vox+=((left-c.ox)*150-c.vox*8)*dt;c.vod+=((-lift-c.od)*170-c.vod*8)*dt;
     c.ox=bound(c.ox+c.vox*dt,-h,h);c.od=bound(c.od+c.vod*dt,-h*1.3,h*.28);
   }
   grip=toward(grip,air?bound(Math.abs(whirl)/8+Math.max(0,vy)/400,0,1):0,10,dt);
 }
 const tossed=(side,up)=>{for(const c of aboard.slice(1)){c.vox+=between(-side,side);c.vod-=between(up*.4,up)}};
 // Under the parachute the first two hold the handle and the third holds on to a foot. The rest hold on to each other, in three strings that trail behind like the tail of a kite.
 const places=[[-11,64],[17,58],[-15,87]],under=(cx,cy,sx,sy)=>[cx+Math.cos(tilt)*sx-Math.sin(tilt)*sy,cy+Math.sin(tilt)*sx+Math.cos(tilt)*sy];
 function trail(dt){
   if(!chute){for(const c of aboard)c.lx=undefined;return}
   for(const [n,c] of aboard.entries()){
     if(n<3){[c.lx,c.ly]=under(x,y-100,...places[n]);continue}
     const o=aboard[n-3],[ax,ay]=n===3?[o.lx-13,o.ly-22]:[o.lx,o.ly],long=n===3?12+34*c.size:38*c.size+7;
     if(c.lx===undefined){c.lx=ax-6;c.ly=ay+8;c.lvx=vx;c.lvy=vy}
     const wind=[5.2,1.9,3.2][n%3]*(1+.25*Math.sin(clock*3.1+n)),ox=c.lx,oy=c.ly;
     c.lvx-=c.lvx*wind*dt;c.lvy+=(940-c.lvy*wind+Math.sin(clock*7+n*1.3)*420)*dt;
     c.lx+=c.lvx*dt;c.ly+=c.lvy*dt;
     const dx=c.lx-ax,dy=c.ly-ay,far=Math.hypot(dx,dy)||1;
     if(far>long){c.lx=ax+dx/far*long;c.ly=ay+dy/far*long}
     const low=ground(c.lx),hits=c.ly>low;
     if(hits)c.ly=low;
     c.lvx=bound((c.lx-ox)/dt,-900,900);c.lvy=hits?-between(60,190):bound((c.ly-oy)/dt,-700,700);
   }
 }
 function meet(){
   for(const t of things(x-60,x+60)){
     if(met.has(t.n)||Math.abs(t.at-x)>(t.kind==='cloud'?42:t.kind==='gust'?34:25))continue;
     const above=ground(t.at)-y;
     if(t.kind==='gust'){if(above<(chute>.4?125:60)){if(chute>.4){vy=-300;squash=-.4}else tossed(60,160);met.set(t.n,0);vx=Math.max(vx+170,540);rush=1.5;safe=Math.max(safe,.9);joy=Math.max(joy,.9);burst(16,'leaf',screen(x)-30,y+camera-18,110)}continue}
     if(t.kind==='cloud'){
       // With the umbrella turned towards it the cloud does no harm. It is rather cheered up.
       if(above<48||above>165)continue;
       const ang=tilt+spin+Math.PI*smooth(chute),dx=t.at-x,dy=134-above-46,far=Math.hypot(dx,dy)||1;
       if((-Math.sin(ang)*dx-Math.cos(ang)*dy)/far>.35){
         met.set(t.n,0);cheered.add(t.n);joy=1.4;rush=Math.max(rush,.9);vx+=70;safe=Math.max(safe,.5);
         burst(22,'water',screen(x)+dx*.4,y+camera-92,150);continue;
       }
       if(Math.abs(dx)>12||above<70)continue;
     }
     if(safe||t.kind!=='cloud'&&above>19)continue;
     met.set(t.n,0);bump(t.kind);
   }
 }
 // A bump costs speed. Now and then the last to come flies off, and waits further on.
 function bump(kind){
   vx*=.42;rush=0;dizzy=1.1;safe=1.6;squash=.6;
   burst(16,kind==='cloud'?'water':'grass',screen(x),y+camera-20,130);
   if(kind==='cloud')vy=Math.max(vy,60);
   tossed(170,260);
   if(aboard.length>1&&Math.random()<.3){const c=aboard.pop();c.joined=0;c.thrown=1;c.lx=undefined;wait(c)}
 }
 function land(at,rail){
   const rounds=Math.round(spin/turn),off=Math.abs(spin-rounds*turn),fast=vy,hit=Math.max(0,vy-(rail?steepness:slope(x))*vx);
   y=at;air=0;hop=false;onRail=rail;spin-=rounds*turn;squash=bound(hit/1400,0,.3);spring=bound(hit/40,0,11);
   for(const c of aboard.slice(1))c.vod+=hit*between(.15,.45);
   if(off>1.25){dizzy=1.1;vx*=.55;burst(14,'grass',screen(x),y+camera,110)}
   else if(rounds){joy=1.4;vx+=110;rush=Math.max(rush,.8);burst(14,'leaf',screen(x),y+camera-8,120)}
   else if(fast>250)burst(6,'grass',screen(x),y+camera,70);
   vy=(rail?steepness:slope(x))*vx;
   // After a hard landing they bounce once more, and a press in that little bounce is a jump.
   if(!rail&&off<=1.25&&hit>230){vy-=Math.min(110,hit*.26);air=.001;hop=true}
 }
 const spot=()=>mix(rest(),Math.max(wide*.27,80),smooth(change))/scale(),screen=at=>spot()+at-x;
 function scatter(dt,went){
   bits=bits.filter(b=>{b.life-=dt;b.x+=b.vx*dt-went*.6;b.y+=b.vy*dt;b.vy+=(b.kind==='leaf'?70:330)*dt;if(b.kind==='leaf')b.y+=Math.sin(clock*7+b.shade*9)*26*dt;return b.life>0});
 }

 /* Drawing, in the colours of the plan */
 const paper='#f5f0e8',faint='#cfc6b5',line='#aba08f',coats=[['#a9825a','#f0dfc2'],['#8fa3b3','#e9eef0'],['#e2cfae','#fbf4e6'],['#c79a6b','#f6e8d0'],['#8c8379','#e6dfd3'],['#a3ad82','#eef0de']];
 const ball=(bx,by,rx,ry=rx)=>{pen.beginPath();pen.ellipse(bx,by,rx,ry,0,0,7);pen.fill()};
 // A grown tree is drawn once and then used as a picture.
 const pictures=[];
 function picture(kind){
   if(!pictures[kind]){
     const c=document.createElement('canvas'),own=pen;c.width=c.height=240;pen=c.getContext('2d');pen.scale(2.4,2.4);pen.translate(50,96);crown(kind);pen=own;pictures[kind]=c;
   }
   return pictures[kind];
 }
 function tree(x,kind,g){
   if(g<=0)return;
   // It grows a little past its height and settles.
   const s=g<1?.12+.8*g:1,sway=Math.sin(clock*1.1+x)*.018;
   pen.save();pen.translate(x,floor+2);pen.rotate(sway);pen.scale(s,s);
   if(g<.3){pen.strokeStyle=faint;pen.lineWidth=2.2;pen.lineCap='round';pen.beginPath();pen.moveTo(0,0);pen.lineTo(0,-34);pen.moveTo(0,-20);pen.quadraticCurveTo(9,-22,12,-34);pen.moveTo(0,-14);pen.quadraticCurveTo(-9,-16,-12,-28);pen.stroke();pen.restore();return}
   pen.drawImage(picture(kind),-50,-96,100,100);
   pen.restore();
 }
 function crown(kind){
   pen.strokeStyle='#a3ad82';pen.fillStyle='#dde2c8';pen.lineWidth=2.2;pen.lineCap=pen.lineJoin='round';
   pen.beginPath();
   if(kind===0)pen.arc(0,-56,21,0,7);else if(kind===1){pen.moveTo(0,-88);pen.lineTo(17,-20);pen.lineTo(-17,-20);pen.closePath()}else pen.ellipse(0,-56,14,27,0,0,7);
   pen.fill();pen.stroke();
   pen.beginPath();pen.moveTo(0,0);pen.lineTo(0,-54);pen.moveTo(0,-36);pen.lineTo(7,-45);pen.moveTo(0,-30);pen.lineTo(-6,-38);pen.stroke();
 }
 // A round one of its own kind.
 function friend(c,at,base,lean,size,look){
   const asleep=wake<.35&&!change||c.blink<0||dizzy>0,glad=joy>0&&!dizzy,s=size*c.size;
   const i=c.n,[body,belly]=coats[c.coat],bird=c.kind==='bird';
   pen.save();pen.translate(at,base);pen.rotate(lean);pen.scale(s*(1+squash*.18),s*(1-squash*.16)*(1+Math.sin(clock*2+i)*.012*wake));
   pen.fillStyle=bird?'#d3a24f':body;ball(-7,-1.5,5,3.4);ball(7,-1.5,5,3.4);pen.fillStyle=body;
   if(c.kind==='bear'){ball(-10.5,-32,4.6);ball(10.5,-32,4.6)}
   else if(c.kind==='mouse'){for(const e of [-12,12]){pen.fillStyle=body;ball(e,-34,7.6);pen.fillStyle=belly;ball(e,-34,4.6)}pen.fillStyle=body}
   else if(c.kind==='cat'){pen.beginPath();for(const e of [-1,1]){pen.moveTo(e*15,-27);pen.lineTo(e*13.5,-44);pen.lineTo(e*3,-36)}pen.fill()}
   else if(c.kind==='rabbit')for(const e of [-1,1]){pen.save();pen.translate(e*6,-35);pen.rotate(e*(.16+.08*Math.sin(clock*3+i)*wake)-squash*e*.5);pen.fillStyle=body;ball(0,-10,4.2,13);pen.fillStyle=belly;ball(0,-10,1.9,9);pen.restore();pen.fillStyle=body}
   else{pen.strokeStyle=body;pen.lineWidth=2.6;pen.lineCap='round';pen.beginPath();for(const e of [-5,0,5]){pen.moveTo(0,-36);pen.quadraticCurveTo(e*.5,-42,e,-44)}pen.stroke()}
   pen.beginPath();pen.moveTo(0,-38);pen.bezierCurveTo(13,-38,19,-24,18.5,-14);pen.bezierCurveTo(18,-2,9,-1,0,-1);pen.bezierCurveTo(-9,-1,-18,-2,-18.5,-14);pen.bezierCurveTo(-19,-24,-13,-38,0,-38);pen.fill();
   pen.fillStyle=belly;ball(look*.5,-11,11.5,9.5);
   pen.fillStyle=pen.strokeStyle='#3a3128';pen.lineWidth=1.5;pen.lineCap='round';
   for(const e of [-6.5,6.5]){if(asleep||glad){pen.beginPath();pen.arc(e+look,asleep?-26.5:-24.5,2.5,asleep?.3:3.45,asleep?2.84:5.97);pen.stroke()}else ball(e+look,-26,1.9,2.2)}
   if(bird){pen.fillStyle='#d3a24f';pen.beginPath();pen.moveTo(look-4,-23.5);pen.lineTo(look+4,-23.5);pen.lineTo(look,glad?-16.5:-18.5);pen.fill()}
   else{if(glad){pen.beginPath();pen.ellipse(look,-20.8,2.6,2.2,0,0,Math.PI);pen.fill()}pen.beginPath();pen.ellipse(look,-22.6,1.7,1.2,0,0,7);pen.fill()}
   pen.fillStyle='rgba(205,110,80,.32)';ball(-10.5+look*.6,-21.5,2.8,1.9);ball(10.5+look*.6,-21.5,2.8,1.9);
   pen.restore();
 }
 // A hill is a line. Under it is the paper of the page, which hides what is behind.
 function hill(fill,step,height,colour){
   const w=span(),under=floor+200;
   pen.beginPath();for(let sx=-5,i=0;sx<=w+step;sx+=step,i++)pen.lineTo(sx,height(sx,i));
   pen.strokeStyle=colour;pen.lineWidth=1.2/scale();pen.lineJoin='round';pen.stroke();
   pen.lineTo(w+step,under);pen.lineTo(-5,under);pen.closePath();pen.fillStyle=fill;pen.fill();
 }
 function world(){
   const g=grown();
   if(g<=0)return;
   const down=camera,far=rise,w=span();
   pen.save();pen.globalAlpha=g;
   pen.globalAlpha=g*.32;hill('#d3d8bd',24,sx=>floor-g*(62+24*Math.sin((sx+x*.25)*.0062)+12*Math.sin((sx+x*.25)*.0143+2))+far*.45,'#d0d2b5');
   pen.globalAlpha=1;
   // Every tree comes up as it is reached.
   for(let n=Math.floor((x-spot()-60)/118);n<=(x+w-spot()+60)/118;n++){
     const one=wood(n);
     if(!one)continue;
     const at=one.at,sx=screen(at),up=smooth((w+50-sx)/190)*g*one.size;
     if(up>.02){pen.save();pen.translate(0,ground(at)+down-floor);tree(sx,one.kind,up);pen.restore()}
   }
   pen.globalAlpha=g;
   const from=x-spot();surface=[];
   for(let sx=-5;sx<=w+10;sx+=10)surface.push(ground(from+sx)+down);
   hill('#c5cda9',10,(sx,i)=>surface[i],'#a9b38a');
   pen.globalAlpha=1;rails(g,down);for(const t of things(x-spot()-80,x+w))show(t,g,down);
   pen.restore();
 }
 // Blades of grass along the line. At rest there are only a few around the feet, and they spread with the hills.
 function grass(){
   const w=span(),left=x-spot(),reach=mix(74,w,smooth(change)),thick=1.05/scale();
   pen.lineCap='round';pen.lineWidth=thick;
   for(const [part,colour] of [[0,'#aab389'],[1,'#8d996c']]){
     pen.strokeStyle=colour;pen.beginPath();
     for(let n=Math.floor(Math.max(left,x-reach)/6);n*6<Math.min(left+w,x+reach);n++){
       if((chance(n+.83)>.68?1:0)!==part)continue;
       const at=n*6+chance(n+.4)*6,thickly=.5+.32*Math.sin(at*.023)+.18*Math.sin(at*.061+2);
       if(chance(n+.17)>.22+.6*thickly)continue;
       const long=(5+chance(n+.61)*(7+11*thickly))*smooth((reach-Math.abs(at-x))/42),off=at-x;
       if(long<3)continue;
       // It sways a little, and lies down behind the umbrella.
       const bend=(chance(n+.29)-.5)*.7+Math.sin(clock*1.3+at*.013)*.13-(change===1&&!air&&off<8&&off>-110?.8*(1+off/110):0),foot=ground(at)+camera*grown(),sx=screen(at);
       pen.moveTo(sx,foot);pen.quadraticCurveTo(sx+bend*long*.25,foot-long*.6,sx+bend*long,foot-long*(1-.3*Math.abs(bend)));
     }
     pen.stroke();
   }
 }
 // The rails are lines of time, with the marks that the plan has.
 function rails(g,down){
   for(let from=beginOf(x-spot()-railLong);from<x+span();from+=stretch){
     if(from<0)continue;
     const a=screen(from),b=a+railLong,level=at=>floor+7+(fallen(at)-34-railHigh)*g+down,h=level(from),end=level(from+railLong);
     if(b<0||a>span())continue;
     pen.save();pen.globalAlpha=g;pen.strokeStyle=line;pen.lineWidth=2;pen.lineCap='round';
     for(const p of [40,railLong/2,railLong-40]){pen.beginPath();pen.moveTo(a+p,level(from+p));pen.lineTo(a+p,ground(from+p)+down+2);pen.stroke()}
     pen.strokeStyle=pen.fillStyle='#4b6a85';pen.lineWidth=2.8;pen.beginPath();pen.moveTo(a,h);pen.lineTo(b,end);pen.stroke();
     pen.save();pen.translate(a,h);pen.rotate(Math.PI/4);pen.fillRect(-5,-5,10,10);pen.restore();
     pen.fillStyle='#fffdf9';pen.lineWidth=2.4;pen.beginPath();pen.arc(b,end,5,0,7);pen.fill();pen.stroke();pen.restore();
   }
 }
 // A stroke of wind that ends in a curl, as far along as it has come.
 function curl(cx,cy,long,round,seen,part){
   if(seen<=0)return;
   const all=long+round*4.6;
   pen.save();pen.globalAlpha=seen;pen.lineCap='round';pen.setLineDash([all*part,all*2]);
   for(const [colour,thick] of [['#fffdf9',4.6],['#9fb4c2',2]]){
     pen.strokeStyle=colour;pen.lineWidth=thick;pen.beginPath();pen.moveTo(cx,cy);pen.quadraticCurveTo(cx+long*.5,cy+4,cx+long,cy);
     pen.arc(cx+long,cy-round,round,Math.PI/2,-Math.PI*.96,true);pen.stroke();
   }
   pen.restore();
 }
 function leaf(lx,ly,angle,shade,seen){
   if(seen<=0)return;
   pen.save();pen.globalAlpha=seen;pen.translate(lx,ly);pen.rotate(angle);pen.scale(1,.55+.45*Math.abs(Math.sin(angle*.7)));
   pen.fillStyle=shade<.4?'#87ab93':shade<.75?'#d9b566':'#c98f5f';pen.beginPath();pen.moveTo(-5,0);pen.quadraticCurveTo(0,-4.4,5,0);pen.quadraticCurveTo(0,4.4,-5,0);pen.fill();pen.restore();
 }
 function show(t,g,down){
   const ago=met.get(t.n),sx=screen(t.at),hit=ago!==undefined&&t.kind!=='gust'&&!cheered.has(t.n),up=g*(hit?bound(1-ago/.9,0,1):1);
   if(up<=0||sx<-60)return;
   const lean=Math.atan(slope(t.at));
   pen.save();pen.globalAlpha=up;pen.translate(sx+(hit&&t.kind!=='cloud'?ago*vx*1.2:0),ground(t.at)+down-(hit&&t.kind!=='cloud'?Math.sin(Math.min(1,ago/.9)*Math.PI)*70:0));pen.rotate(hit&&t.kind!=='cloud'?ago*9:lean);
   if(t.kind==='stone'){
     pen.fillStyle='#e3dccf';pen.strokeStyle='#8d867c';pen.lineWidth=2.2;pen.lineCap='round';pen.beginPath();pen.moveTo(-17,1);pen.bezierCurveTo(-19,-13,-9,-21,1,-20);pen.bezierCurveTo(13,-19,19,-10,17,1);pen.fill();pen.stroke();
     pen.beginPath();pen.moveTo(-7,-12);pen.quadraticCurveTo(-3,-15,2,-14);pen.stroke();
   }else if(t.kind==='hedgehog'){
     const sigh=1+Math.sin(clock*2.4+t.n)*.03;
     pen.scale(1,sigh);pen.fillStyle='#6d5a49';pen.beginPath();pen.moveTo(-17,1);
     for(let i=0;i<=9;i++){const a=Math.PI*(1-i/9),b=Math.PI*(1-(i+.5)/9);pen.lineTo(Math.cos(a)*15,-Math.sin(a)*15);if(i<9)pen.lineTo(Math.cos(b)*20,-Math.sin(b)*20)}
     pen.lineTo(15,1);pen.closePath();pen.fill();
     pen.fillStyle='#dcc6a4';pen.beginPath();pen.moveTo(-9,1);pen.quadraticCurveTo(-13,-13,-20,-6);pen.quadraticCurveTo(-26,-2,-22,1);pen.closePath();pen.fill();
     pen.fillStyle=pen.strokeStyle='#3a3128';ball(-24,-2.5,1.8);pen.lineWidth=1.3;pen.beginPath();pen.arc(-16,-5,1.9,.3,2.84);pen.stroke();
   }else if(t.kind==='cloud'){
     pen.rotate(-lean);pen.translate(0,-134+Math.sin(clock*1.6+t.n)*4);
     pen.strokeStyle='rgba(75,106,133,.55)';pen.lineWidth=1.7;pen.lineCap='round';pen.beginPath();
     for(let i=0;i<5;i++){const fall=(clock*1.5+i*.37)%1;pen.moveTo(-22+i*11,12+fall*24);pen.lineTo(-22+i*11,18+fall*24)}
     if(!cheered.has(t.n))pen.stroke();pen.fillStyle=cheered.has(t.n)?'#fffdf9':'#7d8b99';ball(0,2,32,11);ball(-12,-7,14,12);ball(8,-9,17,14);
     if(cheered.has(t.n)){pen.strokeStyle='#7d8b99';pen.lineWidth=1.7;for(const e of [-8,8]){pen.beginPath();pen.arc(e,-2,2.8,3.45,5.97);pen.stroke()}pen.beginPath();pen.arc(0,-1,3.4,.4,2.74);pen.stroke()}
     else{pen.strokeStyle='#eef0f1';pen.lineWidth=1.6;for(const e of [-7,7]){pen.beginPath();pen.moveTo(e*1.5,-4);pen.lineTo(e*.65,-1.6);pen.stroke()}}
   }else{
     // It rolls in place until they come, and then blows itself out.
     const left=ago===undefined?1:bound(1-ago/.7,0,1),blow=ago===undefined?0:ago*120;
     for(const [i,cx,cy,long,round] of [[0,-44,-12,46,9],[1,-26,-30,40,11],[2,-52,-47,38,7]])curl(cx+blow+Math.sin(clock*1.7+i*2)*5,cy+Math.sin(clock*2.3+i)*2,long,round,up*left*.95,.86+.14*Math.sin(clock*2+i*1.9));
     for(let i=0;i<6;i++){const a=clock*(1.6+i*.13)+i*1.05;leaf(blow+Math.cos(a)*(26+i*5),-30+Math.sin(a)*(13+i*2.4),a*2,i/6,up*left)}
   }
   pen.restore();
 }
 function draw(){
   if(!wide)return;
   pen.clearRect(0,0,wide,tall);
   const z=scale(),w=span(),see=()=>{pen.save();pen.translate(0,mix(tall-10,124,smooth(change)));pen.scale(z,z);pen.translate(0,-floor)};
   see();world();grass();pen.restore();
   see();
   for(const c of crew)if(!c.joined&&!c.thrown&&change){const sx=screen(c.at);if(sx>-40&&sx<w+40)friend(c,sx,ground(c.at)+camera-Math.abs(Math.sin(clock*5+c.n))*6,0,grown(),-2.4)}
   if(rush>0){
     // The wind that carries them curls behind the umbrella, with leaves in it.
     for(let i=0;i<4;i++){const run=(clock*.95+i*.27)%1;curl(spot()-70-run*170,y+camera-6-i*15+Math.sin(clock*3+i)*4,48+i%2*22,7+i%3*2,Math.min(1,rush)*Math.sin(run*Math.PI)*.8,1)}
     for(let i=0;i<5;i++){const a=clock*5.5+i*1.26;leaf(spot()-20+Math.cos(a)*58,y+camera-34+Math.sin(a)*24,a*1.4,i/5,Math.min(1,rush))}
   }
   everyone();
   for(const c of crew)if(c.thrown){const k=bound(1-c.thrown,0,1);friend(c,mix(spot(),w+60,k*k*.4+k*.6),y+camera-50-Math.sin(k*Math.PI*.8)*(70+c.n%5*14),k*(8+c.n%4*2),1,0)}
   for(const b of bits){pen.globalAlpha=Math.min(1,b.life*3.5);pen.fillStyle={water:'rgba(75,106,133,.7)',gold:'#d9a441',grass:'#b9b19c'}[b.kind];if(b.kind==='leaf')leaf(b.x,b.y,clock*6+b.shade*9,b.shade,Math.min(1,b.life*2.5));else ball(b.x,b.y,b.kind==='water'?1.6:2.3)}
   pen.globalAlpha=1;pen.restore();
 }
 // At rest they gather on the hill to the left of today, where there is room, and those who find none there stand to the right.
 let camped={},fenced=null;
 function camp(){
   const home=Number(canvas.parentElement?.dataset.home)||rest(),room=home/small-30,key=[aboard.map(c=>c.n),room,wide]+'';
   if(camped.key===key)return camped;
   const spots=[],steps=aboard.map((c,i)=>i<3?0:37*c.size*(.85+.5*chance(i+.9))+(chance(i+.45)>.72?24:0)),sum=list=>list.reduce((a,b)=>a+b,0)||1,squeeze=bound((room-66)/sum(steps),.62,1);
   let left=-66,right=66,n=3;
   for(;n<steps.length&&-left+steps[n]*squeeze<room;n++)spots[n]=left-=steps[n]*squeeze;
   const tighter=bound(((wide-home)/small-110)/sum(steps.slice(n)),.45,1);
   for(;n<steps.length;n++)spots[n]=right+=steps[n]*tighter;
   return camped={key,spots,left,right};
 }
 // The umbrella and everyone in it. At rest its pole goes down into the line of today. It is lifted, and swings round to be ridden in.
 // Close to the left edge, as on a phone, they stand on the other side of the pole.
 const side=()=>rest()<44?-1:1;
 function everyone(){
   const k=smooth(change),out=smooth(change/.3),over=smooth((change-.3)/.52),mid=spot(),size=deep,turned=side(),depth=306*deep,ang=tilt+spin,hang=smooth(chute),low=1-squash*.3;
   const boat={x:mid+Math.sin(tilt)*depth,y:y+camera-Math.cos(tilt)*depth*low};
   let cx=mix(mix(mid,boat.x,over)+Math.sin(Math.PI*over)*34,mid,hang)+Math.sin(Math.PI*hang)*30,cy=mix(mix(floor-47-13*out,boat.y,over),y+camera-100,hang),facing=mix(.1*out*turned,Math.PI+ang,over)-Math.PI*hang;
   const look=change>.5?2.4:bound((looked/scale()-mid)/110,-1,1)*2.6*wake,spots=camp().spots;
   const seat=(side,down)=>[boat.x+Math.cos(ang)*side-Math.sin(ang)*down,boat.y+Math.sin(ang)*side+Math.cos(ang)*down];
   const seated=()=>{for(let i=aboard.length-1;i>=0;i--){
     const c=aboard[i],late=smooth((change-.36-(i<3?i*.05:i%6*.024))/.5),sit=seat(c.sx+c.ox,c.sd+c.od),at=i<3?[-21,19,-51][i]*turned:spots[i];
     // On the hill they stand in it, some a little nearer than others.
     const foot=ground(x)+camera-3+(i<3?0:(roll(at*scale())/scale()+chance(i+.7)*7)*(1-grown()));
     c.px=mix(mid+at,sit[0],late);c.py=mix(foot,sit[1],late)-Math.sin(Math.PI*late)*(i<3?44:50+i%4*16);c.lean=ang*late+c.ox*.012*late;
     if(hang&&c.lx!==undefined){
       const o=aboard[i-3],string=o&&Math.atan2((i===3?o.lx-13:o.lx)-c.lx,c.ly-(i===3?o.ly-22:o.ly));
       c.px=mix(c.px,screen(c.lx),hang);c.py=mix(c.py,c.ly+camera,hang);c.lean=mix(c.lean,o?string:tilt*1.6+Math.sin(clock*4+i*2)*.07,hang);
     }
     if(c.joined<1){c.px=mix(screen(c.at),c.px,c.joined);c.py=mix(ground(c.at)+camera,c.py,c.joined)-Math.sin(Math.PI*c.joined)*34}
     c.late=late;
   }
   for(let i=aboard.length-1;i>=0;i--){
     const c=aboard[i];
     friend(c,c.px,c.py,c.lean,1-.12*c.late,look);
     // Everyone in a string holds on to the feet of the one before.
     if(hang>.5&&i>3&&c.joined===1){const o=aboard[i-3];for(const e of [-1,1])limb(c,part(c,e*13,-22),[mix(c.px,o.px,.96)+e*4,mix(c.py,o.py,.96)])}
   }};
   const part=(c,sx,sy)=>{const s=c.size*.88;return [c.px+(Math.cos(c.lean)*sx-Math.sin(c.lean)*sy)*s,c.py+(Math.sin(c.lean)*sx+Math.cos(c.lean)*sy)*s]};
   const limb=(c,from,to)=>{pen.strokeStyle=coats[c.coat][0];pen.lineWidth=7*c.size;pen.lineCap='round';pen.beginPath();pen.moveTo(...from);pen.lineTo(...to);pen.stroke()};
   const arm=(i,from,to)=>limb(aboard[i],under(cx,cy,...from),under(cx,cy,...to));
   const hug=()=>{
     const k=smooth((over-.75)/.25);
     if(k&&aboard.length>1)for(const way of [-1,1])limb(aboard[0],part(aboard[0],way*13,-19),part(aboard[0],way*(13+9*k),-19-k*(2+8*grip)));
   };
   const paint=layer=>{
     pen.save();pen.translate(cx,cy);pen.rotate(facing);pen.scale(size*(1+squash*.1),size*low);
     if(layer!=='top'){pen.strokeStyle='#c08a26';pen.lineWidth=27;pen.lineCap='round';pen.stroke(out?pole(mix(170,mix(40,150,k),out)):new Path2D(`M0 -340V${wielded===null?mix(400,190,smooth((drawn-.92)/.08)):190}`))}
     if(layer!=='pole'){pen.fillStyle='#4b6a85';pen.fill(top(squash*1.6))}
     pen.restore();
   };
   if(wielded!==null)[cx,cy,facing]=[mid+26*Math.sin(wielded),floor-21-26*Math.cos(wielded),wielded];
   if(hang>.5){
     paint();seated();
     arm(0,[-3,40],[0,22]);if(aboard[1]?.joined===1)arm(1,[11,38],[1,31]);if(aboard[2]?.joined===1)arm(2,[-14,69],[-13,61]);
     // The first has one paw left, and holds on to the next with it.
     const c=aboard[3];if(c?.joined===1)limb(aboard[0],part(aboard[0],-13,-20),part(c,0,-34));
   }
   else if(over<.5){
     paint();seated();
     // A paw holds it.
     if(over<.12){const low=30-6*out;pen.strokeStyle='#a9825a';pen.lineWidth=7;pen.lineCap='round';pen.beginPath();pen.moveTo(mid-11*turned,floor-21-3*out);pen.lineTo(cx-Math.sin(facing)*low,cy+Math.cos(facing)*low);pen.stroke()}
   }else{paint('pole');seated();hug();paint('top')}
   if(dizzy>0){pen.fillStyle='#d9a441';for(let i=0;i<3;i++){const a=clock*7+i*turn/3;ball(cx+Math.cos(a)*20,cy-50+Math.sin(a)*5,2.2)}}
 }
 // Where the paw is on the screen, if there is nothing else that it is busy with.
 function hand(){
   if(!canvas?.isConnected||!wide||playing||change||drawn||rest()<0||rest()>wide)return null;
   const box=canvas.getBoundingClientRect();
   return {x:box.left+rest(),y:box.top+tall-10-21*small};
 }
 function wield(turned,at,glad){
   const was=wielded;wielded=turned;
   if(turned===null){if(was!==null)run();return}
   wake=1;looked=at-canvas.getBoundingClientRect().left;if(glad)joy=.7;
   if(!frame)draw();
 }
 // The plan is drawn anew after every change, and the game is put back as it was.
 return {hand,wield,place(){
   const slot=document.querySelector('#rain');
   if(!slot)return;
   if(!canvas)make();
   slot.append(canvas);if(drawn)shown=-1;room();fitIn();
   if(byKeys&&playing)canvas.focus({preventScroll:true});
 }};
})();
