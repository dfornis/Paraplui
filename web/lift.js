'use strict';
/* What is on the timeline can be dragged up into the landscape, and what stands there can be dragged out of it.
   The day decides where it stands. A finger scrolls instead, so there the choice is made in the window and among the details. */
// The mark that is taken hold of decides which day it is: the deadline, the answer or the thing itself. On a name or a line it is the nearest.
function liftable(el,x){
 if(el.closest('textarea,input,select,.grip,.check,.riding'))return null;
 const sign=el.closest('.land [data-lift]');
 if(sign){
   const [id,part]=sign.dataset.lift.split('|'),r=find(id);
   return {id,from:'sky',sign:signsOf(r.kind==='article'?revisions(r)[0]:r).find(s=>s.part===part)};
 }
 const row=el.closest('.strip .app[data-of],.strip .s[data-of],.strip .task.s .t,.article .line[data-of]'),r=row&&find(row.dataset.of||row.closest('.task')?.dataset.order);
 if(!r||r.kind==='article')return null;
 const all=signsOf(r),track=el.closest('.t');
 if(!all.length)return null;
 const far=s=>Math.min(...dayPlaces(s).map(at=>Math.abs(at-x)));
 return {id:r.id,from:'plan',sign:track?all.reduce((a,b)=>far(b)<far(a)?b:a):all.find(s=>!onHill(r,s.part))||all[0]};
}
// Where the day is on the screen, and for something that takes a while also where it ends.
const dayPlace=d=>{const [from,to]=range(),strip=$('.strip');return strip.getBoundingClientRect().left+namesWide()+scale(from,to)(d)*trackWidth()/100-strip.scrollLeft};
const dayPlaces=s=>s.part==='start'?[dayPlace(s.d),dayPlace(s.r.end||s.d)]:[dayPlace(s.d)];
let grown='';
async function placeSign(id,part,on){
 const r=find(id),sign=signsOf(r.kind==='article'?revisions(r)[0]:r).find(s=>s.part===part);
 const name=sign?sign.when+' '+sign.text:r.title;
 grown=on?id+'|'+part:'';
 await changeWithUndo(id,{signs:{...r.signs,[part]:on}},tr(on?'In the landscape: {0}':'Taken out of the landscape: {0}',name));
}
document.addEventListener('change',e=>{
 const box=e.target.closest?.('[data-hill]');if(!box)return;
 const [id,part]=box.dataset.hill.split('|');
 flush().then(ok=>ok&&placeSign(id,part,box.checked)).catch(report);
});
document.addEventListener('pointerdown',e=>{
 if(e.button!==0||e.pointerType==='touch'||e.ctrlKey||!beside())return;
 const held=liftable(e.target,e.clientX);
 if(!held?.sign)return;
 const first=held.sign,known=onHill(first.r,first.part),key=held.id+'|'+first.part,scene=$('.scene');
 if(!scene)return;
 const root=document.documentElement.classList;
 let card=null,string=null,inside=false;
 const within=ev=>{const b=scene.getBoundingClientRect();return ev.clientX>b.left&&ev.clientX<b.right&&ev.clientY>b.top-20&&ev.clientY<b.bottom+4};
 function begin(){
   card=document.createElement('div');card.className='carried';
   card.innerHTML=`<i class="${first.look}"></i><b>${esc(first.when)}</b> ${esc(first.text)}`;
   string=document.createElementNS('http://www.w3.org/2000/svg','svg');string.setAttribute('class','string');string.innerHTML='<path/>';
   document.body.append(string,card);root.add('lifting');getSelection()?.removeAllRanges();
   scene.classList.toggle('inviting',!known);
   if(held.from==='sky')document.querySelectorAll('.land>g').forEach(g=>{if(g.dataset.lift===key||g.dataset.post===key)g.classList.add('lifted')});
 }
 function motion(ev){
   if(ev.pointerId!==e.pointerId)return;
   if(!card){if(Math.hypot(ev.clientX-e.clientX,ev.clientY-e.clientY)<6)return;begin()}
   ev.preventDefault();
   inside=within(ev);
   card.style.transform=`translate(${ev.clientX+4}px,${ev.clientY-22}px)`;
   card.classList.toggle('away',held.from==='sky'&&!inside);scene.classList.toggle('welcomes',inside&&!known);
   // Over the landscape a stalk grows from its day and reaches for it.
   const x=dayPlace(first.d),foot=scene.getBoundingClientRect().bottom-8;
   string.firstChild.setAttribute('d',inside?`M${x} ${foot}Q${x} ${(foot+ev.clientY)/2} ${ev.clientX+4} ${ev.clientY-3}`:'');
 }
 function finish(ev){
   if(ev.pointerId!==e.pointerId)return;
   for(const [name,f] of [['pointermove',motion],['pointerup',finish],['pointercancel',finish]])document.removeEventListener(name,f);
   document.removeEventListener('keydown',stop,true);
   if(!card)return;
   // The press that ends the drag is not a click on what lies under it.
   const quiet=ev=>{ev.stopPropagation();ev.preventDefault()};
   document.addEventListener('click',quiet,true);setTimeout(()=>document.removeEventListener('click',quiet,true));
   card.remove();string.remove();root.remove('lifting');scene.classList.remove('inviting','welcomes');
   document.querySelectorAll('.lifted').forEach(g=>g.classList.remove('lifted'));
   if(ev.type!=='pointerup')return;
   const want=held.from==='sky'?inside:inside||known;
   if(want!==known)flush().then(ok=>ok&&placeSign(held.id,first.part,want)).catch(report);
 }
 const stop=ev=>{if(ev.key==='Escape'){ev.preventDefault();ev.stopPropagation();finish({pointerId:e.pointerId,type:'pointercancel'})}};
 for(const [name,f] of [['pointermove',motion],['pointerup',finish],['pointercancel',finish]])document.addEventListener(name,f);
 document.addEventListener('keydown',stop,true);
});
// A new sign grows up from its day, and the sky makes room for it without a jump.
let tallBefore=0;
function settleScene(){
 const scene=$('.scene');if(!scene)return;
 const tall=scene.offsetHeight,was=tallBefore,time={duration:320,easing:'cubic-bezier(.3,.1,.2,1)'};
 tallBefore=tall;
 if(!calm()&&was&&was!==tall)scene.animate({height:[was+'px',tall+'px']},time);
 if(grown&&!calm()){
   for(const g of document.querySelectorAll('.land>g')){
     if(g.dataset.post===grown)g.querySelector('.stalk').animate({strokeDashoffset:[1,0]},{...time,duration:420});
     if(g.dataset.lift===grown)g.animate({opacity:[0,1],transform:['translateY(9px)','none']},{...time,delay:190,fill:'backwards'});
   }
 }
 grown='';
}
