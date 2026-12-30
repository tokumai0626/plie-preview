(function(){
  'use strict';
  var d=document, root=d.documentElement;
  /* v31：ボタンとメニューの文字を1文字ずつに分ける（カーソルを合わせると下から入れ替わる） */
  d.querySelectorAll('.btn,.hd2__nav a,.mpop nav a,.ft li a').forEach(function(el){
    var n=el.firstChild; if(!n||n.nodeType!==3||!n.textContent.trim()) return;
    var t=n.textContent.trim(), w=d.createElement('span'), sr=d.createElement('span');
    sr.className='sr'; sr.textContent=t; w.className='cs'; w.setAttribute('aria-hidden','true');
    ['cs__o','cs__c'].forEach(function(c){ var r=d.createElement('span'); r.className=c; Array.from(t).forEach(function(ch,i){ var x=d.createElement('span'); x.textContent=ch; x.style.setProperty('--i',i); r.appendChild(x); }); w.appendChild(r); });
    el.replaceChild(w,n); el.insertBefore(sr,w);
  });
  var reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ヘッダー：最初は開いたバー → スクロールで縮む。Menuでポップアップ */
  var hd2=d.querySelector('.hd2'), hb=d.querySelector('.hd2__btn'), pop=d.getElementById('mpop');
  var mbd=d.querySelector('.mbd');
  var closePop=function(){ if(pop&&!pop.hidden){ pop.hidden=true; mbd.hidden=true; hb.setAttribute('aria-expanded','false'); } };
  /* v31：下へスクロール＝小さく／上へ戻す＝メニューがひらく */
  var lastY=window.scrollY;
  function onScroll(){
    var y=window.scrollY, dy=y-lastY, cur=d.body.classList.contains('is-mini'), mini=cur;
    if(y<=80) mini=false; else if(dy>4) mini=true; else if(dy<-4) mini=false; else if(!cur && lastY<=80) mini=true;
    d.body.classList.toggle('is-brg',y>80); /* v71：スマホは、スクロールしたら三本線に */
    if(Math.abs(dy)>4||y<=80) lastY=y;
    if(cur!==mini){ d.body.classList.toggle('is-mini',mini); if(!mini && window.innerWidth>960) closePop(); }
  }
  window.addEventListener('scroll', onScroll, {passive:true}); onScroll();
  /* v73：スマホのメニューの点は、後ろが濃い所では白、明るい所では茶色 */
  var lums={}, imgDark=function(im){
    var k=im.currentSrc||im.src; if(k in lums) return lums[k];
    if(!im.complete||!im.naturalWidth) return false;
    try{ var c=d.createElement('canvas'); c.width=c.height=8; var g=c.getContext('2d'); g.drawImage(im,0,0,8,8); var p=g.getImageData(0,0,8,8).data,s=0; for(var i=0;i<p.length;i+=4) s+=p[i]*.299+p[i+1]*.587+p[i+2]*.114; return lums[k]=s/64<140; }catch(e){ return lums[k]=false; }
  };
  var toneQ=0, tone=function(){
    toneQ=0; if(window.innerWidth>960||!hb) return;
    var r=hb.getBoundingClientRect(), els=d.elementsFromPoint(r.left+r.width/2,r.top+r.height/2), dk=false;
    for(var i=0;i<els.length;i++){ var e=els[i];
      if(e.closest('.hd2,.mbd,.fbn')) continue;
      if(e.closest('.ctp__card')) break;
      if(e.closest('.fv,.ctp,.ft,.sec--band:not(.rep-s)')){ dk=true; break; }
      if(e.tagName==='IMG'){ dk=imgDark(e); break; }
    }
    d.body.classList.toggle('is-ondk',dk);
  };
  var toneGo=function(){ if(!toneQ) toneQ=requestAnimationFrame(tone); };
  window.addEventListener('scroll', toneGo, {passive:true}); window.addEventListener('resize', toneGo); window.addEventListener('load', toneGo); toneGo();
  /* 開いたとき：ヘッダーがひらく → 右下の「無料相談」バナーが出る */
  var fbn=d.querySelector('.fbn');
  /* 右下のフローティングバナー：×で閉じたら、そのタブでは出さない */
  var fbClosed=false; try{ fbClosed=sessionStorage.getItem('plie-fbn')==='0'; }catch(e){}
  if(fbn&&fbClosed){ fbn.remove(); fbn=null; }
  if(fbn){ fbn.querySelector('.fbn__x').addEventListener('click', function(){ fbn.classList.remove('is-in'); try{ sessionStorage.setItem('plie-fbn','0'); }catch(e){} setTimeout(function(){ fbn.remove(); }, 500); }); }
  if(reduce){ if(fbn) fbn.classList.add('is-in'); }
  else {
    d.body.classList.add('is-boot');
    setTimeout(function(){ d.body.classList.remove('is-boot'); }, 450);
    if(fbn) setTimeout(function(){ fbn.classList.add('is-in'); }, 1000);
  }
  /* 代表について：見出しが画面に入ったら、すぐ回転を始める */
  var repEn=d.querySelector('.rep__en');
  if(repEn && !reduce){
    if('IntersectionObserver' in window){
      var ioRep=new IntersectionObserver(function(es){ es.forEach(function(e){ if(e.isIntersecting){ repEn.classList.add('is-go'); ioRep.disconnect(); } }); },{rootMargin:'0px 0px -15% 0px'});
      ioRep.observe(repEn);
    } else repEn.classList.add('is-go');
  }
  if(hb&&pop){
    hb.addEventListener('click', function(e){ e.stopPropagation(); var o=pop.hidden; pop.hidden=!o; mbd.hidden=!o; hb.setAttribute('aria-expanded',o?'true':'false'); });
    /* v71：メニューの外も、メニューの中の余白も、タップで閉じる */
    mbd.addEventListener('click', closePop);
    d.addEventListener('click', function(e){ if(!hd2.contains(e.target)||!e.target.closest('a,button')) closePop(); });
    d.addEventListener('keydown', function(e){ if(e.key==='Escape') closePop(); });
    pop.querySelectorAll('a').forEach(function(a){ a.addEventListener('click', closePop); });
  }

  /* 数字：スロットのように回って止まる */
  var slots=d.querySelectorAll('[data-slot]');
  var spin=function(el){
    var txt=el.textContent, html='', k=0;
    for(var i=0;i<txt.length;i++){
      var c=txt[i];
      if(/[0-9]/.test(c)){
        var seq=''; for(var n=3;n>=0;n--) seq+='<span>'+((+c-n+10)%10)+'</span>';
        html+='<span class="sl" aria-hidden="true"><span class="sl__r" data-to="3" style="--t:'+(.7+k*.06).toFixed(2)+'s">'+seq+'</span></span>'; k++;
      } else html+='<span aria-hidden="true">'+c+'</span>';
    }
    el.setAttribute('aria-label',txt); el.innerHTML=html;
    void el.offsetWidth;
    setTimeout(function(){
      el.querySelectorAll('.sl__r').forEach(function(r){ r.style.transform='translateY(-'+r.dataset.to+'em)'; });
    },40);
  };
  if(slots.length && 'IntersectionObserver' in window && !reduce){
    var io3=new IntersectionObserver(function(es){ es.forEach(function(e){ if(e.isIntersecting){ spin(e.target); io3.unobserve(e.target); } }); },{rootMargin:'0px 0px -10% 0px'});
    slots.forEach(function(el){ io3.observe(el); });
  }

  /* 出てくる動き */
  var rv=d.querySelectorAll('.rv');
  if('IntersectionObserver' in window && !reduce){
    var io=new IntersectionObserver(function(es){
      es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); } });
    },{rootMargin:'0px 0px -10% 0px'});
    rv.forEach(function(el){ io.observe(el); });
  } else { rv.forEach(function(el){ el.classList.add('in'); }); }

  /* メインビジュアル：全画面スライド（2.5秒ずつ自動で切りかえ。見出しは固定） */
  var fv=d.querySelector('.fv');
  if(fv){
    var fi=fv.querySelectorAll('.fv__img'), fnum=fv.querySelector('.fv__num'), fbar=fv.querySelector('.fv__count b'),
        fn=fi.length, fc=0, DUR=2500, timer=null;
    var fset=function(i){
      fc=i;
      fi.forEach(function(el,k){ el.classList.toggle('on',k===i); });
      if(fnum) fnum.textContent='0'+(i+1);
      if(fbar){ fbar.classList.remove('run'); void fbar.offsetWidth; fbar.style.setProperty('--dur',DUR+'ms'); fbar.classList.add('run'); }
    };
    var start=function(){ if(timer||reduce) return; timer=setInterval(function(){ fset((fc+1)%fn); },DUR); };
    var stop=function(){ clearInterval(timer); timer=null; };
    fset(0);
    if(!reduce){
      start();
      d.addEventListener('visibilitychange', function(){ if(d.hidden) stop(); else { fset(fc); start(); } });
    }
  }

  /* サービス紹介：左の写真と、右のリストの現在地 */
  var svs=d.querySelectorAll('.sv');
  if(svs.length && 'IntersectionObserver' in window){
    var vimg=d.querySelectorAll('.sv7__img'), vidx=d.querySelectorAll('.sv7__idx a'), vnum=d.querySelector('.sv7__cnum');
    var vset=function(i){
      svs.forEach(function(el,k){ el.classList.toggle('is-cur',k===i); });
      vimg.forEach(function(el,k){ el.classList.toggle('on',k===i); });
      vimg.forEach(function(el,k){ var v=el.querySelector('video'); if(!v) return; if(k===i && !matchMedia('(prefers-reduced-motion: reduce)').matches){ try{v.currentTime=0; var p=v.play(); if(p&&p.catch)p.catch(function(){});}catch(e){} } else { v.pause(); } });
      vidx.forEach(function(el,k){ el.classList.toggle('cur',k===i); });
      if(vnum) vnum.textContent=(i<9?'0':'')+(i+1);
    };
    var io2=new IntersectionObserver(function(es){
      es.forEach(function(e){ if(e.isIntersecting) vset(+e.target.dataset.i); });
    },{rootMargin:'-70% 0px -29% 0px'});
    svs.forEach(function(s){ io2.observe(s); });
  }

  /* v31：スクロールに合わせた演出（3分野が重なる／3つの強み／無料相談／Aboutの写真） */
  var pins=[].slice.call(d.querySelectorAll('[data-pin]')), fr=d.querySelector('.fdr'), fl=d.querySelector('.fdl');
  var zs=[].slice.call(d.querySelectorAll('[data-zoom]')), zq=window.matchMedia('(min-width:961px) and (min-height:700px)');
  if(!reduce){
    root.classList.add('pin');
    var ctp=d.querySelector('.ctp'), idx=d.querySelectorAll('.sk__idx li'), tick=false;
    var c01=function(v){ return v<0?0:v>1?1:v; };
    var measure=function(){
      d.querySelectorAll('.skc').forEach(function(c){ c.style.setProperty('--top',Math.min(90,innerHeight-c.offsetHeight-16)+'px'); });
      if(!ctp) return;
      var W=ctp.clientWidth, card=ctp.querySelector('.ctp__card').offsetWidth, L=ctp.querySelector('.ctp__l'), R=ctp.querySelector('.ctp__r');
      var h=ctp.querySelector('.ctp__h'), x0=h.offsetLeft, side=(W-card)/2;
      ctp.style.setProperty('--lx',(side/2-(x0+L.offsetLeft+L.offsetWidth/2))+'px');
      ctp.style.setProperty('--rx',(W-side/2-(x0+R.offsetLeft+R.offsetWidth/2))+'px');
      ctp.style.setProperty('--sc',Math.min(.8,(side-56)/R.offsetWidth));
    };
    var draw=function(){
      tick=false; var vh=innerHeight, hide=false;
      pins.forEach(function(s){
        var r=s.getBoundingClientRect(); if(r.bottom<-vh||r.top>vh*2) return;
        var p=c01(-r.top/Math.max(1,r.height-vh)); s.style.setProperty('--p',p.toFixed(4));
        if(s.classList.contains('sk')) idx.forEach(function(li,i){ li.classList.toggle('cur',i===(p<.12?0:p<.44?1:2)); });
        if(r.top<vh*.5 && r.bottom>vh*.6) hide=true;
      });
      /* v66：写真が小さな窓から大きく広がる（パソコンは画面を止めて、スマホは流れの中で） */
      zs.forEach(function(s){
        var r=s.getBoundingClientRect(); if(r.bottom<-vh||r.top>vh*2) return;
        var ph=s.querySelector('.zm__ph'), t=zq.matches ? -r.top/(vh*.9) : (vh*.86-ph.getBoundingClientRect().top)/(vh*.66), q=1-c01(t);
        ph.style.setProperty('--z',(q*q).toFixed(4));
        if(zq.matches && r.top<vh*.5 && r.bottom>vh*.6) hide=true;
      });
      d.body.classList.toggle('is-cta',hide); /* 大きな演出の間は、右下のバナーを隠す */
      if(fr){ var a=c01((vh*.92-fr.parentNode.getBoundingClientRect().top)/(vh*.4)); fr.style.setProperty('--f',a.toFixed(3));
        if(fl){ var b=c01((vh*.86-fl.getBoundingClientRect().top)/(vh*.4)); fl.style.setProperty('--f',(innerWidth>960?Math.min(b,c01((a-.6)/.4)):b).toFixed(3)); } }
    };
    var req=function(){ if(!tick){ tick=true; requestAnimationFrame(draw); } };
    window.addEventListener('scroll',req,{passive:true});
    window.addEventListener('resize',function(){ measure(); req(); });
    window.addEventListener('load',function(){ measure(); req(); });
    if(d.fonts&&d.fonts.ready) d.fonts.ready.then(function(){ measure(); req(); });
    measure(); draw();
    /* キーボードで進んだとき、隠れているカードまで画面を送る */
    d.addEventListener('focusin',function(e){
      var c=e.target.closest&&e.target.closest('[data-at]'); if(!c||!e.target.matches(':focus-visible')||innerWidth<=1100&&!c.closest('.ctp')) return;
      var s=c.closest('[data-pin]'); window.scrollTo({top:s.getBoundingClientRect().top+scrollY+(s.offsetHeight-innerHeight)*(+c.dataset.at)});
    });
  }

  /* お知らせ：カテゴリで絞り込み */
  var fb=d.querySelectorAll('.filter button');
  fb.forEach(function(b){
    b.addEventListener('click', function(){
      var c=b.dataset.cat;
      fb.forEach(function(x){ x.setAttribute('aria-pressed', x===b?'true':'false'); });
      d.querySelectorAll('.ncard').forEach(function(n){ n.hidden = !(c==='all' || n.dataset.cat===c); });
    });
  });

  /* フォーム：入力 → 確認 → 完了（確認用。送信はしません） */
  d.querySelectorAll('form[data-flow]').forEach(function(f){
    var box=f.closest('.form'), steps=box.querySelectorAll('.steps span'),
        pIn=box.querySelector('[data-step="in"]'), pCf=box.querySelector('[data-step="cf"]'), pDn=box.querySelector('[data-step="dn"]');
    var show=function(k){
      [pIn,pCf,pDn].forEach(function(p,i){ p.hidden = i!==k; });
      steps.forEach(function(s,i){ s.classList.toggle('on', i===k); });
      box.scrollIntoView({behavior: reduce?'auto':'smooth', block:'start'});
    };
    f.addEventListener('submit', function(ev){
      ev.preventDefault();
      if(!f.reportValidity()) return;
      var dl=pCf.querySelector('.conf'); dl.innerHTML='';
      f.querySelectorAll('[data-label]').forEach(function(el){
        var v='';
        if(el.tagName==='FIELDSET'){
          v=[].map.call(el.querySelectorAll('input:checked'), function(i){ return i.value; }).join('、');
        } else { v=el.value; }
        var row=d.createElement('div'), dt=d.createElement('dt'), dd=d.createElement('dd');
        dt.textContent=el.dataset.label; dd.textContent=v||'（未入力）';
        row.appendChild(dt); row.appendChild(dd); dl.appendChild(row);
      });
      show(1);
    });
    pCf.querySelector('[data-back]').addEventListener('click', function(){ show(0); });
    pCf.querySelector('[data-send]').addEventListener('click', function(){ show(2); });
  });

  /* v41：代表について 本文を1行ずつ下から出す（行は画面幅に合わせて数える） */
  var bs=d.querySelector('[data-bs]');
  if(bs){
    var byLine=function(){ var n=-1, y=null; bs.querySelectorAll('.bs').forEach(function(w){ var t=w.offsetTop; if(y===null||Math.abs(t-y)>4){ n++; y=t; } w.firstChild.style.setProperty('--l',n); }); };
    if('IntersectionObserver' in window && !reduce){
      var ioBs=new IntersectionObserver(function(es){ es.forEach(function(e){ if(e.isIntersecting){ byLine(); bs.classList.add('is-go'); ioBs.disconnect(); } }); },{rootMargin:'0px 0px -7% 0px'});
      ioBs.observe(bs);
    } else { bs.classList.add('is-go'); }
  }

  /* v41：TOPの見出し（英語の小見出し＋日本語）を、下からふわっと出す */
  var tts=d.querySelectorAll('.tt');
  if('IntersectionObserver' in window && !reduce){
    var ioT=new IntersectionObserver(function(es){ es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add('is-on'); ioT.unobserve(e.target); } }); },{rootMargin:'0px 0px -14% 0px'});
    tts.forEach(function(t){ ioT.observe(t); });
  } else tts.forEach(function(t){ t.classList.add('is-on'); });

  /* v46：サービス「こんな方の、お力になれます」写真3枚の組を、スクロールで横へ送る */
  (function(){
    var wg=d.querySelector('.wg'); if(!wg||reduce) return;
    var pin=wg.querySelector('.wg__pin'), gs=[].slice.call(wg.querySelectorAll('.wg__g')), bs=[].slice.call(wg.querySelectorAll('[data-to]')), N=gs.length-1, A=.03, cur=-1, raf=0, last=0;
    var on=function(){ return getComputedStyle(pin).position==='sticky'; };
    /* それぞれの組が中央で少し止まるように、間だけを動かす */
    var want=function(){ var r=wg.getBoundingClientRect(), p=-r.top/Math.max(1,r.height-pin.offsetHeight), v=Math.max(0,Math.min(1,(p-A)/(1-2*A)))*N, i=Math.min(N-1,Math.floor(v)), f=Math.max(0,Math.min(1,(v-i-.14)/.72)); return i+f*f*(3-2*f); };
    var put=function(){ var fix=on(); gs.forEach(function(g,i){ var r=i-cur; g.style.setProperty('--r',r.toFixed(4)); g.style.visibility=fix&&Math.abs(r)>1.4?'hidden':''; }); wg.style.setProperty('--x',cur.toFixed(4));
      var n=Math.round(cur); bs.forEach(function(b,i){ if(i===n) b.setAttribute('aria-current','true'); else b.removeAttribute('aria-current'); }); };
    var run=function(t){ var to=want(), dt=Math.min(50,t-(last||t-16)); last=t; cur+=(to-cur)*(1-Math.exp(-dt/110)); if(Math.abs(to-cur)<.0006){ cur=to; raf=0; last=0; } else raf=requestAnimationFrame(run); put(); };
    var req=function(){ if(!raf) raf=requestAnimationFrame(run); };
    var go=function(i,now){ i=Math.max(0,Math.min(N,i)); var y=wg.getBoundingClientRect().top+scrollY+(wg.offsetHeight-pin.offsetHeight)*(A+(1-2*A)*i/N); window.scrollTo({top:y,behavior:now?'instant':'smooth'}); };
    cur=want(); put();
    window.addEventListener('scroll',req,{passive:true}); window.addEventListener('resize',req);
    bs.forEach(function(b){ b.addEventListener('click',function(){ go(+b.dataset.to); }); });
    /* キーボードで進んだとき（見えない組も、押せるように中央へ） */
    wg.addEventListener('keydown',function(e){ if(e.key!=='Tab'||!on()) return; gs.forEach(function(g){ g.style.visibility=''; }); });
    d.addEventListener('focusin',function(e){ var i=gs.indexOf(e.target); if(i>=0&&on()&&e.target.matches(':focus-visible')) go(i,true); });
    /* スマホ：横になぞっても送れる */
    var x0,y0; pin.addEventListener('touchstart',function(e){ x0=e.touches[0].clientX; y0=e.touches[0].clientY; },{passive:true});
    pin.addEventListener('touchend',function(e){ if(!on()) return; var x=e.changedTouches[0].clientX-x0, y=e.changedTouches[0].clientY-y0; if(Math.abs(x)>50&&Math.abs(x)>Math.abs(y)*1.6) go(Math.round(cur)+(x<0?1:-1)); });
  })();

  /* v70：6つのプラン（スマホ）。カーソルがないので、画面の真ん中に来たプランの色を変える */
  (function(){ var ls=d.querySelectorAll('.s6v>li'); if(!ls.length||!('IntersectionObserver' in window)||!window.matchMedia('(hover:none)').matches) return;
    var io=new IntersectionObserver(function(es){ es.forEach(function(e){ e.target.classList.toggle('is-mid',e.isIntersecting); }); },{rootMargin:'-49% 0px -49% 0px'}); ls.forEach(function(l){ io.observe(l); }); })();
  /* v69：安心して任せていただくために。1枚ずつ写真が開き、スマホでは真ん中に来たカードの写真が大きくなる */
  (function(){
    var g=d.querySelector('[data-cx]'); if(!g||reduce||!('IntersectionObserver' in window)) return;
    var cs=[].slice.call(g.children), last=0; g.classList.add('is-js');
    var io=new IntersectionObserver(function(es){ es.forEach(function(e){ if(!e.isIntersecting) return; var c=e.target, now=performance.now(), at=Math.max(now,last+260); last=at; io.unobserve(c);
      setTimeout(function(){ c.classList.add('is-on'); setTimeout(function(){ c.classList.add('is-done'); },1700); },at-now); }); },{rootMargin:'0px 0px -18% 0px'});
    cs.forEach(function(c){ io.observe(c); });
    if(window.matchMedia('(hover:none)').matches){ var mid=new IntersectionObserver(function(es){ es.forEach(function(e){ e.target.classList.toggle('is-hv',e.isIntersecting); }); },{rootMargin:'-45% 0px -45% 0px'}); cs.forEach(function(c){ mid.observe(c); }); }
  })();
  /* v45：7つのサービス（一覧から選んで開く） */
  (function(){
    var sx=d.querySelector('.sx'); if(!sx) return;
    var its=[].slice.call(sx.querySelectorAll('.sx__i')), vs=[].slice.call(sx.querySelectorAll('.sx__v')), msg=sx.querySelector('.sx__msg'), msgT=msg.querySelector('p'), open=null, shown=0, vis=false;
    var btnOf=function(it){ return it.querySelector('.sx__h button'); };
    var play=function(){ vs.forEach(function(v,i){ var m=v.querySelector('video'); if(i===shown&&vis&&!reduce&&innerWidth>960){ var q=m.play(); if(q&&q.catch) q.catch(function(){}); } else m.pause(); }); mv(); };
    /* スマホ：開いた項目の動画だけを、その時に読み込んで流す（最初は写真だけなので重くならない） */
    var mv=function(){ its.forEach(function(it){ var b=it.querySelector('.sx__mv'), v=b.querySelector('video'), on=it===open&&vis&&!reduce&&innerWidth<=960&&!(navigator.connection&&navigator.connection.saveData);
      if(on&&!v){ v=d.createElement('video'); v.muted=true; v.loop=true; v.playsInline=true; v.setAttribute('muted',''); v.setAttribute('playsinline',''); v.setAttribute('aria-hidden','true'); v.tabIndex=-1; v.addEventListener('playing',function(){ v.classList.add('is-on'); },{once:true}); v.src=b.dataset.mv; b.appendChild(v); }
      if(v){ if(on){ var q=v.play(); if(q&&q.catch) q.catch(function(){}); } else v.pause(); } }); };
    var show=function(i){ if(i===shown) return; shown=i; vs.forEach(function(v,k){ v.classList.toggle('on',k===i); }); play(); };
    var set=function(it,on){ it.classList.toggle('is-open',on); btnOf(it).setAttribute('aria-expanded',on); };
    its.forEach(function(it){ set(it,false); }); sx.classList.add('is-js');
    var toggle=function(it,force){ var on=force||!it.classList.contains('is-open'); its.forEach(function(x){ if(x!==it) set(x,false); }); set(it,on); open=on?it:null; if(on) show(+it.dataset.i); mv(); };
    var jump=function(y){ window.scrollTo({top:y,behavior:'instant'}); };
    its.forEach(function(it){ var b=btnOf(it);
      b.addEventListener('click',function(){ var y=b.getBoundingClientRect().top, t0=performance.now(), calm=0, stop=false, off=function(){ stop=true; }; ['wheel','touchmove','keydown'].forEach(function(n){ window.addEventListener(n,off,{once:true,passive:true}); }); toggle(it);
        /* 上の項目が閉じても、押した行の位置を動かさない */
        (function keep(){ if(stop||open!==(it.classList.contains('is-open')?it:null)) return; var dy=b.getBoundingClientRect().top-y; if(Math.abs(dy)>.5){ jump(scrollY+dy); calm=0; } else calm++; var t=performance.now()-t0; if(t<700||(calm<12&&t<2500)) requestAnimationFrame(keep); })(); });
      b.addEventListener('mouseenter',function(){ show(+it.dataset.i); });
      b.addEventListener('focus',function(){ if(b.matches(':focus-visible')) show(+it.dataset.i); }); });
    sx.querySelector('.sx__l').addEventListener('mouseleave',function(){ if(open) show(+open.dataset.i); });
    if('IntersectionObserver' in window) new IntersectionObserver(function(es){ vis=es[0].isIntersecting; play(); },{threshold:.05}).observe(sx);
    /* 一覧を見ている間は、右下のバナーを隠す（＋ボタンに重なるため） */
    if('IntersectionObserver' in window) new IntersectionObserver(function(es){ d.body.classList.toggle('is-sx',es[0].isIntersecting); },{rootMargin:'-45% 0px -45% 0px'}).observe(sx);
    var goTo=function(it,smooth,top){ sx.classList.add('is-now'); toggle(it,true); void sx.offsetHeight; var y=(top||it).getBoundingClientRect().top+scrollY-110; window.scrollTo({top:y,behavior:smooth&&!reduce?'smooth':'instant'}); requestAnimationFrame(function(){ sx.classList.remove('is-now'); }); };
    msg.querySelector('button').addEventListener('click',function(){ sx.classList.remove('has-rec'); its.forEach(function(x){ x.classList.remove('is-rec'); x.querySelector('.sx__rec').hidden=true; }); msg.hidden=true; if(open) btnOf(open).focus({preventScroll:true}); });
    var byHash=function(){ var it=location.hash&&d.getElementById(location.hash.slice(1)); return it&&it.classList.contains('sx__i')?it:null; };
    d.addEventListener('click',function(e){ if(e.defaultPrevented) return; var a=e.target.closest&&e.target.closest('a[href^="#"]'); if(!a) return; var it=d.getElementById(a.getAttribute('href').slice(1)); if(!it||!it.classList.contains('sx__i')) return;
      e.preventDefault(); history.pushState(null,'','#'+it.id);
      if(a.dataset.rec){ var r=a.dataset.rec.split(' '); its.forEach(function(x){ var y=r.indexOf(x.id)>=0; x.querySelector('.sx__rec').hidden=!y; x.classList.toggle('is-rec',y); }); sx.classList.add('has-rec'); msg.hidden=false; msgT.textContent='「'+a.dataset.who+'」に'; var sp=d.createElement('span'); sp.style.display='inline-block'; sp.textContent='おすすめの'+r.length+'つ'; msgT.appendChild(sp); }
      goTo(it,true,a.dataset.rec?msg:null); if(!e.detail) btnOf(it).focus({preventScroll:true}); });
    window.addEventListener('popstate',function(){ var it=byHash(); if(it) goTo(it); });
    if(byHash()){ goTo(byHash()); window.addEventListener('load',function(){ setTimeout(function(){ var it=byHash(); if(it) goTo(it); },60); }); }
  })();
  /* v49：比較表・流れを読んでいる間は、右下のバナーをしまう */
  if('IntersectionObserver' in window){ var nb=new Set(), io49=new IntersectionObserver(function(es){ es.forEach(function(e){ nb[e.isIntersecting?'add':'delete'](e.target); }); d.body.classList.toggle('is-nb',nb.size>0); },{rootMargin:'-35% 0px -20% 0px'}); d.querySelectorAll(innerWidth<=960?'.cp,.flow,.chat':'.cp,.flow').forEach(function(x){ io49.observe(x); }); }
  /* v54：よくあるご質問。画面の下から3割あたりの線を越えたものから、1つずつポンと出る（一度出たら出たまま） */
  (function(){
    var pops=[].slice.call(d.querySelectorAll('.pop')), cb=d.querySelector('.chat__body');
    if(!pops.length||!cb||reduce) return;
    d.documentElement.classList.add('has-pop');
    var at=[], next=0, wait=false, GAP=96;
    var measure=function(){ var last=-1e9; at=pops.map(function(x){ last=Math.max(x.offsetTop+Math.min(40,x.offsetHeight/2),last+GAP); return last; }); };
    var show=function(x,delay,still){ x.style.animationDelay=delay+'ms'; x.classList.add(still?'is-still':'is-on'); };
    var run=function(){ wait=false;
      var top=cb.getBoundingClientRect().top, line=innerHeight*.72-top, n=0;
      while(next<pops.length && at[next]<=line){ var x=pops[next++], gone=top+x.offsetTop+x.offsetHeight<0; show(x,gone?0:Math.min(n++,3)*170,gone); }
    };
    var req=function(){ if(!wait){ wait=true; requestAnimationFrame(run); } };
    var re=function(){ measure(); req(); };
    window.addEventListener('scroll',req,{passive:true}); window.addEventListener('resize',re); window.addEventListener('load',re);
    if(d.fonts&&d.fonts.ready) d.fonts.ready.then(re);
    cb.addEventListener('focusin',function(e){ var k=pops.indexOf(e.target.closest('.pop')); while(next<=k) show(pops[next++],0,true); });
    re();
  })();
  /* v54：比較表。1行ずつ「人を雇う場合」→「Plié」の順に出て、数字が数え上がる */
  (function(){
    var rows=[].slice.call(d.querySelectorAll('.cp tbody tr'));
    if(!rows.length||reduce||!('IntersectionObserver' in window)) return;
    d.documentElement.classList.add('has-cp');
    var count=function(b,w){ var to=parseInt(b.textContent,10); if(!to) return; var t0=null; b.style.display='inline-block'; b.style.minWidth=b.offsetWidth+'px'; b.style.textAlign='center';
      setTimeout(function(){ requestAnimationFrame(function f(t){ if(t0===null) t0=t; var k=Math.min(1,(t-t0)/800); b.textContent=Math.max(1,Math.round(to*(1-Math.pow(1-k,3)))); if(k<1) requestAnimationFrame(f); else b.textContent=to; }); },650+w); };
    var io=new IntersectionObserver(function(es){ var n=0; es.forEach(function(e){ if(!e.isIntersecting&&e.boundingClientRect.top>0) return; io.unobserve(e.target); var w=n++*220; e.target.style.setProperty('--w',w+'ms'); e.target.classList.add('is-on'); e.target.querySelectorAll('.cp__b b').forEach(function(b){ count(b,w); }); }); },{rootMargin:'0px 0px -24% 0px'});
    rows.forEach(function(r){ io.observe(r); });
  })();
  /* v56：「こんなこと、ありませんか」を1行ずつ出す */
  (function(){
    var ol=d.querySelector('[data-pain]'); if(!ol||reduce||!('IntersectionObserver' in window)) return;
    d.documentElement.classList.add('has-pain');
    var it=[].slice.call(ol.children), end=d.querySelector('.pain-end'); if(end) it.push(end);
    var free=0, io=new IntersectionObserver(function(es){ es.forEach(function(e){
      var past=e.boundingClientRect.bottom<0; if(!e.isIntersecting&&!past) return; io.unobserve(e.target); ol.classList.add('is-on');
      var now=performance.now(), t=past?now:Math.max(now+150,free); if(!past) free=t+600;
      setTimeout(function(){ e.target.classList.add('is-on'); },t-now);
    }); },{rootMargin:'0px 0px -7% 0px'});
    it.forEach(function(x){ io.observe(x); });
  })();
})();

