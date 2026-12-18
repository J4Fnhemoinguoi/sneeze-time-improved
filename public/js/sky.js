/* Bầu trời. Nạp sau motion.js, trước app.js.
   1) Sky.set(giờ): tính màu trời, vị trí mặt trời và mặt trăng cho đúng giờ đang xem, ghi vào biến CSS trên <html>.
      Các biến đó là @property có kiểu, nên CSS tự chuyển màu và trượt mặt trời êm khi đổi giờ.
   2) Texture sinh một lần bằng nhiễu fBm (mây, sao, ngân hà, mặt trăng có pha thật, đồi), cắt nhỏ theo khung hình để không làm giật.
      Không tải ảnh nào, không thư viện nào. */
const Sky=(()=>{
  const sky=$('sky');
  if(!sky)return{set(){},done:Promise.resolve()};
  const dark=matchMedia('(prefers-color-scheme: dark)');
  const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),sstep=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};

  /* ───── Bảng màu theo giờ (t = giờ + 0,5). Nội suy tuyến tính giữa các mốc, nên 18 khung giờ là 18 bầu trời khác nhau.
     Cột: t · thiên đỉnh · giữa trời · chân trời · ánh mặt trời · mây (mặt sáng) · mây (mặt tối) · đồi xa · đồi gần · độ dày mây · sao.
     Chế độ sáng giữ trời sáng cả ban đêm (chữ tiêu đề nằm thẳng trên nền, mực tối cần nền sáng). Chế độ tối là trời đêm thật. */
  const NIGHT_L=['#8f9bd6','#b4b2e2','#d8c8ec','#c9c3f0','#eceaff','#aeb3de','#bdbbe0','#a6a4cf',.8,0];
  const NIGHT_D=['#04060f','#080d24','#121a3e','#2a3a7a','#5b6aa8','#101637','#0b1130','#060a1e',.55,1];
  const LIGHT=[
    [0,...NIGHT_L],[4,...NIGHT_L],
    [5.5,'#a5b3e6','#dcc7e4','#ffd1c4','#ffb48f','#fff1ea','#d3b5cf','#d3bad3','#bba2c4',.9,0],
    [6.5,'#9fc2f2','#f2d8d9','#ffc79e','#ff9f66','#fff3e4','#e5b4ae','#e2c2bd','#cba6a8',.95,0],
    [8.5,'#86b9f4','#c9e0fa','#fbe6d0','#ffd596','#ffffff','#bcd0ea','#bccfe4','#a2b9d3',.95,0],
    [12.5,'#6aaef2','#b2d9fb','#e2f2ff','#fff1bf','#ffffff','#b0cdea','#b4d0e8','#97b9d8',.95,0],
    [15.5,'#78b0ee','#bfdaf5','#f8e6cf','#ffe0a4','#fffaf0','#bccbe2','#bfd0e2','#a4bcd4',.95,0],
    [17.5,'#86a8e8','#f2cdbf','#ffbd88','#ff9a58','#fff0df','#d9a8a2','#dbb5b0','#bf9aa0',.95,0],
    [18.5,'#8d93dd','#f0acbc','#ff9a70','#ff7a52','#ffe2d2','#c593aa','#cfa2b4','#b08ba4',.95,0],
    [19.5,'#8a89d8','#d29ac6','#f4a0a4','#ff8aa4','#f4d2e6','#a58bc0','#bba0c8','#a28cb8',.9,0],
    [21,'#7583c9','#a9a5dd','#d7c1e8','#c7bff2','#e9e6ff','#a8aedd','#b8b6dc','#9f9dca',.8,0],
    [24,...NIGHT_L]];
  const DARK=[
    [0,...NIGHT_D],[4,...NIGHT_D],
    [5.5,'#0d1432','#2a2452','#6a4562','#9a5a6a','#a58aa8','#2a2850','#3a2f55','#1d1a38',.6,.55],
    [6.5,'#16264f','#53406a','#c06a45','#ff9a55','#ffd2b0','#4a3a62','#6a4560','#2e2444',.8,.05],
    [8.5,'#123059','#2b5486','#7592b0','#ffc47a','#dfeaf7','#3a5580','#46688f','#2a4466',.85,0],
    [12.5,'#0d3a70','#1f5d9c','#4f8ac0','#ffe9a8','#e6f0fb','#355e8e','#3c6a99','#254b73',.85,0],
    [15.5,'#12365f','#2c5987','#7f93a8','#ffcf85','#efe6d8','#3c5a82','#476789','#2b4562',.85,0],
    [17.5,'#18274f','#654868','#cf7a48','#ff8f4a','#ffd0a8','#4f3c63','#6a4a60','#2f2440',.85,0],
    [18.5,'#141b48','#6a3868','#cd5640','#ff6a45','#ffb899','#4a2f5c','#5a3458','#291d3d',.8,.05],
    [19.5,'#0c1235','#3a2660','#8a405e','#d65a7a','#c690b8','#2c2358','#35254f','#1a1432',.7,.4],
    [21,'#060a1d','#0e1640','#1a2250','#33489a','#6a78b4','#0e1538','#101840','#080d26',.6,1],
    [24,...NIGHT_D]];
  const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
  const hex=a=>'#'+a.map(v=>Math.round(v).toString(16).padStart(2,'0')).join('');
  const mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
  function palette(table,t){
    let i=0;while(i<table.length-2&&t>=table[i+1][0])i++;
    const a=table[i],b=table[i+1],k=clamp((t-a[0])/(b[0]-a[0]),0,1);
    const col=j=>hex(mix(rgb(a[j]),rgb(b[j]),k)),num=j=>a[j]+(b[j]-a[j])*k;
    return{zen:col(1),mid:col(2),hor:col(3),glow:col(4),cLit:col(5),cShade:col(6),hillF:col(7),hillN:col(8),cloudA:num(9),stars:num(10)};
  }

  /* ───── Thiên thể. Mặt trời mọc ~5h48, lặn ~18h12, đi theo cung hình sin.
     Mặt trăng mọc muộn hơn mặt trời theo ngày tuổi (trăng tròn mọc lúc mặt trời lặn, trăng khuyết cuối tháng mọc gần sáng), mỗi ngày trễ ~50 phút. */
  const SYN=29.530588,AGE=(((Date.now()-Date.UTC(2000,0,6,18,14))/864e5)%SYN+SYN)%SYN,LAG=AGE/SYN*24.84;
  /* đỉnh cung ở ~11% chiều cao, sát dải tiêu đề: phần giữa màn hình bị các tấm kính che nên đây là chỗ duy nhất thấy rõ thiên thể */
  const arc=p=>({x:9+82*clamp(p,0,1),y:80-69*Math.sin(Math.PI*clamp(p,-.5,1.5)),alt:Math.sin(Math.PI*p)});
  let lastKey='',first=true;
  function set(h){
    const t=h+.5,key=t+(dark.matches?'d':'l');
    if(key===lastKey)return;lastKey=key;
    const P=palette(dark.matches?DARK:LIGHT,t),sun=arc((t-5.8)/12.4),moon=arc((((t-5.8-LAG)%24.84+24.84)%24.84)/12.4);
    const night=1-sstep(-.12,.06,sun.alt);
    const v={'--sk0':P.zen,'--sk1':P.mid,'--sk2':P.hor,'--skg':P.glow,'--cl':P.cLit,'--cs':P.cShade,'--hf':P.hillF,'--hn':P.hillN,
      '--sunx':sun.x.toFixed(2),'--suny':sun.y.toFixed(2),'--moonx':moon.x.toFixed(2),'--moony':moon.y.toFixed(2),
      '--sun':sstep(-.03,.05,sun.alt).toFixed(3),
      '--glow':(sstep(-.32,.04,sun.alt)*(dark.matches?.9:1)).toFixed(3),            /* ánh hoàng hôn còn nán lại sau khi mặt trời lặn */
      '--rays':(sstep(-.1,.03,sun.alt)*(1-sstep(.12,.6,sun.alt)*.7)).toFixed(3),     /* tia nắng rõ nhất khi mặt trời thấp */
      '--moonv':(sstep(-.02,.08,moon.alt)*night*(dark.matches?1:.85)).toFixed(3),
      '--stars':(P.stars*(dark.matches?1:0)).toFixed(3),'--cloudA':P.cloudA.toFixed(3)};
    const st=root.style;
    if(first){st.setProperty('transition','none')}   /* lần đặt đầu: vào thẳng màu đúng, không chuyển từ màu mặc định */
    for(const k in v)st.setProperty(k,v[k]);
    if(first){root.offsetWidth;st.removeProperty('transition');first=false}
  }
  dark.addEventListener?.('change',()=>{const k=lastKey;lastKey='';if(k)set(+k.slice(0,-1)-.5)});

  /* ───── Nhiễu. Giá trị-nhiễu có thể lát ngang (vòng ở trục x) để mây trôi liền mạch. */
  const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  const h2=(x,y,s)=>{let n=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(s,1442695041)|0;n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967295};
  function vn(u,v,cx,cy,s){
    const x=u*cx,y=v*cy,ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,sx=fx*fx*(3-2*fx),sy=fy*fy*(3-2*fy);
    const a=h2(ix%cx,iy,s),b=h2((ix+1)%cx,iy,s),c=h2(ix%cx,iy+1,s),d=h2((ix+1)%cx,iy+1,s);
    return a+(b-a)*sx+(c-a)*sy+(a-b-c+d)*sx*sy;
  }
  function fbm(u,v,cx,cy,oct,s){let t=0,a=.5,tot=0;for(let o=0;o<oct;o++){t+=a*vn(u,v,cx<<o,cy<<o,s+o*17);tot+=a;a*=.5}return t/tot}

  const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
  const url=c=>new Promise(r=>c.toBlob?c.toBlob(b=>r(b?`url(${URL.createObjectURL(b)})`:`url(${c.toDataURL()})`)):r(`url(${c.toDataURL()})`));
  /* nhường luồng chính mỗi ~7ms để cuộn và animation không bị khựng ở máy yếu */
  let sliceAt=0;const tick=()=>performance.now()-sliceAt>7?new Promise(r=>setTimeout(()=>{sliceAt=performance.now();r()},0)):null;
  async function rows(H,fn){sliceAt=performance.now();for(let j=0;j<H;j++){fn(j);const p=tick();if(p)await p}}

  /* mây tích: thân (alpha) và mảng sáng ở phía đón nắng. Cạnh nào có mây dày hơn điểm cách đó về phía mặt trời thì được sáng. */
  async function cumulus(W,H,wantLit){
    const D=new Float32Array(W*H),seed=11;
    await rows(H,j=>{
      const v=j/H,env=sstep(.04,.34,v)*(1-sstep(.58,.93,v));
      for(let i=0;i<W;i++){
        const u=i/W,wx=fbm(u,v,3,2,3,seed+5)-.5,wy=fbm(u,v,3,2,3,seed+9)-.5;
        const n=fbm(u+wx*.1,v+wy*.2,6,3,6,seed);
        D[j*W+i]=n+(env-.5)*.5-.5;                      /* >0 là có mây; vùng giữa dải dày nhất, đáy mây phẳng */
      }
    });
    const body=canvas(W,H),lit=canvas(W,H),bi=body.getContext('2d').createImageData(W,H),li=lit.getContext('2d').createImageData(W,H);
    const ox=Math.round(W*.006),oy=-Math.round(H*.03);
    await rows(H,j=>{
      for(let i=0;i<W;i++){
        const d=D[j*W+i],a=sstep(0,.1,d),o=(j*W+i)*4;
        bi.data[o]=bi.data[o+1]=bi.data[o+2]=255;bi.data[o+3]=a*255;
        if(wantLit){
          const jj=clamp(j+oy,0,H-1),ii=(i+ox+W)%W,toward=D[jj*W+ii];
          const l=sstep(.0,.075,d-toward)*.9+sstep(.12,.34,d)*.22;  /* viền đón nắng + đỉnh dày */
          li.data[o]=li.data[o+1]=li.data[o+2]=255;li.data[o+3]=a*clamp(l,0,1)*255;
        }
      }
    });
    body.getContext('2d').putImageData(bi,0,0);
    if(wantLit)lit.getContext('2d').putImageData(li,0,0);
    return[await url(body),wantLit?await url(lit):null];
  }
  /* mây ti: mỏng, kéo dài theo chiều ngang */
  async function cirrus(W,H){
    const c=canvas(W,H),img=c.getContext('2d').createImageData(W,H);
    await rows(H,j=>{
      const v=j/H,env=sstep(0,.3,v)*(1-sstep(.6,1,v));
      for(let i=0;i<W;i++){
        const n=fbm(i/W+fbm(i/W,v,2,3,3,77)*.06,v,10,5,5,41),a=sstep(.44,.74,n)*env,o=(j*W+i)*4;
        img.data[o]=img.data[o+1]=img.data[o+2]=255;img.data[o+3]=a*255;
      }
    });
    c.getContext('2d').putImageData(img,0,0);return url(c);
  }
  /* đường đồi: đỉnh nhiễu một chiều, tô đặc từ đường đồi xuống đáy (dùng làm mặt nạ) */
  function ridge(W,H,seed,base,amp,cx){
    const c=canvas(W,H),x=c.getContext('2d');x.fillStyle='#000';x.beginPath();x.moveTo(0,H);
    for(let i=0;i<=W;i+=2){const u=i/W,y=H*(base-amp*(fbm(u,.5,cx,1,5,seed)-.35)-amp*.35*Math.sin(u*6.283*2+seed));x.lineTo(i,y)}
    x.lineTo(W,H);x.closePath();x.fill();return url(c);
  }
  /* sao: số lượng, độ sáng theo luật lũy thừa (ít sao sáng, nhiều sao mờ), có sao hơi ám cam hoặc xanh, thưa dần về phía chân trời */
  function stars(c,n,seed,bright){
    const x=c.getContext('2d'),r=rng(seed),w=c.width,h=c.height;
    for(let i=0;i<n;i++){
      const px=r()*w,py=r()*h*.9;if(r()>1-py/h*.75)continue;
      const m=Math.pow(r(),bright?1.1:3.4),rad=(bright?1.2:.5)+m*(bright?1.7:1.2),k=r(),col=k<.14?'255,214,170':k<.34?'176,200,255':'255,255,255',a=.3+m*.7;
      const g=x.createRadialGradient(px,py,0,px,py,rad*3.4);
      g.addColorStop(0,`rgba(${col},${a})`);g.addColorStop(.22,`rgba(${col},${a*.5})`);g.addColorStop(1,`rgba(${col},0)`);
      x.fillStyle=g;x.beginPath();x.arc(px,py,rad*3.4,0,6.2832);x.fill();
    }
  }
  async function milkyWay(c,seed){
    const W=256,H=160,m=canvas(W,H),img=m.getContext('2d').createImageData(W,H);
    await rows(H,j=>{for(let i=0;i<W;i++){
      const u=i/W,v=j/H,d=(v-(.78-u*.62))*.9,band=Math.exp(-(d/.15)*(d/.15)),n=fbm(u,v,6,4,5,seed),dust=sstep(.38,.62,fbm(u,v,9,6,4,seed+3)),o=(j*W+i)*4;
      img.data[o]=185;img.data[o+1]=198;img.data[o+2]=255;img.data[o+3]=255*clamp(band*(.25+n*.9)*(1-dust*.55)*.2,0,.2);
    }});
    m.getContext('2d').putImageData(img,0,0);
    const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(m,0,0,c.width,c.height);
  }
  /* mặt trăng: ngày tuổi tính từ ngày trăng non 6/1/2000, nên pha đúng với hôm nay. Biển trăng bằng nhiễu, viền tối nhẹ. */
  function moon(c){
    const S=c.width,x=c.getContext('2d'),img=x.createImageData(S,S);
    const phi=2*Math.PI*AGE/SYN,Lx=Math.sin(phi),Lz=-Math.cos(phi);
    for(let j=0;j<S;j++)for(let i=0;i<S;i++){
      const nx=(i+.5-S/2)/(S/2),ny=(j+.5-S/2)/(S/2),r=Math.hypot(nx,ny),o=(j*S+i)*4;if(r>1.02)continue;
      const nz=Math.sqrt(Math.max(0,1-nx*nx-ny*ny)),lit=sstep(-.05,.14,nx*Lx+nz*Lz);
      const maria=sstep(.46,.6,fbm(nx*.5+.5,ny*.5+.5,5,5,5,31)),crater=sstep(.7,.78,fbm(nx*.5+.5,ny*.5+.5,22,22,2,63));
      const alb=(.9-maria*.26-crater*.07)*(.8+.2*nz),edge=1-sstep(.985,1.0,r);
      const k=lit*alb+(1-lit)*.07;
      img.data[o]=255*Math.min(1,k*1.02+(1-lit)*.02);img.data[o+1]=255*Math.min(1,k*1.0+(1-lit)*.03);img.data[o+2]=255*Math.min(1,k*.95+(1-lit)*.07);
      img.data[o+3]=255*edge*(.28+.72*lit);
    }
    x.putImageData(img,0,0);
  }

  /* ───── Dựng. Chạy sau màn mở đầu, từng bước một. */
  async function build(){
    const lt=!!lite,css=sky.style;
    const wc=lt?.6:1;
    moon($('moon'));
    for(const [id,n,seed,b,w,h] of [['stars',lt?260:520,5,0,1400,900],['stars2',lt?0:46,9,1,1400,900],['stars3',lt?0:40,23,1,1400,900]]){
      const c=$(id);c.width=w;c.height=h;stars(c,n,seed,b);if(id==='stars')await milkyWay(c,7);
    }
    css.setProperty('--m-h1',await ridge(1600,260,3,.62,.46,3));
    css.setProperty('--m-h2',await ridge(1600,200,8,.7,.4,5));
    css.setProperty('--m-cirrus',await cirrus(Math.round(1024*wc),Math.round(128*wc)));
    const [bodyUrl,litUrl]=await cumulus(Math.round(960*wc),Math.round(340*wc),!lt);
    css.setProperty('--m-cum',bodyUrl);if(litUrl)css.setProperty('--m-lit',litUrl);
    sky.classList.add('ready');
  }
  /* bắt đầu sau khi màn mở đầu xong, lúc trình duyệt rảnh */
  let finish;const done=new Promise(r=>finish=r); /* motion.js chờ cái này rồi mới đo nhịp khung hình */
  const start=()=>build().catch(e=>console.warn('sky:',e)).finally(finish);
  setTimeout(()=>(window.requestIdleCallback?requestIdleCallback(start,{timeout:1500}):start()),900);
  return{set,build,done};
})();
