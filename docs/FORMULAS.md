# Formulas implemented (js/finance.js)
Percent inputs are whole numbers in the forms; cash flows occur at year-end, investment at t = 0.

**Cost of capital**
- Equity (DDM): Ke = D1 / [P0 (1 − f)] + g
- Equity (CAPM): Ke = Rf + β (Rm − Rf)
- Preference: irredeemable Kp = D / NP; redeemable = exact yield on (NP, D, RV, n) or the approximation [D + (RV − NP)/n] / [(RV + NP)/2]. NP = price × (1 − issue cost).
- Debt: after-tax interest = rate × (1 − t); irredeemable Kd = I(1−t)/NP; redeemable = exact yield or approximation. Only interest gets the tax shield; discount/premium amortisation is not tax-adjusted.
- WACC = Σ (market value weight × cost). Ten-point what-if = 0.10 × (Kd − Ke) change when 10 points move from equity to debt.

**Capital budgeting** (salvage / residual value is added to the final-year cash flow for all time-based measures)
- NPV = −I0 + Σ CFt/(1+r)^t; IRR = every root found by scanning and bisection (multiple-IRR warning); MIRR with financing and reinvestment at the discount rate.
- Payback and discounted payback interpolate within the recovery year; PI = PV of inflows / I0.
- ARR = average profit / ((I0 + salvage)/2); if profit is blank it is estimated as (sum of inflows − (I0 − salvage)) / n.

**Working capital**
- Inventory days = stock/COGS × days (or, when raw-material consumption and cost of production are both given, RM/consumption + WIP/production cost + FG/COGS, each × days).
- Debtor days = receivables/credit sales × days; creditor days = payables/credit purchases × days.
- Operating cycle = inventory + debtor days; CCC = operating cycle − creditor days.
- NWC = CA − CL; current ratio = CA/CL; quick ratio = (CA − stock)/CL; turnover = days / period.
