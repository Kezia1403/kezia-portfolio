import { useEffect, useRef } from 'react';

// AI/ML background: a network doing forward passes, k-means clustering and a falling loss curve.
export default function MLField() {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    const g = canvas.getContext('2d');
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let w, h, raf = 0, ink, accent, warm;
    const colours = () => {
      const s = getComputedStyle(document.documentElement);
      ink = s.getPropertyValue('--ink').trim(); accent = s.getPropertyValue('--accent').trim(); warm = s.getPropertyValue('--warm').trim();
    };
    // Fixed pseudo-random numbers, so the picture is the same on every visit.
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const points = Array.from({ length: 66 }, (_, i) => {
      const [cx, cy] = [[0.22, 0.3], [0.72, 0.28], [0.5, 0.78]][i % 3];
      return { x: cx + (rnd() - 0.5) * 0.42, y: cy + (rnd() - 0.5) * 0.42 };
    });
    let centres = [{ x: 0.45, y: 0.5 }, { x: 0.55, y: 0.45 }, { x: 0.5, y: 0.6 }];
    let round = -1;
    const nearest = (p) => centres.reduce((best, c, i) => ((c.x - p.x) ** 2 + (c.y - p.y) ** 2 < (centres[best].x - p.x) ** 2 + (centres[best].y - p.y) ** 2 ? i : best), 0);
    let targets = centres;
    const cluster = (t) => {
      const n = Math.floor(t / 1.8);
      if (n !== round) {
        round = n;
        if (n % 6 === 0) centres = [0, 1, 2].map(() => ({ x: 0.3 + rnd() * 0.4, y: 0.3 + rnd() * 0.4 }));
        targets = centres.map((c, i) => {
          const own = points.filter((p) => nearest(p) === i);
          return own.length ? { x: own.reduce((a, p) => a + p.x, 0) / own.length, y: own.reduce((a, p) => a + p.y, 0) / own.length } : c;
        });
      }
      centres = centres.map((c, i) => ({ x: c.x + (targets[i].x - c.x) * 0.05, y: c.y + (targets[i].y - c.y) * 0.05 }));
    };
    const dot = (x, y, r, fill, a) => { g.globalAlpha = a; g.fillStyle = fill; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
    const line = (x1, y1, x2, y2, stroke, a, width = 1) => { g.globalAlpha = a; g.strokeStyle = stroke; g.lineWidth = width; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
    const label = (text, x, y, a = 0.35) => { g.globalAlpha = a; g.fillStyle = ink; g.font = '600 12px Manrope, sans-serif'; g.fillText(text, x, y); };

    const network = (t) => {
      const sizes = w > 700 ? [5, 7, 8, 8, 7, 4] : [5, 7, 7, 4];
      const last = sizes.length - 1;
      const nw = w * 0.92, nh = h * 0.84, left = w * 0.04, top = h * 0.09;
      const layers = sizes.map((n, l) => Array.from({ length: n }, (_, i) => [left + (nw * l) / last, top + (nh * (i + 0.5)) / n]));
      const wave = (t * 0.9) % sizes.length; // position of the forward pass
      layers.slice(0, -1).forEach((layer, l) => layer.forEach(([x, y], i) => layers[l + 1].forEach(([x2, y2], j) => {
        line(x, y, x2, y2, ink, 0.09);
        const f = wave - l;
        if (f > 0 && f < 1 && (i * 3 + j * 5 + l + Math.floor(t * 0.2)) % 4 === 0) {
          line(x, y, x + (x2 - x) * f, y + (y2 - y) * f, accent, 0.4, 1.5);
          dot(x + (x2 - x) * f, y + (y2 - y) * f, 3, accent, 0.9);
        }
      })));
      layers.forEach((layer, l) => layer.forEach(([x, y]) => {
        const glow = Math.max(0, 1 - Math.abs(wave - l) * 2);
        if (glow) dot(x, y, 10 + glow * 12, accent, glow * 0.18);
        dot(x, y, 9, accent, 0.18 + glow * 0.7);
        g.globalAlpha = 0.45; g.strokeStyle = accent; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, 9, 0, 7); g.stroke();
      }));
      sizes.forEach((_, l) => label(l === 0 ? 'input' : l === last ? 'output' : 'hidden', left + (nw * l) / last - 18, top + nh + 20));
    };
    const clusters = () => {
      const cw = Math.min(w * 0.3, 340), ch = Math.min(h * 0.3, 240), left = w * 0.03, top = h - ch - 30;
      points.forEach((p) => dot(left + p.x * cw, top + p.y * ch, 3.2, [accent, warm, ink][nearest(p)], 0.45));
      centres.forEach((c, i) => {
        const x = left + c.x * cw, y = top + c.y * ch, col = [accent, warm, ink][i];
        line(x - 7, y - 7, x + 7, y + 7, col, 0.9, 3); line(x + 7, y - 7, x - 7, y + 7, col, 0.9, 3);
      });
      label('k-means, k = 3', left, top - 8);
    };
    const loss = (t) => {
      const lw = Math.min(w * 0.24, 280), lh = 110, left = w * 0.04, top = 110, done = (t % 9) / 8;
      line(left, top, left, top + lh, ink, 0.25); line(left, top + lh, left + lw, top + lh, ink, 0.25);
      g.globalAlpha = 0.7; g.strokeStyle = warm; g.lineWidth = 2; g.beginPath();
      const end = Math.min(1, done);
      for (let i = 0; i <= 60; i += 1) {
        const x = (i / 60) * end, y = Math.exp(-3.4 * x) * 0.88 + 0.08 + Math.sin(x * 70) * 0.035 * (1 - x);
        g[i ? 'lineTo' : 'moveTo'](left + x * lw, top + lh - y * lh);
      }
      g.stroke();
      label(`training loss · epoch ${Math.round(end * 50)}`, left, top - 8);
    };
    const specks = Array.from({ length: 90 }, () => ({ x: rnd(), y: rnd(), vx: (rnd() - 0.5) * 0.02, vy: (rnd() - 0.5) * 0.02 }));
    const cloud = (t) => {
      const wrap = (v) => ((v % 1) + 1) % 1;
      const at = specks.slice(0, w > 700 ? 90 : 35).map((s) => [wrap(s.x + s.vx * t) * w, wrap(s.y + s.vy * t) * h]);
      at.forEach(([x, y], i) => {
        dot(x, y, 2, i % 7 ? accent : warm, 0.45);
        at.slice(i + 1).forEach(([x2, y2]) => { const d = Math.hypot(x - x2, y - y2); if (d < 130) line(x, y, x2, y2, accent, 0.16 * (1 - d / 130)); });
      });
    };
    const matrix = (t) => {
      const s = 30, left = w - 3 * s - w * 0.04, top = 110;
      for (let r = 0; r < 3; r += 1) for (let c = 0; c < 3; c += 1) {
        g.globalAlpha = (r === c ? 0.35 : 0.08) + 0.12 * (1 + Math.sin(t * 1.5 + r * 2 + c)) / 2; g.fillStyle = accent;
        g.fillRect(left + c * s, top + r * s, s - 4, s - 4);
      }
      label('confusion matrix', left, top - 8);
    };
    const terms = ['softmax', 'ReLU', '∇L(θ)', 'attention', 'embedding', 'F1-score', 'y = σ(Wx + b)'];
    const floating = (t) => terms.forEach((s, i) => {
      const x = w * (0.05 + ((i * 0.29) % 0.9));
      const y = h - ((t * (9 + (i % 3) * 4) + i * 140) % (h + 60));
      label(s, x, y, 0.2);
    });

    const draw = (ms) => {
      const t = still ? 6 : ms / 1000;
      g.clearRect(0, 0, w, h);
      cluster(t); cloud(t); floating(t); network(t);
      // The clusters and loss curve would sit behind the introduction on the home page.
      if (w > 960) { matrix(t); if (!['', '#home'].includes(location.hash)) { clusters(); loss(t); } }
      if (!still) raf = requestAnimationFrame(draw);
    };
    const redraw = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(draw); };
    const size = () => {
      const r = Math.min(devicePixelRatio || 1, 2);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * r; canvas.height = h * r; g.setTransform(r, 0, 0, r, 0, 0);
      redraw();
    };
    colours(); size();
    const themes = new MutationObserver(() => { colours(); redraw(); });
    themes.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    window.addEventListener('resize', size);
    window.addEventListener('hashchange', redraw);
    return () => { cancelAnimationFrame(raf); themes.disconnect(); window.removeEventListener('resize', size); window.removeEventListener('hashchange', redraw); };
  }, []);
  return <canvas ref={ref} className="field" aria-hidden="true" />;
}
