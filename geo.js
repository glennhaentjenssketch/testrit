// Rekenwerk zonder scherm of gps, zodat het los te testen is.
(function(root){
const R=6371008.8,rad=Math.PI/180;
const dist=(a,b)=>{const p=Math.sin((b[0]-a[0])*rad/2),q=Math.sin((b[1]-a[1])*rad/2);return 2*R*Math.asin(Math.min(1,Math.sqrt(p*p+Math.cos(a[0]*rad)*Math.cos(b[0]*rad)*q*q)))};
const bearing=(a,b)=>{const y=Math.sin((b[1]-a[1])*rad)*Math.cos(b[0]*rad),x=Math.cos(a[0]*rad)*Math.sin(b[0]*rad)-Math.sin(a[0]*rad)*Math.cos(b[0]*rad)*Math.cos((b[1]-a[1])*rad);return(Math.atan2(y,x)/rad+360)%360};
const wind=b=>['noorden','noordoosten','oosten','zuidoosten','zuiden','zuidwesten','westen','noordwesten'][Math.round(b/45)%8];
// segs: lijst van stukken, elk een lijst [lat,lon]. Tussen twee stukken telt de afstand niet mee.
function track(segs){const pts=[],cum=[],brk=[];let k=0;for(const s of segs)s.forEach((p,i)=>{if(i)k+=dist(s[i-1],p);pts.push(p);cum.push(k);brk.push(i===0)});return{pts,cum,brk,len:k}}
function seg(t,i,p){const a=t.pts[i],b=t.pts[i+1],c=Math.cos(p[0]*rad),m=R*rad,ax=(a[1]-p[1])*c*m,ay=(a[0]-p[0])*m,bx=(b[1]-p[1])*c*m,by=(b[0]-p[0])*m,dx=bx-ax,dy=by-ay,l=dx*dx+dy*dy,u=l?Math.max(0,Math.min(1,-(ax*dx+ay*dy)/l)):0;return{d:Math.hypot(ax+u*dx,ay+u*dy),k:t.cum[i]+u*(t.cum[i+1]-t.cum[i]),at:[a[0]+u*(b[0]-a[0]),a[1]+u*(b[1]-a[1])],i}}
// Zoekt eerst dicht bij de vorige plek, zodat een lus of kruising je niet laat verspringen.
function match(t,p,last){const scan=(lo,hi)=>{let b=null;for(let i=0;i<t.pts.length-1;i++){if(t.brk[i+1]||t.cum[i+1]<lo||t.cum[i]>hi)continue;const s=seg(t,i,p);if(!b||s.d<b.d)b=s}return b};
 if(last!=null){const n=scan(last-300,last+1500);if(n&&n.d<=60)return n}
 const g=scan(-1,Infinity);if(!g)return null;
 if(last==null){for(let i=0;i<t.pts.length-1;i++){if(t.brk[i+1])continue;const s=seg(t,i,p);if(s.d<=g.d+15)return s}}
 return g}
// Rijdt iemand de route vooruit (1) of omgekeerd (-1)? 0 als dat niet duidelijk is. Ligt heen en terug op dezelfde weg, dan telt vooruit.
function richting(t,a,p){const b=bearing(a,p);let om=null,ja=false;for(let i=0;i<t.pts.length-1;i++){if(t.brk[i+1]||t.cum[i+1]-t.cum[i]<1)continue;const s=seg(t,i,p);if(s.d>30)continue;const h=Math.abs((bearing(t.pts[i],t.pts[i+1])-b+540)%360-180);if(h<50)ja=true;else if(h>130&&(!om||s.d<om.d))om=s}return ja?{r:1}:om?{r:-1,k:om.k}:{r:0}}
function at(t,k){k=Math.max(0,Math.min(t.len,k));let lo=0,hi=t.cum.length-1;while(lo<hi){const m=(lo+hi)>>1;t.cum[m]<k?lo=m+1:hi=m}const i=Math.max(1,lo),a=t.pts[i-1],b=t.pts[i],w=t.cum[i]-t.cum[i-1],u=w?(k-t.cum[i-1])/w:0;return[a[0]+u*(b[0]-a[0]),a[1]+u*(b[1]-a[1])]}
function parse(xml,Parser){const d=new Parser().parseFromString(xml,'text/xml'),els=(n,e=d)=>[...e.getElementsByTagNameNS('*',n)],pt=n=>[+n.getAttribute('lat'),+n.getAttribute('lon')],good=p=>isFinite(p[0])&&isFinite(p[1])&&Math.abs(p[0])<=90&&Math.abs(p[1])<=180;
 let s=els('trkseg').map(x=>els('trkpt',x).map(pt).filter(good)).filter(x=>x.length>1);if(!s.length)s=els('rte').map(x=>els('rtept',x).map(pt).filter(good)).filter(x=>x.length>1);
 const nm=els('trk').concat(els('rte'),els('metadata')).map(x=>[...x.children].find(c=>c.localName==='name')?.textContent.trim()).find(Boolean);const w=els('wpt').find(x=>[...x.children].some(c=>c.localName==='type'&&c.textContent.trim()==='hulpvraag')),h=w?pt(w):null;return s.length?{name:nm||'',segs:s,help:h&&good(h)?h:null}:null}
root.Geo={richting,dist,bearing,wind,track,match,at,parse};
})(typeof window==='undefined'?globalThis:window);
