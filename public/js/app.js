const NAMES=['Thứ Hai','Thứ Ba','Thứ Tư','Thứ Năm','Thứ Sáu','Thứ Bảy','Chủ Nhật'];
const SHORT=['T2','T3','T4','T5','T6','T7','CN'];
const HOURS=Array.from({length:18},(_,i)=>i+6);
const pad=n=>String(n).padStart(2,'0');
const nowSlot=()=>{const t=new Date();return{d:(t.getDay()+6)%7,h:t.getHours(),t}};
const same=(a,b)=>a.d===b.d&&a.h===b.h;
let now=nowSlot(), S={d:now.d,h:now.h}, listDay=null, watcher=null;

SHORT.forEach((label,d)=>{
  const b=el('button',{type:'button',textContent:label,onclick:()=>go(d,d!==now.d&&S.h<6?6:S.h)});
  b.setAttribute('aria-label',`${label}, ${NAMES[d]}`);$('days').append(b);
});
HOURS.forEach(h=>{
  const b=el('button',{type:'button',textContent:h+'h',onclick:()=>go(S.d,h)});
  b.setAttribute('aria-label',h+' giờ');$('hours').append(b);
});

/* viên thuốc trượt theo nút đang chọn. Lần đặt đầu và khi đổi kích thước thì nhảy thẳng tới chỗ, không trượt từ góc. */
function thumb(box,snap){
  const t=box.querySelector('.thumb'),b=box.querySelector('[aria-pressed=true]');
  if(!b){t.style.opacity=0;return}
  const jump=snap||!t.dataset.ready,x=b.offsetLeft,y=b.offsetTop,w=b.offsetWidth,h=b.offsetHeight;
  if(jump)t.style.transition='none';
  else if(!calm.matches){
    /* viên thuốc giãn dài theo hướng đi rồi co lại khi tới nơi, như giọt chất lỏng được kéo */
    const dx=Math.abs(x-t.dataset.x),dy=Math.abs(y-t.dataset.y);
    if(dx>1||dy>1){
      const horiz=dx>=dy,k=Math.min((horiz?dx/w:dy/h)*.07,.2),s=horiz?`${1+k} ${1-k*.55}`:`${1-k*.55} ${1+k}`;
      t.animate([{scale:'1 1'},{scale:s,offset:.3},{scale:'1 1',offset:.75},{scale:'1 1'}],{duration:620,easing:'ease-out'}); /* co lại hết trước khi tới nơi, nên không lấn ra mép khung */
    }
  }
  t.style.opacity=1;t.style.width=w+'px';t.style.height=h+'px';
  /* vị trí đi bằng thuộc tính `translate` (không phải `transform`): thuộc tính `scale` bên dưới được nhân SAU transform, nên nếu vị trí nằm trong
     transform thì hiệu ứng giãn dài nhân luôn cả quãng đường (đi từ đầu hàng tới cuối hàng bị văng ra ngoài khung kính hơn 130px).
     `translate` được áp dụng TRƯỚC `scale`, nên viên thuốc giãn quanh đúng tâm của chính nó. */
  t.style.translate=`${x}px ${y}px`;
  t.dataset.x=x;t.dataset.y=y;
  if(jump){t.offsetWidth;t.style.transition='';t.dataset.ready='1'} /* đọc offsetWidth để chốt vị trí trước khi bật lại transition */
}
const place=snap=>{thumb($('days'),snap);thumb($('hours'),snap)};
function mark(b,on,kind){b.classList.toggle('now',on);if(on)b.setAttribute('aria-current',kind);else b.removeAttribute('aria-current')}
const phase=h=>h<6||h>=21?'night':h<11?'morning':h<15?'noon':h<18?'afternoon':'evening';

