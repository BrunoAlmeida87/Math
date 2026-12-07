/* ==========================================================
   Plane: plano cartesiano em <canvas> com alças arrastáveis
   ========================================================== */
(function (global) {
  'use strict';

  const COLORS = {
    bg: '#0b0f17',
    gridOrig: 'rgba(255,255,255,0.07)',
    axisOrig: 'rgba(255,255,255,0.22)',
    grid: 'rgba(96,140,255,0.55)',
    gridAxis: 'rgba(170,195,255,0.95)',
    i: '#3ddc84',
    j: '#ff5c6c',
    x: '#ffd166',
    ax: '#ff9f43',
    eig: '#c084fc',
    eig2: '#22d3ee',
    text: '#e6e9ef',
    muted: '#9aa4b2',
    pos: 'rgba(80,160,255,0.28)',
    neg: 'rgba(255,140,60,0.30)',
    shape: 'rgba(255,209,102,0.35)'
  };

  function snapVal(v) {
    const r = Math.round(v);
    if (Math.abs(v - r) < 0.13) return r;
    const h = Math.round(v * 2) / 2;
    if (Math.abs(v - h) < 0.06) return h;
    return Math.round(v * 10) / 10;
  }

  class Plane {
    constructor(canvas, opts = {}) {
      this.c = canvas;
      this.ctx = canvas.getContext('2d');
      this.range = opts.range || 5;
      this.baseRange = this.range;
      this.onDraw = opts.onDraw || null;
      this.handles = [];
      this.drag = null;
      this.hover = null;
      this.snap = opts.snap !== false;
      this.w = 300; this.h = 300; this.dpr = 1;
      this._setupEvents();
      if (opts.zoom !== false) this._addZoom();
      new ResizeObserver(() => this.resize()).observe(canvas);
      this.resize();
    }

    _addZoom() {
      const parent = this.c.parentElement;
      if (!parent) return;
      const box = document.createElement('div');
      box.className = 'zoom-box';
      const mk = (txt, title, fn) => {
        const b = document.createElement('button');
        b.textContent = txt; b.title = title; b.type = 'button';
        b.addEventListener('click', fn);
        box.appendChild(b);
      };
      mk('+', 'Aproximar', () => { this.range = Math.max(1.5, this.range / 1.25); this.request(); });
      mk('−', 'Afastar', () => { this.range = Math.min(40, this.range * 1.25); this.request(); });
      mk('⟲', 'Zoom original', () => { this.range = this.baseRange; this.request(); });
      parent.appendChild(box);
    }

    resize() {
      const r = this.c.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) return;
      this.dpr = window.devicePixelRatio || 1;
      this.w = r.width; this.h = r.height;
      this.c.width = Math.round(r.width * this.dpr);
      this.c.height = Math.round(r.height * this.dpr);
      this.draw();
    }

    get scale() { return Math.min(this.w, this.h) / (2 * this.range); }
    S(p) { return [this.w / 2 + p[0] * this.scale, this.h / 2 - p[1] * this.scale]; }
    W(px, py) { return [(px - this.w / 2) / this.scale, (this.h / 2 - py) / this.scale]; }
    /** raio do mundo visível (do centro ao canto) */
    get visR() { return Math.hypot(this.w, this.h) / 2 / this.scale; }

    request() {
      if (this._raf) return;
      this._raf = requestAnimationFrame(() => { this._raf = null; this.draw(); });
    }

    draw() {
      const ctx = this.ctx;
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.fillStyle = COLORS.bg;
      ctx.fillRect(0, 0, this.w, this.h);
      if (this.onDraw) this.onDraw(this, ctx);
      // alças
      for (const h of this.handles) {
        if (h.visible && !h.visible()) continue;
        const p = this.S(h.get());
        const active = this.drag === h || this.hover === h;
        ctx.beginPath();
        ctx.arc(p[0], p[1], active ? 11 : 8, 0, Math.PI * 2);
        ctx.strokeStyle = h.color || '#fff';
        ctx.globalAlpha = active ? 0.9 : 0.45;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }

    /* ---------- interação ---------- */
    addHandle(h) { this.handles.push(h); return h; }

    _pick(px, py) {
      let best = null, bd = 18;
      for (const h of this.handles) {
        if (h.visible && !h.visible()) continue;
        const p = this.S(h.get());
        const d = Math.hypot(p[0] - px, p[1] - py);
        if (d < bd) { bd = d; best = h; }
      }
      return best;
    }

    _setupEvents() {
      const c = this.c;
      const pos = (e) => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
      c.addEventListener('pointerdown', (e) => {
        const [px, py] = pos(e);
        const h = this._pick(px, py);
        if (h) {
          this.drag = h;
          c.setPointerCapture(e.pointerId);
          if (h.start) h.start();
          e.preventDefault();
          this.request();
        }
      });
      c.addEventListener('pointermove', (e) => {
        const [px, py] = pos(e);
        if (this.drag) {
          let w = this.W(px, py);
          if (this.snap && !e.altKey) w = [snapVal(w[0]), snapVal(w[1])];
          this.drag.set(w);
          this.request();
        } else {
          const h = this._pick(px, py);
          if (h !== this.hover) { this.hover = h; c.style.cursor = h ? 'grab' : 'default'; this.request(); }
        }
      });
      const end = (e) => {
        if (this.drag) {
          if (this.drag.end) this.drag.end();
          this.drag = null;
          try { c.releasePointerCapture(e.pointerId); } catch (_) { }
          this.request();
        }
      };
      c.addEventListener('pointerup', end);
      c.addEventListener('pointercancel', end);
      c.addEventListener('pointerleave', () => { if (!this.drag && this.hover) { this.hover = null; this.request(); } });
      c.style.touchAction = 'none';
    }

    /* ---------- primitivas ---------- */
    line(p, q, color, width = 1, dash = null) {
      const ctx = this.ctx;
      const a = this.S(p), b = this.S(q);
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
      ctx.strokeStyle = color; ctx.lineWidth = width;
      ctx.setLineDash(dash || []);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    /** reta infinita pela origem (ou por p0) na direção v */
    spanLine(v, color, width = 1.5, dash = [6, 6], p0 = [0, 0]) {
      const n = Math.hypot(v[0], v[1]);
      if (n < 1e-9) return;
      const R = this.visR * 1.2;
      const u = [v[0] / n * R, v[1] / n * R];
      this.line([p0[0] - u[0], p0[1] - u[1]], [p0[0] + u[0], p0[1] + u[1]], color, width, dash);
    }

    /** grade transformada pela matriz M */
    grid(M, opts = {}) {
      const color = opts.color || COLORS.grid;
      const axisColor = opts.axisColor || COLORS.gridAxis;
      const width = opts.width || 1;
      const sv = LA.svd(M);
      const smin = Math.max(Math.abs(sv.sy), 1e-3);
      const R = this.visR;
      let N = Math.ceil(R / Math.max(smin, R / 70)) + 1;
      N = Math.min(N, 90);
      const ctx = this.ctx;
      ctx.lineWidth = width;
      for (let k = -N; k <= N; k++) {
        if (k === 0 && opts.axes !== false) continue;
        this.line(LA.apply(M, [k, -N]), LA.apply(M, [k, N]), color, width);
        this.line(LA.apply(M, [-N, k]), LA.apply(M, [N, k]), color, width);
      }
      if (opts.axes !== false) {
        this.line(LA.apply(M, [0, -N]), LA.apply(M, [0, N]), axisColor, width * 1.6);
        this.line(LA.apply(M, [-N, 0]), LA.apply(M, [N, 0]), axisColor, width * 1.6);
      }
    }

    /** grade fixa de fundo com números nos eixos */
    baseGrid(opts = {}) {
      const R = this.visR;
      const N = Math.ceil(R) + 1;
      for (let k = -N; k <= N; k++) {
        if (k === 0) continue;
        this.line([k, -N], [k, N], COLORS.gridOrig, 1);
        this.line([-N, k], [N, k], COLORS.gridOrig, 1);
      }
      this.line([0, -N], [0, N], COLORS.axisOrig, 1.3);
      this.line([-N, 0], [N, 0], COLORS.axisOrig, 1.3);
      if (opts.labels !== false) {
        const ctx = this.ctx;
        ctx.font = '10px system-ui, sans-serif';
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        const step = this.range > 12 ? 5 : this.range > 7 ? 2 : 1;
        for (let k = -N; k <= N; k++) {
          if (k === 0 || k % step) continue;
          const px = this.S([k, 0]); ctx.textAlign = 'center'; ctx.fillText(k, px[0], px[1] + 12);
          const py = this.S([0, k]); ctx.textAlign = 'right'; ctx.fillText(k, py[0] - 4, py[1] + 3);
        }
        ctx.textAlign = 'left';
      }
    }

    arrow(v, color, opts = {}) {
      const o = opts.from || [0, 0];
      const tip = [o[0] + v[0], o[1] + v[1]];
      const a = this.S(o), b = this.S(tip);
      const ctx = this.ctx;
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const width = opts.width || 3;
      const head = Math.min(opts.head || 13, len * 0.6);
      ctx.globalAlpha = opts.alpha == null ? 1 : opts.alpha;
      if (opts.glow) { ctx.shadowColor = opts.glow; ctx.shadowBlur = 16; }
      if (len > 0.5) {
        const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
        const bx = b[0] - Math.cos(ang) * head * 0.8, by = b[1] - Math.sin(ang) * head * 0.8;
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]); ctx.lineTo(bx, by);
        ctx.strokeStyle = color; ctx.lineWidth = width;
        ctx.setLineDash(opts.dash || []);
        ctx.lineCap = 'round';
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.moveTo(b[0], b[1]);
        ctx.lineTo(b[0] - Math.cos(ang - 0.4) * head, b[1] - Math.sin(ang - 0.4) * head);
        ctx.lineTo(b[0] - Math.cos(ang + 0.4) * head, b[1] - Math.sin(ang + 0.4) * head);
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();
      } else {
        ctx.beginPath(); ctx.arc(b[0], b[1], 3.5, 0, Math.PI * 2); ctx.fillStyle = color; ctx.fill();
      }
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 1;
      if (opts.label) this.label(tip, opts.label, color, opts.labelOffset);
    }

    label(p, text, color, off) {
      const ctx = this.ctx;
      const s = this.S(p);
      const o = off || [8, -8];
      ctx.font = '600 13px system-ui, sans-serif';
      const w = ctx.measureText(text).width;
      ctx.fillStyle = 'rgba(11,15,23,0.75)';
      ctx.fillRect(s[0] + o[0] - 3, s[1] + o[1] - 13, w + 6, 18);
      ctx.fillStyle = color || COLORS.text;
      ctx.fillText(text, s[0] + o[0], s[1] + o[1]);
    }

    polygon(pts, fill, stroke, width = 2, dash = null) {
      if (!pts.length) return;
      const ctx = this.ctx;
      ctx.beginPath();
      pts.forEach((p, k) => { const s = this.S(p); k ? ctx.lineTo(s[0], s[1]) : ctx.moveTo(s[0], s[1]); });
      ctx.closePath();
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.setLineDash(dash || []); ctx.stroke(); ctx.setLineDash([]); }
    }

    polyline(pts, stroke, width = 2, dash = null) {
      const ctx = this.ctx;
      ctx.beginPath();
      pts.forEach((p, k) => { const s = this.S(p); k ? ctx.lineTo(s[0], s[1]) : ctx.moveTo(s[0], s[1]); });
      ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.setLineDash(dash || []); ctx.stroke(); ctx.setLineDash([]);
    }

    /** círculo unitário (ou de raio r) transformado por M */
    circle(M, fill, stroke, r = 1, width = 2, dash = null) {
      const pts = [];
      for (let k = 0; k <= 96; k++) {
        const a = k / 96 * Math.PI * 2;
        pts.push(LA.apply(M, [r * Math.cos(a), r * Math.sin(a)]));
      }
      this.polygon(pts, fill, stroke, width, dash);
    }

    dot(p, color, r = 4) {
      const s = this.S(p);
      const ctx = this.ctx;
      ctx.beginPath(); ctx.arc(s[0], s[1], r, 0, Math.PI * 2); ctx.fillStyle = color; ctx.fill();
    }

    text(px, py, txt, color, font) {
      const ctx = this.ctx;
      ctx.font = font || '600 13px system-ui, sans-serif';
      ctx.fillStyle = color || COLORS.text;
      ctx.fillText(txt, px, py);
    }
  }

  /* Figura em forma de "F" (mostra orientação/reflexões) */
  const F_SHAPE = [[0, 0], [0.4, 0], [0.4, 0.8], [1, 0.8], [1, 1.2], [0.4, 1.2], [0.4, 1.6], [1.3, 1.6], [1.3, 2], [0, 2]]
    .map(p => [p[0] * 0.75 + 0.35, p[1] * 0.75 + 0.2]);

  global.Plane = Plane;
  global.COLORS = COLORS;
  global.F_SHAPE = F_SHAPE;
  global.snapVal = snapVal;
})(window);
