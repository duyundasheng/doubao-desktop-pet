/*
 * 豆包桌面宠物 —— 渲染层
 * 用 Canvas 绘制一只可爱的橘色卡通小猫，并实现动画状态机：
 *   idle  待机（呼吸 + 眨眼 + 摇尾巴）
 *   happy 开心（被点击后蹦跳 + 冒爱心）
 *   sleep 睡觉（闭眼 + 打呼 Zzz，长时间无操作会自动入睡）
 *   drag  拖拽（瞪大眼、紧张）
 */
(function () {
  'use strict';

  const canvas = document.getElementById('pet');
  const ctx = canvas.getContext('2d');
  const W = 260;
  const H = 220;
  const dpr = window.devicePixelRatio || 1;
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  ctx.scale(dpr, dpr);

  const C = {
    fur: '#F5A25D',
    furLight: '#FFC98A',
    belly: '#FFF3E0',
    innerEar: '#F8C4B4',
    outline: '#4A2F1E',
    eye: '#3A2A1C',
    pupil: '#1E1612',
    nose: '#E8887E',
    blush: 'rgba(248,150,140,0.6)',
    whisker: 'rgba(120,90,60,0.75)',
    z: '#7FA8D9',
    heart: '#FF7B9C'
  };

  // ---------- 状态 ----------
  let state = 'idle';        // idle | happy | sleep | drag
  let stateSince = 0;
  let prevState = 'idle';

  let nextBlinkAt = 2.5;
  let blinkStart = null;
  let blinkUntil = 0;
  let hearts = [];

  let pressing = false;
  let dragging = false;
  let downX = 0;
  let downY = 0;
  let pointerId = null;
  let tapTimer = null;

  function now() { return performance.now() / 1000; }

  function setState(s, t) {
    state = s;
    stateSince = t;
    if (s === 'happy') {
      hearts = [
        { delay: 0, x: 116, size: 9 },
        { delay: 0.4, x: 148, size: 12 }
      ];
    } else if (s === 'idle') {
      blinkStart = null;
      nextBlinkAt = t + 1 + Math.random() * 2;
    }
  }

  function toggleSleep(t) {
    setState(state === 'sleep' ? 'idle' : 'sleep', t);
  }

  function tap(t) { setState('happy', t); }

  // ---------- 交互 ----------
  canvas.addEventListener('pointerdown', function (e) {
    pressing = true;
    dragging = false;
    downX = e.screenX;
    downY = e.screenY;
    pointerId = e.pointerId;
    try { canvas.setPointerCapture(pointerId); } catch (err) { /* ignore */ }
  });

  canvas.addEventListener('pointermove', function (e) {
    if (!pressing) return;
    if (!dragging) {
      const dx = e.screenX - downX;
      const dy = e.screenY - downY;
      if (dx * dx + dy * dy > 36) { // 移动超过 6px 才判定为拖拽
        dragging = true;
        prevState = state;
        document.body.classList.add('dragging');
        setState('drag', now());
        if (window.petAPI) window.petAPI.dragStart(downX, downY);
      }
    }
    if (dragging && window.petAPI) {
      window.petAPI.dragMove(e.screenX, e.screenY);
    }
  });

  function finishPointer(t) {
    if (!pressing) return;
    pressing = false;
    if (dragging) {
      dragging = false;
      document.body.classList.remove('dragging');
      if (window.petAPI) window.petAPI.dragEnd();
      setState(prevState === 'happy' ? 'idle' : prevState, t);
    }
  }

  canvas.addEventListener('pointerup', function () {
    if (!pressing) return;
    const wasDragging = dragging;
    finishPointer(now());
    if (wasDragging) return;

    // 单击 vs 双击：250ms 内未再点击视为单击
    if (tapTimer) {
      clearTimeout(tapTimer);
      tapTimer = null;
      toggleSleep(now());   // 双击 = 睡觉 / 唤醒
      return;
    }
    tapTimer = setTimeout(function () {
      tapTimer = null;
      tap(now());           // 单击 = 逗它开心
    }, 250);
  });

  canvas.addEventListener('pointercancel', function () {
    finishPointer(now());
  });

  canvas.addEventListener('contextmenu', function (e) {
    e.preventDefault();
    if (window.petAPI) window.petAPI.showMenu();
  });

  if (window.petAPI && window.petAPI.onToggleSleep) {
    window.petAPI.onToggleSleep(function () { toggleSleep(now()); });
  }

  // ---------- 更新 ----------
  function update(t) {
    if (state === 'happy' && t - stateSince > 1.8) setState('idle', t);
    if (state === 'idle' && t - stateSince > 45) setState('sleep', t); // 太久没人理就睡觉

    if (state === 'idle') {
      if (t >= nextBlinkAt && blinkStart === null) {
        blinkStart = t;
        blinkUntil = t + 0.18;
      }
      if (blinkStart !== null && t >= blinkUntil) {
        blinkStart = null;
        nextBlinkAt = t + 3 + Math.random() * 3;
      }
    }
  }

  // ---------- 绘制 ----------
  function draw(t) {
    ctx.clearRect(0, 0, W, H);

    let breath = 0, jumpY = 0, tailSway = 0;
    let eye = 'open', mouth = 'normal', blushK = 1, squeeze = 1;

    if (state === 'idle') {
      breath = Math.sin(t * 2.1) * 2;
      tailSway = Math.sin(t * 1.6) * 8;
      eye = (blinkStart !== null && t < blinkUntil) ? 'closed' : 'open';
    } else if (state === 'sleep') {
      breath = Math.sin(t * 1.2) * 3;
      tailSway = Math.sin(t * 0.8) * 4;
      eye = 'closed';
      mouth = 'smile';
    } else if (state === 'happy') {
      const el = t - stateSince;
      jumpY = -Math.abs(Math.sin(el * 9)) * 16 * Math.max(0, 1 - el / 1.8);
      tailSway = Math.sin(t * 4) * 12;
      eye = 'happy';
      mouth = 'smile';
      blushK = 1.4;
    } else if (state === 'drag') {
      breath = Math.sin(t * 10) * 1;
      tailSway = 14;
      eye = 'wide';
      mouth = 'o';
      squeeze = 0.94;
    }

    ctx.save();
    ctx.translate(130, 120);           // 以猫身中心做缩放
    ctx.scale(squeeze, squeeze);
    ctx.translate(-130, -120);
    ctx.translate(0, breath + jumpY);

    drawTail(tailSway);
    drawBody();
    drawLegs();
    drawEars();
    drawHead();
    drawFace(eye, mouth, blushK);
    ctx.restore();

    if (state === 'sleep') drawSleepZ(t);
    for (const h of hearts) {
      const p = (t - stateSince - h.delay) / 1.1;
      if (p >= 0 && p < 1) drawHeart(h.x, 92 - p * 62, h.size, 1 - p);
    }
  }

  function drawTail(sway) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const p0 = { x: 168, y: 180 };
    const c1 = { x: 208, y: 180 + sway };
    const c2 = { x: 232, y: 150 + sway * 0.5 };
    const p1 = { x: 216 + sway, y: 116 };

    ctx.strokeStyle = C.outline;
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.bezierCurveTo(c1.x, c1.y, c2.x, c2.y, p1.x, p1.y);
    ctx.stroke();

    ctx.strokeStyle = C.fur;
    ctx.lineWidth = 15;
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.bezierCurveTo(c1.x, c1.y, c2.x, c2.y, p1.x, p1.y);
    ctx.stroke();

    // 白色尾尖
    ctx.fillStyle = C.belly;
    ctx.strokeStyle = C.outline;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(p1.x, p1.y, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawBody() {
    ctx.fillStyle = C.fur;
    ctx.strokeStyle = C.outline;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(130, 158, 42, 44, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 白色肚皮
    ctx.fillStyle = C.belly;
    ctx.beginPath();
    ctx.ellipse(130, 176, 24, 26, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawLegs() {
    ctx.strokeStyle = C.outline;
    ctx.lineWidth = 3;
    [106, 154].forEach(function (x) {
      ctx.fillStyle = C.fur;
      ctx.beginPath();
      ctx.ellipse(x, 190, 12, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // 白色脚掌
      ctx.fillStyle = C.belly;
      ctx.beginPath();
      ctx.ellipse(x, 198, 8, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  function drawEars() {
    ctx.strokeStyle = C.outline;
    ctx.lineWidth = 3;
    ctx.lineJoin = 'round';

    ctx.fillStyle = C.fur;
    fillTriangle(84, 30, 60, 82, 104, 70);
    ctx.stroke();
    ctx.fillStyle = C.innerEar;
    fillTriangle(86, 44, 70, 74, 98, 66);

    ctx.fillStyle = C.fur;
    fillTriangle(176, 30, 156, 70, 200, 82);
    ctx.stroke();
    ctx.fillStyle = C.innerEar;
    fillTriangle(174, 44, 162, 66, 190, 74);
  }

  function fillTriangle(x1, y1, x2, y2, x3, y3) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.lineTo(x3, y3);
    ctx.closePath();
    ctx.fill();
  }

  function drawHead() {
    ctx.fillStyle = C.fur;
    ctx.strokeStyle = C.outline;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(130, 96, 54, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 额头 M 花纹
    ctx.strokeStyle = C.furLight;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(118, 52); ctx.quadraticCurveTo(122, 46, 126, 52);
    ctx.moveTo(124, 50); ctx.quadraticCurveTo(130, 42, 136, 50);
    ctx.moveTo(134, 52); ctx.quadraticCurveTo(138, 46, 142, 52);
    ctx.stroke();
  }

  function drawFace(eye, mouth, blushK) {
    drawEyes(eye);

    // 鼻子
    ctx.fillStyle = C.nose;
    ctx.strokeStyle = C.outline;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(124, 106);
    ctx.lineTo(136, 106);
    ctx.lineTo(130, 112);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    drawMouth(mouth);

    // 腮红
    ctx.fillStyle = C.blush;
    ctx.globalAlpha = 0.55 * blushK;
    ctx.beginPath();
    ctx.ellipse(92, 112, 10, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(168, 112, 10, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    drawWhiskers();
  }

  function drawEyes(eye) {
    ctx.strokeStyle = C.eye;
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    const lx = 108, rx = 152, y = 96;

    if (eye === 'closed') {
      // 闭眼：∪（两端上翘、中间下垂）
      ctx.beginPath();
      ctx.arc(lx, y + 2, 9, Math.PI * 0.15, Math.PI * 0.85, false);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(rx, y + 2, 9, Math.PI * 0.15, Math.PI * 0.85, false);
      ctx.stroke();
    } else if (eye === 'happy') {
      // 开心：^^（两条向上弯的弧）
      ctx.beginPath();
      ctx.arc(lx, y + 4, 9, Math.PI * 1.1, Math.PI * 1.9, true);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(rx, y + 4, 9, Math.PI * 1.1, Math.PI * 1.9, true);
      ctx.stroke();
    } else {
      const r = eye === 'wide' ? 12 : 10;
      const pr = eye === 'wide' ? 6 : 7.5;
      [lx, rx].forEach(function (x) {
        ctx.fillStyle = C.eye;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = C.pupil;
        ctx.beginPath();
        ctx.arc(x, y + 1, pr, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(x - 3, y - 4, eye === 'wide' ? 4 : 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x + 3, y + 4, 1.6, 0, Math.PI * 2);
        ctx.fill();
      });
      if (eye === 'wide') {
        // 紧张的小眉毛
        ctx.strokeStyle = C.outline;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(lx - 7, y - 14); ctx.lineTo(lx + 2, y - 11);
        ctx.moveTo(rx + 7, y - 14); ctx.lineTo(rx - 2, y - 11);
        ctx.stroke();
      }
    }
  }

  function drawMouth(mouth) {
    ctx.strokeStyle = C.outline;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';

    if (mouth === 'smile') {
      // 张嘴笑 + 舌头
      ctx.beginPath();
      ctx.arc(130, 116, 8, 0, Math.PI, false);
      ctx.closePath();
      ctx.fillStyle = '#6B3A2A';
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#F79A9A';
      ctx.beginPath();
      ctx.ellipse(130, 121, 5, 3, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (mouth === 'o') {
      ctx.fillStyle = '#6B3A2A';
      ctx.beginPath();
      ctx.ellipse(130, 116, 3.5, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // w 形小猫嘴
      ctx.beginPath();
      ctx.moveTo(123, 116);
      ctx.quadraticCurveTo(126.5, 120, 130, 116);
      ctx.quadraticCurveTo(133.5, 120, 137, 116);
      ctx.stroke();
    }
  }

  function drawWhiskers() {
    ctx.strokeStyle = C.whisker;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(76, 100); ctx.lineTo(52, 96);
    ctx.moveTo(74, 108); ctx.lineTo(50, 108);
    ctx.moveTo(76, 116); ctx.lineTo(52, 120);
    ctx.moveTo(184, 100); ctx.lineTo(208, 96);
    ctx.moveTo(186, 108); ctx.lineTo(210, 108);
    ctx.moveTo(184, 116); ctx.lineTo(208, 120);
    ctx.stroke();
  }

  function drawSleepZ(t) {
    const cyc = 2.2;
    for (let i = 0; i < 2; i++) {
      const ph = (t / cyc + i * 0.5) % 1;
      const x = 178 + ph * 22;
      const y = 78 - ph * 40;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(0.6 + ph * 0.5, 0.6 + ph * 0.5);
      ctx.globalAlpha = Math.sin(ph * Math.PI);
      ctx.fillStyle = C.z;
      ctx.strokeStyle = C.z;
      ctx.lineWidth = 3;
      ctx.font = 'bold 24px "Segoe UI", "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Z', 0, 0);
      ctx.restore();
    }
  }

  function drawHeart(x, y, size, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = C.heart;
    ctx.beginPath();
    ctx.moveTo(x, y + size * 0.35);
    ctx.bezierCurveTo(x, y, x - size, y, x - size, y + size * 0.35);
    ctx.bezierCurveTo(x - size, y + size * 0.85, x - size * 0.55, y + size * 1.15, x, y + size * 1.35);
    ctx.bezierCurveTo(x + size * 0.55, y + size * 1.15, x + size, y + size * 0.85, x + size, y + size * 0.35);
    ctx.bezierCurveTo(x + size, y, x, y, x, y + size * 0.35);
    ctx.fill();
    ctx.restore();
  }

  function loop() {
    const t = now();
    update(t);
    draw(t);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
