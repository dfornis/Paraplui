'use strict';
/* The preview on the web is the app itself, opened on the example plan. There is no server behind it,
   so what needs the computer of the person says so, and everything else works from memory. */
const inSwedish=language==='sv',say=(english,swedish)=>inSwedish?swedish:english;
const appPage='https://github.com/dfornis/Paraplui/blob/main/README.md';
folder='Paraplui';
beginExample();
$('#about').innerHTML=`<div><p><b>${say('Preview','Förhandsvisning')}</b>${say('A made-up plan to click around in.','En påhittad plan att klicka runt i.')} <span class="saves">${say('Nothing is saved.','Inget sparas.')}</span> ${say('The app is for Mac and Windows.','Appen är för Mac och Windows.')}</p><a class="btn" href="${appPage}">${say('Get the app','Hämta appen')}</a></div>`;
// An iPhone zooms in on every field that is written in, unless it is told not to. It can still be zoomed by hand.
if(/iPhone|iPad/.test(navigator.userAgent))document.querySelector('meta[name=viewport]').content+=',maximum-scale=1';
$('#site button').onclick=e=>{const b=e.currentTarget;b.setAttribute('aria-expanded',b.getAttribute('aria-expanded')!=='true')};
const fromMemory=pretend;
pretend=async(route,body)=>{
 if(['state','history','save'].includes(route))return fromMemory(route,body);
 throw Error(say('This works in the app, but not in the preview.','Det här fungerar i appen, men inte i förhandsvisningen.'));
};
// The page to share is made in the window, so it can be seen here too.
actions.preview=async id=>{
 const tab=window.open('about:blank'),page=await wholeFile(id);
 if(!tab)return;
 tab.document.write(page);tab.document.close();
};
actions.file=async id=>{
 const link=document.createElement('a'),url=URL.createObjectURL(new Blob([await wholeFile(id)],{type:'text/html'}));
 link.href=url;link.download=shareTitle(id)+'.html';link.click();
 setTimeout(()=>URL.revokeObjectURL(url),1000);
};
// On a phone, what an article waits for is told among its tasks only.
const waitsUnder=waitLine;
waitLine=id=>!sharing&&matchMedia('(max-width:760px)').matches?'':waitsUnder(id);
