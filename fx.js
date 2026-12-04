// 克制且具备空间层次的 Canvas 氛围粒子 + 精准破绽受击反馈引擎
class VisualFxEngine {
  constructor() {
    this.canvas = null;
    this.ctx = null;
    this.ambient = [];
    this.bursts = [];
    this.running = false;
  }

  init() {
    if (this.canvas) return;
    this.canvas = document.createElement('canvas');
    this.canvas.id = 'fxCanvas';
    this.canvas.className = 'fx-canvas';
    document.body.appendChild(this.canvas);
    this.ctx = this.canvas.getContext('2d');

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.floor(window.innerWidth * dpr);
      this.canvas.height = Math.floor(window.innerHeight * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    // 极克制的香炉浮尘与暖金微粒（30 颗，带景深大小与透明度差异）
    for (let i = 0; i < 30; i += 1) {
      const depth = 0.35 + Math.random() * 0.65;
      this.ambient.push({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        r: (0.8 + Math.random() * 1.6) * depth,
        vx: (Math.random() - 0.5) * 0.16 * depth,
        vy: -(0.12 + Math.random() * 0.25) * depth,
        alpha: 0.08 + Math.random() * 0.16 * depth,
        phase: Math.random() * Math.PI * 2,
        warm: Math.random() > 0.38,
      });
    }

    this.running = true;
    this.loop();
  }

  // 在目标 DOM 元素处精准触发朱砂金粉破绽微粒（拒绝廉价方块贴片）
  spawnBurstAtElement(targetEl, colorMode = 'crimson') {
    if (!targetEl || !this.canvas) return;
    const rect = targetEl.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    const count = 26;

    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const speed = 1.6 + Math.random() * 4.4;
      const depth = 0.5 + Math.random() * 0.8;
      this.bursts.push({
        x: cx + (Math.random() - 0.5) * rect.width * 0.35,
        y: cy + (Math.random() - 0.5) * rect.height * 0.25,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.7,
        r: (1.5 + Math.random() * 2.6) * depth,
        life: 1,
        decay: 0.018 + Math.random() * 0.016,
        color:
          colorMode === 'gold'
            ? (Math.random() > 0.4 ? '240, 210, 149' : '143, 209, 200')
            : (Math.random() > 0.35 ? '228, 88, 74' : '240, 205, 134'),
      });
    }
  }

  // 在目标元素上方精准弹出数值飘字（如 -30 防线 / -1 公信）
  spawnFloatText(targetEl, text, variant = 'damage') {
    if (!targetEl) return;
    const rect = targetEl.getBoundingClientRect();
    const node = document.createElement('div');
    node.className = `float-delta float-${variant}`;
    node.textContent = text;
    node.style.left = `${rect.left + rect.width * 0.5}px`;
    node.style.top = `${rect.top + 4}px`;
    document.body.appendChild(node);
    setTimeout(() => node.remove(), 1150);
  }

  loop() {
    if (!this.running || !this.ctx) return;
    const ctx = this.ctx;
    const w = window.innerWidth;
    const h = window.innerHeight;
    ctx.clearRect(0, 0, w, h);

    // 氛围微粒
    for (const p of this.ambient) {
      p.phase += 0.012;
      p.x += p.vx + Math.sin(p.phase) * 0.1;
      p.y += p.vy;
      if (p.y < -10) {
        p.y = h + 10;
        p.x = Math.random() * w;
      }
      if (p.x < -10) p.x = w + 10;
      if (p.x > w + 10) p.x = -10;

      const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 2.6);
      const rgb = p.warm ? '232, 194, 126' : '140, 198, 192';
      glow.addColorStop(0, `rgba(${rgb}, ${p.alpha})`);
      glow.addColorStop(1, `rgba(${rgb}, 0)`);
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * 2.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // 破绽冲击微粒（带阻尼与柔和羽化，非廉价方块）
    for (let i = this.bursts.length - 1; i >= 0; i -= 1) {
      const b = this.bursts[i];
      b.vx *= 0.94;
      b.vy = b.vy * 0.94 + 0.04;
      b.x += b.vx;
      b.y += b.vy;
      b.life -= b.decay;
      if (b.life <= 0) {
        this.bursts.splice(i, 1);
        continue;
      }
      const grad = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r * 2.2);
      grad.addColorStop(0, `rgba(${b.color}, ${b.life * 0.95})`);
      grad.addColorStop(1, `rgba(${b.color}, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r * 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    requestAnimationFrame(() => this.loop());
  }
}

export const fx = new VisualFxEngine();
