/*  FinSight — calculation engine
 *  Pure functions only (no DOM). Loaded in the browser as `FinCalc`
 *  and in Node (tests/finance.test.js) via require().
 *
 *  Conventions
 *  - Rates passed to low-level helpers are decimals (0.10 = 10 %).
 *  - `capitalStructure`, `workingCapital` take the same field ids as the form,
 *    where percentages are entered as whole numbers (10 = 10 %).
 *  - Cash flows occur at year-end; the initial investment is at t = 0.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.FinCalc = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* ───────────── Parsing & formatting ───────────── */

  /** Accepts "5,00,000", "₹ 1200", "12.5%", "−3", "1e5". */
  function parseNumber(raw) {
    if (raw == null) return { empty: true };
    var s = String(raw).trim().replace(/[₹,\s%]/g, '').replace(/[−–—]/g, '-');
    if (s === '') return { empty: true };
    if (!/^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(s)) return { invalid: true };
    var v = Number(s);
    return isFinite(v) ? { value: v } : { invalid: true };
  }

  var nfCache = {};
  function nf(d) {
    return nfCache[d] || (nfCache[d] = new Intl.NumberFormat('en-IN', { minimumFractionDigits: d, maximumFractionDigits: d }));
  }
  function signed(n, d, prefix) {
    if (!isFinite(n)) return '—';
    var body = nf(d).format(Math.abs(n));
    var isZero = Number(body.replace(/,/g, '')) === 0;          // avoids "−0.00"
    return (n < 0 && !isZero ? '−' : '') + (prefix || '') + body;
  }
  function formatNumber(n, d) { return signed(n, d == null ? 2 : d, ''); }
  function formatINR(n, d) { return signed(n, d == null ? 2 : d, '₹'); }
  /** Takes a decimal fraction: 0.1058 → "10.58%". */
  function formatPct(frac, d) { return isFinite(frac) ? signed(frac * 100, d == null ? 2 : d, '') + '%' : '—'; }
  function trim(x) { return String(+x.toFixed(2)); }
  /** Indian short form. Returns '' below ₹1,000 unless `always`. */
  function compactINR(n, always) {
    if (!isFinite(n)) return '';
    var a = Math.abs(n), s = n < 0 ? '−' : '';
    if (a >= 1e7) return s + '₹' + trim(a / 1e7) + ' Cr';
    if (a >= 1e5) return s + '₹' + trim(a / 1e5) + ' L';
    if (a >= 1e3 && always) return s + '₹' + trim(a / 1e3) + 'K';
    return always ? s + '₹' + trim(a) : '';
  }

  /* ───────────── Time value of money ───────────── */

  function pv(rate, flows) {
    var s = 0;
    for (var i = 0; i < flows.length; i++) s += flows[i] / Math.pow(1 + rate, i + 1);
    return s;
  }
  function npv(rate, initial, flows) { return pv(rate, flows) - initial; }

  function bisect(f, a, b, fa) {
    if (fa === undefined) fa = f(a);
    for (var i = 0; i < 200; i++) {
      var m = (a + b) / 2, fm = f(m);
      if (fm === 0 || (b - a) / 2 < 1e-14 * Math.max(1, Math.abs(m))) return m;
      if ((fa < 0) === (fm < 0)) { a = m; fa = fm; } else { b = m; }
    }
    return (a + b) / 2;
  }

  /**
   * Every IRR in (-99.9 %, 1,000,000 %] — found by scanning for sign changes on a
   * log-spaced grid, then bisecting each bracket. Conventional projects give one
   * root; non-conventional cash flows can give several (or none).
   */
  function irrRoots(initial, flows) {
    var f = function (r) { return npv(r, initial, flows); };
    var lo = Math.log(0.001), hi = Math.log(10001), N = 1200, roots = [];
    var pr = Math.exp(lo) - 1, pf = f(pr);
    if (pf === 0) roots.push(pr);
    for (var i = 1; i <= N; i++) {
      var r = Math.exp(lo + (hi - lo) * i / N) - 1, v = f(r);
      if (v === 0) roots.push(r);
      else if (pf !== 0 && (pf < 0) !== (v < 0)) roots.push(bisect(f, pr, r, pf));
      pr = r; pf = v;
    }
    return roots.filter(function (x, i) { return i === 0 || Math.abs(x - roots[i - 1]) > 1e-9; });
  }

  /** Modified IRR: negative flows financed at `fin`, positive flows reinvested at `reinv`. */
  function mirr(initial, flows, fin, reinv) {
    var n = flows.length, pvOut = initial, fvIn = 0;
    for (var t = 1; t <= n; t++) {
      var cf = flows[t - 1];
      if (cf < 0) pvOut += -cf / Math.pow(1 + fin, t);
      else fvIn += cf * Math.pow(1 + reinv, n - t);
    }
    if (pvOut <= 0 || fvIn <= 0) return null;
    return Math.pow(fvIn / pvOut, 1 / n) - 1;
  }

  /** Years to recover `initial` (linear interpolation inside the recovery year). null = never. */
  function payback(initial, flows, rate) {
    rate = rate || 0;
    var cum = 0;
    for (var i = 0; i < flows.length; i++) {
      var cf = flows[i] / Math.pow(1 + rate, i + 1);
      if (cum + cf >= initial * (1 - 1e-12)) {
        if (cf <= 0) return i;
        return i + Math.min(1, Math.max(0, (initial - cum) / cf));
      }
      cum += cf;
    }
    return null;
  }

  function annuity(k, n) { return Math.abs(k) < 1e-12 ? n : (1 - Math.pow(1 + k, -n)) / k; }

  /** Yield k such that  price = pay·annuity(k,n) + redemption/(1+k)^n. */
  function solveYield(price, pay, redemption, n) {
    var f = function (k) { return pay * annuity(k, n) + redemption / Math.pow(1 + k, n) - price; };
    var lo = -0.99, hi = 10;
    if (f(lo) < 0 || f(hi) > 0) return null;
    var a = lo, b = hi;
    for (var i = 0; i < 200; i++) {
      var m = (a + b) / 2, fm = f(m);
      if (Math.abs(fm) < 1e-12 || (b - a) < 1e-14) return m;
      if (fm > 0) a = m; else b = m;            // f decreases as k rises
    }
    return (a + b) / 2;
  }

  /* ───────────── Capital budgeting ───────────── */

  /**
   * @param p {initial, rate(decimal), salvage, inflows[], profit|null}
   * Salvage is added to the final-year flow for every time-based measure.
   */
  function projectMetrics(p) {
    var n = p.inflows.length, salvage = p.salvage || 0;
    var flows = p.inflows.slice(); flows[n - 1] += salvage;
    var initial = p.initial, rate = p.rate;

    var pvIn = pv(rate, flows), value = pvIn - initial;
    var roots = irrRoots(initial, flows);
    var sumInflows = p.inflows.reduce(function (a, b) { return a + b; }, 0);

    var profit = p.profit, profitEstimated = false;
    if (profit == null) {                      // CFAT − straight-line depreciation
      profit = (sumInflows - (initial - salvage)) / n;
      profitEstimated = true;
    }
    var avgInvestment = (initial + salvage) / 2;

    var cum = [-initial], dcum = [-initial];
    for (var i = 0; i < n; i++) {
      cum.push(cum[i] + flows[i]);
      dcum.push(dcum[i] + flows[i] / Math.pow(1 + rate, i + 1));
    }

    // NPV profile for the chart
    var rMin = Math.min(0, rate), rMax = Math.max(0.3, rate * 2);
    if (roots.length) {
      rMax = Math.min(Math.max(rMax, roots[roots.length - 1] * 1.5), 5);
      rMin = Math.min(rMin, roots[0] - 0.05);
    }
    rMin = Math.max(rMin, -0.9);
    var profile = [];
    for (var k = 0; k <= 60; k++) { var r = rMin + (rMax - rMin) * k / 60; profile.push({ x: r, y: npv(r, initial, flows) }); }

    return {
      flows: flows, initial: initial, rate: rate, salvage: salvage,
      pvInflows: pvIn, npv: value,
      pi: pvIn / initial,
      irrRoots: roots,
      mirr: mirr(initial, flows, rate, rate),
      payback: payback(initial, flows, 0),
      discountedPayback: payback(initial, flows, rate),
      arr: avgInvestment > 0 ? profit / avgInvestment : null,
      profit: profit, profitEstimated: profitEstimated, avgInvestment: avgInvestment,
      cumulative: cum, discountedCumulative: dcum, profile: profile
    };
  }

  /* ───────────── Cost of capital ───────────── */

  function netProceeds(price, floatPct) { return price * (1 - (floatPct || 0) / 100); }

  /** DDM: Ke = D1 / [P0 (1 − f)] + g */
  function costEquityDDM(d1, p0, gPct, floatPct) { return d1 / netProceeds(p0, floatPct) + gPct / 100; }
  /** CAPM: Ke = Rf + β (Rm − Rf) */
  function costEquityCAPM(rfPct, beta, rmPct) { return (rfPct + beta * (rmPct - rfPct)) / 100; }

  /**
   * Preference shares. Irredeemable: Kp = D / NP.
   * Redeemable: exact yield on (NP, D, RV, n) or the textbook approximation.
   */
  function costPreference(o) {
    var net = netProceeds(o.price, o.floatPct);
    if (!o.years) return o.dividend / net;
    var rv = o.redemption || o.price;
    if (o.method === 'approx') return (o.dividend + (rv - net) / o.years) / ((rv + net) / 2);
    var y = solveYield(net, o.dividend, rv, o.years);
    if (y == null) throw new Error('Preference cost could not be solved — check price, dividend and redemption value.');
    return y;
  }

  /**
   * Debt, per ₹100 face value. After-tax interest = rate × (1 − t).
   * Irredeemable: Kd = I(1−t) / NP.   Redeemable: exact YTM on after-tax flows, or approximation.
   */
  function costDebt(o) {
    var price = o.price || 100, net = netProceeds(price, o.floatPct);
    var ati = o.ratePct * (1 - o.taxPct / 100);
    if (!o.years) return ati / net;
    var rv = o.redemption || 100;
    if (o.method === 'approx') return (ati + (rv - net) / o.years) / ((rv + net) / 2);
    var y = solveYield(net, ati, rv, o.years);
    if (y == null) throw new Error('Debt cost could not be solved — check issue price, interest and redemption value.');
    return y;
  }

  /** v = form values (percentages as whole numbers). Returns sources, WACC and notes. */
  function capitalStructure(v) {
    var n = function (x) { return x == null ? 0 : x; };
    var eq = n(v.eqValue), pf = n(v.prefValue), db = n(v.debtValue);
    var src = [], notes = [];

    if (eq > 0) {
      var ke = v.equityMethod === 'capm'
        ? costEquityCAPM(v.riskFree, v.beta, v.marketReturn)
        : costEquityDDM(v.dividend, v.sharePrice, v.growth, n(v.eqFloat));
      if (v.equityMethod === 'capm' && v.marketReturn < v.riskFree) notes.push('Market return is below the risk-free rate, so the equity risk premium is negative.');
      src.push({ key: 'equity', label: 'Equity', value: eq, cost: ke, how: v.equityMethod === 'capm' ? 'CAPM' : 'Dividend growth model' });
    }
    if (pf > 0) {
      var kp = costPreference({ dividend: v.prefDividend, price: v.prefPrice, floatPct: n(v.prefFloat), years: v.prefYears || 0, redemption: v.prefRedemption, method: v.redeemMethod });
      src.push({ key: 'pref', label: 'Preference shares', value: pf, cost: kp, how: v.prefYears ? (v.redeemMethod === 'approx' ? 'Redeemable · approximation' : 'Redeemable · exact yield') : 'Irredeemable' });
    }
    if (db > 0) {
      var kd = costDebt({ ratePct: v.interest, taxPct: n(v.tax), price: v.debtPrice, floatPct: n(v.debtFloat), years: v.debtYears || 0, redemption: v.debtRedemption, method: v.redeemMethod });
      src.push({ key: 'debt', label: 'Debt (after tax)', value: db, cost: kd, how: v.debtYears ? (v.redeemMethod === 'approx' ? 'Redeemable · approximation' : 'Redeemable · exact yield') : 'Perpetual · I(1 − t) / net proceeds' });
    }

    var total = src.reduce(function (a, s) { return a + s.value; }, 0), wacc = 0;
    src.forEach(function (s) { s.weight = s.value / total; s.contribution = s.weight * s.cost; wacc += s.contribution; });
    src.forEach(function (s) { if (s.cost < 0) notes.push(s.label + ' has a negative cost — check the inputs.'); });

    var E = src.filter(function (s) { return s.key === 'equity'; })[0], D = src.filter(function (s) { return s.key === 'debt'; })[0];
    var shift = (E && D) ? 0.10 * (D.cost - E.cost) : null;     // 10 pts of capital moved from equity to debt
    return { sources: src, total: total, wacc: wacc, shift10: shift, notes: notes };
  }

  /* ───────────── Working capital ───────────── */

  /** v: cogs, creditSales, creditPurchases, rawMaterial, wip, finishedGoods, receivables, payables,
   *     otherAssets, otherLiabilities, yearDays, [rmConsumption, prodCost] */
  function workingCapital(v) {
    var n = function (x) { return x == null ? 0 : x; };
    var days = v.yearDays || 365;
    var raw = n(v.rawMaterial), wip = n(v.wip), fg = n(v.finishedGoods), rec = n(v.receivables), pay = n(v.payables);
    var oa = n(v.otherAssets), ol = n(v.otherLiabilities);
    var inventory = raw + wip + fg;
    var component = v.rmConsumption > 0 && v.prodCost > 0;
    var rmDays = null, wipDays = null, fgDays = null, invDays;
    if (component) {
      rmDays = raw / v.rmConsumption * days; wipDays = wip / v.prodCost * days; fgDays = fg / v.cogs * days;
      invDays = rmDays + wipDays + fgDays;
    } else invDays = inventory / v.cogs * days;
    var debDays = rec / v.creditSales * days, credDays = pay / v.creditPurchases * days;
    var operating = invDays + debDays, ccc = operating - credDays;
    var ca = inventory + rec + oa, cl = pay + ol;
    return {
      inventory: inventory, component: component, rmDays: rmDays, wipDays: wipDays, fgDays: fgDays,
      invDays: invDays, debDays: debDays, credDays: credDays, operating: operating, ccc: ccc,
      ca: ca, cl: cl, nwc: ca - cl,
      currentRatio: cl > 0 ? ca / cl : null, quickRatio: cl > 0 ? (ca - inventory) / cl : null,
      invTurn: invDays > 0 ? days / invDays : null, debTurn: debDays > 0 ? days / debDays : null, credTurn: credDays > 0 ? days / credDays : null,
      days: days
    };
  }

  return {
    parseNumber: parseNumber, formatNumber: formatNumber, formatINR: formatINR, formatPct: formatPct, compactINR: compactINR,
    pv: pv, npv: npv, irrRoots: irrRoots, mirr: mirr, payback: payback, solveYield: solveYield,
    projectMetrics: projectMetrics,
    costEquityDDM: costEquityDDM, costEquityCAPM: costEquityCAPM, costPreference: costPreference, costDebt: costDebt,
    capitalStructure: capitalStructure, workingCapital: workingCapital
  };
}));
