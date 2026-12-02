/*  Run with:  node tests/finance.test.js   (Node 14+, no dependencies)  */
const F = require('../js/finance.js');
let passed = 0, failed = 0;

function close(actual, expected, tol, name) {
  const ok = Math.abs(actual - expected) <= tol;
  ok ? passed++ : failed++;
  console.log(`${ok ? '  ✓' : '  ✗'} ${name}  ${ok ? '' : `(got ${actual}, expected ${expected})`}`);
}
function eq(actual, expected, name) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  ok ? passed++ : failed++;
  console.log(`${ok ? '  ✓' : '  ✗'} ${name}  ${ok ? '' : `(got ${JSON.stringify(actual)}, expected ${JSON.stringify(expected)})`}`);
}
function throws(fn, name) {
  let t = false; try { fn(); } catch (e) { t = true; }
  t ? passed++ : failed++; console.log(`${t ? '  ✓' : '  ✗'} ${name}`);
}

console.log('\nParsing & formatting');
eq(F.parseNumber('5,00,000'), { value: 500000 }, 'Indian grouping is parsed');
eq(F.parseNumber(' ₹ 1,200.50 '), { value: 1200.5 }, 'Rupee sign and spaces are ignored');
eq(F.parseNumber('12.5%'), { value: 12.5 }, 'Percent sign is ignored');
eq(F.parseNumber('−3'), { value: -3 }, 'Unicode minus is accepted');
eq(F.parseNumber('abc'), { invalid: true }, 'Letters are invalid');
eq(F.parseNumber('1.2.3'), { invalid: true }, 'Two decimal points are invalid');
eq(F.parseNumber(''), { empty: true }, 'Blank is empty');
eq(F.formatINR(1234567.891), '₹12,34,567.89', 'Indian digit grouping');
eq(F.formatINR(-0.001), '₹0.00', 'No "−0.00"');
eq(F.formatINR(-1500), '−₹1,500.00', 'Negative uses a true minus sign');
eq(F.formatPct(0.105833), '10.58%', 'Percent formatting');
eq(F.compactINR(12500000), '₹1.25 Cr', 'Crore short form');
eq(F.compactINR(450000), '₹4.5 L', 'Lakh short form');

console.log('\nCost of capital');
close(F.costEquityDDM(8, 100, 5), 0.13, 1e-12, 'DDM: 8/100 + 5% = 13%');
close(F.costEquityDDM(8, 100, 5, 2), 8 / 98 + 0.05, 1e-12, 'DDM with 2% flotation cost');
close(F.costEquityCAPM(6.5, 1.1, 12), 0.1255, 1e-12, 'CAPM: 6.5 + 1.1 × (12 − 6.5) = 12.55%');
close(F.costPreference({ dividend: 10, price: 100 }), 0.10, 1e-12, 'Irredeemable preference: 10/100');
close(F.costDebt({ ratePct: 9, taxPct: 25 }), 0.0675, 1e-12, 'Debt: 9% × (1 − 25%) = 6.75%');
close(F.costDebt({ ratePct: 9, taxPct: 25, price: 95 }), 6.75 / 95, 1e-12, 'Debt issued at ₹95 per ₹100 uses net proceeds (was ignored before)');
close(F.costDebt({ ratePct: 10, taxPct: 30, price: 98, floatPct: 2, years: 5, redemption: 100, method: 'approx' }), (7 + (100 - 96.04) / 5) / ((100 + 96.04) / 2), 1e-12, 'Redeemable debt — textbook approximation');
{
  const k = F.costDebt({ ratePct: 10, taxPct: 30, price: 95, years: 5, redemption: 100, method: 'exact' });
  let price = 0; for (let t = 1; t <= 5; t++) price += 7 / Math.pow(1 + k, t); price += 100 / Math.pow(1 + k, 5);
  close(price, 95, 1e-7, 'Redeemable debt — exact yield reprices the bond to its net proceeds');
}
close(F.costDebt({ ratePct: 8, taxPct: 0, price: 100, years: 4, redemption: 100 }), 0.08, 1e-9, 'Par bond: yield equals coupon');
{
  const r = F.capitalStructure({ eqValue: 500000, equityMethod: 'ddm', dividend: 8, sharePrice: 100, growth: 5, prefValue: 100000, prefDividend: 10, prefPrice: 100, debtValue: 300000, interest: 9, tax: 25 });
  close(r.wacc, (500 / 900) * 0.13 + (100 / 900) * 0.10 + (300 / 900) * 0.0675, 1e-12, 'WACC (sample data) = 10.5833%');
  close(r.sources.reduce((a, s) => a + s.weight, 0), 1, 1e-12, 'Weights sum to 100%');
  close(r.shift10, 0.1 * (0.0675 - 0.13), 1e-12, 'Shifting 10 pts equity → debt');
}
{
  const r = F.capitalStructure({ eqValue: 0, debtValue: 200000, interest: 12, tax: 30 });
  close(r.wacc, 0.084, 1e-12, 'Debt-only structure: WACC = after-tax Kd');
}