/* v62：プランのアイコン。見えたら1つずつ描かれて、それぞれ小さく動く。列にのせると、その列が目立って、もう一度動く */
(function(){
  var d=document,ps=[].slice.call(d.querySelectorAll('.pic')); if(!ps.length) return;
  var still=matchMedia('(prefers-reduced-motion:reduce)').matches||!('IntersectionObserver' in window);
  if(!still){
    d.documentElement.classList.add('has-pic');
    var io=new IntersectionObserver(function(es){ var n=0; es.forEach(function(e){ if(!e.isIntersecting) return; io.unobserve(e.target); e.target.style.setProperty('--w',(n++*180)+'ms'); e.target.classList.add('is-on'); }); },{threshold:.6});
    ps.forEach(function(p){ io.observe(p); });
  }
  function again(p){ if(still||!p||!p.classList.contains('is-on')) return; p.classList.remove('is-re'); void p.offsetWidth; p.classList.add('is-re'); }
  d.querySelectorAll('.plan').forEach(function(c){ c.addEventListener('mouseenter',function(){ again(c.querySelector('.pic')); }); });
  var t=d.querySelector('.m6'); if(!t||!matchMedia('(hover:hover)').matches) return;
  var cur=-1;
  function col(i){ if(i===cur) return; cur=i;
    t.querySelectorAll('.is-hv').forEach(function(c){ c.classList.remove('is-hv'); });
    if(i<1) return;
    [].forEach.call(t.rows,function(r){ if(!r.classList.contains('m6__tag')) r.cells[i].classList.add('is-hv'); });
    again(t.rows[1].cells[i].querySelector('.pic')); }
  t.addEventListener('mouseover',function(e){ var c=e.target.closest('td,th'); col(c?c.cellIndex:-1); });
  t.addEventListener('mouseleave',function(){ col(-1); });
})();
/* v60：数字の数え上げ */
(function(){
  var ns=[].slice.call(document.querySelectorAll('#why [data-n]'));
  if(!ns.length||!('IntersectionObserver' in window)||matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  var io=new IntersectionObserver(function(es){ es.forEach(function(e){ if(!e.isIntersecting) return; io.unobserve(e.target);
    var el=e.target,to=+el.dataset.to,t0=performance.now(),T=1100;
    (function f(t){ var k=Math.min(1,Math.max(0,(t-t0)/T)); el.textContent=Math.round(to*(1-Math.pow(1-k,3))); if(k<1) requestAnimationFrame(f); })(t0);
  }); },{threshold:.6});
  ns.forEach(function(n){ n.dataset.to=n.textContent; io.observe(n); });
})();
