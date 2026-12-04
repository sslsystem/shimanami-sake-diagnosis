/** Self-contained QR Code encoder (ISO/IEC 18004): byte mode, error correction M, versions 1-15.
 * No external service is called. Matrices are checked against the Python "qrcode" package in tests/v2-qr.cjs. */
const QR=(()=>{
 const EC_M={1:[10,[[1,16]]],2:[16,[[1,28]]],3:[26,[[1,44]]],4:[18,[[2,32]]],5:[24,[[2,43]]],6:[16,[[4,27]]],7:[18,[[4,31]]],8:[22,[[2,38],[2,39]]],9:[22,[[3,36],[2,37]]],10:[26,[[4,43],[1,44]]],11:[30,[[1,50],[4,51]]],12:[22,[[6,36],[2,37]]],13:[22,[[8,37],[1,38]]],14:[24,[[4,40],[5,41]]],15:[24,[[5,41],[5,42]]]};
 const ALIGN={1:[],2:[6,18],3:[6,22],4:[6,26],5:[6,30],6:[6,34],7:[6,22,38],8:[6,24,42],9:[6,26,46],10:[6,28,50],11:[6,30,54],12:[6,32,58],13:[6,34,62],14:[6,26,46,66],15:[6,26,48,70]};
 const EXP=new Array(512),LOG=new Array(256);(()=>{let x=1;for(let i=0;i<255;i++){EXP[i]=x;LOG[x]=i;x<<=1;if(x&256)x^=0x11d;}for(let i=255;i<512;i++)EXP[i]=EXP[i-255];})();
 const mul=(a,b)=>a&&b?EXP[LOG[a]+LOG[b]]:0;
 function rsGen(n){let g=[1];for(let i=0;i<n;i++){const ng=new Array(g.length+1).fill(0);for(let j=0;j<g.length;j++){ng[j]^=g[j];ng[j+1]^=mul(g[j],EXP[i]);}g=ng;}return g;}
 function rsEcc(data,n){const g=rsGen(n),r=data.concat(new Array(n).fill(0));for(let i=0;i<data.length;i++){const f=r[i];if(f)for(let j=0;j<g.length;j++)r[i+j]^=mul(g[j],f);}return r.slice(data.length);}
 const utf8=s=>Array.from(new TextEncoder().encode(s));
 function dataCodewords(bytes,v){const [,groups]=EC_M[v],cap=groups.reduce((n,[b,d])=>n+b*d,0),bits=[];const put=(val,len)=>{for(let i=len-1;i>=0;i--)bits.push((val>>>i)&1);};
  put(4,4);put(bytes.length,v<10?8:16);bytes.forEach(b=>put(b,8));const total=cap*8;for(let i=0;i<4&&bits.length<total;i++)bits.push(0);while(bits.length%8)bits.push(0);
  const out=[];for(let i=0;i<bits.length;i+=8)out.push(parseInt(bits.slice(i,i+8).join(''),2));for(let p=0;out.length<cap;p++)out.push(p%2?0x11:0xec);return out;}
 function interleave(data,v){const [ecn,groups]=EC_M[v],blocks=[];let k=0;groups.forEach(([count,len])=>{for(let i=0;i<count;i++){const d=data.slice(k,k+len);k+=len;blocks.push({d,e:rsEcc(d,ecn)});}});
  const out=[],max=Math.max(...blocks.map(b=>b.d.length));for(let i=0;i<max;i++)blocks.forEach(b=>{if(i<b.d.length)out.push(b.d[i]);});for(let i=0;i<ecn;i++)blocks.forEach(b=>out.push(b.e[i]));return out;}
 const MASK=[(r,c)=>(r+c)%2===0,(r)=>r%2===0,(r,c)=>c%3===0,(r,c)=>(r+c)%3===0,(r,c)=>(Math.floor(r/2)+Math.floor(c/3))%2===0,(r,c)=>(r*c)%2+(r*c)%3===0,(r,c)=>((r*c)%2+(r*c)%3)%2===0,(r,c)=>((r+c)%2+(r*c)%3)%2===0];
 function build(bytes,v,maskNo){
  const n=v*4+17,m=Array.from({length:n},()=>new Array(n).fill(null)),fn=Array.from({length:n},()=>new Array(n).fill(false));const set=(r,c,val)=>{m[r][c]=val;fn[r][c]=true;};
  const finder=(r,c)=>{for(let i=-1;i<=7;i++)for(let j=-1;j<=7;j++){const y=r+i,x=c+j;if(y<0||x<0||y>=n||x>=n)continue;const on=i>=0&&i<=6&&j>=0&&j<=6&&(i===0||i===6||j===0||j===6||(i>=2&&i<=4&&j>=2&&j<=4));set(y,x,on);}};
  finder(0,0);finder(0,n-7);finder(n-7,0);for(let i=8;i<n-8;i++){set(6,i,i%2===0);set(i,6,i%2===0);}
  const al=ALIGN[v],L=al.length-1;al.forEach((r,ri)=>al.forEach((c,ci)=>{if(ri===0&&ci===0||ri===0&&ci===L||ri===L&&ci===0)return;for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)set(r+i,c+j,Math.max(Math.abs(i),Math.abs(j))!==1);}));
  set(n-8,8,true);
  for(let i=0;i<9;i++){if(!fn[8][i])set(8,i,false);if(!fn[i][8])set(i,8,false);}for(let i=0;i<8;i++){set(8,n-1-i,false);set(n-1-i,8,false);}
  if(v>=7){let rem=v;for(let i=0;i<12;i++)rem=(rem<<1)^((rem>>>11)*0x1f25);const vb=(v<<12)|rem;for(let i=0;i<18;i++){const bit=((vb>>>i)&1)===1,a=Math.floor(i/3),b=i%3+n-11;set(a,b,bit);set(b,a,bit);}}
  const words=interleave(dataCodewords(bytes,v),v),bits=[];words.forEach(w=>{for(let i=7;i>=0;i--)bits.push((w>>i)&1);});
  let idx=0,up=true;for(let col=n-1;col>0;col-=2){if(col===6)col--;for(let k=0;k<n;k++){const r=up?n-1-k:k;for(let d=0;d<2;d++){const c=col-d;if(fn[r][c])continue;let bit=idx<bits.length?bits[idx]===1:false;idx++;if(MASK[maskNo](r,c))bit=!bit;m[r][c]=bit;}}up=!up;}
  let rem=maskNo;for(let i=0;i<10;i++)rem=(rem<<1)^((rem>>>9)*0x537);const fmt=((maskNo<<10)|rem)^0x5412,fb=i=>((fmt>>>i)&1)===1;
  for(let i=0;i<=5;i++)m[i][8]=fb(i);m[7][8]=fb(6);m[8][8]=fb(7);m[8][7]=fb(8);for(let i=9;i<15;i++)m[8][14-i]=fb(i);
  for(let i=0;i<8;i++)m[8][n-1-i]=fb(i);for(let i=8;i<15;i++)m[n-15+i][8]=fb(i);
  m[n-8][8]=true;return m;
 }
 function penalty(m){const n=m.length;let p=0;
  for(let r=0;r<n;r++){let run=1;for(let c=1;c<n;c++){if(m[r][c]===m[r][c-1]){run++;if(c===n-1&&run>=5)p+=run-2;}else{if(run>=5)p+=run-2;run=1;}}}
  for(let c=0;c<n;c++){let run=1;for(let r=1;r<n;r++){if(m[r][c]===m[r-1][c]){run++;if(r===n-1&&run>=5)p+=run-2;}else{if(run>=5)p+=run-2;run=1;}}}
  for(let r=0;r<n-1;r++)for(let c=0;c<n-1;c++){const v=m[r][c];if(v===m[r][c+1]&&v===m[r+1][c]&&v===m[r+1][c+1])p+=3;}
  const pat=[true,false,true,true,true,false,true,false,false,false,false],pat2=pat.slice().reverse();
  for(let r=0;r<n;r++)for(let c=0;c<=n-11;c++){let a=true,b=true;for(let k=0;k<11;k++){if(m[r][c+k]!==pat[k])a=false;if(m[r][c+k]!==pat2[k])b=false;}if(a)p+=40;if(b)p+=40;}
  for(let c=0;c<n;c++)for(let r=0;r<=n-11;r++){let a=true,b=true;for(let k=0;k<11;k++){if(m[r+k][c]!==pat[k])a=false;if(m[r+k][c]!==pat2[k])b=false;}if(a)p+=40;if(b)p+=40;}
  let dark=0;m.forEach(row=>row.forEach(x=>{if(x)dark++;}));p+=Math.floor(Math.abs(dark*20-n*n*10)/(n*n))*10;return p;}
 function encode(text,opt){opt=opt||{};const bytes=utf8(String(text));let v=0;for(let i=1;i<=15;i++){const cap=EC_M[i][1].reduce((n,[b,d])=>n+b*d,0);if(bytes.length+(i<10?2:3)<=cap){v=i;break;}}
  if(opt.version){v=opt.version;}if(!v)throw new Error('QR: text too long ('+bytes.length+' bytes; max 412 for version 15-M)');
  if(opt.mask!==undefined)return {version:v,mask:opt.mask,matrix:build(bytes,v,opt.mask)};
  let best=null;for(let k=0;k<8;k++){const mm=build(bytes,v,k),s=penalty(mm);if(!best||s<best.s)best={s,k,mm};}return {version:v,mask:best.k,matrix:best.mm};}
 function svg(text,opt){opt=opt||{};const q=encode(text,opt),n=q.matrix.length,mg=opt.margin??4,sz=n+mg*2;let d='';q.matrix.forEach((row,r)=>row.forEach((on,c)=>{if(on)d+='M'+(c+mg)+' '+(r+mg)+'h1v1h-1z';}));
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+sz+' '+sz+'" width="'+(opt.size||220)+'" height="'+(opt.size||220)+'" shape-rendering="crispEdges" role="img" aria-label="QR"><rect width="100%" height="100%" fill="#fff"/><path d="'+d+'" fill="#000"/></svg>';}
 return {encode,svg};
})();
if(typeof module!=='undefined')module.exports=QR;
