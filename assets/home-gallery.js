(() => {
  const profile=document.getElementById('profile');
  const toggle=document.getElementById('profile-toggle');
  const sections=document.getElementById('profile-sections');
  const parts=['about','education','contact'].map(id=>({
    button:document.getElementById(id+'-toggle'),body:document.getElementById(id)
  }));
  const menuButton=document.getElementById('menu-toggle');
  const nav=document.getElementById('mobile-nav');
  const desktop=matchMedia('(min-width: 1024px)');
  let current=null,hover=false;
  function setMenu(open){
    menuButton.setAttribute('aria-expanded',String(open));
    nav.setAttribute('aria-hidden',String(!open));
    nav.inert=!open;
    nav.classList.toggle('w3-show',open);
  }
  function setProfile(next,byHover=false){
    if(current===next)return;
    current=next;
    hover=byHover;
    if(next)setMenu(false);
    toggle.setAttribute('aria-expanded',String(next==='all'));
    profile.classList.toggle('is-open',!!next);
    for(const part of parts){
      const open=next==='all' || next===part;
      if(!open && part.body.contains(document.activeElement)){
        (desktop.matches?part.button:toggle).focus({preventScroll:true});
      }
      part.button.setAttribute('aria-expanded',String(open));
      part.body.setAttribute('aria-hidden',String(!open));
      part.body.inert=!open;
    }
    if(!next)profile.scrollTop=0;
  }
  for(const part of parts){
    part.button.addEventListener('pointerenter',event=>{
      if(desktop.matches && event.pointerType==='mouse' && !event.buttons)setProfile(part,true);
    });
    part.button.addEventListener('click',event=>{
      if(hover && event.pointerType==='mouse' && current===part)return;
      setProfile(current===part?null:part);
    });
  }
  sections.addEventListener('pointerleave',event=>{
    if(event.pointerType==='mouse' && hover && !current?.body?.contains(document.activeElement))setProfile(null);
  });
  toggle.addEventListener('click',()=>setProfile(current?null:'all'));
  document.addEventListener('open-education',()=>{
    const education=parts.find(part=>part.body.id==='education');
    setProfile(desktop.matches?education:'all');
    if(!desktop.matches)education.body.scrollIntoView({block:'center'});
  });
  menuButton.addEventListener('click',()=>{
    setProfile(null);
    setMenu(menuButton.getAttribute('aria-expanded')!=='true');
  });
  nav.addEventListener('click',()=>setMenu(false));
  document.addEventListener('click',event=>{
    if(!sections.contains(event.target) && !toggle.contains(event.target))setProfile(null);
    if(!menuButton.contains(event.target))setMenu(false);
  });
  document.addEventListener('focusin',event=>{
    if(!profile.contains(event.target))setProfile(null);
    if(!nav.contains(event.target) && !menuButton.contains(event.target))setMenu(false);
  });
  document.addEventListener('keydown',event=>{
    if(event.key!=='Escape')return;
    if(current)setProfile(null);
    if(menuButton.getAttribute('aria-expanded')==='true'){
      setMenu(false);
      menuButton.focus({preventScroll:true});
    }
  });
  desktop.addEventListener('change',()=>{setProfile(null);setMenu(false)});
})();

