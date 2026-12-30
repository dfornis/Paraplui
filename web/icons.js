'use strict';
const paths={
 trash:'M3 6h18M9 6V3h6v3M5 6l1 14q0 1 1 1h10q1 0 1-1l1-14M10 10v7m4-7v7',
 deadline:'M12 4l8 8-8 8-8-8Z',
 undo:'M9 4 3 10l6 6M4 10h10a7 7 0 0 1 7 7v2',
 grip:'M9 5h.3M15 5h.3M9 12h.3M15 12h.3M9 19h.3M15 19h.3',
 notes:'M4 6h16M4 12h16M4 18h9',
 sprout:'M4 21h16M12 21v-9M12 13Q5 13 4 6q7 0 8 7M12 11q1-6 8-6-1 6-8 6',
 dots:'M5 12h.3M12 12h.3M19 12h.3',
 book:'M12 6Q8 2 2 4v15q5-2 10 1 5-3 10-1V4q-6-2-10 2v14M5 8q2-1 4 0M5 12q2-1 4 0M15 8q2-1 4 0M15 12q2-1 4 0',
 gear:'M10 4.9L10.2 1.7L13.8 1.7L14 4.9L15.6 5.6L18 3.5L20.5 6L18.4 8.4L19.1 10L22.3 10.2L22.3 13.8L19.1 14L18.4 15.6L20.5 18L18 20.5L15.6 18.4L14 19.1L13.8 22.3L10.2 22.3L10 19.1L8.4 18.4L6 20.5L3.5 18L5.6 15.6L4.9 14L1.7 13.8L1.7 10.2L4.9 10L5.6 8.4L3.5 6L6 3.5L8.4 5.6ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 overview:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
 timeline:'M4 5h10M9 12h12M4 19h8M3 3v4m5 3v4m-5 3v4',
 article:'M5 2h10l4 4v16H5z M14 2v5h5M8 11h8m-8 4h8m-8 4h4',
 task:'M20 12v7q0 2-2 2H5q-2 0-2-2V6q0-2 2-2h10M8 11l4 4 10-11',
 resource:'M2 7V5q0-2 2-2h5l3 3h8q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7ZM2 10h20',
 search:'M17 17l5 5M19 11a8 8 0 1 1-16 0 8 8 0 1 1 16 0',
 shared:'M8 11l8-5M8 13l8 5M8 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0M22 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0M22 19a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 opportunities:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M16 8l-2.5 5.5L8 16l2.5-5.5Z',
 next:'M9 5l7 7-7 7',back:'M15 5l-7 7 7 7',close:'M6 6l12 12M6 18 18 6',
 arrow:'M4 12h16m-6-6 6 6-6 6',pin:'M8 3h8M9 3v7l-3 4h12l-3-4V3M12 14v7',plus:'M4 12h16M12 4v16',check:'M4 12l5 5L20 6',
 backup:'M3 14v5q0 2 2 2h14q2 0 2-2v-5M12 3v12m-5-5 5 5 5-5',
 school:'M1 9l11-6 11 6-11 5ZM5 11v6q7 6 14 0v-6m3-1v6',
 grant:'M2 7h20L12 2Zm1 13h18M5 10v7m5-7v7m4-7v7m5-7v7',
 conference:'M4 5h16q2 0 2 2v13H2V7q0-2 2-2M2 10h20M7 3v4m10-4v4M6 14h3m3 0h3m-9 3h3',
 external:'M10 5H4v15h15v-7M13 3h8v8M21 3 10 14',
 pen:'M4 16 17 3l4 4L8 20l-5 1ZM14 6l4 4', menu:'M3 5h18M3 12h18M3 19h18',
 wait:'M6 3h12M6 21h12M8 3v4l4 5 4-5V3M8 21v-4l4-5 4 5v4',
 disk:'M21 6c0 5-18 5-18 0s18-5 18 0v12c0 5-18 5-18 0V6m0 6c0 5 18 5 18 0',
 link:'M10 14l4-4M7 11 4 14a4 4 0 0 0 6 6l3-3M11 7l3-3a4 4 0 0 1 6 6l-3 3',
};
function icon(key,size=18) {
 const w=Math.round(size*.82);
 return `<svg aria-hidden="true" width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${['grip','dots'].includes(key)?3:1.6}" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[key]||paths.article}"/></svg>`;
}
/* The logo is the app icon without its tile. A click changes the umbrella for a sun, and the choice is kept. */
let sunny=false;
try{sunny=localStorage.getItem('phd-sun')==='1'}catch{}
const drawing=(name,body)=>`<svg class="${name}" aria-hidden="true" viewBox="162 162 700 700" fill="none" stroke-linecap="round">${body}</svg>`;
const rays=Array.from({length:12},(_,i)=>`<path d="M512 174v48" transform="rotate(${30*i} 512 512)"/>`).join('');
// The square and the circle belong to both. They swing half a turn and land in the two halves of the sun, as in yin and yang.
const marks='<path d="M350 570l54 54-54 54-54-54Z" fill="var(--apply)"/><circle cx="674" cy="624" r="44" fill="var(--task)"/>';
const halves='<g transform="rotate(-30 512 512)"><circle cx="512" cy="512" r="232" fill="#fae6b8"/><path d="M280 512a232 232 0 0 1 464 0a116 116 0 0 1-232 0a116 116 0 0 0-232 0Z" fill="#edb54f"/><circle cx="512" cy="512" r="223" stroke="#e2a33c" stroke-width="18"/></g>';
const logoName=()=>tr(sunny?'Put up the umbrella':'Bring out the sun');
const logo=()=>`<button type="button" class="logo${sunny?' sunny':''}" data-act="weather" data-value="" title="${esc(logoName())}" aria-label="${esc(logoName())}">${drawing('rain','<path d="M512 188v566a64 64 0 0 0 128 0" stroke="var(--gold)" stroke-width="44"/><path d="M818 534A306 306 0 0 0 206 534C256 468 360 468 410 534C460 468 564 468 614 534C664 468 768 468 818 534Z" fill="var(--apply)"/>')}${drawing('sun',`<g stroke="#e2a33c" stroke-width="26">${rays}</g>${halves}`)}${drawing('marks',marks)}</button>`;
function changeWeather(){
 sunny=!sunny;
 try{localStorage.setItem('phd-sun',sunny?'1':'')}catch{}
 const button=$('.logo');
 button.classList.toggle('sunny',sunny);
 button.title=logoName();button.setAttribute('aria-label',logoName());
}
