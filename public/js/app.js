const NAMES=['Thứ Hai','Thứ Ba','Thứ Tư','Thứ Năm','Thứ Sáu','Thứ Bảy','Chủ Nhật'];
const SHORT=['T2','T3','T4','T5','T6','T7','CN'];
const HOURS=Array.from({length:18},(_,i)=>i+6);
const $=id=>document.getElementById(id);
const el=(tag,props)=>Object.assign(document.createElement(tag),props);
const root=document.documentElement;
const calm=matchMedia('(prefers-reduced-motion: reduce)');
const pad=n=>String(n).padStart(2,'0');
const nowSlot=()=>{const t=new Date();return{d:(t.getDay()+6)%7,h:t.getHours(),t}};
const same=(a,b)=>a.d===b.d&&a.h===b.h;
let now=nowSlot(), S={d:now.d,h:now.h}, listDay=null, watcher=null;

/* đường cong lò xo: tính dao động tắt dần rồi đưa vào linear() */
const SPRING=(()=>{
  if(!CSS.supports('animation-timing-function','linear(0, 1)'))return 'cubic-bezier(.34,1.4,.64,1)';
  const z=.68,w=13,wd=w*Math.sqrt(1-z*z),pts=[];
  for(let i=0;i<40;i++){const t=i/40;pts.push((1-Math.exp(-z*w*t)*(Math.cos(wd*t)+z*w/wd*Math.sin(wd*t))).toFixed(3))}
  return `linear(${pts.join(',')},1)`;
})();
root.style.setProperty('--spring',SPRING);
const move=(node,frames,opt)=>calm.matches?null:node.animate(frames,{duration:600,easing:SPRING,fill:'backwards',...opt});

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
  const jump=snap||!t.dataset.ready;
  if(jump)t.style.transition='none';
  t.style.opacity=1;t.style.width=b.offsetWidth+'px';t.style.height=b.offsetHeight+'px';
  t.style.transform=`translate(${b.offsetLeft}px,${b.offsetTop}px)`;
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
  root.dataset.phase=phase(S.h);root.toggleAttribute('data-sunday',S.d===6);
  $('when').textContent=live?'Ngay lúc này':'Đang xem';
  $('date').textContent=live?`${now.t.getDate()} tháng ${now.t.getMonth()+1}`:'';
  $('back').hidden=live;
  $('dayname').textContent=NAMES[S.d];
  $('range').textContent=`${pad(S.h)}:00 – ${pad(S.h+1)}:00`;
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
  move($('card'),[{transform:`translateX(${22*dir}px) scale(.96)`},{transform:'none'}]);
}
function go(d,h){
  sync();show(d,h);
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
  write('islandText',live?`Đang là ${now.h}h`:`Về ${now.h}h hiện tại`);
  /* không chia dư cho 60 ở phút: đúng giây :00 thì còn 60:00, không phải 00:00 */
  write('count',night?`${h}:${pad(m)}:${sec}`:`${pad(Math.floor(left/60))}:${sec}`);
  const next=!night&&DATA[now.d][now.h+1];
  write('more',next?`Giờ kế tiếp: ${next[0]}`:'Lời giải tiếp theo bắt đầu từ 6h sáng.');
  const box=$('island'),expanded=String(box.classList.contains('open'));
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
  island();
}
function toggleIsland(open){$('island').classList.toggle('open',open);$('island').setAttribute('aria-expanded',open)}
/* Đổi kích thước đảo có animation, an toàn khi bấm dồn:
   đo kích thước đang thấy (kể cả giữa chừng), hủy animation cũ rồi mới đo kích thước đích thật. */
let islandAnim=null;
function morph(change){
  const box=$('island'),size=()=>{const r=box.getBoundingClientRect();return{width:r.width+'px',height:r.height+'px'}};
  const from=size();
  islandAnim?.cancel();
  change();
  island();
  const a=move(box,[from,size()],{duration:500});
  islandAnim=a;
  if(a)a.onfinish=()=>{if(islandAnim===a)islandAnim=null};
}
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
  move($('card'),[{transform:'scale(1)'},{transform:'scale(.93) rotate(-2deg)'},{transform:'scale(1.04) rotate(1.5deg)'},{transform:'none'}],{duration:650,easing:'ease-out'});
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
/* nghiêng thẻ và vệt sáng theo chuột */
$('card').addEventListener('pointermove',e=>{
  if(e.pointerType!=='mouse'||calm.matches)return;
  const c=$('card'),r=c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
  c.style.setProperty('--mx',x*100+'%');c.style.setProperty('--my',y*100+'%');c.classList.add('tilting');
  c.style.transform=`rotateX(${(.5-y)*7}deg) rotateY(${(x-.5)*7}deg)`;
});
$('card').addEventListener('pointerleave',()=>{
  const c=$('card');c.classList.remove('tilting');c.style.transform=''; /* giữ nguyên --mx/--my để vệt sáng mờ dần tại chỗ, không nhảy về góc */
});

addEventListener('scroll',()=>{
  document.body.classList.toggle('scrolled',scrollY>8);
  if(scrollY>120&&$('island').classList.contains('open'))morph(()=>toggleIsland(false));
},{passive:true});
addEventListener('resize',()=>place(true));
addEventListener('visibilitychange',sync);
addEventListener('pageshow',sync);
setInterval(()=>{if(!document.hidden)sync()},1000); /* tab ẩn thì khỏi cập nhật, quay lại đã có visibilitychange */

render(1);island();
document.fonts?.ready.then(()=>place(true));
/* màn mở đầu */
[document.querySelector('header'),document.querySelector('.lead'),$('days'),$('hours')].forEach((n,i)=>
  move(n,[{opacity:0,transform:'translateY(30px) scale(.94)',filter:'blur(12px)'},{opacity:1,transform:'none',filter:'blur(0)'}],{duration:800,delay:i*90}));
