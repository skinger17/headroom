/* ---------- colours ---------- */
function hexRgb(h){h=String(h).replace("#","");if(h.length===3)h=h.split("").map(c=>c+c).join("");const n=parseInt(h,16);return [n>>16&255,n>>8&255,n&255];}
/* [r,g,b] to #rrggbb */
function toHex(c){return "#"+c.map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,"0")).join("");}
/* relative luminance (WCAG) */
function lum(c){const f=v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4);};return 0.2126*f(c[0])+0.7152*f(c[1])+0.0722*f(c[2]);}
/* contrast ratio between two colours (WCAG) */
function contrast(a,b){const x=lum(a),y=lum(b);return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05);}
/* blend two colours */
function mix(a,b,t){return a.map((v,i)=>v*(1-t)+b[i]*t);}
/* nudge a colour towards black or white until it meets the contrast ratio (WCAG: 4.5 for text, 3 for UI parts) */
function readable(hex,bgs,min){let c=hexRgb(hex);const B=[].concat(bgs).map(hexRgb);const target=lum(B[0])>0.4?[0,0,0]:[255,255,255];
 for(let i=0;i<30&&B.some(b=>contrast(c,b)<min);i++)c=mix(c,target,0.08);return toHex(c);}
/* true when the system is in dark mode */
function isDark(){return window.matchMedia&&matchMedia("(prefers-color-scheme: dark)").matches;}
/* writes the brand colours, adjusted for contrast, into CSS variables */
function applyPalette(){const o=paletteVars(isDark()),R=document.documentElement.style;Object.entries(o).forEach(([k,v])=>R.setProperty(k,v));}
/* CSS variables for the brand colours, each nudged until text and UI parts meet WCAG contrast */
function paletteVars(dark){const P=S.settings.palette,card=dark?"#1f1f1e":"#ffffff",o={},set=(k,v)=>{o[k]=v;};
 const tint=(hex,a)=>toHex(mix(hexRgb(card),hexRgb(hex),a));
 let softBg=dark?tint(P.primary,0.25):P.soft;if(!dark&&contrast(hexRgb(softBg),hexRgb(card))>1.6)softBg=tint(P.primary,0.14); /* a soft colour must stay light enough to put text on */
 set("--pri",readable(P.primary,card,3));
 /* buttons: keep white text when the brand colour is dark enough to get there with a small shade change */
 const pRaw=hexRgb(P.primary);if(contrast(pRaw,[255,255,255])>=3){set("--pri-btn",readable(P.primary,"#ffffff",4.5));set("--on-pri","#ffffff");}else{set("--pri-btn",P.primary);set("--on-pri",readable("#111111",P.primary,4.5));}
 set("--accent-bg",softBg);set("--accent",readable(P.primary,card,4.5));set("--accent-soft",readable(P.primary,softBg,4.5));
 set("--bad-fill",readable(P.alert,card,3));const badBg=tint(P.alert,dark?0.28:0.12);set("--bad-bg",badBg);set("--bad",readable(P.alert,[badBg,card],4.5));
 set("--ok-fill",readable(P.good,card,3));const okBg=tint(P.good,dark?0.28:0.12);set("--ok-bg",okBg);set("--ok",readable(P.good,[okBg,card],4.5));
 set("--sec",readable(P.secondary,card,3));return o;}
if(window.matchMedia)matchMedia("(prefers-color-scheme: dark)").addEventListener("change",()=>{applyPalette();});
/* small colour dots for a palette */
function swatches(p){return PSLOTS.map(([k])=>`<span class="sw" style="background:${esc(p[k])}"></span>`).join("");}
/* the row of sub-tab buttons for a tab */
/* sub-views as pill buttons, optionally in labelled groups: items are [key,label,badge] or ["|","Group name"]; a badge is {n,tone,say} */
function subnav(g,items){const btn=([k,l,b])=>`<button ${sub[g]===k?'aria-current="true"':""} data-act="sub" data-g="${g}" data-k="${k}"${b&&b.say?` aria-label="${esc(l+", "+b.say)}" title="${esc(b.say)}"`:""}>${esc(l)}${b&&b.n!=null&&b.n!==""?`<span class="cnt${b.tone?" "+b.tone:""}" aria-hidden="true">${esc(String(b.n))}</span>`:""}</button>`;
 const groups=[];let cur=null;items.forEach(x=>{if(x[0]==="|"){cur={name:x[1],items:[]};groups.push(cur);}else{if(!cur){cur={name:"",items:[]};groups.push(cur);}cur.items.push(x);}});
 return `<nav class="subnav noprint" aria-label="Views">${groups.filter(G=>G.items.length).map(G=>`<div class="sgrp"${G.name?` role="group" aria-label="${esc(G.name)}"`:""}>${G.name?`<span class="sgl" aria-hidden="true">${esc(G.name)}</span>`:""}<div class="seg">${G.items.map(btn).join("")}</div></div>`).join("")}</nav>`;}