/* chữ hiện dần từng từ, từ mờ sang rõ */
function words(node,text,delay){
  if(node.dataset.text===text)return;
  node.dataset.text=text;
  const line=el('span'),spans=[];
  line.setAttribute('aria-hidden','true');
  text.split(' ').forEach((w,i)=>{
    const s=el('span',{className:'w',textContent:w});
    if(i)line.append(' ');
    line.append(s);spans.push(s);
  });
  node.replaceChildren(el('span',{className:'sr',textContent:text}),line);
  spans.forEach((s,i)=>move(s,[{opacity:0,transform:'translateY(10px)',filter:'blur(10px)'},{opacity:1,transform:'none',filter:'blur(0)'}],{delay:delay+i*22}));
}
/* số lăn như đồng hồ iOS */
function roll(value,dir){
  const box=$('num'),old=box.lastElementChild;
  if(old&&old.textContent===String(value))return;
  const next=el('span',{textContent:value});box.replaceChildren(...(old?[old]:[]),next);
  if(!old)return;
  const out=move(old,[{opacity:1,transform:'none',filter:'blur(0)'},{opacity:0,transform:`translateY(${-55*dir}%) scale(.7)`,filter:'blur(12px)'}],{duration:320,easing:'ease-out',fill:'forwards'});
  if(out)out.onfinish=()=>old.remove();else old.remove();
  move(next,[{opacity:0,transform:`translateY(${60*dir}%) scale(.7)`,filter:'blur(12px)'},{opacity:1,transform:'none',filter:'blur(0)'}]);
}
function buildList(){
  listDay=S.d;watcher?.disconnect();
  $('listtitle').textContent='Cả ngày '+NAMES[S.d];
  const items=HOURS.map(h=>{
    const [key,text]=DATA[S.d][h],li=el('li'),body=el('span'),b=el('button',{type:'button',onclick:()=>go(S.d,h)});
    b.dataset.h=h;
    body.append(el('strong',{textContent:key}),el('span',{textContent:text}));
    b.append(el('time',{textContent:pad(h)+':00'}),body);li.append(b);return li;
  });
  $('list').replaceChildren(...items);
  if(calm.matches||!window.IntersectionObserver)return;
  watcher=new IntersectionObserver(es=>es.filter(e=>e.isIntersecting).forEach((e,i)=>{
    setTimeout(()=>e.target.classList.remove('wait'),i*45);watcher.unobserve(e.target)}));
  items.forEach(li=>{li.classList.add('wait');watcher.observe(li)});
}
function render(dir){
  const [key,text]=DATA[S.d][S.h]||['Giờ này chưa có lời giải','Lời giải bắt đầu từ 6h sáng. Hãy chọn một giờ khác để xem.'];
  const live=same(S,now);
  root.dataset.phase=phase(S.h);root.toggleAttribute('data-sunday',S.d===6);Sky.set(S.h);
  swap($('when'),live?'Ngay lúc này':'Đang xem',dir);
  swap($('date'),live?`${now.t.getDate()} tháng ${now.t.getMonth()+1}`:'',dir);
  reveal($('back'),!live);
  swap($('dayname'),NAMES[S.d],dir);
  swap($('range'),`${pad(S.h)}:00 – ${pad(S.h+1)}:00`,dir);
  $('card').classList.toggle('empty',!DATA[S.d][S.h]);
  roll(S.h,dir);words($('key'),key,60);words($('fortune'),text,140);
  [...$('days').querySelectorAll('button')].forEach((b,d)=>{b.setAttribute('aria-pressed',d===S.d);mark(b,d===now.d,'date')});
  [...$('hours').querySelectorAll('button')].forEach((b,i)=>{b.setAttribute('aria-pressed',HOURS[i]===S.h);mark(b,S.d===now.d&&HOURS[i]===now.h,'time')});
  place();
  if(listDay!==S.d)buildList();
  $('list').querySelectorAll('button').forEach(b=>{if(+b.dataset.h===S.h)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current')});
}
function show(d,h){
  if(d===S.d&&h===S.h)return;
  const dir=(d*24+h)>(S.d*24+S.h)?1:-1;
  S={d,h};render(dir);
  /* Thẻ chính: transform thuộc về lò xo nghiêng 3D (ghi inline mỗi khung hình). Animation mà cũng ghi `transform` sẽ đè lên nó,
     thẻ phẳng ra suốt thời gian chạy rồi giật lại góc nghiêng. Dùng thuộc tính riêng translate/rotate/scale: chúng cộng dồn với transform. */
  move($('card'),[{translate:`${22*dir}px 0`,scale:.96},{translate:'0 0',scale:1}]);
}
function go(d,h){
  sync();show(d,h);refresh();
  $('live').textContent=`${NAMES[d]}, ${h} giờ. ${$('key').dataset.text}. ${$('fortune').dataset.text}`;
  if($('card').getBoundingClientRect().top<0)$('card').scrollIntoView({block:'center',behavior:calm.matches?'auto':'smooth'});
}

/* dynamic island: đếm ngược tới giờ kế */
const write=(id,text)=>{if($(id).textContent!==text)$(id).textContent=text};
function island(){
  const t=new Date(),night=t.getHours()<6,past=t.getMinutes()*60+t.getSeconds();
  const span=night?6*3600:3600,done=night?t.getHours()*3600+past:past,left=span-done;
  const h=Math.floor(left/3600),m=Math.floor(left/60)%60,sec=pad(left%60),live=same(S,now);
  $('ring').style.setProperty('--p',(done/span).toFixed(4));
  swap($('islandText'),live?`Đang là ${now.h}h`:`Về ${now.h}h hiện tại`);
  /* không chia dư cho 60 ở phút: đúng giây :00 thì còn 60:00, không phải 00:00 */
  digits($('count'),night?`${h}:${pad(m)}:${sec}`:`${pad(Math.floor(left/60))}:${sec}`);
  const next=!night&&DATA[now.d][now.h+1];
  write('more',next?`Giờ kế tiếp: ${next[0]}`:'Lời giải tiếp theo bắt đầu từ 6h sáng.');
  const box=$('island'),expanded=String(box.classList.contains('open'));
  box.classList.toggle('away',!live);
  if(!live)box.removeAttribute('aria-expanded');
  else if(box.getAttribute('aria-expanded')!==expanded)box.setAttribute('aria-expanded',expanded); /* chỉ ghi khi đổi, tránh đụng trình đọc màn hình mỗi giây */
}
function sync(){
  const n=nowSlot();
  if(!same(n,now)||n.t.toDateString()!==now.t.toDateString()){
    const follow=same(S,now);now=n;
    if(follow)S={d:n.d,h:n.h};
    render(1);
  }
  refresh();
}
function toggleIsland(open){$('island').classList.toggle('open',open);$('island').setAttribute('aria-expanded',open)}
/* Đổi kích thước đảo có animation, an toàn khi bấm dồn:
   đo kích thước đang thấy (kể cả giữa chừng), hủy animation cũ rồi mới đo kích thước đích thật.
   - Đo bằng computed style, không dùng getBoundingClientRect: nó bị méo bởi transform :active (scale .96) đang chạy,
     làm đích animation nhỏ hơn đích thật rồi giật to ra khi xong.
   - Animate cả padding: padding đổi tức thì ở trạng thái mở sẽ làm hàng chữ nhảy lệch ngay khung đầu.
   - Ghim độ rộng của .more ở độ rộng đích suốt animation: để nó tự xuống dòng theo độ rộng trung gian thì chữ vỡ thành hai dòng rồi nhảy lại.
   - Khi đóng, giữ .more hiện (class .closing) cho nó mờ đi trong lúc đảo co lại, thay vì biến mất ngay và để lại khoảng trống. */
const PAD=['paddingTop','paddingRight','paddingBottom','paddingLeft'],LOOK=['width','height',...PAD];
let islandAnim=null,inMorph=false;
function islandLook(){const s=getComputedStyle($('island'));return Object.fromEntries(LOOK.map(k=>[k,s[k]]))}
function islandSettle(){$('island').classList.remove('closing');$('more').style.width=''}
function morph(change){
  if(inMorph){change();island();return} /* go() bên trong lần bấm island: đã nằm trong một morph, không lồng animation */
  const box=$('island'),more=$('more'),shown=()=>getComputedStyle(more).display!=='none',moreW=()=>parseFloat(getComputedStyle(more).width);
  const from=islandLook(),hadMore=shown(),pin=hadMore?moreW():0;
  islandAnim?.cancel();islandAnim=null;islandSettle();
  inMorph=true;
  try{change();island()}finally{inMorph=false}
  const to=islandLook(),hasMore=shown();
  if(LOOK.every(k=>Math.abs(parseFloat(to[k])-parseFloat(from[k]))<.5))return; /* không đổi cỡ thì khỏi animation */
  if(hadMore||hasMore){more.style.width=(pin||moreW())+'px';if(!hasMore)box.classList.add('closing')}
  const a=move(box,[from,to],{duration:500});
  if(!a){islandSettle();return}
  islandAnim=a;
  a.onfinish=a.oncancel=()=>{if(islandAnim===a){islandAnim=null;islandSettle()}};
}
/* cập nhật đảo: đang có animation thì chỉ ghi chữ, không thì đổi cỡ (nếu có) cũng có animation. Giây nào cũng gọi nên phải rẻ khi không đổi gì. */
function refresh(){if(islandAnim)island();else morph(()=>{})}
$('island').onclick=()=>{
  sync();
  morph(()=>{
    if(!same(S,now)){go(now.d,now.h);toggleIsland(false)}
    else toggleIsland(!$('island').classList.contains('open'));
  });
};
$('back').onclick=e=>{e.stopPropagation();go(now.d,now.h);$('card').focus({preventScroll:true})};

/* chạm thẻ: hắt xì */
function sneeze(x,y){
  if(calm.matches||document.querySelector('.say'))return;
  /* dùng scale/rotate riêng (không phải transform) để lò xo nghiêng vẫn chạy bên dưới, xem chú thích ở show(). Lò xo nhấn đã lún sẵn .972 nên biên độ nhẹ hơn trước một chút. */
  move($('card'),[{scale:1,rotate:'0deg'},{scale:.95,rotate:'-2deg'},{scale:1.03,rotate:'1.5deg'},{scale:1,rotate:'0deg'}],{duration:650,easing:'ease-out'});
  const say=el('div',{className:'say',textContent:'Hắt xì!'});say.setAttribute('aria-hidden','true');
  document.body.append(say);
  const half=say.offsetWidth*1.15/2+10; /* chữ còn phóng to 1,15 lần */
  say.style.cssText=`left:${Math.min(innerWidth-half,Math.max(half,x))}px;top:${y}px`;
  say.animate([{filter:'blur(0)',opacity:0,transform:'translate(-50%,-50%) scale(.2) rotate(-12deg)'},{filter:'blur(0)',opacity:1,transform:'translate(-50%,-90%) scale(1.15) rotate(-8deg)',offset:.3},{filter:'blur(0)',opacity:1,transform:'translate(-50%,-120%) scale(1.05) rotate(-6deg)',offset:.65},{opacity:0,transform:'translate(-50%,-190%) scale(1) rotate(-4deg)',filter:'blur(8px)'}],{duration:950,easing:'ease-out'}).onfinish=()=>say.remove();
  for(let i=0;i<26;i++){
    const p=el('i',{className:'puff'}),size=5+Math.random()*13,a=Math.random()*Math.PI*2,r=60+Math.random()*130;
    p.style.cssText=`left:${x}px;top:${y}px;width:${size}px;height:${size}px;background:var(--c${1+i%3});border:1px solid var(--accent)`;
    document.body.append(p);
    p.animate([{transform:'translate(-50%,-50%) scale(.2)',opacity:1},{transform:`translate(${Math.cos(a)*r}px,${Math.sin(a)*r+40}px) scale(1)`,opacity:0}],{duration:700+Math.random()*400,easing:'cubic-bezier(.2,.7,.3,1)'}).onfinish=()=>p.remove();
  }
  navigator.vibrate?.(40);
}
$('card').addEventListener('click',e=>{if(!e.target.closest('button')&&!String(getSelection()))sneeze(e.clientX,e.clientY)});
/* bấm dồn thì trình duyệt bôi đen một từ rồi chặn mất lần hắt xì kế. Chặn bôi đen từ lần bấm thứ hai; kéo chuột để chọn chữ vẫn dùng được. */
$('card').addEventListener('mousedown',e=>{if(e.detail>1)e.preventDefault()});

$('card').addEventListener('keydown',e=>{
  if(e.target!==$('card')||(e.key!=='Enter'&&e.key!==' '))return;
  e.preventDefault();const r=$('card').getBoundingClientRect();sneeze(r.left+r.width/2,r.top+r.height/2);
});
/* thẻ chính: lò xo vật lý. Nghiêng 3D theo chuột, lún khi nhấn rồi bật lại, vệt sáng đuổi theo con trỏ,
   các lớp chữ lệch nhau một chút tạo chiều sâu. Lò xo giữ vận tốc nên đổi hướng giữa chừng vẫn liền mạch. */
const card=$('card');
const tilt=(()=>{
  const mk=Spring.make,c={rx:mk(0,200,17),ry:mk(0,200,17),sc:mk(1,340,20),tx:mk(0,170,18),ty:mk(0,170,18),mx:mk(50,300,30),my:mk(50,300,30),hover:false,press:false};
  c.springs=[c.rx,c.ry,c.sc,c.tx,c.ty,c.mx,c.my];
  c.render=()=>{
    const flat=Math.abs(c.rx.x)<.01&&Math.abs(c.ry.x)<.01&&Math.abs(c.sc.x-1)<.0004,k=c.sc.x.toFixed(4);
    card.style.transform=flat?'':`rotateX(${c.rx.x.toFixed(3)}deg) rotateY(${c.ry.x.toFixed(3)}deg) scale3d(${k},${k},1)`;
    card.style.setProperty('--tx',c.tx.x.toFixed(2));card.style.setProperty('--ty',c.ty.x.toFixed(2));
    card.style.setProperty('--mx',c.mx.x.toFixed(1)+'%');card.style.setProperty('--my',c.my.x.toFixed(1)+'%');
  };
  c.aim=(x,y,k)=>{c.rx.to=(.5-y)*9*k;c.ry.to=(x-.5)*9*k;c.tx.to=(.5-x)*8*k;c.ty.to=(.5-y)*8*k;c.mx.to=x*100;c.my.to=y*100};
  c.settle=()=>{c.sc.to=c.press?.972:c.hover?1.012:1;Spring.wake(c)};
  return c;
})();
/* Vùng nhận chuột là .lead đứng yên, không phải chính thẻ: thẻ co lại khi hắt xì và nghiêng 3D nên mép của nó di chuyển.
   Nghe chuột ngay trên thẻ thì bấm gần mép là con trỏ tạm rơi ra ngoài, pointerleave xóa tia sáng và góc nghiêng, rồi thẻ quay lại
   mà trình duyệt chỉ gửi pointerenter (không có pointermove) nên tia sáng mất cho tới khi nhích chuột. Tọa độ cũng tính theo .lead
   để khỏi bị vòng phản hồi: nghiêng làm đổi hộp bao, hộp bao đổi lại làm nghiêng. */
const lead=document.querySelector('.lead');
const unit=e=>{const r=lead.getBoundingClientRect();return[(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height,r]};
const hover=e=>{
  if(e.pointerType!=='mouse'||calm.matches)return;
  const [x,y,r]=unit(e);
  tilt.hover=true;tilt.aim(x,y,1);
  card.style.setProperty('--rim',(Math.atan2(y-.5,(x-.5)*r.width/r.height)*180/Math.PI+90).toFixed(0)+'deg');
  card.classList.add('lit');tilt.settle();
};
lead.addEventListener('pointermove',hover);
lead.addEventListener('pointerenter',hover); /* vào lại mà chuột đứng yên (sau khi cuộn, sau animation) vẫn phải sáng và nghiêng ngay */
lead.addEventListener('pointerleave',e=>{
  if(e.pointerType!=='mouse')return;
  tilt.hover=tilt.press=false;tilt.aim(.5,.5,0);tilt.mx.to=tilt.mx.x;tilt.my.to=tilt.my.x; /* vệt sáng ở yên chỗ cũ rồi mờ dần */
  card.classList.remove('lit');tilt.settle();
});
card.addEventListener('pointerdown',e=>{
  if(calm.matches||e.target.closest('button'))return;
  tilt.press=true;
  if(e.pointerType!=='mouse'){ /* chạm: thẻ lún và hơi nghiêng khỏi ngón tay, vệt sáng đặt ngay dưới ngón */
    const [x,y]=unit(e);tilt.aim(x,y,.55);tilt.mx.x=tilt.mx.to=x*100;tilt.my.x=tilt.my.to=y*100;card.classList.add('lit');
  }
  tilt.settle();
});
const release=e=>{
  if(!tilt.press)return;
  tilt.press=false;
  if(e.pointerType!=='mouse'){tilt.aim(.5,.5,0);tilt.mx.to=tilt.mx.x;tilt.my.to=tilt.my.x;card.classList.remove('lit')}
  tilt.settle();
};
card.addEventListener('pointerup',release);card.addEventListener('pointercancel',release);

/* nền: bầu trời lệch theo con trỏ (lò xo mềm) và theo cuộn trang, mỗi lớp một độ sâu riêng (--z trong CSS) */
const sky=$('sky'),head=document.querySelector('header');
const bg=(()=>{
  const c={px:Spring.make(0,55,13),py:Spring.make(0,55,13)};
  c.springs=[c.px,c.py];
  c.render=()=>{sky.style.setProperty('--px',c.px.x.toFixed(2));sky.style.setProperty('--py',c.py.x.toFixed(2))};
  return c;
})();
addEventListener('pointermove',e=>{
  if(e.pointerType!=='mouse'||calm.matches)return;
  bg.px.to=(e.clientX/innerWidth-.5)*-30;bg.py.to=(e.clientY/innerHeight-.5)*-30;Spring.wake(bg);
},{passive:true});

/* ánh sáng theo con trỏ cho các tấm kính còn lại */
[$('days'),$('hours'),$('list')].forEach(Glass.light);
const glassNodes=[...document.querySelectorAll('.glass')];

let scrollFrame=0;
addEventListener('scroll',()=>{
  if(scrollFrame)return;
  scrollFrame=requestAnimationFrame(()=>{
    scrollFrame=0;
    const y=scrollY;
    document.body.classList.toggle('scrolled',y>8);
    if(!calm.matches){
      sky.style.setProperty('--sy',Math.min(y,800).toFixed(1));
      head.style.setProperty('--sp',Math.min(1,y/260).toFixed(3)); /* tiêu đề thu nhỏ, mờ và trôi lên khi cuộn */
      const a=(215+Math.min(y,800)*.08).toFixed(1)+'deg';         /* đèn nghiêng dần theo cuộn: viền sáng của kính đổi góc */
      glassNodes.forEach(g=>g.style.setProperty('--rimA',a));
    }
    if(y>120&&$('island').classList.contains('open'))morph(()=>toggleIsland(false));
  });
},{passive:true});
addEventListener('resize',()=>place(true));
addEventListener('visibilitychange',sync);
addEventListener('pageshow',sync);
/* setInterval(…,1000) trôi dần so với đồng hồ thật nên thỉnh thoảng số nhảy hai nấc hoặc đứng một nhịp.
   Hẹn từng lần theo ranh giới giây kế tiếp (cộng 8ms cho chắc đã sang giây mới). Tab ẩn thì khỏi cập nhật, quay lại đã có visibilitychange. */
(function loop(){setTimeout(()=>{if(!document.hidden)sync();loop()},1008-Date.now()%1000)})();

render(1);island();
onLens.push(Glass.drop);onLite.push(Glass.drop);adaptQuality(Sky.done);
Glass.lens(card,{bezel:34,scale:56,disp:.14});Glass.lens($('days'),{bezel:22,scale:30,disp:.14});Glass.lens($('hours'),{bezel:22,scale:30,disp:.14});
document.fonts?.ready.then(()=>place(true));
/* màn mở đầu */
[document.querySelector('header'),document.querySelector('.lead'),$('days'),$('hours')].forEach((n,i)=>
  move(n,[{opacity:0,transform:'translateY(30px) scale(.94)',filter:'blur(12px)'},{opacity:1,transform:'none',filter:'blur(0)'}],{duration:800,delay:i*90}));

/* công tắc "Luôn giữ hiệu ứng đầy đủ": lưu lựa chọn rồi tải lại, vì khúc xạ và bầu trời được dựng một lần lúc vào trang */
(()=>{
  const b=$('fx'),on=fullPref()&&new URLSearchParams(location.search).get('lite')!=='1';
  b.setAttribute('aria-pressed',on);
  b.textContent=on?'Hiệu ứng đầy đủ: luôn bật':'Hiệu ứng: tự điều chỉnh theo máy';
  b.onclick=()=>{
    setFullPref(!on);
    const u=new URL(location.href);u.searchParams.delete('lite'); /* ?lite=… trên địa chỉ sẽ đè lên lựa chọn */
    location.replace(u);
  };
})();
