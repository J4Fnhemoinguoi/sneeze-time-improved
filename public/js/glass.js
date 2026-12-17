/* Liquid Glass.
   1) Khúc xạ ở mép kính: nội dung phía sau bị bẻ cong và tán sắc nhẹ sát viền, như thấu kính dày.
      Dùng SVG feDisplacementMap trong backdrop-filter, bản đồ dịch chuyển vẽ bằng canvas theo đúng kích thước và bo góc của từng tấm kính.
      Chỉ Chromium vẽ được backdrop-filter: url(). Safari và Firefox không vẽ gì, và @supports báo sai ở Safari, nên phải nhận diện engine.
      Ở các trình duyệt đó tấm kính vẫn đủ lớp: mờ, tăng bão hòa, viền sáng, vệt phản chiếu (toàn bộ nằm trong CSS).
   2) Ánh sáng theo con trỏ: vệt phản chiếu và góc viền sáng đi theo chuột trên mọi tấm kính. */
const Glass=(()=>{
  const chromium=/Chrome\/\d/.test(navigator.userAgent)&&!/CriOS|FxiOS/.test(navigator.userAgent);
  const enabled=chromium&&!lite&&!matchMedia('(prefers-reduced-transparency: reduce)').matches;
  const NS='http://www.w3.org/2000/svg';
  let svg=null,uid=0;const lenses=[];

  /* bản đồ: đỏ = dịch ngang, xanh lá = dịch dọc, 128 là đứng yên. Chỉ vùng sát mép (bezel) bị dịch, hướng vào trong. */
  function displacementMap(W,H,R,B){
    const c=el('canvas',{width:W,height:H}),ctx=c.getContext('2d'),img=ctx.createImageData(W,H),d=img.data;
    const hx=W/2,hy=H/2;
    for(let j=0;j<H;j++)for(let i=0;i<W;i++){
      const px=i+.5-hx,py=j+.5-hy,qx=Math.abs(px)-(hx-R),qy=Math.abs(py)-(hy-R);
      const ox=Math.max(qx,0),oy=Math.max(qy,0),len=Math.hypot(ox,oy);
      const dist=R-len-Math.min(Math.max(qx,qy),0); /* khoảng cách tới mép, dương là bên trong */
      let nx=0,ny=0,m=0;
      if(dist<B){
        if(len>0){nx=Math.sign(px)*ox/len;ny=Math.sign(py)*oy/len}else if(qx>qy)nx=Math.sign(px);else ny=Math.sign(py);
        const t=1-Math.max(dist,0)/B;
        m=t*t*t*(3-2*t); /* dồn lực về sát mép, giữa kính phẳng */
      }
      const o=(j*W+i)*4;
      d[o]=128-nx*m*127;d[o+1]=128-ny*m*127;d[o+2]=128;d[o+3]=255;
    }
    ctx.putImageData(img,0,0);
    return c.toDataURL();
  }

  const ch=(r,g,b)=>`${r} 0 0 0 0  0 ${g} 0 0 0  0 0 ${b} 0 0  0 0 0 1 0`;
  function paint(l){
    const W=Math.round(l.node.offsetWidth),H=Math.round(l.node.offsetHeight);
    if(l.dead||!W||!H||(W===l.W&&H===l.H))return;
    l.W=W;l.H=H;
    const R=parseFloat(getComputedStyle(l.node).borderTopLeftRadius)||0;
    const S=l.scale,D=l.disp;
    l.filter.innerHTML=
      `<feImage href="${displacementMap(W,H,Math.min(R,H/2,W/2),l.bezel)}" x="0" y="0" width="${W}" height="${H}" preserveAspectRatio="none" result="map"/>`+
      [['r',1+D,ch(1,0,0)],['g',1,ch(0,1,0)],['b',1-D,ch(0,0,1)]].map(([n,k,m])=>
        `<feDisplacementMap in="SourceGraphic" in2="map" scale="${(S*k).toFixed(2)}" xChannelSelector="R" yChannelSelector="G" result="d${n}"/>`+
        `<feColorMatrix in="d${n}" type="matrix" values="${m}" result="c${n}"/>`).join('')+
      `<feComposite in="cr" in2="cg" operator="arithmetic" k1="0" k2="1" k3="1" k4="0" result="rg"/>`+
      `<feComposite in="rg" in2="cb" operator="arithmetic" k1="0" k2="1" k3="1" k4="0"/>`;
  }

  /* gắn thấu kính cho một tấm kính. bezel: bề dày vùng mép (px). scale: độ bẻ cong tối đa (px). disp: độ tán sắc (0 = tắt) */
  function lens(node,{bezel=24,scale=34,disp=.12}={}){
    if(!enabled)return;
    if(!svg){svg=document.createElementNS(NS,'svg');svg.setAttribute('width','0');svg.setAttribute('height','0');svg.setAttribute('aria-hidden','true');svg.style.cssText='position:absolute;pointer-events:none';document.body.prepend(svg)}
    const id='lens'+(uid++),filter=document.createElementNS(NS,'filter');
    filter.setAttribute('id',id);filter.setAttribute('x','0');filter.setAttribute('y','0');filter.setAttribute('width','100%');filter.setAttribute('height','100%');
    filter.setAttribute('color-interpolation-filters','sRGB');
    svg.append(filter);
    const l={node,filter,bezel,scale,disp,W:0,H:0,dead:false};lenses.push(l);
    paint(l);
    node.style.setProperty('--lens',`url(#${id})`);
    let timer=0;
    new ResizeObserver(()=>{clearTimeout(timer);timer=setTimeout(()=>paint(l),90)}).observe(node);
  }

  /* ánh sáng: vệt phản chiếu và góc viền sáng đi theo con trỏ. Màn cảm ứng thì không có "con trỏ lơ lửng" nên bỏ qua. */
  function light(node){
    const on=e=>{
      if(e.pointerType!=='mouse'||calm.matches)return;
      const r=node.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
      node.style.setProperty('--mx',(x*100).toFixed(1)+'%');node.style.setProperty('--my',(y*100).toFixed(1)+'%');
      node.style.setProperty('--rim',(Math.atan2(y-.5,(x-.5)*r.width/r.height)*180/Math.PI+90).toFixed(0)+'deg');
      node.classList.add('lit');
    };
    node.addEventListener('pointermove',on);
    node.addEventListener('pointerenter',on); /* trang cuộn dưới con trỏ đứng yên: chỉ có pointerenter, không có pointermove */
    node.addEventListener('pointerleave',()=>node.classList.remove('lit'));
  }
  /* máy không kham nổi: gỡ toàn bộ thấu kính, tấm kính vẫn còn mờ + viền sáng + phản chiếu */
  function drop(){lenses.forEach(l=>{l.dead=true;l.node.style.removeProperty('--lens')})}
  return{lens,light,drop,enabled};
})();
