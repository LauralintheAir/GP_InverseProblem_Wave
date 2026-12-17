(() => {
  const wave = document.querySelector('#wave');
  const canvas = wave.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const play = document.querySelector('#play');
  const slider = document.querySelector('#time');
  const clock = document.querySelector('#clock');
  const fullscreen = document.querySelector('#fullscreen');
  const speed = Math.sqrt(3);
  const modes = wave.querySelectorAll('.frequency button');
  const formulas = wave.querySelectorAll('.formula');
  let high = false;
  const period = 2 * Math.PI / speed;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let running = !reduced.matches, visible = false, frame, last = 0, time = 0;
  let width, height, grid, color, shade, columns;
  let rows;

  // Rotate the spatial plane and use a perspective projection along the depth axis.
  // Precompute each spatial term of cos(kx(x−at)) + cos(ky(y−at)).
  function resize() {
    const pixelRatio = Math.min(2, window.devicePixelRatio || 1);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = width * pixelRatio;
    canvas.height = height * pixelRatio;
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    rows = high ? 178 : 113;
    columns = Math.max(high ? 164 : 80, Math.ceil(width / (high ? 3.5 : 6)));
    const span = Math.min(19, 8.6 * width / height);
    grid = Array.from({length:rows}, (_, j) => {
      const d = j / (rows - 1);
      const scale = .75 + d * .52;
      const depth = (d - .5) * 12;
      const baseline = height * (.32 + .53 * d * scale);
      const amplitude = height * (high ? .064 : .115) * scale;
      return Array.from({length:columns+1}, (_, i) => {
        const lateral = (i / columns - .5) * span / scale;
        const x = lateral * Math.cos(.49) + depth * Math.sin(.49);
        const y = depth * Math.cos(.49) - lateral * Math.sin(.49);
        return {px:i * width / columns, py:0, baseline,
          cx:amplitude * Math.cos(x*(high ? 3 : 1)), sx:amplitude * Math.sin(x*(high ? 3 : 1)),
          cy:amplitude * Math.cos(y*(high ? 6 : 1)), sy:amplitude * Math.sin(y*(high ? 6 : 1))};
      });
    });
    color = ctx.createLinearGradient(0, 0, width, 0);
    for (const [point,tint] of [[0,'#357eff'],[.25,'#29d6ff'],[.48,'#a9faff'],[.66,'#549dff'],[.88,'#ac8cff'],[1,'#7b76ff']]) {
      color.addColorStop(point,tint);
    }
    shade = ctx.createLinearGradient(0,0,0,height);
    shade.addColorStop(0,'#1f6fba');
    shade.addColorStop(.52,'#103582');
    shade.addColorStop(1,'#050e32');
    draw();
  }

  function draw() {
    ctx.clearRect(0,0,width,height);
    const tx = speed*time*(high ? 3 : 1), ty = speed*time*(high ? 6 : 1);
    const cx = Math.cos(tx), sx = Math.sin(tx), cy = Math.cos(ty), sy = Math.sin(ty);
    ctx.lineJoin = 'round';
    for (let j=0; j<rows; j++) {
      const row = grid[j];
      const d = j / rows;
      const alpha = Math.min(1, d*5) * (1 - .7*d*d);
      for (const p of row) p.py = p.baseline - p.cx*cx - p.sx*sx - p.cy*cy - p.sy*sy;
      // Fill down to hide the far side of each crest.
      ctx.beginPath();
      for (const p of row) ctx.lineTo(p.px, p.py);
      ctx.lineTo(width, height);
      ctx.lineTo(0, height);
      ctx.fillStyle = shade;
      ctx.globalAlpha = alpha * .82;
      ctx.fill();
      ctx.beginPath();
      for (const p of row) ctx.lineTo(p.px, p.py);
      ctx.strokeStyle = color;
      ctx.lineWidth = j%5 === 0 ? 1.25 : .82;
      ctx.globalAlpha = alpha * (j%5 === 0 ? 1 : .83);
      ctx.stroke();
      if (!j) continue;
      ctx.beginPath();
      for (let i=0; i<=columns; i+=2) {
        const p = row[i], prev = grid[j-1][i];
        ctx.moveTo(prev.px,prev.py);
        ctx.lineTo(p.px,p.py);
      }
      ctx.lineWidth = .78;
      ctx.globalAlpha = alpha * .45;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    slider.value = time;
    slider.style.setProperty('--played', 100*time/period + '%');
    clock.textContent = 't = ' + time.toFixed(2);
  }
  function tick(now) {
    if (!last || now - last >= 1000/30 - 1) {
      if (last) time = (time + Math.min(100,now-last)*period/14000) % period;
      last = now;
      draw();
    }
    frame = requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame);
    last = 0;
    play.classList.toggle('paused',!running);
    play.setAttribute('aria-label',running ? 'Pause animation' : 'Play animation');
    if (running && visible && !document.hidden) frame = requestAnimationFrame(tick);
  }
  play.onclick = () => { running = !running; sync(); };
  slider.oninput = () => { running = false; time = +slider.value; sync(); draw(); };
  modes.forEach((button,index) => {
    button.onclick = () => {
      high = index === 1;
      modes.forEach((option,i) => {
        option.setAttribute('aria-pressed',i === index);
        formulas[i].hidden = i !== index;
      });
      canvas.setAttribute('aria-label', (high ? 'High' : 'Low') + '-frequency cosine waves propagating at speed √3 along perpendicular axes.');
      resize();
    };
  });
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }).observe(wave);
  document.addEventListener('visibilitychange',sync);
  reduced.addEventListener('change', () => { running = !reduced.matches; sync(); });
  function updateFullscreen() {
    const expanded = document.fullscreenElement || wave.classList.contains('expanded');
    fullscreen.setAttribute('aria-label',expanded ? 'Exit full screen' : 'Enter full screen');
  }
  fullscreen.onclick = async () => {
    if (document.fullscreenElement) return document.exitFullscreen();
    if (!wave.classList.contains('expanded') && wave.requestFullscreen) {
      try { await wave.requestFullscreen(); return; } catch {}
    }
    wave.classList.toggle('expanded');
    updateFullscreen();
  };
  document.addEventListener('fullscreenchange',updateFullscreen);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      wave.classList.remove('expanded');
      updateFullscreen();
    }
  });
  resize();
  sync();
})();