console.log('\nCapital budgeting');
close(F.irrRoots(1000, [500, 500, 500])[0], 0.233752, 1e-5, 'IRR of −1000, 500×3 = 23.3752%');
close(F.payback(1000, [400, 400, 400]), 2.5, 1e-12, 'Payback = 2.5 years');
close(F.payback(1000, [500, 500]), 2, 1e-9, 'Payback lands exactly on a year-end');
eq(F.payback(1000, [100, 100]), null, 'Unrecovered investment → null');
{
  const roots = F.irrRoots(100, [230, -132]);         // classic multiple-IRR project
  eq(roots.length, 2, 'Non-conventional flows: two IRRs detected');
  close(roots[0], 0.10, 1e-9, '… first root 10%');
  close(roots[1], 0.20, 1e-9, '… second root 20%');
}
close(F.irrRoots(1000, [100, 100])[0], -0.6301, 1e-3, 'Loss-making project has a negative IRR (≈ −63%)');
eq(F.irrRoots(1000, [0, 0]).length, 0, 'No inflows → no IRR (handled, no crash)');
{
  const m = F.projectMetrics({ initial: 500000, rate: 0.10, salvage: 50000, inflows: [120000, 140000, 160000, 170000, 180000], profit: 80000 });
  let expected = -500000; [120000, 140000, 160000, 170000, 230000].forEach((c, i) => expected += c / Math.pow(1.1, i + 1));
  close(m.npv, expected, 1e-6, 'NPV (sample data) matches direct summation');
  close(F.npv(m.irrRoots[0], 500000, m.flows), 0, 1e-4, 'NPV at the IRR is zero');
  close(m.pi, (expected + 500000) / 500000, 1e-12, 'PI = PV inflows / investment');
  close(m.arr, 80000 / 275000, 1e-12, 'ARR on average investment (I + salvage)/2');
  close(m.payback, 3 + (500000 - 420000) / 170000, 1e-9, 'Payback interpolates in year 4');
  eq(m.profitEstimated, false, 'Supplied profit is not flagged as an estimate');
  close(m.discountedCumulative[5], m.npv, 1e-6, 'Final discounted cumulative = NPV');
}
{
  const m = F.projectMetrics({ initial: 100000, rate: 0.12, salvage: 20000, inflows: [40000, 40000, 40000, 40000], profit: null });
  close(m.profit, (160000 - 80000) / 4, 1e-9, 'Estimated profit = avg inflow − straight-line depreciation');
  eq(m.profitEstimated, true, 'Estimated profit is flagged');
}
{
  const m = F.projectMetrics({ initial: 1000, rate: 0.1, salvage: 0, inflows: [-200, 800, 900] });
  close(m.flows[0], -200, 0, 'Negative yearly cash flows are allowed');
  close(m.mirr, Math.pow((800 * 1.1 + 900) / (1000 + 200 / 1.1), 1 / 3) - 1, 1e-12, 'MIRR with an interim outflow');
}

console.log('\nWorking capital');
{
  const w = F.workingCapital({ cogs: 1200000, creditSales: 1800000, creditPurchases: 800000, rawMaterial: 100000, wip: 50000, finishedGoods: 150000, receivables: 200000, payables: 120000, otherAssets: 25000, otherLiabilities: 30000, yearDays: 365 });
  close(w.invDays, 300000 / 1200000 * 365, 1e-9, 'Inventory days = 91.25');
  close(w.debDays, 200000 / 1800000 * 365, 1e-9, 'Debtor days = 40.56');
  close(w.credDays, 120000 / 800000 * 365, 1e-9, 'Creditor days = 54.75');
  close(w.operating, 91.25 + 40.5555555556, 1e-6, 'Operating cycle = 131.81');
  close(w.ccc, 91.25 + 40.5555555556 - 54.75, 1e-6, 'Cash conversion cycle = 77.06');
  close(w.nwc, 375000, 1e-9, 'Net working capital = ₹3,75,000');
  close(w.currentRatio, 525000 / 150000, 1e-12, 'Current ratio = 3.5');
  close(w.quickRatio, 225000 / 150000, 1e-12, 'Quick ratio = 1.5');
  eq(w.component, false, 'Aggregate method when component data is absent');
}
{
  const w = F.workingCapital({ cogs: 1200000, creditSales: 1800000, creditPurchases: 800000, rawMaterial: 100000, wip: 50000, finishedGoods: 150000, receivables: 0, payables: 0, yearDays: 360, rmConsumption: 600000, prodCost: 1000000 });
  close(w.rmDays, 100000 / 600000 * 360, 1e-9, 'Component method: raw-material days on consumption');
  close(w.wipDays, 50000 / 1000000 * 360, 1e-9, 'Component method: WIP days on cost of production');
  close(w.fgDays, 150000 / 1200000 * 360, 1e-9, 'Component method: finished-goods days on COGS');
  eq(w.component, true, 'Component method flagged');
}

console.log(`\n${passed + failed} checks · ${passed} passed · ${failed} failed\n`);
process.exit(failed ? 1 : 0);