(() => {
  const gallery = document.getElementById('gallery');
  const viewport = gallery.querySelector('.gallery-view');
  const surface = gallery.closest('.w3-threequarter') || viewport;
  // The empty portion has a real touch target as soon as the gallery is
  // interactive. It hides with Home and does not depend on window.load.
  const backdrop=document.createElement('div');
  backdrop.classList.add('gallery-backdrop');
  backdrop.setAttribute('aria-hidden','true');
  gallery.before(backdrop);
  const slides = Array.from(gallery.querySelectorAll('.gallery-topic'));
  const topics = Array.from(gallery.querySelectorAll('.topic-select button'));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const status = document.getElementById('gallery-message');
  const proof = document.getElementById('proof-art');
  // Each click advances one card. Only the question card runs a timer.
  const question = proof.querySelector('.typed-question');
  const sample = question.textContent;
  let typingTimer;
  function showQuestion() {
    clearTimeout(typingTimer);
    proof.setAttribute('data-saved','false');
    question.textContent='';
    if(proof.getAttribute('data-card')!=='question')return;
    const saved=()=>proof.setAttribute('data-saved','true');
    if(reduced.matches){
      question.textContent=sample;
      saved();
      return;
    }
    let count=0;
    function typeNext(){
      question.textContent=sample.slice(0,++count);
      typingTimer=count<sample.length
        ? setTimeout(typeNext, sample[count-1]===' '?96:64)
        : setTimeout(saved,250);
    }
    // Wait for the burst, selection and question field to finish entering.
    typingTimer=setTimeout(typeNext,2350);
  }
  reduced.addEventListener('change',showQuestion);
  const cards={
    pdf:{next:'step',label:proof.getAttribute('aria-label'),description:'proof-hint'},
    step:{next:'question',label:'Show how to ask a question about Step 23',description:'step-23'},
    question:{next:'pdf',label:'Return to the PDF stack',description:'question-description'}
  };
  // A horizontal swipe can start on a sheet. A mouse drag or a vertical
  // scroll must never activate it, even if the browser also sends a click.
  let moved = false;
  const pictures = Array.from(gallery.querySelectorAll('.picture-toggle'));
  const compact = matchMedia('(width < 1024px)');
  const viewer = document.getElementById('picture-viewer');
  const detailImage = document.getElementById('viewer-image');
  const detailTitle = document.getElementById('viewer-title');
  const detailCopy = document.getElementById('viewer-copy');
  const closeViewer = document.getElementById('viewer-close');
  let zoom=null, closing=false;
  // Match the visible image, including the white margins on short screens.
  // Clipping the notes at the start keeps the thumbnail in place until it lifts.
  function zoomFrom(image,copy,returning=false){
    const from=image.getBoundingClientRect(), to=copy.getBoundingClientRect();
    const box=viewer.getBoundingClientRect();
    const x=to.left+to.width/2, y=to.top+to.height/2;
    const dx=from.left+from.width/2-x, dy=from.top+from.height/2-y;
    const scale=Math.max(from.width/to.width,from.height/to.height);
    const w=from.width/scale, h=from.height/scale;
    const originX=x-box.left, originY=y-box.top;
    const inset=[originY-h/2,box.width-originX-w/2,box.height-originY-h/2,originX-w/2]
      .map(n=>Math.max(0,n)+'px').join(' ');
    const origin=originX+'px '+originY+'px';
    const timing={duration:returning?330:410,direction:returning?'reverse':'normal',fill:'both'};
    const movement=viewer.animate([
      {transform:'translate3d('+dx+'px,'+dy+'px,0) scale('+scale+')',transformOrigin:origin,
       clipPath:'inset('+inset+' round 8px)'},
      {transform:'translate3d(0,0,0) scale(1)',transformOrigin:origin,clipPath:'inset(0px 0px 0px 0px round 15px)'}
    ],{...timing,easing:'cubic-bezier(.36,.04,.28,1)'});
    const notes=detailTitle.closest('.viewer-notes').animate([
      {opacity:0,transform:'translateY(8px)',offset:0},
      {opacity:0,transform:'translateY(8px)',offset:.30,easing:'ease-out'},
      {opacity:1,transform:'translateY(0)',offset:1}
    ],timing);
    zoom={movement,notes,image,copy};
  }
  function clearZoom(){
    if(!zoom)return;
    zoom.movement.onfinish=null;
    zoom.movement.cancel();
    zoom.notes.cancel();
    zoom=null;
  }
  function finishViewer(){
    clearZoom();
    if(viewer.open)viewer.close();
    viewer.classList.remove('is-closing');
    closing=false;
  }
  function dismiss(){
    if(!viewer.open || closing)return;
    if(!zoom || reduced.matches){finishViewer();return}
    closing=true;
    viewer.classList.add('is-closing');
    // Re-measure after rotation or scrolling. A tap in mid-flight reverses
    // the animations from their current frame, with no restart or jump.
    if(zoom.movement.playState==='finished'){
      const {image,copy}=zoom;
      clearZoom();
      zoomFrom(image,copy,true);
    }else{
      zoom.movement.reverse();
      zoom.notes.reverse();
    }
    zoom.movement.onfinish=finishViewer;
  }
  function enlarge(button,caption){
    const image=button.querySelector('img,svg');
    const copy=image.cloneNode(true);
    // Both simulation plots can reuse the original SVG image definition.
    copy.querySelector('defs')?.remove();
    detailImage.replaceChildren(copy);
    detailTitle.innerHTML=button.querySelector('.picture-label>span').innerHTML;
    detailCopy.innerHTML=caption.innerHTML;
    viewer.showModal();
    viewer.scrollTop=0;
    if(!reduced.matches && viewer.animate)zoomFrom(image,copy);
  }
  closeViewer.addEventListener('click',dismiss);
  detailImage.addEventListener('click',dismiss);
  viewer.addEventListener('click',e=>{if(e.target===viewer)dismiss()});
  viewer.addEventListener('cancel',e=>{e.preventDefault();dismiss()});
  compact.addEventListener('change',finishViewer);
  reduced.addEventListener('change',()=>{
    if(closing)finishViewer();
    else if(reduced.matches)clearZoom();
  });
  pictures.forEach(button=>{
    const caption = document.getElementById(button.getAttribute('aria-controls'));
    function displayMode(){
      caption.hidden=true;
      if(compact.matches){
        button.setAttribute('aria-haspopup','dialog');
        button.setAttribute('aria-controls','picture-viewer');
        button.removeAttribute('aria-expanded');
      }else{
        button.removeAttribute('aria-haspopup');
        button.setAttribute('aria-controls',caption.id);
        button.setAttribute('aria-expanded','false');
      }
    }
    displayMode();
    compact.addEventListener('change',displayMode);
    button.addEventListener('click',e=>{
      if(moved && e.detail!==0)return;
      if(compact.matches){enlarge(button,caption);return}
      const opening = caption.hidden;
      button.setAttribute('aria-expanded',String(opening));
      caption.hidden = !opening;
    });
  });
  proof.addEventListener('click',e=>{
    if(active!==0 || (moved && e.detail!==0)) return;
    const next=cards[proof.getAttribute('data-card')].next;
    proof.setAttribute('data-card',next);
    proof.setAttribute('aria-label',cards[next].label);
    proof.setAttribute('aria-describedby',cards[next].description);
    showQuestion();
  });
  let active = 0, drag = null, tween = null, side = 1, timer = 0;
  const modulo = n => (n + slides.length) % slides.length;
  const place = (el,x) => { el.style.transform = 'translate3d(' + x + 'px,0,0)' };
  const clear = () => {
    slides.forEach(s=>{s.classList.remove('in-motion');s.style.transform='';s.style.transition=''});
    viewport.style.transition='';viewport.style.height='';
    viewport.classList.remove('is-dragging');
    tween = null;
  };
  function show(index, direction, offset=0) {
    if(tween) tween();
    const next = modulo(index);
    const stay = next === active;
    if(stay && !offset){clear();return}
    const old = slides[active];
    const entering = slides[stay ? modulo(active+direction) : next];
    const width=viewport.clientWidth;
    const start=old.offsetHeight, end = stay?start:entering.offsetHeight;
    viewport.style.height=start+'px';
    [old,entering].forEach(s=>s.classList.add('in-motion'));
    place(old,offset);place(entering,direction*width+offset);
    void viewport.offsetWidth;
    if(!stay){
      if(old.contains(document.activeElement))topics[next].focus({preventScroll:true});
      active=next;
      slides.forEach((s,i)=>{
        s.inert=i!==next;
        s.setAttribute('aria-hidden',String(i!==next));
        topics[i].setAttribute('aria-pressed',String(i===next));
      });
      status.textContent=slides[next].getAttribute('aria-label');
    }
    if(reduced.matches){clear();return}
    const transition = (stay?220:460)+'ms cubic-bezier(.22,.76,.24,1)';
    viewport.style.transition='height '+transition;
    old.style.transition=entering.style.transition='transform '+transition;
    place(old,stay?0:-direction*width);
    place(entering,stay?direction*width:0);
    viewport.style.height=end+'px';
    const done = () => {clearTimeout(timer);clear()};
    timer=setTimeout(done,stay?240:485);
    tween=done;
  }
  const move=direction=>{if(!drag)show(active+direction,direction)};
  topics.forEach((button,i)=>button.addEventListener('click',()=>show(i,i>active?1:-1)));
  document.addEventListener('keydown',e=>{
    if(viewer.open || !gallery.getClientRects().length || e.altKey || e.ctrlKey || e.metaKey ||
       e.target.isContentEditable || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();if(!e.repeat)move(e.key==='ArrowRight'?1:-1);
    }
  });
  // Swiping across the link should work like swiping across the rest of the
  // card. A tap or keyboard activation still opens GitHub.
  viewport.addEventListener('click',e=>{
    if(moved && e.detail!==0 && e.target.closest('a'))e.preventDefault();
  });
  // A short slide can end well above the browser's bottom edge. The remaining
  // space can hit the main column, an outer wrapper, body or html. Use the
  // live slide bounds, not a fixed height or a particular phone's safe area.
  function acceptsGesture(event){
    const {target,clientY}=event;
    if(!target?.closest || viewer.open || !gallery.getClientRects().length ||
       target.closest('#profile,#mobile-nav,.desktop-nav,.gallery-controls,dialog,nav,input,textarea,select,.paper-overlay') ||
       document.getElementById('profile')?.classList.contains('is-open') ||
       document.getElementById('menu-toggle')?.getAttribute('aria-expanded')==='true')return false;
    return surface.contains(target) || (compact.matches &&
      clientY>=viewport.getBoundingClientRect().top && isBackground(event));
  }
  function isBackground({target,clientY}){
    if(target===backdrop)return true;
    if(target.closest('a,button,figure,figcaption,header,footer,form,video,audio,summary,[role="button"],[contenteditable]'))return false;
    if(surface.contains(target) && target.contains(viewport))return true;
    if(viewport.contains(target) && target.matches('div,section,main,article'))return true;
    return compact.matches && (target.contains(surface) ||
      clientY>=viewport.getBoundingClientRect().bottom);
  }
  function tapBackground(x){
    const bounds=viewport.getBoundingClientRect();
    moved=true;
    move(x<bounds.left+bounds.width/2?-1:1);
  }
  // Some mobile browsers send a click alone on empty page space. Ignore
  // the compatibility click belonging to a gesture already handled below.
  let lastRelease=null;
  document.addEventListener('click',e=>{
    if(!compact.matches)return;
    const last=lastRelease;
    lastRelease=null;
    if(last && performance.now()-last.time<650 &&
       Math.hypot(e.clientX-last.x,e.clientY-last.y)<24)return;
    if(!drag && !e.defaultPrevented && e.button===0 && e.clientY>=viewport.getBoundingClientRect().top &&
       acceptsGesture(e) && isBackground(e))tapBackground(e.clientX);
  },true);
  document.addEventListener('pointerdown',e=>{
    const touch=e.pointerType==='touch';
    if(!e.isPrimary){
      if(touch && drag?.touch)finish({pointerId:drag.id},true);
      return;
    }
    if(e.button!==0 || drag || !acceptsGesture(e))return;
    moved=false;
    if(!touch && e.target.closest('a'))return;
    if(tween)tween();
    drag={id:e.pointerId,touch,x:e.clientX,y:e.clientY,time:performance.now(),offset:0,locked:false,
          background:isBackground(e)};
  });
  // Keep Chrome from taking over a horizontal drag on the blank area.
  // Only the backdrop needs this guard. Pointer events drive the animation.
  backdrop.addEventListener('touchmove',e=>{
    if(!drag?.touch || !e.cancelable || e.touches.length!==1)return;
    const finger=e.touches[0];
    const dx=Math.abs(finger.clientX-drag.x),dy=Math.abs(finger.clientY-drag.y);
    if(dx>=8 && dx>dy)e.preventDefault();
  },{passive:false});
  window.addEventListener('pointermove',e=>{
    if(!drag||e.pointerId!==drag.id)return;
    const dx=e.clientX-drag.x, dy=e.clientY-drag.y;
    if(!drag.locked){
      const x=Math.abs(dx), y=Math.abs(dy);
      // Give the thumb room to settle before deciding which axis it follows.
      if(y>=12 && y>x*1.35){moved=true;drag=null;return}
      if(x<8 || x<=y)return;
      moved=true;
      drag.locked=true;
      // A finger already has implicit capture on the touched card.
      if(!drag.touch)viewport.setPointerCapture(e.pointerId);
      viewport.classList.add('is-dragging');
      window.getSelection()?.removeAllRanges();
    }
    const width=viewport.clientWidth;
    drag.offset=Math.max(-width,Math.min(width,dx));
    side = dx<0?1:-1;
    const neighbor=slides[modulo(active+side)];
    if(neighbor!==drag.neighbor){
      if(drag.neighbor){
        drag.neighbor.classList.remove('in-motion');
        drag.neighbor.style.transform='';
      }
      slides[active].classList.add('in-motion');
      neighbor.classList.add('in-motion');
      drag.neighbor=neighbor;
    }
    place(slides[active],drag.offset);
    place(neighbor,side*width+drag.offset);
  });
  function finish(e,cancelled=false){
    if(!drag||e.pointerId!==drag.id)return;
    const {touch,locked,offset,time,x,y,background}=drag;
    drag=null;
    if(cancelled){
      moved=true;
      if(locked)show(active,side,offset);
      return;
    }
    // The last move can be well behind the finger at lift-off on a phone.
    const dx=e.clientX-x, dy=e.clientY-y;
    const elapsed=performance.now()-time;
    if(Math.hypot(dx,dy)>9)moved=true;
    if(background && !moved && elapsed<500 && acceptsGesture(e) && isBackground(e)){
      tapBackground(x);
      return;
    }
    if(!locked && !touch)return;
    const traveled=Math.abs(dx);
    const speed=traveled/Math.max(1,elapsed);
    const threshold=touch ? Math.min(36,Math.max(24,viewport.clientWidth*.08))
                          : Math.min(95,viewport.clientWidth*.14);
    const flick=touch ? traveled>=18 && speed>.3 : traveled>28 && speed>.42;
    if(traveled>Math.abs(dy) && (traveled>=threshold || flick)){
      const direction=dx<0?1:-1;
      if(locked && direction!==side)clear();
      show(active+direction,direction,direction===side?offset:0);
    }else if(locked)show(active,side,offset);
  }
  window.addEventListener('pointerup',e=>{
    if(compact.matches)lastRelease={x:e.clientX,y:e.clientY,time:performance.now()};
    finish(e);
  });
  window.addEventListener('pointercancel',e=>finish(e,true));
  viewport.addEventListener('lostpointercapture',e=>{
    // A child's loss of capture bubbles here and does not end the gesture.
    if(e.target===viewport)finish(e,true);
  });
  window.addEventListener('blur',()=>{if(drag){drag=null;clear()}});
  let dx=0,last=0,blocked=false;
  document.addEventListener('wheel',e=>{
    if(e.ctrlKey||e.metaKey||Math.abs(e.deltaX)<=Math.abs(e.deltaY)*1.4)return;
    if(!acceptsGesture(e))return;
    e.preventDefault();
    const now=performance.now();
    if(now-last>185){dx=0;blocked=false}
    last=now;if(blocked)return;
    dx+=e.deltaX*(e.deltaMode===1?16:1);
    if(Math.abs(dx)>44){move(Math.sign(dx));blocked=true}
  },{passive:false});
})();
