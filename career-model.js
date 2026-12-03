(function (root, factory) {
  const model = factory();
  if (typeof module === "object" && module.exports) module.exports = model;
  else root.CareerModel = model;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const FEDERAL_2026 = [[0,.10],[12400,.12],[50400,.22],[105700,.24],[201775,.32],[256225,.35],[640600,.37]];
  const CALIFORNIA_2026 = [[0,.01],[11456,.02],[27157,.04],[42861,.06],[59498,.08],[75197,.093],[384109,.103],[460927,.113],[768213,.123]];
  const FEDERAL_STANDARD = 16100;
  const CA_STANDARD = 5900;
  const SOCIAL_SECURITY_WAGE_BASE = 184500;
  const SDI_RATE = 0.013;

  function progressiveTax(income, bands) {
    const taxable = Math.max(0, Number(income) || 0);
    return bands.reduce((sum, band, index) => {
      const upper = bands[index + 1] ? Math.min(taxable, bands[index + 1][0]) : taxable;
      return sum + Math.max(0, upper - band[0]) * band[1];
    }, 0);
  }

  function wageTax(wages, options = {}) {
    const gross = Math.max(0, Number(wages) || 0);
    const retirement = Math.min(gross, Math.max(0, Number(options.retirement401k ?? 24500) || 0));
    const federalTaxable = Math.max(0, gross - retirement - FEDERAL_STANDARD);
    const caTaxable = Math.max(0, gross - retirement - CA_STANDARD);
    const federal = progressiveTax(federalTaxable, FEDERAL_2026);
    const caRegular = progressiveTax(caTaxable, CALIFORNIA_2026);
    const caMentalHealth = Math.max(0, caTaxable - 1000000) * 0.01;
    const caCredit = Number(options.caExemptionCredit ?? 0) || 0;
    const state = Math.max(0, caRegular + caMentalHealth - caCredit);
    const socialSecurity = Math.min(gross, SOCIAL_SECURITY_WAGE_BASE) * 0.062;
    const medicare = gross * 0.0145;
    const additionalMedicare = Math.max(0, gross - 200000) * 0.009;
    const sdi = options.region === "wa" ? 0 : gross * SDI_RATE;
    return { gross, retirement401k: retirement, federalTaxable, caTaxable, federal, state, socialSecurity, medicare, additionalMedicare, sdi, payroll: socialSecurity + medicare + additionalMedicare + sdi };
  }

  function takeHome(wages, options = {}) {
    const tax = wageTax(wages, options);
    return Math.max(0, tax.gross - tax.retirement401k - tax.federal - tax.state - tax.payroll);
  }

  function annualSavings(wages, spending, options = {}) {
    const tax = wageTax(wages, options);
    const cashSurplus = takeHome(wages, options) - Math.max(0, Number(spending) || 0);
    return { ...tax, takeHome: takeHome(wages, options), spending: Math.max(0, Number(spending) || 0), cashSurplus, totalSavings: cashSurplus + tax.retirement401k };
  }

  function vestedFraction(months, cliffMonths = 12, vestMonths = 48) {
    const elapsed = Math.max(0, Number(months) || 0);
    if (elapsed < cliffMonths) return 0;
    return Math.min(1, Math.max(0, elapsed / vestMonths));
  }

  function equityValue(options = {}) {
    const originalShares = Math.max(0, Number(options.options) || 0);
    const vested = options.vestedFraction == null ? 1 : Math.min(1, Math.max(0, Number(options.vestedFraction)));
    const cap = Math.max(1, Number(options.fullyDilutedShares) || 100000000);
    const exit = Math.max(0, Number(options.exitValue) || 0);
    const dilution = Math.min(0.99, Math.max(0, Number(options.dilution) || 0));
    const strike = Math.max(0, Number(options.strike) || 0);
    const effectiveTax = Math.min(0.95, Math.max(0, Number(options.effectiveTax ?? 0.36) || 0));
    const preference = Math.min(0.99, Math.max(0, Number(options.preferenceHaircut) || 0));
    const perShare = exit * (1 - dilution) * (1 - preference) / cap;
    const grossSpread = Math.max(0, perShare - strike) * originalShares * vested;
    const exerciseCost = strike * originalShares * vested;
    return { perShare, grossSpread, exerciseCost, afterTax: grossSpread * (1 - effectiveTax), vestedOptions: originalShares * vested };
  }

  function multiGrantValue(grants = [], shared = {}) {
    const rows = grants.map((grant) => equityValue({ ...shared, ...grant }));
    return rows.reduce((total, row) => ({
      afterTax: total.afterTax + row.afterTax,
      grossSpread: total.grossSpread + row.grossSpread,
      exerciseCost: total.exerciseCost + row.exerciseCost,
      vestedOptions: total.vestedOptions + row.vestedOptions
    }), { afterTax:0, grossSpread:0, exerciseCost:0, vestedOptions:0 });
  }

  function futureValue(principal, annualContribution, years, annualReturn) {
    const p = Number(principal) || 0;
    const c = Number(annualContribution) || 0;
    const n = Math.max(0, Number(years) || 0);
    const r = Number(annualReturn) || 0;
    if (Math.abs(r) < 1e-10) return p + c * n;
    const growth = Math.pow(1 + r, n);
    return p * growth + c * ((growth - 1) / r);
  }

  function serialWealth(startAge, targetAge, startingPortfolio, annualSavings, annualReturn, payouts = []) {
    const years = Math.max(0, Math.floor(Number(targetAge) - Number(startAge)));
    const payoutMap = new Map();
    payouts.forEach((item) => payoutMap.set(Math.floor(Number(item.age)), (payoutMap.get(Math.floor(Number(item.age))) || 0) + (Number(item.afterTax) || 0)));
    let value = (Number(startingPortfolio) || 0) + (payoutMap.get(Math.floor(Number(startAge))) || 0);
    const points = [{ age: Math.floor(Number(startAge)), value }];
    for (let year = 1; year <= years; year++) {
      value = value * (1 + annualReturn) + annualSavings;
      value += payoutMap.get(Math.floor(Number(startAge)) + year) || 0;
      points.push({ age: Math.floor(Number(startAge)) + year, value });
    }
    return points;
  }

  function exampleCareerScenario({ years = 4, returnRate = 0.07, spending = 60000, initialLiquid = 25000, upfront = 0, reserve = 10000, retirement401k = 24500 } = {}) {
    const investedStart = Math.max(0, initialLiquid - upfront - reserve);
    const companyABases = [150000, 220000, 220000, 280000];
    const companyB = {
      conservative: [150000,150000,150000,150000],
      moderate: [150000,150000,200000,200000],
      strong: [150000,200000,250000,250000],
      aggressive: [150000,250000,300000,300000]
    };
    function accumulate(bases) {
      let portfolio = investedStart;
      const rows = [];
      for (let year = 0; year < years; year++) {
        const base = bases[Math.min(year, bases.length - 1)];
        const result = annualSavings(base, spending, { retirement401k });
        portfolio = portfolio * (1 + returnRate) + result.totalSavings;
        rows.push({ year: year + 1, base, ...result, portfolio });
      }
      return { portfolio, rows };
    }
    return { investedStart, companyA: accumulate(companyABases), companyB: Object.fromEntries(Object.entries(companyB).map(([key, bases]) => [key, accumulate(bases)])) };
  }

  return { FEDERAL_2026, CALIFORNIA_2026, FEDERAL_STANDARD, CA_STANDARD, SDI_RATE, progressiveTax, wageTax, takeHome, annualSavings, vestedFraction, equityValue, multiGrantValue, futureValue, serialWealth, exampleCareerScenario };
});
