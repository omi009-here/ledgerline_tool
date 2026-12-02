/*  FinSight — tiny SVG chart kit (no dependencies, works offline)
 *  Charts: line / bars / donut / cycle.  Colours are passed as CSS values, e.g. "var(--cap)".
 */
(function (root) {
  'use strict';
  var uid = 0;
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

  function niceTicks(min, max, count) {
    if (!isFinite(min) || !isFinite(max)) { min = 0; max = 1; }
    if (min === max) { max = min + (min === 0 ? 1 : Math.abs(min) * 0.1); }
    var step0 = (max - min) / (count || 5), mag = Math.pow(10, Math.floor(Math.log10(step0))), norm = step0 / mag;
    var step = (norm < 1.5 ? 1 : norm < 3 ? 2 : norm < 7 ? 5 : 10) * mag;
    var start = Math.floor(min / step) * step, end = Math.ceil(max / step) * step, ticks = [];
    for (var v = start; v <= end + step * 1e-9; v += step) ticks.push(+v.toPrecision(12));
    return { ticks: ticks, min: start, max: end };
  }

  /* Re-draw when the container width changes (rotation, window resize, panel reveal). */
  function watch(el, draw) {
    el._draw = draw;
    if (!('ResizeObserver' in root)) return;
    if (!el._ro) {
      var last = 0;
      el._ro = new ResizeObserver(function (es) {
        var w = Math.round(es[0].contentRect.width);
        if (w && Math.abs(w - last) > 1) { last = w; el._draw && el._draw(); }
      });
      el._ro.observe(el);
    }
  }
  function width(el) { return Math.max(260, Math.round(el.clientWidth || el.getBoundingClientRect().width || 340)); }

  function tooltip(el) {
    var tip = el.querySelector('.tip');
    if (!tip) { tip = document.createElement('div'); tip.className = 'tip'; tip.setAttribute('aria-hidden', 'true'); el.appendChild(tip); }
    return tip;
  }

  /* ───────────── Line / area chart with tooltip ───────────── */
  function line(el, cfg) {
    var draw = function () {
      var W = width(el), H = cfg.height || 250, m = { l: 58, r: 14, t: 14, b: 34 };
      var iw = W - m.l - m.r, ih = H - m.t - m.b, id = 'g' + (++uid);
      var xs = cfg.xs, all = [];
      cfg.series.forEach(function (s) { s.values.forEach(function (v) { all.push(v); }); });
      if (cfg.zero !== false) all.push(0);
      var yt = niceTicks(Math.min.apply(null, all), Math.max.apply(null, all), 5);
      var x0 = xs[0], x1 = xs[xs.length - 1];
      var sx = function (x) { return m.l + (x - x0) / ((x1 - x0) || 1) * iw; };
      var sy = function (y) { return m.t + (1 - (y - yt.min) / ((yt.max - yt.min) || 1)) * ih; };
      var xt = cfg.xTicks || niceTicks(x0, x1, 6).ticks.filter(function (t) { return t >= x0 - 1e-9 && t <= x1 + 1e-9; });

      var g = '';
      yt.ticks.forEach(function (t) {
        g += '<line class="grid" x1="' + m.l + '" x2="' + (W - m.r) + '" y1="' + sy(t) + '" y2="' + sy(t) + '"/>' +
          '<text class="ax" x="' + (m.l - 8) + '" y="' + (sy(t) + 4) + '" text-anchor="end">' + esc(cfg.yFormat(t)) + '</text>';
      });
      xt.forEach(function (t) {
        g += '<text class="ax" x="' + sx(t) + '" y="' + (H - 12) + '" text-anchor="middle">' + esc(cfg.xFormat(t)) + '</text>';
      });
      if (yt.min <= 0 && yt.max >= 0) g += '<line class="zero" x1="' + m.l + '" x2="' + (W - m.r) + '" y1="' + sy(0) + '" y2="' + sy(0) + '"/>';
      if (cfg.xTitle) g += '<text class="ax-title" x="' + (m.l + iw / 2) + '" y="' + (H - 0) + '" text-anchor="middle">' + esc(cfg.xTitle) + '</text>';

      var defs = '';
      cfg.series.forEach(function (s, i) {
        var d = xs.map(function (x, j) { return (j ? 'L' : 'M') + sx(x).toFixed(1) + ' ' + sy(s.values[j]).toFixed(1); }).join('');
        if (s.area) {
          var base = clamp(sy(0), m.t, m.t + ih);
          defs += '<linearGradient id="' + id + 'a' + i + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:' + s.color + ';stop-opacity:.28"/><stop offset="1" style="stop-color:' + s.color + ';stop-opacity:0"/></linearGradient>';
          g += '<path d="' + d + 'L' + sx(x1).toFixed(1) + ' ' + base + 'L' + sx(x0).toFixed(1) + ' ' + base + 'Z" fill="url(#' + id + 'a' + i + ')"/>';
        }
        g += '<path class="ln' + (cfg.animate && !s.dashed ? ' draw' : '') + '"' + (s.dashed ? ' stroke-dasharray="5 5"' : ' pathLength="1"') + ' d="' + d + '" style="stroke:' + s.color + '"/>';
      });
      (cfg.vlines || []).forEach(function (v) {
        if (v.x < x0 || v.x > x1) return;
        g += '<line class="vline" x1="' + sx(v.x) + '" x2="' + sx(v.x) + '" y1="' + m.t + '" y2="' + (m.t + ih) + '" style="stroke:' + v.color + '"/>' +
          '<text class="vlabel" x="' + clamp(sx(v.x), m.l + 30, W - m.r - 30) + '" y="' + (m.t + 11) + '" text-anchor="middle" style="fill:' + v.color + '">' + esc(v.label) + '</text>';
      });
      (cfg.points || []).forEach(function (p) {
        g += '<circle class="pt" cx="' + sx(p.x) + '" cy="' + sy(p.y) + '" r="5" style="stroke:' + p.color + '"/>';
      });
      g += '<line class="cross" y1="' + m.t + '" y2="' + (m.t + ih) + '" style="display:none"/>';
      cfg.series.forEach(function (s, i) { g += '<circle class="dot" data-i="' + i + '" r="4.5" style="display:none;fill:' + s.color + '"/>'; });
      g += '<rect class="hit" x="' + m.l + '" y="' + m.t + '" width="' + iw + '" height="' + ih + '"/>';

      el.classList.add('chart');
      el.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" role="img" aria-label="' + esc(cfg.label || 'Chart') + '"><defs>' + defs + '</defs>' + g + '</svg>';
      var tip = tooltip(el), svg = el.querySelector('svg'), hit = svg.querySelector('.hit'), cross = svg.querySelector('.cross'), dots = svg.querySelectorAll('.dot');

      function show(ev) {
        var r = svg.getBoundingClientRect(), px = (ev.clientX - r.left) * (W / r.width);
        var best = 0, bd = Infinity;
        xs.forEach(function (x, j) { var d = Math.abs(sx(x) - px); if (d < bd) { bd = d; best = j; } });
        var cx = sx(xs[best]);
        cross.setAttribute('x1', cx); cross.setAttribute('x2', cx); cross.style.display = '';
        dots.forEach(function (d, i) { d.setAttribute('cx', cx); d.setAttribute('cy', sy(cfg.series[i].values[best])); d.style.display = ''; });
        tip.innerHTML = '<b>' + esc(cfg.tipTitle(xs[best], best)) + '</b>' + cfg.series.map(function (s) {
          return '<span class="tip-row"><i style="background:' + s.color + '"></i>' + esc(s.name) + '<em>' + esc(cfg.tipFormat(s.values[best])) + '</em></span>';
        }).join('');
        tip.classList.add('on');
        var tw = tip.offsetWidth, left = cx + 12 + tw > W ? cx - 12 - tw : cx + 12;
        tip.style.left = clamp(left, 4, W - tw - 4) + 'px'; tip.style.top = (m.t + 6) + 'px';
      }
      function hide() { cross.style.display = 'none'; dots.forEach(function (d) { d.style.display = 'none'; }); tip.classList.remove('on'); }
      hit.addEventListener('pointermove', show); hit.addEventListener('pointerdown', show);
      hit.addEventListener('pointerleave', hide); hit.addEventListener('pointercancel', hide);
      cfg.animate = false;
    };
    watch(el, draw); draw();
  }

  /* ───────────── Column chart (annual cash flows) ───────────── */
  function bars(el, cfg) {
    var draw = function () {
      var W = width(el), H = cfg.height || 250, m = { l: 58, r: 14, t: 14, b: 34 };
      var iw = W - m.l - m.r, ih = H - m.t - m.b, n = cfg.values.length;
      var all = cfg.values.concat([0]);
      var yt = niceTicks(Math.min.apply(null, all), Math.max.apply(null, all), 5);
      var sy = function (y) { return m.t + (1 - (y - yt.min) / ((yt.max - yt.min) || 1)) * ih; };
      var slot = iw / n, bw = Math.min(46, slot * 0.62), g = '';
      yt.ticks.forEach(function (t) {
        g += '<line class="grid" x1="' + m.l + '" x2="' + (W - m.r) + '" y1="' + sy(t) + '" y2="' + sy(t) + '"/><text class="ax" x="' + (m.l - 8) + '" y="' + (sy(t) + 4) + '" text-anchor="end">' + esc(cfg.yFormat(t)) + '</text>';
      });
      g += '<line class="zero" x1="' + m.l + '" x2="' + (W - m.r) + '" y1="' + sy(0) + '" y2="' + sy(0) + '"/>';
      var every = n > 14 ? Math.ceil(n / 12) : 1;
      cfg.values.forEach(function (v, i) {
        var cx = m.l + slot * (i + 0.5), x = cx - bw / 2, ex = (cfg.extra && cfg.extra[i]) || 0, base = v - ex;
        var color = v < 0 ? 'var(--neg)' : cfg.color;
        if (ex > 0 && base >= 0) {
          g += '<rect class="bar" x="' + x + '" y="' + sy(base) + '" width="' + bw + '" height="' + Math.max(0, sy(0) - sy(base)) + '" rx="4" style="fill:' + cfg.color + '"><title>' + esc(cfg.labels[i] + ': ' + cfg.tipFormat(v)) + '</title></rect>' +
            '<rect class="bar" x="' + x + '" y="' + sy(v) + '" width="' + bw + '" height="' + Math.max(0, sy(base) - sy(v)) + '" rx="4" style="fill:' + cfg.color + ';opacity:.45"><title>' + esc(cfg.extraLabel + ': ' + cfg.tipFormat(ex)) + '</title></rect>';
        } else {
          var y = v >= 0 ? sy(v) : sy(0);
          g += '<rect class="bar" x="' + x + '" y="' + y + '" width="' + bw + '" height="' + Math.max(1, Math.abs(sy(v) - sy(0))) + '" rx="4" style="fill:' + color + '"><title>' + esc(cfg.labels[i] + ': ' + cfg.tipFormat(v)) + '</title></rect>';
        }
        if (i % every === 0) g += '<text class="ax" x="' + cx + '" y="' + (H - 12) + '" text-anchor="middle">' + esc(cfg.labels[i]) + '</text>';
      });
      el.classList.add('chart');
      el.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" role="img" aria-label="' + esc(cfg.label || 'Chart') + '">' + g + '</svg>';
    };
    watch(el, draw); draw();
  }

  /* ───────────── Donut ───────────── */
  function donut(el, cfg) {
    var R = 62, C = 2 * Math.PI * R, gap = cfg.slices.filter(function (s) { return s.value > 0; }).length > 1 ? 3 : 0, acc = 0, g = '';
    var total = cfg.slices.reduce(function (a, s) { return a + s.value; }, 0) || 1;
    cfg.slices.forEach(function (s) {
      if (s.value <= 0) return;
      var len = s.value / total * C;
      g += '<circle class="sg' + (cfg.animate ? ' draw' : '') + '" cx="80" cy="80" r="' + R + '" style="stroke:' + s.color + '" stroke-dasharray="' + Math.max(0.01, len - gap).toFixed(2) + ' ' + C.toFixed(2) + '" stroke-dashoffset="' + (-acc).toFixed(2) + '"><title>' + esc(s.label) + '</title></circle>';
      acc += len;
    });
    el.innerHTML = '<svg viewBox="0 0 160 160" role="img" aria-label="' + esc(cfg.label || 'Capital mix') + '"><circle class="track" cx="80" cy="80" r="' + R + '"/>' + g +
      '<text class="d-big" x="80" y="82" text-anchor="middle">' + esc(cfg.center[0]) + '</text><text class="d-sub" x="80" y="100" text-anchor="middle">' + esc(cfg.center[1]) + '</text></svg>';
  }

  /* ───────────── Cash-cycle timeline ───────────── */
  function cycle(el, cfg) {
    var draw = function () {
      var W = width(el), m = { l: 10, r: 10, t: 8 }, iw = W - m.l - m.r;
      var op = cfg.inv + cfg.deb, max = Math.max(op, cfg.cred, 1) * 1.02, sx = function (d) { return m.l + d / max * iw; };
      var rowH = 34, y1 = m.t + 22, y2 = y1 + rowH + 22, y3 = y2 + rowH + 20, H = y3 + 46, g = '';
      var seg = function (a, b, y, cls, label, tip) {
        var w = Math.max(0, sx(b) - sx(a));
        return '<rect class="' + cls + '" x="' + sx(a) + '" y="' + y + '" width="' + w + '" height="' + rowH + '" rx="8"><title>' + esc(tip) + '</title></rect>' +
          (w > 64 ? '<text class="seg-t" x="' + (sx(a) + w / 2) + '" y="' + (y + rowH / 2 + 4.5) + '" text-anchor="middle">' + esc(label) + '</text>' : '');
      };
      g += '<text class="row-t" x="' + m.l + '" y="' + (y1 - 8) + '">Operating cycle · ' + cfg.fmt(op) + ' days</text>';
      g += seg(0, cfg.inv, y1, 'c-inv', 'Stock ' + cfg.fmt(cfg.inv) + 'd', 'Inventory holding: ' + cfg.fmt(cfg.inv) + ' days');
      g += seg(cfg.inv, op, y1, 'c-deb', 'Debtors ' + cfg.fmt(cfg.deb) + 'd', 'Debtors collection: ' + cfg.fmt(cfg.deb) + ' days');
      g += '<text class="row-t" x="' + m.l + '" y="' + (y2 - 8) + '">Supplier credit · ' + cfg.fmt(cfg.cred) + ' days</text>';
      g += seg(0, cfg.cred, y2, 'c-cred', 'Creditors ' + cfg.fmt(cfg.cred) + 'd', 'Creditors payment: ' + cfg.fmt(cfg.cred) + ' days');
      var a = Math.min(op, cfg.cred), b = Math.max(op, cfg.cred);
      if (b - a > 0.01) {
        var bad = cfg.ccc > 0, mid = (sx(a) + sx(b)) / 2, w = sx(b) - sx(a);
        g += '<path class="gap ' + (bad ? 'bad' : 'good') + '" d="M' + sx(a) + ' ' + (y3 - 4) + 'v10h' + w + 'v-10"/>' +
          '<text class="gap-t ' + (bad ? 'bad' : 'good') + '" x="' + clamp(mid, 70, W - 70) + '" y="' + (y3 + 24) + '" text-anchor="middle">' + (bad ? 'Cash is tied up for ' : 'Suppliers fund ') + cfg.fmt(Math.abs(cfg.ccc)) + ' days</text>';
      }
      var ticks = niceTicks(0, max, 5).ticks.filter(function (t) { return t <= max; });
      var grid = '';
      ticks.forEach(function (t) { grid += '<line class="grid" x1="' + sx(t) + '" x2="' + sx(t) + '" y1="' + (y1 - 2) + '" y2="' + (y2 + rowH + 2) + '"/>'; });
      el.classList.add('chart');
      el.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" role="img" aria-label="Cash cycle timeline in days">' + grid + g + '</svg>';
    };
    watch(el, draw); draw();
  }

  root.FinCharts = { line: line, bars: bars, donut: donut, cycle: cycle, niceTicks: niceTicks };
}(typeof self !== 'undefined' ? self : this));
