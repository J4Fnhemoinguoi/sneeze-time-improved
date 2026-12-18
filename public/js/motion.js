/* Nền tảng chuyển động dùng chung: tiện ích DOM, lò xo CSS, lò xo vật lý, hiện/ẩn, đổi chữ, số lăn. Nạp trước app.js. */
const $=id=>document.getElementById(id);
const el=(tag,props)=>Object.assign(document.createElement(tag),props);
const root=document.documentElement;
const calm=matchMedia('(prefers-reduced-motion: reduce)');

/* Máy yếu hoặc bật tiết kiệm dữ liệu thì tắt phần nặng (khúc xạ, hạt nhiễu, tia nắng, mảng sáng của mây). Ép bằng ?lite=1 hoặc ?lite=0 */
/* "Luôn giữ hiệu ứng đầy đủ": công tắc ở chân trang, lưu trong localStorage nên mở từ icon Màn hình chính cũng áp dụng.
   Ưu tiên: ?lite=1 (luôn nhẹ) > ?lite=0 hoặc công tắc (luôn đầy đủ, không đo, bỏ qua cả khai báo máy yếu) > tự nhận diện. */
const FULL_KEY='hatxi-full';
const fullPref=()=>{try{return localStorage.getItem(FULL_KEY)==='1'}catch(e){return false}};
const setFullPref=on=>{try{on?localStorage.setItem(FULL_KEY,'1'):localStorage.removeItem(FULL_KEY)}catch(e){}};
const forceFull=(()=>{const q=new URLSearchParams(location.search).get('lite');return q==='0'||(q!=='1'&&fullPref())})();
const lite=(()=>{
  const q=new URLSearchParams(location.search).get('lite');
  if(q==='1')return true;if(forceFull)return false;
  return !!(navigator.connection?.saveData||(navigator.deviceMemory&&navigator.deviceMemory<=2)||(navigator.hardwareConcurrency&&navigator.hardwareConcurrency<=2));
})();
root.classList.toggle('lite',lite);

/* Hạ cấp tự động, theo hai bậc và chỉ khi chắc chắn là máy yếu thật.
   Bản cũ đo đúng một lần (60 khung hình, lúc 3,2 giây) rồi tắt hết hiệu ứng vĩnh viễn. Cửa sổ đo đó trùng với lúc sky.js còn đang
   sinh mây, đồi, sao, và trùng với lúc người dùng bắt đầu bấm (mỗi lần bấm chạy hàng chục animation làm mờ), nên máy khỏe cũng bị
   kết luận nhầm là yếu: vừa vào thì lung linh, bấm vài lần là mất sạch khúc xạ, tia nắng, hạt nhiễu.
   Bản này: (1) chỉ đo sau khi bầu trời dựng xong, (2) bỏ cửa sổ đo nào có thao tác của người dùng trong 1,8 giây gần nhất,
   (3) phải chậm ở hai cửa sổ liên tiếp mới hạ, (4) bậc 1 chỉ gỡ khúc xạ (món nặng nhất), còn chậm thì bậc 2 mới vào chế độ nhẹ.
   ?lite=0 ép giữ chất lượng đầy đủ, không đo. */
const onLite=[];            /* bậc 2: chế độ nhẹ hoàn toàn */
const onLens=[];            /* bậc 1: chỉ gỡ khúc xạ */
let lastInput=-1e9;
['pointerdown','keydown','wheel','touchstart'].forEach(t=>addEventListener(t,()=>{lastInput=performance.now()},{passive:true,capture:true}));
function adaptQuality(ready){
  if(lite||forceFull||calm.matches)return;
  let stage=0,slow=0,frames=[],last=0,begun=false;
  const WINDOW=48;
  const tick=t=>{
    if(document.hidden||t-lastInput<1800){frames.length=0;last=0;requestAnimationFrame(tick);return} /* tab ẩn hoặc vừa có thao tác thì không tính */
    if(last)frames.push(t-last);last=t;
    if(frames.length<WINDOW)return requestAnimationFrame(tick);
    const sorted=frames.slice().sort((a,b)=>a-b),median=sorted[WINDOW>>1];
    frames.length=0;last=0;
    if(median>30){
      if(++slow>=2){
        slow=0;stage++;
        if(stage===1&&onLens.length){onLens.forEach(f=>f())}
        else{root.classList.add('lite');onLite.forEach(f=>f());return} /* xong: không đo nữa */
      }
    }else slow=0;
    requestAnimationFrame(tick);
  };
  const begin=()=>{if(begun)return;begun=true;setTimeout(()=>requestAnimationFrame(tick),1200)};
  /* chờ bầu trời dựng xong (tối đa 12 giây) rồi mới đo, kẻo đo trúng lúc nó đang chiếm luồng chính */
  Promise.race([ready||Promise.resolve(),new Promise(r=>setTimeout(r,12000))]).then(begin);
}

