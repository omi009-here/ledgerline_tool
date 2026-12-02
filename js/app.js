/*  Ledgerline — interface logic (form schema, validation and results reused from the original FinSight build)
 *  Forms are generated from the schema below, so validation, samples, reset and
 *  saved history all share one definition of every field.
 */
(function () {
  'use strict';
  var F = FinCalc, C = FinCharts;

  /* ───────────── Helpers ───────────── */
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var ico = function (n) { return '<svg class="i" aria-hidden="true"><use href="#i-' + n + '"/></svg>'; };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var reduced = function () { return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; };
  var pct = function (frac, d) { return F.formatPct(frac, d); };
  var inr = function (n, d) { return F.formatINR(n, d); };
  var num = function (n, d) { return F.formatNumber(n, d); };

  var store = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  };
  var HKEY = 'finsight-history-v2', DKEY = 'finsight-draft-v2';

  /* ───────────── Schema ───────────── */
  var pos = function (x) { return x != null && x > 0; };
  var isDDM = function (v) { return v.equityMethod !== 'capm'; };
  var isCAPM = function (v) { return v.equityMethod === 'capm'; };

  var MODS = {
    capital: {
      title: 'Cost of capital', sub: 'WACC from market-value weights', icon: 'coins', sample: {
        eqValue: 500000, equityMethod: 'ddm', dividend: 8, sharePrice: 100, growth: 5, prefValue: 100000, prefDividend: 10, prefPrice: 100,
        debtValue: 300000, interest: 9, tax: 25, debtPrice: 100
      },
      groups: [
        { id: 'methods', title: 'Methods', desc: 'Choose how equity is priced and how redeemable securities are treated.', fields: [
          { id: 'equityMethod', label: 'Cost of equity method', kind: 'select', opts: [['ddm', 'Dividend growth (DDM)'], ['capm', 'CAPM']] },
          { id: 'redeemMethod', label: 'Redeemable securities', kind: 'select', opts: [['exact', 'Exact yield'], ['approx', 'Textbook approximation']], hint: 'Only used when you enter years to redemption or maturity.' }] },
        { id: 'equity', title: 'Equity', status: function (v) { return pos(v.eqValue); }, fields: [
          { id: 'eqValue', label: 'Market value of equity', unit: '₹', kind: 'money', min: 0, ph: '500000' },
          { id: 'dividend', label: 'Expected dividend next year (D₁)', unit: '₹', kind: 'money', min: 0, ph: '8', show: isDDM, req: function (v) { return pos(v.eqValue); } },
          { id: 'sharePrice', label: 'Current share price (P₀)', unit: '₹', kind: 'money', minEx: 0, ph: '100', show: isDDM, req: function (v) { return pos(v.eqValue); } },
          { id: 'growth', label: 'Dividend growth rate (g)', unit: '%', kind: 'pct', neg: true, min: -99.99, max: 100, ph: '5', show: isDDM, req: function (v) { return pos(v.eqValue); } },
          { id: 'riskFree', label: 'Risk-free rate (Rf)', unit: '%', kind: 'pct', neg: true, min: -50, max: 100, ph: '6.5', show: isCAPM, req: function (v) { return pos(v.eqValue); } },
          { id: 'beta', label: 'Beta (β)', unit: '', kind: 'num', neg: true, min: -10, max: 10, ph: '1.1', show: isCAPM, req: function (v) { return pos(v.eqValue); } },
          { id: 'marketReturn', label: 'Expected market return (Rm)', unit: '%', kind: 'pct', neg: true, min: -50, max: 100, ph: '12', show: isCAPM, req: function (v) { return pos(v.eqValue); } }],
          more: [{ id: 'eqFloat', label: 'Issue cost on new equity', unit: '%', kind: 'pct', min: 0, max: 99.9, ph: '0', hint: 'Leave blank for shares already in issue.', show: isDDM }] },
        { id: 'pref', title: 'Preference shares', desc: 'Optional. Leave the value blank if there are none.', status: function (v) { return pos(v.prefValue); }, fields: [
          { id: 'prefValue', label: 'Market value of preference shares', unit: '₹', kind: 'money', min: 0, ph: 'Optional' },
          { id: 'prefDividend', label: 'Dividend per share', unit: '₹', kind: 'money', min: 0, ph: '10', req: function (v) { return pos(v.prefValue); } },
          { id: 'prefPrice', label: 'Issue price per share', unit: '₹', kind: 'money', minEx: 0, ph: '100', req: function (v) { return pos(v.prefValue); } }],
          more: [
            { id: 'prefFloat', label: 'Issue cost', unit: '%', kind: 'pct', min: 0, max: 99.9, ph: '0' },
            { id: 'prefYears', label: 'Years to redemption', unit: 'yrs', kind: 'num', int: true, minEx: 0, max: 100, ph: 'Blank = irredeemable' },
            { id: 'prefRedemption', label: 'Redemption value per share', unit: '₹', kind: 'money', minEx: 0, ph: 'Defaults to issue price' }] },
        { id: 'debt', title: 'Debt', status: function (v) { return pos(v.debtValue); }, fields: [
          { id: 'debtValue', label: 'Market value of debt', unit: '₹', kind: 'money', min: 0, ph: '300000' },
          { id: 'interest', label: 'Interest rate on face value', unit: '%', kind: 'pct', min: 0, max: 100, ph: '9', req: function (v) { return pos(v.debtValue); } },
          { id: 'tax', label: 'Tax rate', unit: '%', kind: 'pct', min: 0, max: 100, def: '25', req: function (v) { return pos(v.debtValue); } }],
          more: [
            { id: 'debtPrice', label: 'Issue price per ₹100 face value', unit: '₹', kind: 'money', minEx: 0, ph: '100', hint: 'Below 100 means issued at a discount.' },
            { id: 'debtFloat', label: 'Issue cost', unit: '%', kind: 'pct', min: 0, max: 99.9, ph: '0' },
            { id: 'debtYears', label: 'Years to maturity', unit: 'yrs', kind: 'num', int: true, minEx: 0, max: 100, ph: 'Blank = perpetual' },
            { id: 'debtRedemption', label: 'Redemption value per ₹100', unit: '₹', kind: 'money', minEx: 0, ph: '100' }] }
      ]
    },
    budget: {
      title: 'Capital budgeting', sub: 'NPV, IRR, payback, ARR and PI', icon: 'chart-column',
      sample: { investment: 500000, discountRate: 10, salvage: 50000, projectYears: 5, annualProfit: 80000, cf1: 120000, cf2: 140000, cf3: 160000, cf4: 170000, cf5: 180000 },
      groups: [
        { id: 'project', title: 'Project', fields: [
          { id: 'investment', label: 'Initial investment', unit: '₹', kind: 'money', minEx: 0, req: true, ph: '500000' },
          { id: 'discountRate', label: 'Required return (discount rate)', unit: '%', kind: 'pct', neg: true, min: -99.99, max: 1000, req: true, def: '10' },
          { id: 'salvage', label: 'Estimated residual (salvage) value at the end of the project', unit: '₹', kind: 'money', min: 0, def: '0', hint: 'Added to the final year’s cash flow.' },
          { id: 'projectYears', label: 'Project life', unit: 'yrs', kind: 'stepper', int: true, min: 1, max: 50, req: true, def: '5' }] },
        { id: 'flows', title: 'Cash inflows', desc: 'Net cash received at the end of each year. Negative values are allowed.', flows: true, fields: [] },
        { id: 'profit', title: 'Accounting profit', fields: [
          { id: 'annualProfit', label: 'Average annual accounting profit', unit: '₹', kind: 'money', neg: true, ph: 'Optional', hint: 'Leave blank to estimate it from cash flows less straight-line depreciation.' }] }
      ]
    },
    working: {
      title: 'Working capital', sub: 'Operating and cash conversion cycles', icon: 'repeat',
      sample: { cogs: 1200000, creditSales: 1800000, creditPurchases: 800000, rawMaterial: 100000, wip: 50000, finishedGoods: 150000, receivables: 200000, payables: 120000, otherAssets: 25000, otherLiabilities: 30000, yearDays: '365' },
      groups: [
        { id: 'activity', title: 'Annual activity', fields: [
          { id: 'cogs', label: 'Cost of goods sold (COGS)', unit: '₹', kind: 'money', minEx: 0, req: true, ph: '1200000' },
          { id: 'creditSales', label: 'Net credit sales', unit: '₹', kind: 'money', minEx: 0, req: true, ph: '1800000' },
          { id: 'creditPurchases', label: 'Credit purchases', unit: '₹', kind: 'money', minEx: 0, req: true, ph: '800000' },
          { id: 'yearDays', label: 'Days in the year', kind: 'select', opts: [['365', '365 days'], ['360', '360 days']] }],
          more: [
            { id: 'rmConsumption', label: 'Raw material consumed in the year', unit: '₹', kind: 'money', minEx: 0, ph: 'Optional', hint: 'Add both to measure each stage on its own base.', req: function (v) { return pos(v.prodCost); } },
            { id: 'prodCost', label: 'Cost of production in the year', unit: '₹', kind: 'money', minEx: 0, ph: 'Optional', req: function (v) { return pos(v.rmConsumption); } }] },
        { id: 'balances', title: 'Average balances', desc: 'Use average balances for the period, not year-end figures.', fields: [
          { id: 'rawMaterial', label: 'Raw material stock', unit: '₹', kind: 'money', min: 0, ph: '100000' },
          { id: 'wip', label: 'Work in progress', unit: '₹', kind: 'money', min: 0, ph: '50000' },
          { id: 'finishedGoods', label: 'Finished goods', unit: '₹', kind: 'money', min: 0, ph: '150000' },
          { id: 'receivables', label: 'Trade receivables (debtors)', unit: '₹', kind: 'money', min: 0, ph: '200000' },
          { id: 'payables', label: 'Trade payables (creditors)', unit: '₹', kind: 'money', min: 0, ph: '120000' },
          { id: 'otherAssets', label: 'Other current assets', unit: '₹', kind: 'money', min: 0, def: '0' },
          { id: 'otherLiabilities', label: 'Other current liabilities', unit: '₹', kind: 'money', min: 0, def: '0' }] }
      ]
    }
  };
  var ORDER = ['capital', 'budget', 'working'];

  var FIELDS = {};                           // id → def, per module
  ORDER.forEach(function (m) {
    FIELDS[m] = {};
    MODS[m].groups.forEach(function (g) { (g.fields || []).concat(g.more || []).forEach(function (f) { FIELDS[m][f.id] = f; }); });
  });
  function yearField(i) { return { id: 'cf' + i, label: 'Year ' + i, unit: '₹', kind: 'money', neg: true, req: true, ph: '0', cf: true }; }

  /* ───────────── State ───────────── */
  var history = loadHistory();
  var drafts = store.get(DKEY, {}); if (!drafts || typeof drafts !== 'object' || Array.isArray(drafts)) drafts = {};
  var state = { capital: null, budget: null, working: null };       // last valid result per module
  var touched = { capital: {}, budget: {}, working: {} };
  var ui = { page: null, hist: 'all', btab: 'cum', animated: {}, visible: {} };
  var timers = {};

  function loadHistory() {
    var h = store.get(HKEY, null);
    if (Array.isArray(h)) return h.filter(function (x) { return x && MODS[x.module]; });
    if (h) return [];
    var old = store.get('finsight-history-v1', []), map = { 'Cost of Capital': 'capital', 'Capital Budgeting': 'budget', 'Working Capital': 'working' };
    return (old || []).filter(function (x) { return map[x.type]; }).map(function (x) {
      var t = Date.parse(x.date);
      return { id: String(x.id), module: map[x.type], title: x.title, headline: x.headline, details: x.details || [], inputs: null, ts: isNaN(t) ? Date.now() : t, sig: '' };
    });
  }
  function persistHistory() { return store.set(HKEY, history.slice(0, 200)); }

  /* ───────────── Feedback: toast & confirm ───────────── */
  var toastTimer;
  function toast(msg, o) {
    o = o || {};
    var t = $('#toast');
    t.className = 'toast show' + (o.type ? ' ' + o.type : '');
    t.innerHTML = ico(o.type === 'warn' ? 'triangle-alert' : 'circle-check') + '<span>' + esc(msg) + '</span>' + (o.action ? '<button type="button">' + esc(o.action.label) + '</button>' : '');
    if (o.action) $('button', t).onclick = function () { t.classList.remove('show'); o.action.fn(); };
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, o.action ? 6000 : 2800);
  }
  function confirmBox(title, text, okLabel) {
    return new Promise(function (resolve) {
      var d = $('#confirm');
      if (!d.showModal) { resolve(window.confirm(title + '\n' + text)); return; }
      $('#cfTitle').textContent = title; $('#cfText').textContent = text; $('#cfOk').textContent = okLabel || 'Delete';
      d.onclose = function () { resolve(d.returnValue === 'ok'); };
      d.returnValue = 'cancel'; d.showModal();
    });
  }

  /* ───────────── Form generation ───────────── */
  function fieldHTML(f) {
    var id = 'f-' + f.id, ctl;
    if (f.kind === 'select') {
      ctl = '<div class="input select"><select id="' + id + '" data-f="' + f.id + '">' + f.opts.map(function (o) { return '<option value="' + o[0] + '">' + esc(o[1]) + '</option>'; }).join('') + '</select></div>';
    } else if (f.kind === 'stepper') {
      ctl = '<div class="input stepper"><button type="button" data-step="-1" aria-label="One year fewer">' + ico('minus') + '</button><input id="' + id + '" data-f="' + f.id + '" type="text" inputmode="numeric" value="' + (f.def || '') + '"><span class="unit">yrs</span><button type="button" data-step="1" aria-label="One year more">' + ico('plus') + '</button></div>';
    } else {
      ctl = '<div class="input">' + (f.unit === '₹' ? '<span class="adorn">₹</span>' : '') +
        '<input id="' + id + '" data-f="' + f.id + '" type="text" inputmode="decimal" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="next" placeholder="' + esc(f.ph || '') + '" value="' + esc(f.def || '') + '" aria-describedby="' + id + '-m">' +
        (f.neg ? '<button type="button" class="sign" tabindex="-1" data-sign="' + id + '" aria-label="Switch between positive and negative">±</button>' : '') +
        (f.unit && f.unit !== '₹' ? '<span class="unit">' + f.unit + '</span>' : '') + '</div>';
    }
    return '<div class="field' + (f.cf ? ' cf' : '') + '" data-field="' + f.id + '"><label for="' + id + '">' + esc(f.label) + '</label>' + ctl + '<p class="msg" id="' + id + '-m" data-hint="' + esc(f.hint || '') + '">' + esc(f.hint || '') + '</p></div>';
  }
  function groupHTML(g) {
    var body = g.flows ? '<div class="field-grid" id="flowGrid"></div><button type="button" class="btn btn-quiet btn-sm" id="repeatYear">' + ico('copy') + ' Repeat year 1 for every year</button>'
      : '<div class="field-grid">' + g.fields.map(fieldHTML).join('') + '</div>';
    var more = g.more ? '<details class="more"><summary>' + ico('sliders-horizontal') + ' More options<span>' + esc(g.more.map(function (f) { return f.label.toLowerCase(); }).slice(0, 2).join(', ')) + '…</span>' + ico('chevron-down') + '</summary><div class="field-grid">' + g.more.map(fieldHTML).join('') + '</div></details>' : '';
    return '<section class="group" data-group="' + g.id + '"><header><div><h2>' + esc(g.title) + '</h2>' + (g.desc ? '<p>' + esc(g.desc) + '</p>' : '') + '</div>' + (g.status ? '<span class="chip" data-status></span>' : '') + '</header>' + body + more + '</section>';
  }
  function buildForm(mod) {
    $('#form-' + mod).innerHTML = MODS[mod].groups.map(groupHTML).join('') +
      '<div class="form-foot"><p class="live-note">' + ico('sparkles') + 'Results update as you type.</p></div>';
    if (mod === 'budget') buildFlows();
  }

  function yearsNow() {
    var p = F.parseNumber($('#f-projectYears').value);
    return p.value != null ? clamp(Math.floor(p.value), 1, 50) : (+$('#flowGrid').dataset.n || 5);
  }
  function buildFlows() {
    var grid = $('#flowGrid'), n = yearsNow(), old = {};
    $$('.cf input', grid).forEach(function (el) { old[el.id] = el.value; });
    var html = ''; for (var i = 1; i <= n; i++) html += fieldHTML(yearField(i));
    grid.innerHTML = html; grid.dataset.n = n;
    Object.keys(old).forEach(function (k) { var el = document.getElementById(k); if (el) el.value = old[k]; });
  }
  function fieldsOf(mod) {
    var list = Object.keys(FIELDS[mod]).map(function (k) { return FIELDS[mod][k]; });
    if (mod === 'budget') { var n = +$('#flowGrid').dataset.n || 5; for (var i = 1; i <= n; i++) list.push(yearField(i)); }
    return list;
  }

  /* ───────────── Read, validate, display ───────────── */
  function readValues(mod) {
    var vals = {}, bad = {};
    fieldsOf(mod).forEach(function (f) {
      var el = document.getElementById('f-' + f.id); if (!el) return;
      if (f.kind === 'select') { vals[f.id] = el.value; return; }
      var p = F.parseNumber(el.value);
      if (p.invalid) { bad[f.id] = 'Enter a number, for example 1,25,000'; vals[f.id] = null; } else vals[f.id] = p.empty ? null : p.value;
    });
    return { vals: vals, bad: bad };
  }
  function validate(mod, r) {
    var errors = {}, missing = [];
    fieldsOf(mod).forEach(function (f) {
      if (f.show && !f.show(r.vals)) return;
      if (r.bad[f.id]) { errors[f.id] = r.bad[f.id]; return; }
      var v = r.vals[f.id], need = typeof f.req === 'function' ? f.req(r.vals) : !!f.req;
      if (v == null) { if (need) { errors[f.id] = 'Required'; missing.push(f.label); } return; }
      if (f.kind === 'select') return;
      if (f.int && Math.floor(v) !== v) errors[f.id] = 'Use a whole number';
      else if (f.minEx != null && v <= f.minEx) errors[f.id] = 'Must be greater than ' + f.minEx;
      else if (f.min != null && v < f.min) errors[f.id] = f.min === 0 ? 'Cannot be negative' : 'Must be at least ' + f.min;
      else if (f.max != null && v > f.max) errors[f.id] = 'Must be at most ' + f.max;
    });
    return { errors: errors, missing: missing, ok: !Object.keys(errors).length };
  }
  function paintMessages(mod, v, showAll) {
    fieldsOf(mod).forEach(function (f) {
      var wrap = $('#form-' + mod + ' [data-field="' + f.id + '"]'); if (!wrap) return;
      var el = $('input,select', wrap), msg = $('.msg', wrap), err = v.errors[f.id];
      var show = err && (showAll || (touched[mod][f.id] && !(err === 'Required' && el === document.activeElement)));
      wrap.classList.toggle('invalid', !!show);
      if (el) el.setAttribute('aria-invalid', show ? 'true' : 'false');
      msg.textContent = show ? err : msg.dataset.hint;
    });
  }
  function paintVisibility(mod, vals) {
    Object.keys(FIELDS[mod]).forEach(function (id) {
      var f = FIELDS[mod][id]; if (!f.show) return;
      var w = $('#form-' + mod + ' [data-field="' + id + '"]'); if (w) w.hidden = !f.show(vals);
    });
    MODS[mod].groups.forEach(function (g) {
      if (!g.status) return;
      var chip = $('#form-' + mod + ' [data-group="' + g.id + '"] [data-status]'), on = g.status(vals);
      chip.textContent = on ? 'Included' : 'Not used'; chip.classList.toggle('on', on);
    });
  }

  /* ───────────── Update pipeline ───────────── */
  function NeedInput(msg) { this.message = msg; }
  function schedule(mod, delay) { clearTimeout(timers[mod]); timers[mod] = setTimeout(function () { update(mod); }, delay == null ? 70 : delay); }

  function update(mod, opt) {
    opt = opt || {};
    var r = readValues(mod), v = validate(mod, r);
    paintVisibility(mod, r.vals); paintMessages(mod, v, opt.showAll);
    var host = $('#result-' + mod), view = null;
    try {
      if (!v.ok) throw v;
      view = COMPUTE[mod](r.vals);
    } catch (e) {
      state[mod] = null; ui.animated[mod] = false;
      Object.keys(counters).forEach(function (k) { if (k.indexOf(mod + '.') === 0) delete counters[k]; });
      if (e === v) renderEmpty(mod, v, r);
      else if (e instanceof NeedInput) renderEmpty(mod, { errors: {}, missing: [], note: e.message }, r);
      else renderEmpty(mod, { errors: {}, missing: [], note: e.message || 'These inputs could not be calculated.', fail: true }, r);
      refreshPeek(); return null;
    }
    state[mod] = { vals: r.vals, view: view };
    RENDER[mod](host, view);
    ui.animated[mod] = true;
    animateCounts(host);
    watchResult(mod);
    refreshPeek();
    return view;
  }

  /* ───────────── Compute (validated values → view model) ───────────── */
  var COMPUTE = {
    capital: function (v) {
      if (!(pos(v.eqValue) || pos(v.prefValue) || pos(v.debtValue))) throw new NeedInput('Enter the market value of at least one source of capital.');
      var r = F.capitalStructure(v);
      var details = [];
      r.sources.forEach(function (s) { details.push([s.label + ' cost', pct(s.cost)], [s.label + ' weight', pct(s.weight)]); });
      details.push(['Total capital', inr(r.total, 0)]);
      return { r: r, title: 'WACC calculation', headline: pct(r.wacc), details: details, peek: ['WACC', pct(r.wacc)] };
    },
    budget: function (v) {
      var n = +$('#flowGrid').dataset.n, inflows = [];
      for (var i = 1; i <= n; i++) inflows.push(v['cf' + i]);
      var m = F.projectMetrics({ initial: v.investment, rate: v.discountRate / 100, salvage: v.salvage || 0, inflows: inflows, profit: v.annualProfit });
      var irr = m.irrRoots.length ? m.irrRoots.map(function (x) { return pct(x); }).join(' / ') : 'None';
      var details = [['Net present value', inr(m.npv)], ['Payback period', m.payback == null ? 'Not recovered' : num(m.payback) + ' years'],
        ['Discounted payback', m.discountedPayback == null ? 'Not recovered' : num(m.discountedPayback) + ' years'], ['IRR', irr], ['MIRR', m.mirr == null ? '—' : pct(m.mirr)],
        ['Profitability index', num(m.pi)], ['ARR' + (m.profitEstimated ? ' (estimated)' : ''), m.arr == null ? '—' : pct(m.arr)], ['Discount rate', pct(m.rate)]];
      return { m: m, title: 'Project evaluation', headline: inr(m.npv), details: details, peek: ['NPV', inr(m.npv, 0)] };
    },
    working: function (v) {
      var w = F.workingCapital(v);
      var details = [['Inventory holding period', num(w.invDays) + ' days'], ['Debtors collection period', num(w.debDays) + ' days'], ['Creditors payment period', num(w.credDays) + ' days'],
        ['Operating cycle', num(w.operating) + ' days'], ['Cash conversion cycle', num(w.ccc) + ' days'], ['Net working capital', inr(w.nwc)],
        ['Current ratio', w.currentRatio == null ? '—' : num(w.currentRatio)], ['Quick ratio', w.quickRatio == null ? '—' : num(w.quickRatio)]];
      return { w: w, title: 'Working capital cycle', headline: num(w.ccc) + ' days', details: details, peek: ['Cash cycle', num(w.ccc, 1) + ' days'] };
    }
  };

  /* ───────────── Render: shared pieces ───────────── */
  var counters = {};
  var FMT = { pct: function (v) { return pct(v); }, inr: function (v) { return inr(v); }, days: function (v) { return num(v) + ' days'; } };
  function big(key, to, kind, cls) { return '<div class="big num ' + (cls || '') + '" data-count="' + key + '" data-to="' + to + '" data-fmt="' + kind + '">' + FMT[kind](to) + '</div>'; }
  function animateCounts(root) {
    $$('[data-count]', root).forEach(function (el) {
      var key = el.dataset.count, to = +el.dataset.to, fmt = FMT[el.dataset.fmt], st = counters[key] || (counters[key] = { val: 0 });
      cancelAnimationFrame(st.raf);
      var from = st.val;
      if (reduced() || Math.abs(from - to) < 1e-9) { st.val = to; el.textContent = fmt(to); return; }
      var t0 = performance.now(), dur = 650;
      el.textContent = fmt(from);
      (function step(now) {
        var p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 3);
        st.val = from + (to - from) * e; el.textContent = fmt(p < 1 ? st.val : to);
        if (p < 1) st.raf = requestAnimationFrame(step); else st.val = to;
      })(t0);
    });
  }
  function head(mod, live) { return '<div class="r-head"><h2>' + MODS[mod].title + '</h2>' + (live ? '<span class="live"><i></i>Live</span>' : '') + '</div>'; }
  function tile(l, v, sub, cls) { return '<div class="tile ' + (cls || '') + '"><span class="t-l">' + l + '</span><b class="t-v num">' + v + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</div>'; }
  function note(kind, text) { return '<li class="n-' + kind + '">' + ico(kind === 'warn' ? 'triangle-alert' : 'info') + '<span>' + text + '</span></li>'; }
  function actions(mod) {
    return '<div class="r-actions"><button type="button" class="btn btn-primary" data-save="' + mod + '">' + ico('bookmark-plus') + ' Save to history</button>' +
      '<button type="button" class="btn btn-soft" data-copy="' + mod + '">' + ico('copy') + ' Copy</button>' +
      '<button type="button" class="btn btn-quiet" data-csv="' + mod + '">' + ico('download') + ' CSV</button>' +
      '<button type="button" class="btn btn-quiet btn-icon" data-print aria-label="Print or save as PDF">' + ico('printer') + '</button></div>';
  }
  function tabs(items, active, attr) {
    return '<div class="seg" role="tablist">' + items.map(function (t) { return '<button type="button" role="tab" aria-selected="' + (t[0] === active) + '" ' + attr + '="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>';
  }

  function renderEmpty(mod, v, r) {
    var host = $('#result-' + mod), pristine = !isDirty(mod);
    var body;
    if (v.fail) body = '<h3>Can’t calculate yet</h3><p>' + esc(v.note) + '</p>';
    else if (v.note) body = '<h3>Almost there</h3><p>' + esc(v.note) + '</p>';
    else {
      var bad = Object.keys(v.errors).filter(function (k) { return v.errors[k] !== 'Required'; }).map(function (k) { return FIELDS[mod][k] ? FIELDS[mod][k].label + ': ' + v.errors[k] : (k.indexOf('cf') === 0 ? 'Year ' + k.slice(2) + ': ' + v.errors[k] : k); });
      body = '<h3>' + (v.missing.length ? 'Still needed' : 'Check your inputs') + '</h3>' +
        (v.missing.length ? '<ul class="chips">' + v.missing.slice(0, 6).map(function (m) { return '<li>' + esc(m) + '</li>'; }).join('') + (v.missing.length > 6 ? '<li>+' + (v.missing.length - 6) + ' more</li>' : '') + '</ul>' : '') +
        (bad.length ? '<ul class="bad-list">' + bad.slice(0, 4).map(function (m) { return '<li>' + esc(m) + '</li>'; }).join('') + '</ul>' : '');
    }
    host.innerHTML = head(mod, false) + '<div class="empty"><div class="empty-ico">' + ico(MODS[mod].icon) + '</div>' + body +
      (pristine || v.note ? '<button type="button" class="btn btn-soft" data-sample="' + mod + '">' + ico('sparkles') + ' Load sample data</button>' : '') + '</div>';
  }
  function isDirty(mod) {
    return fieldsOf(mod).some(function (f) { var el = document.getElementById('f-' + f.id); return el && el.value !== (f.def || '') && f.kind !== 'select'; });
  }

  /* ───────────── Render: Cost of capital ───────────── */
  var CAPCOL = { equity: 'var(--c-eq)', pref: 'var(--c-pf)', debt: 'var(--c-db)' };
  function renderCapital(host, view) {
    var r = view.r, words = F.compactINR(r.total);
    var rows = r.sources.map(function (s) {
      return '<li><i style="background:' + CAPCOL[s.key] + '"></i><div class="lg-top"><b>' + s.label + '</b><b class="num">' + pct(s.cost) + '</b></div>' +
        '<small>' + esc(s.how) + '</small><small class="num">' + pct(s.weight, 1) + ' of capital · adds ' + pct(s.contribution) + '</small></li>';
    }).join('');
    var bar = r.wacc > 0 && r.sources.every(function (s) { return s.contribution >= 0; })
      ? '<div class="build"><p>How the ' + pct(r.wacc) + ' is built</p><div class="stackbar" role="img" aria-label="Contribution of each source to WACC">' +
      r.sources.map(function (s) { return '<span style="flex:' + (s.contribution * 1000) + ';background:' + CAPCOL[s.key] + '" title="' + s.label + ': ' + pct(s.contribution) + '"></span>'; }).join('') + '</div></div>' : '';
    var notes = r.notes.map(function (n) { return note('warn', esc(n)); }).join('');
    if (r.shift10 != null) notes += note('info', 'Moving 10 points of capital from equity to debt would change WACC by about <b>' + num(r.shift10 * 100) + ' points</b> if the costs stayed the same. In practice both rise as borrowing increases.');
    host.innerHTML = head('capital', true) +
      '<div class="r-hero"><p class="r-label">Weighted average cost of capital</p>' + big('capital.wacc', r.wacc, 'pct') + '<p class="r-sub num">' + inr(r.total, 0) + ' of capital' + (words ? ' · about ' + words : '') + '</p></div>' +
      '<div class="donut-row"><div class="donut" id="donutCap"></div><ul class="legend">' + rows + '</ul></div>' + bar +
      (notes ? '<ul class="notes">' + notes + '</ul>' : '') + actions('capital');
    C.donut($('#donutCap'), { slices: r.sources.map(function (s) { return { id: s.key, label: s.label + ' ' + pct(s.weight, 1), value: s.value, color: CAPCOL[s.key] }; }), center: [r.sources.length + (r.sources.length === 1 ? ' source' : ' sources'), 'by market value'], animate: !ui.animated.capital, label: 'Capital mix by market value' });
  }

  /* ───────────── Render: Capital budgeting ───────────── */
  function renderBudget(host, view) {
    var m = view.m, tol = 0.005, roots = m.irrRoots, good = m.npv > tol, flat = Math.abs(m.npv) <= tol;
    var verdict = flat ? ['warn', 'Break-even', 'Earns exactly the required return.'] : good ? ['good', 'Worth doing', 'Adds ' + inr(m.npv) + ' of value at ' + pct(m.rate) + '.'] : ['bad', 'Not worth doing', 'Falls ' + inr(-m.npv) + ' short of the required ' + pct(m.rate) + '.'];
    var irrV, irrS = '', irrC = '';
    if (roots.length === 1) { irrV = pct(roots[0]); var d = (roots[0] - m.rate) * 100; irrS = d >= 0 ? num(d) + ' pts above the required return' : num(-d) + ' pts below the required return'; irrC = d >= 0 ? 'good' : 'bad'; }
    else if (roots.length > 1) { irrV = roots.slice(0, 3).map(function (x) { return pct(x, 1); }).join(' · '); irrS = 'Several IRRs. Rely on NPV.'; irrC = 'warn'; }
    else { irrV = 'None'; irrS = 'No rate sets NPV to zero'; irrC = 'warn'; }
    var notes = '';
    if (roots.length > 1) notes += note('warn', 'The cash flows change sign more than once, so there are <b>' + roots.length + ' IRRs</b>. IRR is not a reliable guide here; use NPV or MIRR.');
    else if (roots.length === 1 && (roots[0] > m.rate) !== good && !flat) notes += note('warn', 'NPV and IRR disagree for these cash flows. NPV is the more reliable test.');
    if (m.payback == null) notes += note('warn', 'The investment is not recovered within the project life, even before discounting.');
    else if (m.discountedPayback == null) notes += note('info', 'The project pays back, but not once cash flows are discounted at ' + pct(m.rate) + '.');
    if (m.salvage > 0) notes += note('info', 'Salvage of ' + inr(m.salvage) + ' is included in year ' + m.flows.length + '.');
    host.innerHTML = head('budget', true) +
      '<div class="r-hero"><p class="r-label">Net present value</p>' + big('budget.npv', m.npv, 'inr', m.npv < -tol ? 'neg' : m.npv > tol ? 'pos' : '') +
      '<p class="verdict ' + verdict[0] + '"><b>' + verdict[1] + '</b><span>' + verdict[2] + '</span></p></div>' +
      '<div class="tiles">' +
      tile('Payback', m.payback == null ? 'Not recovered' : num(m.payback) + ' yrs', m.payback == null ? 'Within the project life' : 'Recovered in year ' + Math.ceil(m.payback - 1e-9)) +
      tile('Discounted payback', m.discountedPayback == null ? 'Not recovered' : num(m.discountedPayback) + ' yrs', m.discountedPayback == null ? 'At ' + pct(m.rate) : 'Recovered in year ' + Math.ceil(m.discountedPayback - 1e-9)) +
      tile('IRR', irrV, irrS, irrC) +
      tile('Modified IRR', m.mirr == null ? '—' : pct(m.mirr), 'Reinvested at ' + pct(m.rate)) +
      tile('Profitability index', num(m.pi), 'PV of inflows ' + (F.compactINR(m.pvInflows) || inr(m.pvInflows, 0)), m.pi >= 1 ? 'good' : 'bad') +
      tile('ARR' + (m.profitEstimated ? ' (est.)' : ''), m.arr == null ? '—' : pct(m.arr), m.profitEstimated ? 'Cash inflow less depreciation' : 'On average investment') + '</div>' +
      '<div class="chart-card">' + tabs([['cum', 'Cumulative cash'], ['npv', 'NPV profile'], ['flows', 'Yearly cash']], ui.btab, 'data-btab') + '<div id="bchart"></div></div>' +
      (notes ? '<ul class="notes">' + notes + '</ul>' : '') + actions('budget');
    drawBudgetChart(m, !ui.animated.budget);
  }
  function drawBudgetChart(m, animate) {
    var el = $('#bchart'); if (!el) return;
    var n = m.flows.length, yrs = []; for (var i = 0; i <= n; i++) yrs.push(i);
    var money = function (v) { return F.compactINR(v, true) || '₹0'; };
    el.innerHTML = '';
    if (ui.btab === 'flows') {
      var extra = m.flows.map(function (x, i) { return i === n - 1 ? m.salvage : 0; });
      C.bars(el, { labels: m.flows.map(function (x, i) { return 'Y' + (i + 1); }), values: m.flows, extra: extra, extraLabel: 'Salvage', color: 'var(--accent)', yFormat: money, tipFormat: function (v) { return inr(v); }, label: 'Yearly cash flows' });
    } else if (ui.btab === 'npv') {
      var p = m.profile, vl = [{ x: m.rate, label: 'Required ' + pct(m.rate, 1), color: 'var(--ink-3)' }];
      C.line(el, { xs: p.map(function (q) { return q.x; }), series: [{ name: 'NPV', color: 'var(--accent)', values: p.map(function (q) { return q.y; }), area: true }],
        xFormat: function (v) { return Math.round(v * 100) + '%'; }, yFormat: money, tipTitle: function (x) { return 'Discount rate ' + pct(x, 1); }, tipFormat: function (v) { return inr(v); },
        vlines: vl, points: m.irrRoots.map(function (x) { return { x: x, y: 0, color: 'var(--accent)' }; }), animate: animate, label: 'NPV against discount rate', xTitle: 'Discount rate' });
    } else {
      var pts = [];
      if (m.payback != null) pts.push({ x: m.payback, y: 0, color: 'var(--ink-3)' });
      if (m.discountedPayback != null) pts.push({ x: m.discountedPayback, y: 0, color: 'var(--accent)' });
      C.line(el, { xs: yrs, xTicks: n <= 12 ? yrs : undefined, series: [{ name: 'Cumulative cash', color: 'var(--ink-3)', values: m.cumulative, dashed: true }, { name: 'Discounted', color: 'var(--accent)', values: m.discountedCumulative, area: true }],
        xFormat: function (v) { return 'Y' + v; }, yFormat: money, tipTitle: function (x) { return x === 0 ? 'Start' : 'End of year ' + x; }, tipFormat: function (v) { return inr(v); }, points: pts, animate: animate, label: 'Cumulative cash position by year' });
    }
  }

  /* ───────────── Render: Working capital ───────────── */
  function renderWorking(host, view) {
    var w = view.w, d = w.days, months = w.ccc / (d / 12);
    var tied = w.ccc > 0.005;
    var notes = '', stages = [['stock', w.invDays], ['debtors', w.debDays]].sort(function (a, b) { return b[1] - a[1]; });
    notes += tied ? note('info', 'The longest stage is <b>' + stages[0][0] + ' (' + num(stages[0][1], 1) + ' days)</b>, so that is the biggest lever. Paying suppliers later also shortens the cycle, but weigh early-payment discounts and supplier relationships.')
      : note('info', 'Suppliers fund the whole cycle. Keep their terms reliable and watch for stock-outs.');
    [['Inventory', w.invDays], ['Debtors', w.debDays], ['Creditors', w.credDays]].forEach(function (p) { if (p[1] > d) notes += note('warn', p[0] + ' period is longer than a year. Check that you used annual figures and average balances.'); });
    var invSub = w.component ? 'Raw ' + num(w.rmDays, 1) + ' · WIP ' + num(w.wipDays, 1) + ' · FG ' + num(w.fgDays, 1) : (w.invTurn ? 'Stock turns ' + num(w.invTurn, 1) + '× a year' : '');
    host.innerHTML = head('working', true) +
      '<div class="r-hero"><p class="r-label">Cash conversion cycle</p>' + big('working.ccc', w.ccc, 'days', w.ccc < -0.005 ? 'pos' : '') +
      '<p class="verdict ' + (tied ? 'warn' : 'good') + '"><b>' + (tied ? 'Cash is tied up' : 'Suppliers fund the cycle') + '</b><span>' + (tied ? 'About ' + num(months, 1) + ' months between paying suppliers and collecting from customers.' : 'Cash comes in before suppliers are paid.') + '</span></p></div>' +
      '<div class="chart-card"><div id="cycleChart"></div></div>' +
      '<div class="tiles">' +
      tile('Inventory period', num(w.invDays) + ' days', invSub) + tile('Debtors period', num(w.debDays) + ' days', w.debTurn ? 'Collected ' + num(w.debTurn, 1) + '× a year' : '') +
      tile('Creditors period', num(w.credDays) + ' days', w.credTurn ? 'Paid ' + num(w.credTurn, 1) + '× a year' : '') + tile('Operating cycle', num(w.operating) + ' days', 'Stock + debtors') +
      tile('Net working capital', inr(w.nwc), 'CA ' + (F.compactINR(w.ca) || inr(w.ca, 0)) + ' · CL ' + (F.compactINR(w.cl) || inr(w.cl, 0)), w.nwc < 0 ? 'warn' : '') +
      tile('Current ratio', w.currentRatio == null ? '—' : num(w.currentRatio), w.currentRatio == null ? 'No current liabilities' : 'Quick ratio ' + num(w.quickRatio)) + '</div>' +
      '<ul class="notes">' + notes + '</ul>' + actions('working');
    C.cycle($('#cycleChart'), { inv: w.invDays, deb: w.debDays, cred: w.credDays, ccc: w.ccc, fmt: function (v) { return num(v, 1); } });
  }
  var RENDER = { capital: renderCapital, budget: renderBudget, working: renderWorking };

  /* ───────────── Results: save, copy, peek ───────────── */
  function captureRaw(mod) {
    var o = {}; $$('#form-' + mod + ' [data-f]').forEach(function (el) { o[el.dataset.f] = el.value; });
    $$('#form-' + mod + ' .cf input').forEach(function (el) { o[el.dataset.f] = el.value; });
    return o;
  }
  function applyRaw(mod, raw) {
    if (mod === 'budget' && raw.projectYears != null) { $('#f-projectYears').value = raw.projectYears; buildFlows(); }
    Object.keys(raw).forEach(function (k) {
      var el = document.getElementById('f-' + k); if (!el) return;
      var f = FIELDS[mod][k] || (/^cf\d+$/.test(k) ? yearField(+k.slice(2)) : null);
      el.value = raw[k]; if (f && f.kind === 'money') groupDigits(el);
    });
    touched[mod] = {}; saveDraft(mod); update(mod);
  }
  function saveResult(mod) {
    var s = state[mod];
    if (!s) { update(mod, { showAll: true }); toast('Complete the highlighted inputs first.', { type: 'warn' }); var bad = $('#form-' + mod + ' .invalid input, #form-' + mod + ' .invalid select'); if (bad) bad.focus(); return; }
    var inputs = captureRaw(mod), sig = JSON.stringify(inputs), last = history.filter(function (h) { return h.module === mod; })[0];
    if (last && last.sig === sig) { toast('This result is already in History.'); return; }
    history.unshift({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), module: mod, title: s.view.title, headline: s.view.headline, details: s.view.details, inputs: inputs, ts: Date.now(), sig: sig });
    var stored = persistHistory(); renderHistory(); renderLast();
    if (!stored) { toast('Saved for this session only. Your browser is blocking local storage.', { type: 'warn' }); return; }
    toast('Saved to History.', { action: { label: 'View', fn: function () { location.hash = '#history'; } } });
  }
  function summaryText(mod) {
    var s = state[mod]; if (!s) return '';
    return 'Ledgerline · ' + MODS[mod].title + '\n' + s.view.title + ': ' + s.view.headline + '\n\n' + s.view.details.map(function (d) { return d[0] + ': ' + d[1]; }).join('\n');
  }
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (res, rej) {
      var t = document.createElement('textarea'); t.value = text; t.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(t); t.select();
      try { document.execCommand('copy') ? res() : rej(); } catch (e) { rej(e); } t.remove();
    });
  }

  var io = null;
  function watchResult(mod) {
    if (!('IntersectionObserver' in window)) return;
    if (!io) io = new IntersectionObserver(function (es) { es.forEach(function (e) { ui.visible[e.target.dataset.mod] = e.isIntersecting; }); refreshPeek(); }, { rootMargin: '0px 0px -80px 0px' });
    var c = $('#result-' + mod); c.dataset.mod = mod; io.observe(c);
  }
  function refreshPeek() {
    var p = $('#peek'), mod = ui.page, s = state[mod];
    var show = ORDER.indexOf(mod) > -1 && s && ui.visible[mod] === false;
    p.hidden = !show;
    if (show) { $('.pk-l', p).textContent = s.view.peek[0]; $('.pk-v', p).textContent = s.view.peek[1]; p.dataset.module = mod; }
  }

  /* ───────────── Inputs: drafts, formatting, events ───────────── */
  var GROUP = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 6 });
  function groupDigits(el) { var p = F.parseNumber(el.value); if (p.value != null) el.value = GROUP.format(p.value); }
  function saveDraft(mod) { clearTimeout(timers['d' + mod]); timers['d' + mod] = setTimeout(function () { drafts[mod] = captureRaw(mod); store.set(DKEY, drafts); }, 250); }

  function wireForm(mod) {
    var form = $('#form-' + mod);
    form.addEventListener('input', function (e) {
      var el = e.target, id = el.dataset.f; if (!id) return;
      if (id === 'projectYears') { clearTimeout(timers.yrs); timers.yrs = setTimeout(function () { buildFlows(); update('budget'); }, 250); }
      touched[mod][id] = true; saveDraft(mod); schedule(mod);
    });
    form.addEventListener('change', function (e) { if (e.target.tagName === 'SELECT') { touched[mod][e.target.dataset.f] = true; saveDraft(mod); schedule(mod, 0); } });
    form.addEventListener('focusout', function (e) {
      var el = e.target, id = el.dataset && el.dataset.f; if (!id) return;
      touched[mod][id] = true;
      var f = FIELDS[mod][id] || (/^cf\d+$/.test(id) ? yearField(1) : null);
      if (f && f.kind === 'money') groupDigits(el);
      if (id === 'projectYears') { var y = yearsNow(); el.value = y; buildFlows(); }
      saveDraft(mod); update(mod);
    });
    form.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' || e.target.tagName !== 'INPUT') return;
      e.preventDefault();
      var all = $$('input:not([type=hidden])', form).filter(function (x) { return !x.closest('[hidden]') && x.offsetParent !== null; }), i = all.indexOf(e.target);
      if (i > -1 && i < all.length - 1) all[i + 1].focus(); else { e.target.blur(); saveResult(mod); }
    });
    form.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.sign) {
        var el = document.getElementById(b.dataset.sign), v = el.value.trim();
        el.value = v.charAt(0) === '-' || v.charAt(0) === '−' ? v.slice(1) : '-' + v; el.focus();
        el.dispatchEvent(new Event('input', { bubbles: true }));
      } else if (b.dataset.step) {
        var y = $('#f-projectYears'); y.value = clamp(yearsNow() + (+b.dataset.step), 1, 50); touched.budget.projectYears = true;
        buildFlows(); saveDraft('budget'); update('budget');
      } else if (b.id === 'repeatYear') {
        var first = $('#f-cf1').value; $$('.cf input', form).forEach(function (el) { el.value = first; }); saveDraft('budget'); update('budget');
        toast('Year 1 copied to every year.');
      }
    });
    form.addEventListener('paste', function (e) {
      var el = e.target; if (!el.closest || !el.closest('.cf')) return;
      var text = (e.clipboardData || window.clipboardData).getData('text'), parts = text.split(/[\n\r\t;]+/).map(function (s) { return s.trim(); }).filter(Boolean);
      if (parts.length < 2) return;
      e.preventDefault();
      var start = +el.dataset.f.slice(2), need = Math.min(50, start - 1 + parts.length);
      if (need > yearsNow()) { $('#f-projectYears').value = need; buildFlows(); }
      parts.forEach(function (p, i) { var t = document.getElementById('f-cf' + (start + i)); if (t) { t.value = p; groupDigits(t); } });
      saveDraft('budget'); update('budget'); toast('Pasted ' + parts.length + ' values into the cash flows.');
    });
  }

  /* ───────────── Samples & reset ───────────── */
  function loadSample(mod) {
    var s = MODS[mod].sample, raw = {};
    Object.keys(s).forEach(function (k) { raw[k] = String(s[k]); });
    resetFields(mod, true); applyRaw(mod, raw);
  }
  function resetFields(mod, quiet) {
    $$('#form-' + mod + ' [data-f]').forEach(function (el) {
      var f = FIELDS[mod][el.dataset.f]; if (!f) return;
      if (f.kind === 'select') el.selectedIndex = 0; else el.value = f.def || '';
    });
    if (mod === 'budget') buildFlows();
    touched[mod] = {}; if (!quiet) { saveDraft(mod); update(mod); }
  }
  function doReset(mod) {
    var before = captureRaw(mod);
    resetFields(mod); toast('Inputs cleared.', { action: { label: 'Undo', fn: function () { applyRaw(mod, before); } } });
  }

  /* ───────────── History page ───────────── */
  function when(ts) {
    var s = (Date.now() - ts) / 1000;
    if (s < 60) return 'Just now'; if (s < 3600) return Math.floor(s / 60) + ' min ago'; if (s < 86400) return Math.floor(s / 3600) + ' h ago';
    return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }).format(ts);
  }
  function renderHistory() {
    var count = history.length, nb = $('#navCount'); nb.hidden = !count; nb.textContent = count;
    var f = [['all', 'All', count]].concat(ORDER.map(function (m) { return [m, MODS[m].title, history.filter(function (h) { return h.module === m; }).length]; }));
    $('#histFilters').innerHTML = f.map(function (x) { return '<button type="button" role="tab" aria-selected="' + (ui.hist === x[0]) + '" data-hf="' + x[0] + '">' + x[1] + '<span>' + x[2] + '</span></button>'; }).join('');
    var list = history.filter(function (h) { return ui.hist === 'all' || h.module === ui.hist; }), host = $('#historyList');
    if (!list.length) {
      host.innerHTML = '<div class="card empty hist-empty"><div class="empty-ico">' + ico('history') + '</div><h3>' + (count ? 'Nothing here yet' : 'No saved results yet') + '</h3><p>' + (count ? 'Save a result from this calculator and it will appear here.' : 'Use “Save to history” on any result to keep it for later.') + '</p><a class="btn btn-soft" href="#capital">Open a calculator</a></div>';
      return;
    }
    host.innerHTML = list.map(function (h) {
      return '<article class="hist" data-module="' + h.module + '"><div class="h-ico">' + ico(MODS[h.module].icon) + '</div>' +
        '<div class="h-main"><h3>' + esc(h.title) + '</h3><p>' + MODS[h.module].title + ' · <time>' + esc(when(h.ts)) + '</time></p></div>' +
        '<div class="h-val num">' + esc(h.headline) + '</div>' +
        '<details class="h-more"><summary>Breakdown' + ico('chevron-down') + '</summary><dl>' + (h.details || []).map(function (d) { return '<div><dt>' + esc(d[0]) + '</dt><dd class="num">' + esc(d[1]) + '</dd></div>'; }).join('') + '</dl></details>' +
        '<div class="h-act">' + (h.inputs ? '<button type="button" class="btn btn-soft btn-sm" data-load="' + h.id + '">' + ico('undo-2') + ' Reopen inputs</button>' : '') + '<button type="button" class="btn btn-quiet btn-sm" data-del="' + h.id + '">' + ico('trash-2') + ' Delete</button></div></article>';
    }).join('');
  }
  function renderLast() {}
  function exportCsv() {
    if (!history.length) { toast('There is nothing to export yet.', { type: 'warn' }); return; }
    var q = function (s) { return '"' + String(s).replace(/"/g, '""') + '"'; };
    var rows = [['Date', 'Calculator', 'Result', 'Headline', 'Breakdown']].concat(history.map(function (h) {
      return [new Date(h.ts).toLocaleString('en-IN'), MODS[h.module].title, h.title, h.headline, (h.details || []).map(function (d) { return d[0] + ' = ' + d[1]; }).join('; ')];
    }));
    var blob = new Blob(['\ufeff' + rows.map(function (r) { return r.map(q).join(','); }).join('\r\n')], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'ledgerline-history.csv'; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500); toast('History exported.');
  }

  /* ───────────── Router ───────────── */
  var PAGES = { overview: ['Overview', 'Latest results across all models.'], capital: [MODS.capital.title, MODS.capital.sub], budget: [MODS.budget.title, MODS.budget.sub], working: [MODS.working.title, MODS.working.sub], compare: ['Project Comparison', 'Compare saved capital budgeting projects.'], history: ['Calculation History', 'Saved on this device only.'], settings: ['Settings', 'Appearance and local data.'] };
  function route(first) {
    var id = (location.hash || '#overview').slice(1); if (!PAGES[id]) id = 'overview';
    if (ui.page === id) return;
    ui.page = id;
    $$('.page').forEach(function (p) { p.hidden = p.id !== 'page-' + id; });
    $$('[data-nav]').forEach(function (a) { var on = a.dataset.nav === id; a.classList.toggle('active', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    var accent = $('#page-' + id).dataset.module; document.body.dataset.module = accent;
    $('#pageTitle').textContent = PAGES[id][0]; $('#pageSub').textContent = PAGES[id][1];
    document.title = (id === 'overview' ? '' : PAGES[id][0] + ' · ') + 'Ledgerline';
    window.scrollTo(0, 0);
    if (!first) $('#pageTitle').focus({ preventScroll: true });
    if (ORDER.indexOf(id) > -1) update(id); else if (id === 'history') renderHistory(); else if (id === 'overview') renderOverview(); else if (id === 'compare') renderCompare(); else if (id === 'settings') renderSettings();
    refreshPeek();
  }


  /* ───────────── Ledgerline additions: tabs, overview, comparison, settings, CSV ───────────── */
  function setView(mod, v) {
    var p = $('#page-' + mod); if (!p || !p.dataset.view) return;
    p.dataset.view = v;
    $$('[data-ptab]', p).forEach(function (b) { b.setAttribute('aria-selected', b.dataset.ptab === v); });
    var ref = $('.reference', p); if (ref) ref.open = v === 'explain';
    if (v === 'results') update(mod);
  }
  function download(name, text, type) {
    var blob = new Blob(['\ufeff' + text], { type: type || 'text/csv;charset=utf-8' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function csvRows(rows) { var q = function (s) { return '"' + String(s == null ? '' : s).replace(/"/g, '""') + '"'; }; return rows.map(function (r) { return r.map(q).join(','); }).join('\r\n'); }
  function exportModelCsv(mod) {
    var s = state[mod]; if (!s) { toast('Complete the inputs before exporting.', { type: 'warn' }); return; }
    var raw = captureRaw(mod), rows = [['Section', 'Field', 'Value', 'Unit']];
    fieldsOf(mod).forEach(function (f) {
      var el = document.getElementById('f-' + f.id); if (!el || (f.show && !f.show(s.vals))) return;
      var val = f.kind === 'select' ? el.options[el.selectedIndex].text : raw[f.id];
      if (val !== '' && val != null) rows.push(['Input', f.label, val, f.unit || '']);
    });
    rows.push(['Result', s.view.title, s.view.headline, '']);
    s.view.details.forEach(function (d) { rows.push(['Result', d[0], d[1], '']); });
    download('ledgerline-' + mod + '.csv', csvRows(rows)); toast('CSV exported.');
  }
  function extraClick(b) {
    var d = b.dataset;
    if (d.ptab) { setView(ui.page, d.ptab); return true; }
    if (d.csv) { exportModelCsv(d.csv); return true; }
    if (b.hasAttribute('data-cmp-csv')) { exportCompareCsv(); return true; }
    if (d.themeSet) { setTheme(d.themeSet, true); renderSettings(); return true; }
    if (d.clearDrafts) { drafts = {}; store.set(DKEY, drafts); toast('Saved drafts cleared. Reload to see empty forms.'); return true; }
    if (d.eraseAll) {
      confirmBox('Erase all Ledgerline data?', 'This removes drafts and every saved result from this browser. It cannot be undone.', 'Erase').then(function (ok) {
        if (!ok) return; history = []; drafts = {}; persistHistory(); store.set(DKEY, drafts); ORDER.forEach(function (m) { resetFields(m); }); renderHistory(); renderSettings(); toast('All data erased.');
      }); return true;
    }
    return false;
  }
  function wireExtras() {
    $('#cmpBody').addEventListener('change', function (e) {
      if (e.target.dataset.cmpPick) { var i = cmp.off.indexOf(e.target.dataset.cmpPick); if (e.target.checked && i > -1) cmp.off.splice(i, 1); else if (!e.target.checked && i < 0) cmp.off.push(e.target.dataset.cmpPick); renderCompare(); }
      if (e.target.id === 'cmpCrit') { cmp.crit = e.target.value; renderCompare(); }
    });
    $$('.ptabs').forEach(function (bar) {
      bar.addEventListener('keydown', function (e) {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        var bs = $$('button', bar), i = bs.indexOf(document.activeElement); if (i < 0) return;
        var n = bs[(i + (e.key === 'ArrowRight' ? 1 : bs.length - 1)) % bs.length]; n.focus(); n.click();
      });
    });
  }

  /* Overview — live results from each model's current valid inputs */
  function renderOverview() {
    var c = state.capital && state.capital.view.r, b = state.budget && state.budget.view.m, w = state.working && state.working.view.w;
    var kpi = function (l, v, sub, href, mod) { return '<a class="kpi" href="#' + href + '" data-module="' + mod + '"><span>' + l + '</span><b class="num">' + v + '</b><small>' + sub + '</small></a>'; };
    var none = 'No valid inputs yet';
    var irr = !b ? null : b.irrRoots.length === 1 ? pct(b.irrRoots[0]) : b.irrRoots.length > 1 ? 'Multiple (' + b.irrRoots.length + ')' : 'None';
    $('#kpiGrid').innerHTML =
      kpi('WACC', c ? pct(c.wacc) : '—', c ? inr(c.total, 0) + ' of capital' : none, 'capital', 'capital') +
      kpi('NPV', b ? inr(b.npv) : '—', b ? 'at ' + pct(b.rate) : none, 'budget', 'budget') +
      kpi('IRR', b ? irr : '—', b ? (b.irrRoots.length > 1 ? 'Rely on NPV or MIRR' : 'Required ' + pct(b.rate)) : none, 'budget', 'budget') +
      kpi('MIRR', b ? (b.mirr == null ? 'Not defined' : pct(b.mirr)) : '—', b ? 'Reinvested at ' + pct(b.rate) : none, 'budget', 'budget') +
      kpi('Net working capital', w ? inr(w.nwc) : '—', w ? 'CA less CL' : none, 'working', 'working') +
      kpi('Cash conversion cycle', w ? num(w.ccc) + ' days' : '—', w ? 'Operating cycle ' + num(w.operating) + ' days' : none, 'working', 'working');
    var empty = function (t, href) { return '<p class="muted">' + t + ' <a href="#' + href + '">Open model</a></p>'; };
    $('#ovCap').innerHTML = c ? '<div class="donut" id="ovDonut"></div>' : empty('No cost of capital calculation yet.', 'capital');
    if (c) C.donut($('#ovDonut'), { slices: c.sources.map(function (s) { return { id: s.key, label: s.label + ' ' + pct(s.weight, 1), value: s.value, color: CAPCOL[s.key] }; }), center: [pct(c.wacc), 'WACC'], animate: false, label: 'Capital mix by market value' });
    $('#ovBud').innerHTML = b ? '<div id="ovBars"></div>' : empty('No capital budgeting calculation yet.', 'budget');
    if (b) C.bars($('#ovBars'), { labels: b.flows.map(function (x, i) { return 'Y' + (i + 1); }), values: b.flows, extra: b.flows.map(function (x, i) { return i === b.flows.length - 1 ? b.salvage : 0; }), extraLabel: 'Residual value', color: 'var(--bud)', yFormat: function (v) { return F.compactINR(v, true) || '₹0'; }, tipFormat: function (v) { return inr(v); }, label: 'Yearly cash flows including residual value' });
    $('#ovWc').innerHTML = w ? '<div id="ovCycle"></div>' : empty('No working capital calculation yet.', 'working');
    if (w) C.cycle($('#ovCycle'), { inv: w.invDays, deb: w.debDays, cred: w.credDays, ccc: w.ccc, fmt: function (v) { return num(v, 1); } });
    var row = function (l, v) { return '<div><dt>' + l + '</dt><dd class="num">' + v + '</dd></div>'; }, ind = '';
    if (b) ind += row('Payback', b.payback == null ? 'Not recovered' : num(b.payback) + ' yrs') + row('Discounted payback', b.discountedPayback == null ? 'Not recovered' : num(b.discountedPayback) + ' yrs') + row('Profitability index', num(b.pi)) + row('ARR' + (b.profitEstimated ? ' (estimated)' : ''), b.arr == null ? '—' : pct(b.arr));
    if (w) ind += row('Current ratio', w.currentRatio == null ? '—' : num(w.currentRatio)) + row('Quick ratio', w.quickRatio == null ? '—' : num(w.quickRatio));
    $('#ovInd').innerHTML = ind || '<p class="muted">Indicators appear once a model has valid inputs.</p>';
    $('#ovAct').innerHTML = history.slice(0, 5).map(function (h) { return '<li><span>' + esc(MODS[h.module].title) + ' · ' + esc(h.title) + '</span><b class="num">' + esc(h.headline) + '</b><time>' + esc(when(h.ts)) + '</time></li>'; }).join('') || '<li class="muted">Nothing saved yet. Use “Save to history” on a result.</li>';
  }

  /* Project comparison — metrics recomputed from saved inputs with the same engine */
  var cmp = { off: [], crit: 'npv' };
  function metricsFromRaw(raw) {
    var g = function (k) { var p = F.parseNumber(raw[k]); return p.value != null ? p.value : null; };
    var n = Math.floor(g('projectYears')), inflows = [];
    for (var i = 1; i <= n; i++) { var v = g('cf' + i); if (v == null) throw new Error('missing'); inflows.push(v); }
    if (g('investment') == null || g('discountRate') == null) throw new Error('missing');
    return F.projectMetrics({ initial: g('investment'), rate: g('discountRate') / 100, salvage: g('salvage') || 0, inflows: inflows, profit: g('annualProfit') });
  }
  function projectList() {
    var out = [];
    history.filter(function (h) { return h.module === 'budget' && h.inputs; }).forEach(function (h) { try { out.push({ h: h, m: metricsFromRaw(h.inputs) }); } catch (e) {} });
    out.forEach(function (p, i) { p.label = 'Project ' + (out.length - i) + ' · ' + inr(p.m.initial, 0) + ' · ' + p.m.flows.length + ' yrs'; });
    return out;
  }
  var CRIT = {
    npv: ['Highest NPV', function (m) { return m.npv; }, 1],
    pi: ['Highest profitability index', function (m) { return m.pi; }, 1],
    mirr: ['Highest MIRR', function (m) { return m.mirr; }, 1],
    irr: ['Highest IRR (single-IRR projects only)', function (m) { return m.irrRoots.length === 1 ? m.irrRoots[0] : null; }, 1],
    payback: ['Shortest payback', function (m) { return m.payback; }, -1],
    dpb: ['Shortest discounted payback', function (m) { return m.discountedPayback; }, -1]
  };
  function rankedProjects(list) {
    var c = CRIT[cmp.crit], best = null;
    list.forEach(function (p) { var v = c[1](p.m); if (v != null && isFinite(v) && (best == null || (v - best.v) * c[2] > 0)) best = { p: p, v: v }; });
    return best;
  }
  function renderCompare() {
    var all = projectList(), host = $('#cmpBody');
    if (all.length < 2) {
      host.innerHTML = '<div class="card empty"><div class="empty-ico">' + ico('chart-column') + '</div><h3>' + (all.length ? 'Save one more project' : 'No saved projects yet') + '</h3><p>Calculate a project in Capital Budgeting and choose “Save to history”. Two or more saved projects can be compared here.</p><a class="btn btn-soft" href="#budget">Open Capital Budgeting</a></div>'; return;
    }
    var sel = all.filter(function (p) { return cmp.off.indexOf(p.h.id) < 0; }), best = rankedProjects(sel), crit = CRIT[cmp.crit];
    var irr = function (m) { return m.irrRoots.length === 1 ? pct(m.irrRoots[0]) : m.irrRoots.length ? 'Multiple: ' + m.irrRoots.map(function (x) { return pct(x, 1); }).join(' / ') : 'None'; };
    var yrs = function (v) { return v == null ? 'Not recovered' : num(v) + ' yrs'; };
    var maxN = Math.max.apply(null, sel.map(function (p) { return p.m.flows.length; }).concat([1]));
    var rows = sel.map(function (p) {
      var m = p.m;
      return '<tr' + (best && best.p === p ? ' class="best"' : '') + '><th scope="row">' + esc(p.label) + (best && best.p === p ? ' <span class="chip on">Strongest</span>' : '') + '</th><td class="num">' + inr(m.initial, 0) + '</td><td class="num">' + inr(m.npv) + '</td><td class="num">' + esc(irr(m)) + '</td><td class="num">' + (m.mirr == null ? '—' : pct(m.mirr)) + '</td><td class="num">' + yrs(m.payback) + '</td><td class="num">' + yrs(m.discountedPayback) + '</td><td class="num">' + num(m.pi) + '</td><td class="num">' + (m.arr == null ? '—' : pct(m.arr)) + (m.profitEstimated ? ' (est.)' : '') + '</td></tr>';
    }).join('');
    var cfh = ''; for (var i = 1; i <= maxN; i++) cfh += '<th scope="col">Y' + i + '</th>';
    var cfr = sel.map(function (p) { var t = ''; for (var i = 0; i < maxN; i++) t += '<td class="num">' + (i < p.m.flows.length ? num(p.m.flows[i], 0) : '—') + '</td>'; return '<tr><th scope="row">' + esc(p.label) + '</th><td class="num">' + num(-p.m.initial, 0) + '</td>' + t + '</tr>'; }).join('');
    host.innerHTML =
      '<div class="card cmp-top"><fieldset><legend>Projects to compare</legend>' + all.map(function (p) { return '<label class="chk"><input type="checkbox" data-cmp-pick="' + p.h.id + '"' + (cmp.off.indexOf(p.h.id) < 0 ? ' checked' : '') + '> ' + esc(p.label) + ' <small>saved ' + esc(when(p.h.ts)) + '</small></label>'; }).join('') + '</fieldset>' +
      '<label class="crit">Ranking criterion<select id="cmpCrit">' + Object.keys(CRIT).map(function (k) { return '<option value="' + k + '"' + (k === cmp.crit ? ' selected' : '') + '>' + CRIT[k][0] + '</option>'; }).join('') + '</select></label>' +
      '<p class="verdict ' + (best ? 'good' : 'warn') + '"><b>' + (best ? 'Strongest: ' + esc(best.p.label) : 'No ranking available') + '</b><span>' + (best ? 'Criterion: ' + crit[0].toLowerCase() + '. Projects without this measure are excluded, not scored as zero. NPV is the most reliable single test when projects are mutually exclusive.' : 'None of the selected projects has a value for this criterion.') + '</span></p></div>' +
      '<div class="card"><h3>Metrics</h3><div class="tbl-wrap"><table class="tbl"><thead><tr><th scope="col">Project</th><th scope="col">Initial investment</th><th scope="col">NPV</th><th scope="col">IRR</th><th scope="col">MIRR</th><th scope="col">Payback</th><th scope="col">Discounted payback</th><th scope="col">PI</th><th scope="col">ARR</th></tr></thead><tbody>' + rows + '</tbody></table></div></div>' +
      '<div class="card"><h3>Net present value by project</h3><div id="cmpChart"></div></div>' +
      '<div class="card"><h3>Cash flows (₹, residual value included in the final year)</h3><div class="tbl-wrap"><table class="tbl"><thead><tr><th scope="col">Project</th><th scope="col">Year 0</th>' + cfh + '</tr></thead><tbody>' + cfr + '</tbody></table></div></div>';
    if (sel.length) C.bars($('#cmpChart'), { labels: sel.map(function (p, i) { return 'P' + (all.indexOf(p) + 1); }), values: sel.map(function (p) { return p.m.npv; }), extra: sel.map(function () { return 0; }), extraLabel: '', color: 'var(--bud)', yFormat: function (v) { return F.compactINR(v, true) || '₹0'; }, tipFormat: function (v) { return inr(v); }, label: 'NPV by project' });
  }
  function exportCompareCsv() {
    var sel = projectList().filter(function (p) { return cmp.off.indexOf(p.h.id) < 0; });
    if (sel.length < 2) { toast('Save and select at least two projects first.', { type: 'warn' }); return; }
    var rows = [['Project', 'Initial investment (INR)', 'NPV (INR)', 'IRR (%)', 'MIRR (%)', 'Payback (years)', 'Discounted payback (years)', 'Profitability index', 'ARR (%)', 'Cash flows Y1..Yn (INR, residual value in final year)']];
    sel.forEach(function (p) {
      var m = p.m, r4 = function (v) { return v == null ? '' : +(v * 100).toFixed(4); }, r = function (v) { return v == null ? '' : +v.toFixed(4); };
      rows.push([p.label, m.initial, +m.npv.toFixed(2), m.irrRoots.map(function (x) { return r4(x); }).join(' | '), r4(m.mirr), r(m.payback), r(m.discountedPayback), r(m.pi), r4(m.arr), m.flows.join(' | ')]);
    });
    download('ledgerline-project-comparison.csv', csvRows(rows)); toast('Comparison exported.');
  }

  /* Settings */
  function renderSettings() {
    var t = document.documentElement.getAttribute('data-theme');
    $('#setBody').innerHTML = '<h3>Theme</h3><div class="seg" role="group" aria-label="Theme"><button type="button" aria-pressed="' + (t === 'light') + '" data-theme-set="light">Light</button><button type="button" aria-pressed="' + (t === 'dark') + '" data-theme-set="dark">Dark</button></div>' +
      '<h3>Local data</h3><p class="muted">' + history.length + ' saved result' + (history.length === 1 ? '' : 's') + ' and ' + Object.keys(drafts).length + ' draft form' + (Object.keys(drafts).length === 1 ? '' : 's') + ' are stored in this browser (localStorage). Nothing is uploaded.</p>' +
      '<div class="page-actions"><button class="btn btn-quiet" type="button" data-clear-drafts="1">Clear drafts</button><button class="btn btn-danger-soft" type="button" data-erase-all="1">Erase all data</button></div>';
  }

  /* ───────────── Theme ───────────── */
  function setTheme(t, save) {
    document.documentElement.setAttribute('data-theme', t);
    $('#themeBtn').setAttribute('aria-label', t === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
    if (save) try { localStorage.setItem('finsight-theme', t); } catch (e) {}
  }

  /* ───────────── Init ───────────── */
  function init() {
    ORDER.forEach(function (m) { buildForm(m); wireForm(m); });
    ORDER.forEach(function (m) {                                   // restore drafts
      var d = drafts[m]; if (d && Object.keys(d).length) { if (m === 'budget' && d.projectYears) { $('#f-projectYears').value = d.projectYears; buildFlows(); } Object.keys(d).forEach(function (k) { var el = document.getElementById('f-' + k); if (el) el.value = d[k]; }); }
      update(m);
    });
    setTheme(document.documentElement.getAttribute('data-theme'), false);
    $('#themeBtn').onclick = function () { setTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark', true); ORDER.forEach(function (m) { if (state[m] && ui.page === m) update(m); }); };

    document.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (extraClick(b)) return;
      if (b.dataset.save) saveResult(b.dataset.save);
      else if (b.dataset.copy) copyText(summaryText(b.dataset.copy)).then(function () { toast('Result copied to the clipboard.'); }, function () { toast('Copy is not available in this browser.', { type: 'warn' }); });
      else if (b.hasAttribute('data-print')) window.print();
      else if (b.dataset.sample) { loadSample(b.dataset.sample); toast('Sample data loaded. Edit any value to see it update.'); }
      else if (b.dataset.reset) doReset(b.dataset.reset);
      else if (b.dataset.btab) { ui.btab = b.dataset.btab; $$('[data-btab]').forEach(function (x) { x.setAttribute('aria-selected', x === b); }); if (state.budget) drawBudgetChart(state.budget.view.m, true); }
      else if (b.dataset.hf) { ui.hist = b.dataset.hf; renderHistory(); }
      else if (b.dataset.load) {
        var h = history.filter(function (x) { return x.id === b.dataset.load; })[0];
        if (h && h.inputs) { location.hash = '#' + h.module; setView(h.module, 'inputs'); applyRaw(h.module, h.inputs); toast('Inputs reopened.'); }
      } else if (b.dataset.del) {
        var i = history.findIndex(function (x) { return x.id === b.dataset.del; }), rec = history[i];
        if (i < 0) return; history.splice(i, 1); persistHistory(); renderHistory(); renderLast();
        toast('Record deleted.', { action: { label: 'Undo', fn: function () { history.splice(i, 0, rec); persistHistory(); renderHistory(); renderLast(); } } });
      }
    });
    $('#peek').onclick = function () { setView(ui.page, 'results'); var c = $('#result-' + ui.page); if (c) c.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' }); };
    $('#exportCsv').onclick = exportCsv;
    $('#clearHistory').onclick = function () {
      if (!history.length) { toast('History is already empty.'); return; }
      confirmBox('Delete all saved results?', 'This removes ' + history.length + ' record' + (history.length === 1 ? '' : 's') + ' from this device. It cannot be undone.', 'Delete all').then(function (ok) { if (ok) { history = []; persistHistory(); renderHistory(); renderLast(); toast('All history deleted.'); } });
    };
    $('#sampleAll').onclick = function () { ORDER.forEach(loadSample); location.hash = '#capital'; toast('Sample data loaded in all three models.'); };

    renderHistory();
    wireExtras();
    window.addEventListener('hashchange', function () { route(false); });
    window.addEventListener('pageshow', function () { renderLast(); });
    route(true);
    document.documentElement.classList.add('ready');
  }
  init();
}());
