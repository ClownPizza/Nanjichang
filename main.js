(function(){
  /* 重新整理後回到最上面 */
  if('scrollRestoration' in history) history.scrollRestoration = 'manual';
  if(location.hash) history.replaceState(null, '', location.pathname + location.search);
  window.scrollTo(0, 0);
  window.addEventListener('load', function(){ window.scrollTo(0, 0); });
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var body = document.body;
  var wantSound = true, wantMusic = true;
  try { wantSound = localStorage.getItem('njc-amb-v2') !== 'off'; wantMusic = localStorage.getItem('njc-music-v2') !== 'off'; } catch(e){}
  var ambGain = 0, ambGainT = 0, musGain = 0, musGainT = 0, duck = 1, duckT = 1, mduck = 1, mduckT = 1, ambLevel = .85, musLevel = 0;

  /* ---------- 老電影效果：開關（記在這台電腦上） ---------- */
  var toggle = document.getElementById('filmToggle');
  var filmOff = false;
  try { filmOff = localStorage.getItem('nanjichang-film') === 'off'; } catch(e){}
  function applyFilm(){
    body.classList.toggle('no-film', filmOff);
    toggle.setAttribute('data-tip', filmOff ? '老電影效果（已關）' : '老電影效果');
    toggle.setAttribute('aria-pressed', String(!filmOff));
  }
  toggle.addEventListener('click', function(){
    filmOff = !filmOff;
    try { localStorage.setItem('nanjichang-film', filmOff ? 'off' : 'on'); } catch(e){}
    applyFilm();
  });
  applyFilm();

  // 每個 .film 區塊加上暗角、閃爍、刮痕、灰塵
  document.querySelectorAll('.film').forEach(function(el){
    var fx = document.createElement('div');
    fx.className = 'fx'; fx.setAttribute('aria-hidden','true');
    fx.innerHTML = '<span class="flick"></span><span class="scr s1"></span><span class="scr s2"></span><span class="scr s3"></span><span class="dust"></span>';
    if(el.classList.contains('dimmer')) el.querySelector('.dimmer-stage').appendChild(fx);
    else if(el.classList.contains('lookup')) el.querySelector('.lookup-sticky').appendChild(fx);
    else el.appendChild(fx);
  });

  // 相片加上四個相角
  document.querySelectorAll('.print').forEach(function(p){
    ['tl','tr','br','bl'].forEach(function(c){ var i = document.createElement('i'); i.className = 'corner c-' + c; p.appendChild(i); });
  });

  /* ---------- 片頭倒數：像放映機剛開始轉的老片頭（canvas，18 格／秒） ---------- */
  var leader = document.getElementById('leader');
  var leaderEnded = false;
  function endLeader(){ if(leaderEnded) return; leaderEnded = true; leader.classList.add('done'); setTimeout(function(){ leader.style.display = 'none'; }, 1500); }
  var runLeader = function(){};
  if(reduce || filmOff){ leader.style.display = 'none'; leaderEnded = true; }
  else { runLeader = function(){
    var T_WARM = 500, PER = 1000, T_BURN = 700, TOTAL = T_WARM + 3 * PER + T_BURN;
    setTimeout(endLeader, TOTAL);
    setTimeout(endLeader, 5000);   // 保險：最多 5 秒
    leader.addEventListener('click', function(){ startSound(); endLeader(); });
    document.getElementById('leaderSkip').addEventListener('click', function(ev){ ev.stopPropagation(); startSound(); endLeader(); });
    try {
      var cvs = document.getElementById('leaderCanvas'), ctx = cvs.getContext('2d');
      var W, H;
      function fit(){ W = cvs.width = Math.round(innerWidth * .6); H = cvs.height = Math.round(innerHeight * .6); }
      fit(); window.addEventListener('resize', fit);
      var rnd = Math.random, start = Date.now(), scrX = .62, hair = null;
      var frame = function(){
        if(leaderEnded) return;
        var e = Date.now() - start;
        // 燈泡剛亮：亮度慢慢上來；最後一格：過曝的暖光
        var warm = Math.min(1, e / T_WARM), t = e - T_WARM;
        var k = Math.max(0, Math.min(2, Math.floor(t / PER))), f = t < 0 ? 0 : Math.min(1, (t - k * PER) / PER), n = 3 - k;
        var burn = Math.max(0, (e - T_WARM - 3 * PER) / T_BURN);
        var flick = (.9 + rnd() * .12) * (warm < 1 ? (.3 + .7 * warm) * (.7 + rnd() * .3) : 1);
        ctx.setTransform(1,0,0,1,0,0); ctx.filter = 'none';
        ctx.fillStyle = '#0c0906'; ctx.fillRect(0,0,W,H);
        // 畫面輕輕上下跳（片子在片門裡晃）
        var jx = (rnd() - .5) * W * .004, jy = (rnd() - .5) * H * .012 + (rnd() < .04 ? H * .03 : 0);
        var fw = Math.min(W * .86, H * 1.2), fh = fw * .75; if(fh > H * .86){ fh = H * .86; fw = fh / .75; }
        var x0 = (W - fw) / 2 + jx, y0 = (H - fh) / 2 + jy, cx = x0 + fw / 2, cy = y0 + fh / 2, R = fh * .4;
        ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, fw, fh); ctx.clip();
        var L = Math.round(200 * flick), bg = ctx.createRadialGradient(cx, cy, R * .1, cx, cy, fw * .62);
        bg.addColorStop(0, 'rgb(' + Math.min(255, L + 38) + ',' + Math.round(L * .86) + ',' + Math.round(L * .62) + ')');
        bg.addColorStop(1, 'rgb(' + Math.round(L * .55) + ',' + Math.round(L * .42) + ',' + Math.round(L * .28) + ')');
        ctx.fillStyle = bg; ctx.fillRect(x0, y0, fw, fh);
        ctx.filter = 'blur(' + (W / 900).toFixed(2) + 'px)';
        if(t >= 0 && burn === 0){
          // 一秒轉一圈的扇形
          ctx.fillStyle = 'rgba(60,38,18,.16)';
          ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, fw, -Math.PI / 2, -Math.PI / 2 + f * Math.PI * 2); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = 'rgba(55,35,16,.42)'; ctx.lineWidth = fw * .004;
          ctx.beginPath(); ctx.moveTo(cx, y0); ctx.lineTo(cx, y0 + fh); ctx.moveTo(x0, cy); ctx.lineTo(x0 + fw, cy); ctx.stroke();
          ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
          ctx.beginPath(); ctx.arc(cx, cy, R * .82, 0, Math.PI * 2); ctx.stroke();
          ctx.fillStyle = 'rgba(48,30,14,.82)';
          ctx.font = '700 ' + Math.round(R * 1.1) + 'px Georgia, "Noto Serif TC", serif';
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(String(n), cx, cy + R * .05);
        }
        ctx.filter = 'none';
        // 刮痕、灰塵、毛髮
        if(rnd() < .9){ scrX += (rnd() - .5) * .01; ctx.fillStyle = 'rgba(255,240,210,.22)'; ctx.fillRect(x0 + fw * scrX, y0, Math.max(1, W / 700), fh); }
        for(var d = 0, nd = Math.floor(rnd() * 4); d < nd; d++){ ctx.fillStyle = rnd() < .5 ? 'rgba(20,12,6,.55)' : 'rgba(255,245,220,.5)'; ctx.beginPath(); ctx.arc(x0 + rnd() * fw, y0 + rnd() * fh, rnd() * W / 380 + .5, 0, Math.PI * 2); ctx.fill(); }
        if(!hair && rnd() < .05) hair = { x: x0 + rnd() * fw, y: y0 + rnd() * fh, life: 4 + Math.floor(rnd() * 5) };
        if(hair){ ctx.strokeStyle = 'rgba(25,15,8,.5)'; ctx.lineWidth = Math.max(1, W / 900); ctx.beginPath(); ctx.moveTo(hair.x, hair.y); ctx.bezierCurveTo(hair.x + fw * .03, hair.y - fh * .05, hair.x + fw * .05, hair.y + fh * .04, hair.x + fw * .08, hair.y + fh * .01); ctx.stroke(); if(--hair.life <= 0) hair = null; }
        // 片尾那一下：暖色漏光從右邊漫過來，整格過曝
        if(burn > 0){
          var lk = ctx.createLinearGradient(x0 + fw, cy, x0 + fw * (1 - burn * 1.6), cy);
          lk.addColorStop(0, 'rgba(255,214,150,' + Math.min(1, burn * 1.4) + ')'); lk.addColorStop(1, 'rgba(255,190,120,0)');
          ctx.fillStyle = lk; ctx.fillRect(x0, y0, fw, fh);
          ctx.fillStyle = 'rgba(255,236,200,' + (burn * .85).toFixed(3) + ')'; ctx.fillRect(x0, y0, fw, fh);
        }
        // 暗角
        var vg = ctx.createRadialGradient(cx, cy, fh * .3, cx, cy, fw * .7); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(20,10,0,' + (.55 * (1 - burn)).toFixed(3) + ')');
        ctx.fillStyle = vg; ctx.fillRect(x0, y0, fw, fh);
        ctx.restore();
        // 投影光溢到畫框外一點點
        ctx.fillStyle = 'rgba(255,220,170,' + (.035 * flick).toFixed(3) + ')'; ctx.fillRect(x0 - fw * .02, y0 - fh * .02, fw * 1.04, fh * 1.04);
      };
      frame();
      var tick = setInterval(function(){ if(leaderEnded){ clearInterval(tick); return; } frame(); }, 1000 / 18);
    } catch(err){ endLeader(); }
  }; }

  /* ---------- 開始放映：一定要點一下才進來，這一下同時打開聲音、開始倒數 ---------- */
  var gate = document.getElementById('gate');
  document.documentElement.classList.add('gated');
  document.getElementById('gateBtn').addEventListener('click', function(){
    startSound();
    gate.classList.add('open');
    document.documentElement.classList.remove('gated');
    window.scrollTo(0, 0);
    runLeader();
    setTimeout(function(){ gate.style.display = 'none'; }, 1200);
  });

  /* ---------- 捲動：進度條、視差、燈暗 ---------- */
  var bar = document.getElementById('progress');
  var px = Array.prototype.slice.call(document.querySelectorAll('.parallax'));
  var dimP = 0, amb = document.getElementById('ambience');
  var dimSec = document.getElementById('s12'), dimImg = document.getElementById('dimImg');
  function onScroll(){
    var h = document.documentElement, vh = window.innerHeight;
    bar.style.width = (h.scrollTop / (h.scrollHeight - h.clientHeight) * 100) + '%';
    if(!reduce){
      px.forEach(function(el){
        var r = el.getBoundingClientRect();
        if(r.bottom < 0 || r.top > vh) return;
        var t = (r.top + r.height/2 - vh/2) / vh;
        var target = el.classList.contains('cover-media') ? el : el.querySelector('img');
        target.style.transform = 'translate3d(0,' + (t * -40).toFixed(1) + 'px,0)';
      });
    }
    var r = dimSec.getBoundingClientRect();
    var p = Math.min(1, Math.max(0, -r.top / (r.height - vh)));
    dimP = p;
    dimImg.style.filter = 'brightness(' + (1 - p * 0.88).toFixed(3) + ') saturate(' + (1 - p * 0.6).toFixed(3) + ') sepia(' + (0.2 + p * 0.5).toFixed(3) + ')';
  }
  var ticking = false;
  window.addEventListener('scroll', function(){
    if(!ticking){ requestAnimationFrame(function(){ onScroll(); ticking = false; }); ticking = true; }
  }, {passive:true});
  onScroll();

  /* ---------- 進場：段落淡入、照片落進相簿、顯影 ---------- */
  var io = new IntersectionObserver(function(es){
    es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add('is-in'); io.unobserve(e.target); } });
  },{threshold:.18});
  document.querySelectorAll('.reveal, .drop, .develop, .roll-block').forEach(function(el){ io.observe(el); });

  /* ---------- 開場：一句話 → 照片浮現 → 背景淡入 ---------- */
  var stage = document.getElementById('openerStage');
  var opBgs = stage.querySelectorAll('.op-bg img'), opPrints = stage.querySelectorAll('.op-print'), opTexts = stage.querySelectorAll('.op-t');
  function setOpener(n){
    stage.setAttribute('data-step', n);
    var bgk = Math.min(n, 3);
    opBgs.forEach(function(i){ i.classList.toggle('on', +i.dataset.s === bgk); });
    opTexts.forEach(function(t){ t.classList.toggle('on', +t.dataset.t === n); });
    // 這一段的照片大張停在上方；下一段開始，才縮小疊到旁邊
    opPrints.forEach(function(p){
      var s = +p.dataset.s;
      p.classList.toggle('in', s <= n);
      p.classList.toggle('piled', s < n);
    });
  }
  setOpener(0);
  var opIO = new IntersectionObserver(function(es){
    es.forEach(function(e){ if(e.isIntersecting) setOpener(+e.target.dataset.step); });
  },{rootMargin:'-48% 0px -48% 0px'});
  document.querySelectorAll('.op-step').forEach(function(s){ opIO.observe(s); });
  // 第 3→4 屏跟著捲動慢慢變：捲多少、暗多少；文字框淡出、「樓下做生意」淡入，中間有一段交疊
  var step4 = document.querySelector('.op-step[data-step="4"]'), opSt = document.getElementById('openerStage');
  function opBlend(){
    var vh = window.innerHeight, t = step4.getBoundingClientRect().top;
    var p = Math.max(0, Math.min(1, (vh * 1.05 - t) / (vh * .9)));
    var e = p * p * (3 - 2 * p);
    stage.style.setProperty('--p4', e.toFixed(3));
    stage.style.setProperty('--a3', Math.max(0, 1 - e * 1.8).toFixed(3));
    stage.style.setProperty('--a4', Math.max(0, Math.min(1, (e - .35) / .55)).toFixed(3));
  }
  window.addEventListener('scroll', opBlend, {passive:true}); window.addEventListener('resize', opBlend); opBlend();

  /* ---------- 封面影片：有 media/opening.mp4 才淡入 ---------- */
  var cv = document.getElementById('coverVideo');
  cv.addEventListener('loadeddata', function(){ cv.classList.add('ready'); cv.play(); });

  /* ---------- 航照：哪段文字在畫面中央，就顯影哪一張 ---------- */
  var scImgs = document.querySelectorAll('.sc-img'), scSteps = document.querySelectorAll('.sc-step');
  var scYear = document.getElementById('scYear'), scWin = document.querySelector('.sc-window'), scLabel = document.getElementById('scLabel');
  function setAerial(k){
    scSteps.forEach(function(s){ s.classList.toggle('is-on', s.dataset.k === k); });
    scImgs.forEach(function(i){ i.classList.toggle('is-on', i.dataset.k === k); });
    scYear.textContent = k === 'map' ? '1968 街圖' : k;
    scLabel.textContent = k === 'map' ? '國民住宅（今天的南機場整宅）' : '今天的南機場整宅（約略位置）';
    scWin.setAttribute('data-k', k);
  }
  var scIO = new IntersectionObserver(function(es){
    es.forEach(function(e){ if(e.isIntersecting) setAerial(e.target.dataset.k); });
  },{rootMargin:'-45% 0px -45% 0px'});
  scSteps.forEach(function(s){ scIO.observe(s); });

  /* ---------- 抬頭看：店面 → 樓上 ---------- */
  var ann = document.getElementById('annotate');
  var lkIO = new IntersectionObserver(function(es){
    es.forEach(function(e){ if(e.isIntersecting) ann.className = 'annotate show-' + e.target.dataset.hl; });
  },{rootMargin:'-45% 0px -45% 0px'});
  document.querySelectorAll('.lk-step').forEach(function(s){ lkIO.observe(s); });

  /* ---------- 膠捲：往下捲時底片橫向前進 ---------- */
  var hs = document.getElementById('hscroll'), reel = document.getElementById('reel');
  function sizeH(){ var extra = reel.scrollWidth - window.innerWidth; hs.style.height = (window.innerHeight + Math.max(0, extra)) + 'px'; }
  function moveH(){
    var r = hs.getBoundingClientRect(), extra = reel.scrollWidth - window.innerWidth;
    var p = Math.min(1, Math.max(0, -r.top / (r.height - window.innerHeight || 1)));
    reel.style.transform = 'translate3d(' + (-p * Math.max(0, extra)).toFixed(1) + 'px,0,0)';
  }
  sizeH(); window.addEventListener('resize', function(){ sizeH(); moveH(); });
  window.addEventListener('load', function(){ sizeH(); moveH(); });
  window.addEventListener('scroll', function(){ requestAnimationFrame(moveH); }, {passive:true});

  /* ---------- 數字：捲到時從 0 數上去 ---------- */
  var nIO = new IntersectionObserver(function(es){
    es.forEach(function(e){
      if(!e.isIntersecting) return;
      nIO.unobserve(e.target);
      var el = e.target, to = +el.dataset.to, t0 = null;
      if(reduce){ el.textContent = to; return; }
      function tick(t){ if(!t0) t0 = t; var k = Math.min(1, (t - t0) / 2400); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))); if(k < 1) requestAnimationFrame(tick); }
      el.classList.add('counting');
      setTimeout(function(){ requestAnimationFrame(tick); }, 500);
    });
  },{threshold:.6});
  document.querySelectorAll('.num').forEach(function(n){ nIO.observe(n); });


  /* ---------- 聲音：夜市環境音＋音樂，各自一個開關 ----------
     封面：只有環境音，大聲一點。往下捲離開封面：音樂淡入、環境音淡小但一直都在。
     影片牆出聲時，兩個都讓位。瀏覽器要使用者先點一下才准出聲，所以第一次點擊或按鍵時開始。 */
  var sb = document.getElementById('soundToggle'), mb = document.getElementById('musicToggle'), mus = document.getElementById('music');
  var coverEl = document.getElementById('s1');
  function setBtns(){
    sb.setAttribute('aria-pressed', String(wantSound)); sb.setAttribute('data-tip', wantSound ? '關掉夜市環境音' : '打開夜市環境音');
    mb.setAttribute('aria-pressed', String(wantMusic)); mb.setAttribute('data-tip', wantMusic ? '關掉音樂' : '打開音樂');
  }
  function play(el){ var pr = el.play(); if(pr && pr.catch) pr.catch(function(){}); }
  // 音樂：點擊時只「解鎖」（播一下就停、回到 0 秒），第一次捲過封面才從頭播
  var musStarted = false, musUnlocked = false;
  function startMusic(){
    musGainT = 1;
    if(musStarted){ play(mus); return; }
    if(musUnlocked) return;
    musUnlocked = true;
    var pr = mus.play();
    if(pr && pr.then) pr.then(function(){ if(!musStarted){ mus.pause(); mus.currentTime = 0; } }).catch(function(){ musUnlocked = false; });
    else if(!musStarted){ mus.pause(); mus.currentTime = 0; }
  }
  function startSound(){
    if(wantSound){ play(amb); ambGainT = 1; }
    if(wantMusic) startMusic();
  }
  setInterval(function soundLoop(){
    var onCover = coverEl.getBoundingClientRect().bottom > window.innerHeight * .55;
    ambLevel += ((onCover ? .85 : .3) - ambLevel) * .03;
    if(!onCover && wantMusic && musUnlocked && !musStarted){ musStarted = true; musLevel = 0; mus.currentTime = 0; play(mus); }
    musLevel += ((onCover ? 0 : .45) - musLevel) * .02;
    ambGain += (ambGainT - ambGain) * .05;
    musGain += (musGainT - musGain) * .05;
    duck += (duckT - duck) * .07;
    mduck += (mduckT - mduck) * .07;
    amb.volume = Math.max(0, Math.min(1, ambLevel * (1 - dimP) * ambGain * duck));
    mus.volume = Math.max(0, Math.min(1, musLevel * (1 - dimP * .4) * musGain * mduck));
    if(ambGainT === 0 && ambGain < .01 && !amb.paused) amb.pause();
    if(musGainT === 0 && musGain < .01 && !mus.paused) mus.pause();
  }, 40);
  setBtns();
  sb.addEventListener('click', function(){
    if(wantSound && amb.paused){ startSound(); return; }   // 還沒開始過：這一下就是打開
    wantSound = !wantSound;
    try { localStorage.setItem('njc-amb-v2', wantSound ? 'on' : 'off'); } catch(e){}
    setBtns();
    if(wantSound){ play(amb); ambGainT = 1; } else ambGainT = 0;
  });
  mb.addEventListener('click', function(){
    if(wantMusic && !musUnlocked){ startSound(); return; }
    wantMusic = !wantMusic;
    try { localStorage.setItem('njc-music-v2', wantMusic ? 'on' : 'off'); } catch(e){}
    setBtns();
    if(wantMusic) startMusic(); else musGainT = 0;
  });
  var GEST = ['pointerdown','pointerup','touchend','click','keydown'];
  function firstGesture(ev){
    if(ev && ev.target && ev.target.closest && ev.target.closest('#soundToggle, #musicToggle')) return;
    startSound();
    setTimeout(function(){
      if((!wantSound || !amb.paused) && (!wantMusic || musUnlocked)) GEST.forEach(function(t){ document.removeEventListener(t, firstGesture, true); });
    }, 300);
  }
  GEST.forEach(function(t){ document.addEventListener(t, firstGesture, true); });

  /* ---------- 短片：捲到附近才載入，看得到才播放 ---------- */
  var clipIO = new IntersectionObserver(function(es){
    es.forEach(function(e){
      var v = e.target;
      if(e.isIntersecting){
        if(!v.src && v.dataset.src){ v.src = v.dataset.src; v.load(); }
        var pr = v.play(); if(pr && pr.catch) pr.catch(function(){});
      } else {
        var fg = v.closest('.wall figure'); if(fg && fg.classList.contains('playing')) wallSound(fg, false);
        if(!v.paused) v.pause();
      }
    });
  },{rootMargin:'200px 0px',threshold:.15});
  document.querySelectorAll('video.loop-clip').forEach(function(v){
    v.classList.add('film-video');
    if(reduce) v.removeAttribute('loop');
    clipIO.observe(v);
  });

  /* ---------- 註解：滑過（手機點一下）浮出小視窗，不跳到頁尾 ---------- */
  var tip = document.getElementById('tip'), tipFor = null, hideT = null;
  function showTip(a){
    clearTimeout(hideT);
    var id = (a.getAttribute('href') || '').slice(1), li = document.getElementById(id);
    if(!li) return;
    var html = '<span class="tip-no">資料來源 ' + a.textContent.trim() + '</span>' + li.innerHTML;
    if(a.dataset.note) html += '<span class="tip-note">' + a.dataset.note + '</span>';
    tip.innerHTML = html; tip.hidden = false; tipFor = a;
    var r = a.getBoundingClientRect(), tw = tip.offsetWidth, th = tip.offsetHeight;
    var x = Math.min(Math.max(10, r.left + r.width/2 - tw/2), document.documentElement.clientWidth - tw - 10);
    var y = r.top - th - 10; if(y < 10) y = r.bottom + 10;
    tip.style.left = (x + window.scrollX) + 'px'; tip.style.top = (y + window.scrollY) + 'px';
  }
  function hideTip(){ hideT = setTimeout(function(){ tip.hidden = true; tipFor = null; }, 200); }
  document.querySelectorAll('a.cite').forEach(function(a){
    a.setAttribute('aria-describedby','tip');
    a.addEventListener('mouseenter', function(){ showTip(a); });
    a.addEventListener('mouseleave', hideTip);
    a.addEventListener('focus', function(){ showTip(a); });
    a.addEventListener('blur', hideTip);
    a.addEventListener('click', function(ev){ ev.preventDefault(); if(tipFor === a && !tip.hidden){ tip.hidden = true; tipFor = null; } else showTip(a); });
  });
  tip.addEventListener('mouseenter', function(){ clearTimeout(hideT); });
  tip.addEventListener('mouseleave', hideTip);
  document.addEventListener('click', function(ev){ if(!tip.hidden && !tip.contains(ev.target) && !ev.target.classList.contains('cite')){ tip.hidden = true; tipFor = null; } });
  window.addEventListener('scroll', function(){ if(!tip.hidden && tipFor && !tip.matches(':hover')){ tip.hidden = true; tipFor = null; } }, {passive:true});

  /* ---------- 影片牆：平常褪色；滑上去（手機點一下）變彩色、淡入那一攤的聲音，背景音同時讓位 ---------- */
  var wallFigs = document.querySelectorAll('.wall figure');
  function fadeVol(v, to, ms, done){
    clearInterval(v._fade); var from = v.volume, t0 = Date.now();
    v._fade = setInterval(function(){ var k = Math.min(1, (Date.now() - t0) / ms); v.volume = Math.max(0, Math.min(1, from + (to - from) * k)); if(k >= 1){ clearInterval(v._fade); if(done) done(); } }, 30);
  }
  function canSound(){ return !navigator.userActivation || navigator.userActivation.hasBeenActive; }
  function wallSound(fig, on){
    var v = fig.querySelector('video'); if(!v) return;
    if(on){
      wallFigs.forEach(function(f){ if(f !== fig && f.classList.contains('playing')) wallSound(f, false); });
      fig.classList.add('playing');
      if(v.paused){ var p0 = v.play(); if(p0 && p0.catch) p0.catch(function(){}); }
      if(canSound()){ v.volume = 0; v.muted = false; fadeVol(v, .85, 700); duckT = .1; mduckT = .3; }
    } else {
      fig.classList.remove('playing');
      fadeVol(v, 0, 600, function(){ if(!fig.classList.contains('playing')) v.muted = true; });
      if(!document.querySelector('.wall figure.playing')){ duckT = 1; mduckT = 1; }
    }
  }
  wallFigs.forEach(function(fig){
    fig.addEventListener('pointerenter', function(e){ if(e.pointerType === 'mouse') wallSound(fig, true); });
    fig.addEventListener('pointerleave', function(e){ if(e.pointerType === 'mouse') wallSound(fig, false); });
    fig.addEventListener('click', function(){ wallSound(fig, !fig.classList.contains('playing') || fig.querySelector('video').muted); });
  });

  /* ---------- 把一段字拆成一個一個字（保留 <br> 和註解） ---------- */
  function splitChars(el){
    var out = [];
    (function walk(node){
      Array.prototype.slice.call(node.childNodes).forEach(function(n){
        if(n.nodeType === 3){
          var frag = document.createDocumentFragment();
          Array.from(n.nodeValue).forEach(function(c){
            if(!c.trim()){ frag.appendChild(document.createTextNode(c)); return; }
            var s = document.createElement('span'); s.className = 'ch'; s.textContent = c; frag.appendChild(s); out.push(s);
          });
          n.parentNode.replaceChild(frag, n);
        } else if(n.nodeType === 1 && n.tagName !== 'BR' && !n.classList.contains('cite')) walk(n);
      });
    })(el);
    return out;
  }
  function playChars(chars, ms){
    if(reduce){ chars.forEach(function(c){ c.classList.add('on'); }); return; }
    chars.forEach(function(c, i){ setTimeout(function(){ c.classList.add('on'); }, i * ms); });
  }

  /* ---------- 章節頁：底圖亮起、片名浮出；第一章前的轉場句一個字一個字出現 ---------- */
  var chapters = Array.prototype.slice.call(document.querySelectorAll('.chapter'));
  chapters.forEach(function(ch){
    var t = ch.querySelector('.typeit');
    if(t){ ch._chars = splitChars(t); ch._typed = false; }
  });
  function onChapters(){
    var vh = window.innerHeight;
    chapters.forEach(function(ch){
      var r = ch.getBoundingClientRect();
      if(r.bottom < -vh || r.top > vh * 2) return;
      var p = Math.min(1, Math.max(0, -r.top / (r.height - vh)));
      if(ch.id === 'ch1'){
        // 字跟著捲動一個一個浮現：從區塊進到畫面 70% 開始，到釘住後捲 35% 時全部出現
        var span = vh * .7 + (r.height - vh) * .35;
        var q = Math.min(1, Math.max(0, (vh * .7 - r.top) / span));
        var nOn = Math.round(q * ch._chars.length);
        ch._chars.forEach(function(c, i){ c.classList.toggle('on', i < nOn); });
        var bg = ch.querySelector('.ch-bg');
        bg.style.opacity = (.12 + .88 * Math.min(1, Math.max(0, (p - .3) / .35))).toFixed(3);
        bg.style.transform = 'scale(' + (1.1 - .1 * p).toFixed(3) + ')';
        ch.classList.toggle('titled', p > .62);
      } else {
        ch.classList.toggle('lit', r.top < vh * .6);
        ch.classList.toggle('titled', p > .15);
      }
    });
  }
  window.addEventListener('scroll', function(){ requestAnimationFrame(onChapters); }, {passive:true});
  window.addEventListener('resize', onChapters);
  onChapters();

  /* ---------- 手寫段：捲到時一個字一個字寫出來 ---------- */
  document.querySelectorAll('.writeit').forEach(function(el){
    var chars = splitChars(el);
    var wIO = new IntersectionObserver(function(es){
      if(es[0].isIntersecting){ wIO.disconnect(); playChars(chars, 55); }
    },{threshold:.35});
    wIO.observe(el);
  });

  /* ---------- 更新單元地圖：哪段文字在中間，就亮哪一塊 ---------- */
  var rmUnits = document.querySelectorAll('.rm-svg .u'), rmLabels = document.querySelectorAll('.rm-labels text[data-u]');
  function setUnits(k){
    var on = k === 'all' ? null : k.split('');
    rmUnits.forEach(function(u){ var hit = on && on.indexOf(u.dataset.u) > -1; u.classList.toggle('on', !!hit); u.classList.toggle('dim', !!on && !hit); });
    rmLabels.forEach(function(t){ t.classList.toggle('on', !!on && on.indexOf(t.dataset.u) > -1); });
  }
  var rmIO = new IntersectionObserver(function(es){
    es.forEach(function(e){ if(e.isIntersecting) setUnits(e.target.dataset.u); });
  },{rootMargin:'-45% 0px -45% 0px'});
  document.querySelectorAll('.rm-step').forEach(function(s){ rmIO.observe(s); });

  /* ---------- 斷行：段落最後幾個字綁在一起，不讓一個字單獨一行 ---------- */
  document.querySelectorAll('main p, main figcaption, main h2, main li p, .cover-text p').forEach(function(el){
    if(el.querySelector('.ch')) return;
    var disp = getComputedStyle(el).display; if(disp.indexOf('flex') > -1 || disp.indexOf('grid') > -1) return;
    var w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null), last = null, n;
    while((n = w.nextNode())){ if(n.nodeValue.trim() && !n.parentNode.closest('.cite, .stamp-inline, .nw')) last = n; }
    if(!last) return;
    var s = last.nodeValue.replace(/\s+$/,''), cut = 3;
    if(s.length <= cut + 1) return;
    var span = document.createElement('span'); span.className = 'nw'; span.textContent = s.slice(-cut);
    last.nodeValue = s.slice(0, -cut);
    last.parentNode.insertBefore(span, last.nextSibling);
  });
})();