/* đường cong lò xo cho CSS và WAAPI: tính dao động tắt dần rồi đưa vào linear() */
const springCurve=(z,w,n=48)=>{
  if(!CSS.supports('animation-timing-function','linear(0, 1)'))return 'cubic-bezier(.34,1.4,.64,1)';
  const wd=w*Math.sqrt(1-z*z),pts=[];
  for(let i=0;i<n;i++){const t=i/n;pts.push((1-Math.exp(-z*w*t)*(Math.cos(wd*t)+z*w/wd*Math.sin(wd*t))).toFixed(3))}
  return `linear(${pts.join(',')},1)`;
};
const SPRING=springCurve(.68,13);       /* nảy vừa, cho đa số chuyển động */
const SPRING_SOFT=springCurve(.82,11);  /* êm hơn, cho thành phần lớn */
/* lướt: gần như tắt dần tới hạn nên KHÔNG vượt quá đích. Dùng cho viên thuốc trượt trong bộ chọn:
   lò xo nảy (SPRING) làm nó văng ra ngoài mép khung kính khi đi từ đầu hàng tới cuối hàng. */
const GLIDE=CSS.supports('animation-timing-function','linear(0, 1)')?springCurve(.96,11):'cubic-bezier(.22,1,.36,1)';
root.style.setProperty('--spring',SPRING);
root.style.setProperty('--spring-soft',SPRING_SOFT);
root.style.setProperty('--glide',GLIDE);
const move=(node,frames,opt)=>calm.matches?null:node.animate(frames,{duration:600,easing:SPRING,fill:'backwards',...opt});

/* Lò xo vật lý: giữ vận tốc nên đổi đích giữa chừng vẫn liền mạch (CSS transition không làm được).
   Tích phân theo thời gian thật, bước con 1/240 giây nên 60Hz hay 120Hz đều ra cùng một chuyển động. */
const Spring=(()=>{
  const active=new Set();let raf=0,last=0;
  function step(t){
    const dt=Math.min(Math.max((t-last)/1000,0),.04);last=t;
    for(const c of active){
      let rest=true;
      for(const s of c.springs){
        const n=Math.max(1,Math.ceil(dt*240)),h=dt/n;
        for(let i=0;i<n;i++){s.v+=(-s.k*(s.x-s.to)-s.c*s.v)*h;s.x+=s.v*h}
        if(Math.abs(s.x-s.to)>s.eps||Math.abs(s.v)>s.eps*8)rest=false;else{s.x=s.to;s.v=0}
      }
      c.render();
      if(rest)active.delete(c);
    }
    raf=active.size?requestAnimationFrame(step):0;
  }
  return{
    make:(x,k=240,c=20,eps=.002)=>({x,v:0,to:x,k,c,eps}),
    wake(c){active.add(c);if(!raf){last=performance.now();raf=requestAnimationFrame(step)}}
  };
})();

/* hiện/ẩn có co giãn thay vì bật tắt đột ngột. node.hidden chỉ bật sau khi animation thoát xong. */
function reveal(node,on){
  if((node._on??!node.hidden)===on)return; /* đã đúng trạng thái thì thôi, không phát lại animation */
  node._on=on;
  node._anim?.cancel();node._anim=null;
  if(on){
    node.hidden=false;
    node._anim=move(node,[{opacity:0,transform:'scale(.55)',filter:'blur(8px)'},{opacity:1,transform:'none',filter:'blur(0)'}],{duration:560});
  }else if(!node.hidden){
    const a=node._anim=move(node,[{opacity:1,transform:'none',filter:'blur(0)'},{opacity:0,transform:'scale(.6)',filter:'blur(8px)'}],{duration:240,easing:'cubic-bezier(.4,0,1,1)',fill:'forwards'});
    if(a)a.onfinish=()=>{if(node._anim===a){node.hidden=true;node._anim=null}};else node.hidden=true;
  }
}

/* đổi chữ nhỏ (nhãn, ngày, giờ) bằng vào/ra co giãn nhẹ, theo chiều dir */
function swap(node,text,dir=1){
  if(node.textContent===text)return;
  node.textContent=text;
  if(text)move(node,[{opacity:0,transform:`translateY(${6*dir}px) scale(.94)`,filter:'blur(5px)'},{opacity:1,transform:'none',filter:'blur(0)'}],{duration:420});
}

/* đồng hồ số lăn: chỉ chữ số nào đổi mới lăn, chữ cũ trượt ra, chữ mới trượt vào */
function digits(node,text){
  const prev=node.dataset.v;
  if(prev===text)return;
  node.dataset.v=text;
  if(prev===undefined||prev.length!==text.length||calm.matches){
    node.replaceChildren(...[...text].map(c=>{const s=el('span',{className:'dg'});s.append(el('span',{className:'cur',textContent:c}));return s}));
    return;
  }
  [...text].forEach((c,i)=>{
    const slot=node.children[i],cur=slot.querySelector('.cur');
    if(cur.textContent===c)return;
    const ghost=el('span',{className:'ghost',textContent:cur.textContent});
    cur.textContent=c;slot.append(ghost);
    move(cur,[{opacity:0,transform:'translateY(70%) scale(.8)',filter:'blur(4px)'},{opacity:1,transform:'none',filter:'blur(0)'}],{duration:380});
    ghost.animate([{opacity:1,transform:'none',filter:'blur(0)'},{opacity:0,transform:'translateY(-70%) scale(.8)',filter:'blur(4px)'}],{duration:260,easing:'ease-in',fill:'forwards'}).onfinish=()=>ghost.remove();
  });
}
