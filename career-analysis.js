(function () {
  "use strict";
  const M = window.CareerModel;
  const privateInputs = window.CAREER_PRIVATE_INPUTS || {};
  const $ = (id) => document.getElementById(id);
  const ids = ["careerBase","careerSpend","careerLiquid","careerUpfront","careerReserve","career401k","careerOptions","careerStrike","careerCap","careerDilution","careerTax","careerReturn","careerExit","careerVested","careerPreference","careerSalaryTrade","careerExtraOptions","careerSuccess","careerExitYear","careerInflationRate","careerCompany AStart","careerCompany AL4","careerCompany AL5","careerPremium","careerAge","careerPayout1","careerPayout2","careerPayout3","careerStartingAt27","careerSavingsAfter27","careerBonus","careerPromotionBase","grant2Options","grant2Strike","grant2Cap","grant2Dilution","grant2Vested","grant3Options","grant3Strike","grant3Cap","grant3Dilution","grant3Vested","lifeRent","lifeParking","lifeUtilities","lifeVehicle","lifeLiving","lifeDental","lifeDiscretionary","lifeTravel","lifeBuffer","lifeGas","lifeHealthClub","lifeStorage","lifePet","lifeExpenseBufferRate","lifeSavingsTarget","lifeInclude401k"];
  const initial = {
    careerBase: privateInputs.currentBase ?? 150000,
    careerSpend: (privateInputs.planningMonthlyBudget ?? 5000) * (1 + (privateInputs.expenseBufferRate ?? 20) / 100) * 12,
    careerLiquid: privateInputs.liquidAssets ?? 25000,
    careerUpfront: privateInputs.initialUpfront ?? 0,
    careerReserve: privateInputs.reserveTarget ?? 10000,
    career401k: privateInputs.annual401k ?? 24500,
    careerOptions: privateInputs.options ?? 0,
    careerStrike: privateInputs.strike ?? 0,
    careerCap: privateInputs.fullyDilutedShares ?? 100000000,
    careerDilution: 40, careerTax: 36, careerReturn: 7, careerExit: 1000000000,
    careerVested: 100, careerPreference: 0, careerSalaryTrade: 25000, careerExtraOptions: 0,
    careerSuccess: 20, careerExitYear: 4, careerInflationRate: 3,
    careerCompany AStart: 150000, careerCompany AL4: 220000, careerCompany AL5: 280000, careerPremium: 50000,
    careerAge: 30, careerPayout1: 0, careerPayout2: 0, careerPayout3: 0,
    careerStartingAt27: 450000, careerSavingsAfter27: 250000, careerBonus: privateInputs.signingBonus ?? 0, careerPromotionBase:350000,
    grant2Options:0, grant2Strike:0, grant2Cap:50000000, grant2Dilution:40, grant2Vested:100,
    grant3Options:0, grant3Strike:0, grant3Cap:50000000, grant3Dilution:40, grant3Vested:100,
    lifeRent:2500, lifeParking:150, lifeUtilities:250, lifeVehicle:500, lifeLiving:800,
    lifeDental:0, lifeDiscretionary:700, lifeTravel:300, lifeBuffer:300, lifeGas:150,
    lifeHealthClub:0, lifeStorage:0, lifePet:0, lifeExpenseBufferRate:privateInputs.expenseBufferRate ?? 20, lifeSavingsTarget:20, lifeInclude401k:true
  };
  const currency = new Intl.NumberFormat("en-US", { style:"currency", currency:"USD", maximumFractionDigits:0 });
  const compact = new Intl.NumberFormat("en-US", { notation:"compact", maximumFractionDigits:1 });
  const colors = ["#146247", "#4385a6", "#d27a42", "#8169a8", "#c34d45", "#76963a"];
  const pct = (v) => `${(v * 100).toFixed(1)}%`;
  const money = (v) => (v < 0 ? "−" : "") + currency.format(Math.abs(v));
  const read = (id) => Number($(id)?.value || 0);
  const set = (id, value) => { if ($(id)) $(id).value = value; };
  const taxOptions = () => ({ retirement401k: read("career401k"), region:"ca" });
  function persist() {
    const data = Object.fromEntries(ids.map((id) => [id, $(id).type === "checkbox" ? $(id).checked : $(id).value]));
    try { localStorage.setItem("financial-configurator-career-v5", JSON.stringify(data)); } catch (_) {}
  }
  function restore() {
    let saved = null;
    let legacy = false;
    try {
      const current = localStorage.getItem("financial-configurator-career-v5");
      const old = current ? null : (localStorage.getItem("financial-configurator-career-v4") || localStorage.getItem("financial-configurator-career-v3") || localStorage.getItem("public-compensation-planner-v1"));
      saved = JSON.parse(current || old || "null"); legacy = !!old;
    } catch (_) {}
    ids.forEach((id) => {
      let value = saved && saved[id] !== undefined ? saved[id] : initial[id];
      if (legacy && id === "careerSpend" && Math.abs(Number(value) - 14788.74 * 12) < 1) value = initial.careerSpend;
      if (legacy && id === "lifeSavingsTarget") value = 50;
      if (legacy && id === "lifeExpenseBufferRate") value = 20;
      if (legacy && id === "lifeSavingsTarget" && Number(value) === 50) value = 20;
      if ($(id)?.type === "checkbox") $(id).checked = value !== undefined ? value : !!initial[id];
      else set(id, value ?? "");
    });
  }
  function lineChart(elementId, series, opts = {}) {
    const host = $(elementId); if (!host) return;
    const width = 560, height = 260, pad = { l:54, r:14, t:16, b:36 };
    const all = series.flatMap((s) => s.points.map((p) => p.y)).filter(Number.isFinite);
    let min = opts.min ?? Math.min(0, ...all), max = opts.max ?? Math.max(1, ...all);
    if (max === min) max = min + 1;
    const xMin = opts.xMin ?? Math.min(...series.flatMap((s) => s.points.map((p) => p.x)));
    const xMax = opts.xMax ?? Math.max(...series.flatMap((s) => s.points.map((p) => p.x)));
    const x = (v) => pad.l + (v - xMin) / (xMax - xMin || 1) * (width - pad.l - pad.r);
    const y = (v) => height - pad.b - (v - min) / (max - min) * (height - pad.t - pad.b);
    const ticks = 4;
    let svg = `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${opts.label || "Interactive model chart"}">`;
    for (let i=0;i<=ticks;i++) {
      const v = min + (max-min) * i / ticks, yy=y(v);
      svg += `<line x1="${pad.l}" x2="${width-pad.r}" y1="${yy}" y2="${yy}" stroke="#d9dfd6" stroke-width="1"/>`;
      svg += `<text x="${pad.l-8}" y="${yy+4}" text-anchor="end" fill="#69786e" font-size="10">${opts.yFormat ? opts.yFormat(v) : compact.format(v)}</text>`;
    }
    for (let i=0;i<=4;i++) {
      const xv = xMin+(xMax-xMin)*i/4, xx=x(xv);
      svg += `<text x="${xx}" y="${height-10}" text-anchor="middle" fill="#69786e" font-size="10">${opts.xFormat ? opts.xFormat(xv) : compact.format(xv)}</text>`;
    }
    if (opts.thresholds) opts.thresholds.forEach((t) => { const yy=y(t); svg += `<line x1="${pad.l}" x2="${width-pad.r}" y1="${yy}" y2="${yy}" stroke="#8c7761" stroke-dasharray="5 4"/><text x="${width-pad.r-2}" y="${yy-3}" text-anchor="end" fill="#80664d" font-size="9">${opts.yFormat(t)}</text>`; });
    series.forEach((s, si) => {
      const d=s.points.map((p,i)=>`${i?"L":"M"}${x(p.x).toFixed(1)},${y(p.y).toFixed(1)}`).join(" ");
      svg += `<path d="${d}" fill="none" stroke="${s.color || colors[si%colors.length]}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" ${s.dash?`stroke-dasharray="6 4"`:""}/>`;
      s.points.forEach((p) => { if (p.mark) svg += `<circle cx="${x(p.x)}" cy="${y(p.y)}" r="3.5" fill="${s.color || colors[si%colors.length]}"><title>${s.name}: ${opts.xFormat ? opts.xFormat(p.x) : p.x} · ${opts.yFormat ? opts.yFormat(p.y) : money(p.y)}</title></circle>`; });
    });
    svg += `</svg><div class="legend">${series.map((s,i)=>`<span><i style="background:${s.color || colors[i%colors.length]}"></i>${s.name}</span>`).join("")}</div>`;
    host.innerHTML = svg;
  }
  function barChart(elementId, rows, opts = {}) {
    const host=$(elementId); if(!host)return;
    const w=560, rowH=35, h=rows.length*rowH+30, l=120, r=16, usable=w-l-r;
    const max=Math.max(1,...rows.map(row=>row.parts.filter(part=>part.value>0).reduce((sum,part)=>sum+part.value,0)));
    let svg=`<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${opts.label || "Compensation allocation chart"}">`;
    rows.forEach((row,ri)=>{
      const yy=18+ri*rowH; svg+=`<text x="${l-8}" y="${yy+14}" text-anchor="end" fill="#4e6256" font-size="11">${row.label}</text>`;
      let xx=l;
      row.parts.filter(p=>p.value>0).forEach((p,pi)=>{const ww=p.value/max*usable; svg+=`<rect x="${xx}" y="${yy}" width="${ww}" height="19" rx="3" fill="${p.color || colors[pi%colors.length]}"><title>${p.label}: ${money(p.value)}</title></rect>`; xx+=ww;});
      const neg=row.parts.find(p=>p.value<0); if(neg)svg+=`<text x="${l+4}" y="${yy+14}" fill="#b03427" font-size="11">deficit ${money(neg.value)}</text>`;
    });
    svg+=`</svg><div class="legend">${[...new Set(rows.flatMap(row=>row.parts.map(p=>p.label)))].map((name,i)=>`<span><i style="background:${colors[i%colors.length]}"></i>${name}</span>`).join("")}</div>`;
    host.innerHTML=svg;
  }
  function snapshots() {
    const spend=read("careerSpend"), o=taxOptions(), bases=[240000,275000,300000,325000,350000,375000,400000,450000,600000,675000,700000,751138,800000];
    return bases.map((base)=>({base,...M.annualSavings(base,spend,o)}));
  }
  function pathPortfolio(bases) {
    const r=read("careerReturn")/100, spend=read("careerSpend"), o=taxOptions();
    let value=Math.max(0,read("careerLiquid")-read("careerUpfront")-read("careerReserve"));
    let reserve=Math.max(0,read("careerLiquid")-read("careerUpfront")-value),unfunded=0;
    const rows=[];
    bases.forEach((base,i)=>{
      const s=M.annualSavings(base,spend,o);
      const bonusNet=i===0?Math.max(0,M.takeHome(base+read("careerBonus"),o)-M.takeHome(base,o)):0;
      value=value*(1+r)+s.retirement401k+Math.max(0,s.cashSurplus);
      const liquidNet=reserve-unfunded+bonusNet+Math.min(0,s.cashSurplus);
      reserve=Math.max(0,liquidNet); unfunded=Math.max(0,-liquidNet);
      rows.push({year:i+1,base,...s,bonusNet,portfolio:value,reserve,unfunded});
    });
    return {rows,value,reserve,unfunded};
  }
  function promotionTimingPortfolio(months,promotedBase) {
    const r=read("careerReturn")/100,spend=read("careerSpend"),o=taxOptions();
    let value=Math.max(0,read("careerLiquid")-read("careerUpfront")-read("careerReserve"));
    let reserve=Math.max(0,read("careerLiquid")-read("careerUpfront")-value),unfunded=0;
    for(let year=0;year<4;year++){
      const firstMonth=year*12,lastMonth=firstMonth+12;
      const newFraction=months<=firstMonth?1:months>=lastMonth?0:(lastMonth-months)/12;
      const base=150000+(promotedBase-150000)*newFraction;
      const s=M.annualSavings(base,spend,o);
      const bonus=year===0?Math.max(0,M.takeHome(base+read("careerBonus"),o)-M.takeHome(base,o)):0;
      value=value*(1+r)+s.retirement401k+Math.max(0,s.cashSurplus);
      const liquidNet=reserve-unfunded+bonus+Math.min(0,s.cashSurplus);
      reserve=Math.max(0,liquidNet); unfunded=Math.max(0,-liquidNet);
    }
    return {value,reserve,unfunded};
  }
  function inputScenarioEquity(exit, options=read("careerOptions")) {
    return M.equityValue({options,strike:read("careerStrike"),fullyDilutedShares:read("careerCap"),exitValue:exit,dilution:read("careerDilution")/100,effectiveTax:read("careerTax")/100,vestedFraction:read("careerVested")/100,preferenceHaircut:read("careerPreference")/100});
  }
  function updatePriorityChart() {
    const rows=[["$240–300K",85,15],["$300–350K",65,35],["$350–400K",40,60],["$400–500K",20,80],["$500K+",10,90]];
    const w=560,rowH=36,h=rows.length*rowH+12,l=95,usable=w-l-10;
    let svg=`<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Illustrative negotiation priority by salary band">`;
    rows.forEach((row,i)=>{const y=8+i*rowH;const a=usable*row[1]/100,b=usable*row[2]/100;svg+=`<text x="${l-8}" y="${y+16}" text-anchor="end" fill="#4e6256" font-size="11">${row[0]}</text><rect x="${l}" y="${y}" width="${a}" height="22" rx="4" fill="${colors[1]}"><title>Liquid compensation priority ${row[1]}%</title></rect><rect x="${l+a}" y="${y}" width="${b}" height="22" rx="4" fill="${colors[3]}"><title>Equity priority ${row[2]}%</title></rect><text x="${l+a/2}" y="${y+15}" text-anchor="middle" fill="white" font-size="10">${row[1]}%</text><text x="${l+a+b/2}" y="${y+15}" text-anchor="middle" fill="white" font-size="10">${row[2]}%</text>`;});
    svg+='</svg><div class="legend"><span><i style="background:'+colors[1]+'"></i>Liquid compensation</span><span><i style="background:'+colors[3]+'"></i>Equity</span></div>';
    $("careerChartPriority").innerHTML=svg;
  }
  function allGrantValue(exit) {
    const grants=[{options:read("careerOptions"),strike:read("careerStrike"),fullyDilutedShares:read("careerCap"),dilution:read("careerDilution")/100,vestedFraction:read("careerVested")/100}];
    [2,3].forEach((i)=>grants.push({options:read(`grant${i}Options`),strike:read(`grant${i}Strike`),fullyDilutedShares:read(`grant${i}Cap`),dilution:read(`grant${i}Dilution`)/100,vestedFraction:read(`grant${i}Vested`)/100}));
    return M.multiGrantValue(grants,{exitValue:exit,effectiveTax:read("careerTax")/100,preferenceHaircut:read("careerPreference")/100});
  }
  function updatePay() {
    const spend=read("careerSpend"), base=read("careerBase"), o=taxOptions(), selected=M.annualSavings(base,spend,o);
    const investable=Math.max(0,read("careerLiquid")-read("careerUpfront")-read("careerReserve"));
    const reserveAfterPurchases=Math.max(0,read("careerLiquid")-read("careerUpfront")-investable);
    $("careerTakeHome").textContent=money(selected.takeHome/12);
    $("careerCashSurplus").textContent=money(selected.cashSurplus);
    $("careerAnnualSavings").textContent=money(selected.totalSavings);
    $("careerInvestable").textContent=money(investable);
    $("careerReserveAfter").textContent=money(reserveAfterPurchases);
    $("careerReserveAfter").classList.toggle("reserve-low",reserveAfterPurchases<read("careerReserve"));
    const table=snapshots();
    $("careerPayTable").innerHTML=table.map((row)=>`<tr><td>${money(row.base)}</td><td>${money(row.takeHome/12)}</td><td>${money(row.cashSurplus)}</td><td>${money(row.retirement401k)}</td><td>${money(row.totalSavings)}</td><td>${pct(row.totalSavings/(row.takeHome+row.retirement401k||1))}</td></tr>`).join("");
    const marks=[240000,300000,350000,400000,450000,600000,675000,751138,800000];
    barChart("careerChartPay",marks.map((b)=>{const x=M.annualSavings(b,spend,o);return{label:`$${Math.round(b/1000)}K`,parts:[{label:"Lifestyle",value:spend/12,color:colors[1]},{label:"Cash savings",value:Math.max(0,x.cashSurplus/12),color:colors[0]},{label:"401(k)",value:x.retirement401k/12,color:colors[2]},{label:"Deficit",value:Math.min(0,x.cashSurplus/12),color:colors[4]}]};}),{label:"Monthly take-home allocation at salary checkpoints"});
    lineChart("careerChartSavings",[{name:"Total diversified savings",color:colors[0],points:Array.from({length:61},(_,i)=>{const b=50000+i*5000;return{x:b,y:M.annualSavings(b,spend,o).totalSavings,mark:b===350000||b===400000||b===750000};})}],{xMin:200000,xMax:800000,min:0,thresholds:[50000,100000,150000],label:"Annual diversified savings by base salary",xFormat:(v)=>`$${Math.round(v/1000)}K`,yFormat:(v)=>`$${Math.round(v/1000)}K`});
  }
  function updateEquity() {
    updatePriorityChart();
    const exit=read("careerExit"), opts=read("careerOptions"), payout=allGrantValue(exit);
    const cfv=M.futureValue(0,Math.max(0,M.takeHome(read("careerBase")+read("careerSalaryTrade"),taxOptions())-M.takeHome(read("careerBase"),taxOptions())),4,read("careerReturn")/100);
    const extra=inputScenarioEquity(exit,read("careerExtraOptions"));
    const expected=extra.afterTax*read("careerSuccess")/100;
    const be=extra.afterTax>0?cfv/extra.afterTax:Infinity;
    const bp=extra.afterTax>0?cfv/extra.afterTax*100:Infinity;
    $("careerEquitySummary").textContent=`At ${money(exit)} company value, all configured grants produce ${money(payout.afterTax)} after each grant’s strike, vesting and dilution, plus the modeled preference haircut and ${read("careerTax")}% effective tax. The additional ${read("careerExtraOptions").toLocaleString()} options produce ${money(extra.afterTax)} conditionally and ${money(expected)} at the illustrative ${read("careerSuccess")}% success input. Four-year invested after-tax value of the additional salary is ${money(cfv)}. Conditional break-even exit for the extra options is ${Number.isFinite(be)?money(be):"not attainable under current inputs"}; break-even success probability is ${Number.isFinite(bp)?`${bp.toFixed(1)}%`:"not attainable"}. Combined exercise cost for configured grants: ${money(payout.exerciseCost)}.`;
    const exits=Array.from({length:17},(_,i)=>i*2000000000);
    lineChart("careerChartEquity",[30000,50000,75000,100000].map((n,i)=>({name:`${n.toLocaleString()} options`,color:colors[i],points:exits.map((v)=>({x:v/1e9,y:inputScenarioEquity(v,n).afterTax,mark:v===10e9}))})),{xMin:0,xMax:32,min:0,label:"Net option proceeds by company exit value",xFormat:(v)=>`$${v}B`,yFormat:(v)=>`$${compact.format(v)}`});
    const tradeXs=Array.from({length:17},(_,i)=>i*2e9);
    lineChart("careerChartTrade",[
      {name:"$50K extra base · 4-year invested",color:colors[0],points:tradeXs.map((v)=>({x:v/1e9,y:cfv,mark:true}))},
      {name:"10K options · conditional",color:colors[2],points:tradeXs.map((v)=>({x:v/1e9,y:inputScenarioEquity(v,read("careerExtraOptions")).afterTax,mark:false}))},
      {name:"10K options · probability weighted",color:colors[3],dash:true,points:tradeXs.map((v)=>({x:v/1e9,y:inputScenarioEquity(v,read("careerExtraOptions")).afterTax*read("careerSuccess")/100,mark:false}))}
    ],{xMin:0,xMax:32,min:0,label:"Cash and equity value comparison",xFormat:(v)=>`$${v}B`,yFormat:(v)=>`$${compact.format(v)}`});
  }
  function updateCareer() {
    const snapStart=read("careerCompany AStart"),l4=read("careerCompany AL4"),l5=read("careerCompany AL5");
    const paths={"Company A scenario":[snapStart,l4,l4,l5],"Company B · no promotion":[150000,150000,150000,150000],"Company B · later growth":[150000,150000,200000,200000],"Company B · moderate growth":[150000,200000,250000,250000],"Company B · early growth":[150000,250000,250000,250000]};
    const results=Object.fromEntries(Object.entries(paths).map(([name,bases])=>[name,pathPortfolio(bases)]));
    const snapValue=results["Company A scenario"].value,snapTotal=snapValue+results["Company A scenario"].reserve-results["Company A scenario"].unfunded;
    $("careerPathTable").innerHTML=Object.entries(paths).map(([name,bases])=>`<tr><td>${name}</td>${bases.map(b=>`<td>${money(b)}</td>`).join("")}<td>${money(results[name].value)}</td><td>${money(results[name].reserve)}</td><td>${money(results[name].unfunded)}</td><td>${money(snapTotal-results[name].value-results[name].reserve+results[name].unfunded)}</td></tr>`).join("");
    const promoBases=[150000,200000,250000,300000],timings=[6,12,18,24,36,49];
    const gapSeries=timings.map((month,i)=>({name:month>48?"No promotion":`${month} months`,color:colors[i],points:promoBases.map((base)=>{const candidate=promotionTimingPortfolio(month,base);return{x:base/1000,y:snapTotal-candidate.value-candidate.reserve+candidate.unfunded,mark:true};})}));
    const allGaps=gapSeries.flatMap(series=>series.points.map(point=>point.y));
    lineChart("careerChartGap",gapSeries,{min:Math.min(0,...allGaps),max:Math.max(1,...allGaps),label:"Four-year liquid wealth difference by promotion timeline",xMin:150,xMax:300,xFormat:(v)=>`$${v}K base`,yFormat:(v)=>`$${compact.format(v)}`});
    const age=Math.min(80,Math.max(18,read("careerAge"))),endAge=Math.max(age+1,45),r=read("careerReturn")/100;
    const start=Math.max(0,read("careerLiquid")-read("careerUpfront")-read("careerReserve"));
    const baseSavings=M.annualSavings(400000,read("careerSpend"),taxOptions()).totalSavings;
    const payoutRows=[{age:27,afterTax:read("careerPayout1")},{age:32,afterTax:read("careerPayout2")},{age:37,afterTax:read("careerPayout3")}].filter(p=>p.afterTax>0);
    const fromAge=(ageNow)=>Math.max(0,ageNow-age);
    const inReal=(v,years)=>$("careerInflation").value==="real"?v/Math.pow(1+read("careerInflationRate")/100,years):v;
    const careerCurve=M.serialWealth(age,endAge,start,baseSavings,r,payoutRows).map(p=>({x:p.age,y:inReal(p.value,p.age-age),mark:p.age%5===0}));
    const snapCurve=M.serialWealth(age,endAge,start,M.annualSavings(l4,read("careerSpend"),taxOptions()).totalSavings,r,[]).map(p=>({x:p.age,y:inReal(p.value,p.age-age),mark:p.age%5===0}));
    const noEquity=M.serialWealth(age,endAge,start,baseSavings,r,[]).map(p=>({x:p.age,y:inReal(p.value,p.age-age),mark:false}));
    const exitPayout=inputScenarioEquity(read("careerExit"));
    const oneEquity=M.serialWealth(age,endAge,start,baseSavings,r,[{age:age+read("careerExitYear"),afterTax:exitPayout.afterTax}]).map(p=>({x:p.age,y:inReal(p.value,p.age-age),mark:false}));
    lineChart("careerChartWealth",[
      {name:"Company A scenario · no payout",color:colors[1],points:snapCurve},
      {name:"Company B · no equity",color:colors[4],points:noEquity},
      {name:"Company B · one modeled exit",color:colors[0],points:oneEquity},
      {name:"Serial employee · 3 editable payouts",color:colors[3],points:careerCurve},
      {name:"Company B then new role",color:colors[2],points:M.serialWealth(27,endAge,read("careerStartingAt27"),read("careerSavingsAfter27")+read("careerPremium"),r,[{age:age+read("careerExitYear"),afterTax:exitPayout.afterTax}]).filter(p=>p.age>=age).map(p=>({x:p.age,y:inReal(p.value,p.age-age),mark:false}))},
      {name:"Mixed outcomes · one failed grant",color:colors[5],points:M.serialWealth(27,endAge,read("careerStartingAt27"),Math.max(0,read("careerSavingsAfter27")*.6),r,[{age:32,afterTax:read("careerPayout2")},{age:37,afterTax:read("careerPayout3")}].filter(p=>p.afterTax>0)).filter(p=>p.age>=age).map(p=>({x:p.age,y:inReal(p.value,p.age-age),mark:false}))}
    ],{xMin:age,xMax:endAge,min:0,label:"Liquid invested wealth over time",xFormat:(v)=>`Age ${v}`,yFormat:(v)=>`$${compact.format(v)}`});
    const premiums=[-100000,0,50000,100000,200000,300000];
    const payoutLevels=[0,1000000,3000000,7000000];
    const pointsByPayout=payoutLevels.map((payout,i)=>({name:`Net equity ${money(payout)}`,color:colors[i],points:premiums.map(premium=>{const yrs=Math.max(0,40-Math.max(27,age));const val=M.futureValue(start,baseSavings+premium,yrs,r)+payout*Math.pow(1+r,Math.max(0,40-27));return{x:premium/1000,y:inReal(val,40-age),mark:true};})}));
    lineChart("careerChartPremium",pointsByPayout,{xMin:-100,xMax:300,min:0,label:"Age-40 wealth by career premium and exit outcomes",xFormat:(v)=>`$${v}K`,yFormat:(v)=>`$${compact.format(v)}`});
    const premiumRows=[-100000,0,50000,100000,200000,300000];
    $("careerAgeTable").innerHTML=premiumRows.map((premium)=>{
      const vals=[30,35,40].map((target)=>{
        if(target<27)return 0;
        const row=M.serialWealth(27,target,read("careerStartingAt27"),read("careerSavingsAfter27")+premium,r,payoutRows).at(-1);
        return inReal(row.value,target-age);
      });
      return `<tr><td>${money(premium)}</td>${vals.map(m=>`<td>${money(m)}</td>`).join("")}</tr>`;
    }).join("");
    const gap=Math.max(0,snapValue-results["Company B · moderate growth"].value);
    const breakEvens=[30000,50000,75000].map((n,i)=>({name:`${n.toLocaleString()} vested options`,color:colors[i],points:[150000,175000,200000,225000,250000,300000,350000,400000].map((base)=>{
      const candidate=pathPortfolio([150000,base,base,base]).value;
      const gapHere=Math.max(0,snapValue-candidate);
      const target=(gapHere/(n*(1-read("careerTax")/100))+read("careerStrike"))*read("careerCap")/(1-read("careerDilution")/100);
      return{x:base/1000,y:target/1e9,mark:true};
    })}));
    lineChart("careerChartBreakEven",breakEvens,{xMin:150,xMax:400,min:0,label:"Exit valuation to recover four-year liquid wealth gap",xFormat:(v)=>`$${v}K`,yFormat:(v)=>`$${v.toFixed(1)}B`});
  }
  function baseLifestyleMonthly() {
    return ["lifeRent","lifeParking","lifeUtilities","lifeVehicle","lifeLiving","lifeDental","lifeDiscretionary","lifeTravel","lifeBuffer","lifeGas","lifeHealthClub","lifeStorage","lifePet"].reduce((total,id)=>total+Math.max(0,read(id)),0);
  }
  function expenseBufferMonthly() { return baseLifestyleMonthly() * Math.max(0, read("lifeExpenseBufferRate")) / 100; }
  function upperLifestyleMonthly() { return baseLifestyleMonthly() + expenseBufferMonthly(); }
  function lifestyleSavingsRate(gross, spend, include401k) {
    const row=M.annualSavings(gross,spend,taxOptions());
    return include401k ? row.totalSavings/(row.takeHome+row.retirement401k||1) : row.cashSurplus/(row.takeHome||1);
  }
  function requiredLifestyleBase(spend, target, include401k) {
    let low=0,high=2000000;
    for(let i=0;i<72;i++){
      const mid=(low+high)/2,row=M.annualSavings(mid,spend,taxOptions());
      if(lifestyleSavingsRate(mid,spend,include401k)<target)low=mid;else high=mid;
    }
    return high;
  }
  function updateLifestyle() {
    const observed={};
    $("careerObservedExCarHousing").textContent=money(observed.excludingHousingAndCar||0);
    $("careerObservedAll").textContent=money(observed.total||0);
    $("careerObservedHousing").textContent=money(observed.housing||0);
    $("careerObservedCar").textContent=money(observed.car||0);
    $("careerObservedFood").textContent=money(observed.foodAndDrink||0);
    $("careerObservedDrinks").textContent=money(observed.drinks||0);
    $("careerObservedGas").textContent=money(observed.gasRecentThreeMonth||0);
    $("careerObservedGas6").textContent=money(observed.gasSixMonth||0);
    const baseMonthly=baseLifestyleMonthly(),expenseBuffer=expenseBufferMonthly(),monthly=baseMonthly+expenseBuffer,annual=monthly*12,base=read("careerBase"),include401k=$("lifeInclude401k").checked,target=read("lifeSavingsTarget")/100;
    const row=M.annualSavings(base,annual,taxOptions());
    $("lifeBaseTotal").textContent=money(baseMonthly)+"/mo";
    $("lifeExpenseBufferLabel").textContent=read("lifeExpenseBufferRate").toFixed(0)+"% expense headroom";
    $("lifeExpenseBufferTotal").textContent=money(expenseBuffer)+"/mo";
    $("lifeExpenseBufferValue").textContent=read("lifeExpenseBufferRate").toFixed(0)+"%";
    $("lifeSavingsTargetValue").textContent=read("lifeSavingsTarget").toFixed(0)+"%";
    $("lifeTotal").textContent=money(monthly)+"/mo · "+money(annual)+"/yr";
    const required=requiredLifestyleBase(annual,target,include401k),required50=requiredLifestyleBase(annual,0.5,include401k);
    $("lifeRequiredBase").textContent=money(required);
    $("life50RequiredBase").textContent=money(required50);
    const currentBase=read("careerBase"), currentRow=M.annualSavings(currentBase,annual,taxOptions()), requiredRow=M.annualSavings(required,annual,taxOptions()), yearOneTotalComp=requiredLifestyleBase(annual+Math.max(0,read("careerUpfront")),target,include401k), yearOneBase=Math.max(0,yearOneTotalComp-Math.max(0,read("careerBonus"))), anchor=Math.ceil(required/50000)*50000;
    const signoff=currentBase>=required?`At your current ${money(currentBase)} base, the model clears this savings floor by ${money(currentRow.totalSavings-(currentRow.takeHome+currentRow.retirement401k)*target)} in annual savings.`:`At your current ${money(currentBase)} base, modeled cash flow is ${money(currentRow.cashSurplus)} per year after the buffered budget. The required recurring base is ${money(required)}; sign-on pay and equity are excluded.`;
    $("careerCostThesis").textContent=`Listed expenses are ${money(baseMonthly)}/month. The ${read("lifeExpenseBufferRate").toFixed(0)}% minimum headroom adds ${money(expenseBuffer)}/month, making the buffered budget ${money(monthly)}/month (${money(annual)}/year). Set the savings slider to at least 20% of modeled income; at the selected ${pct(target)} rate, the recurring base floor is ${money(required)} and modeled cash take-home is ${money(requiredRow.takeHome)}/year. The separate 50% savings case requires ${money(required50)} base. A rounded ask at the selected floor is ${money(anchor)}. ${signoff} For Year 1, including ${money(Math.max(0,read("careerUpfront")))} of planned purchases and the ${money(Math.max(0,read("careerBonus")))} gross sign-on, the selected savings floor requires ${money(yearOneBase)} base. Employee 401(k) is ${money(read("career401k"))}/year and counts toward savings when enabled; equity is excluded.`;
    $("lifeCashSavings").textContent=money(row.cashSurplus/12)+"/mo";
    $("lifeActualRate").textContent=pct(lifestyleSavingsRate(base,annual,include401k));
    $("lifeAnnualSavings").textContent=money(row.totalSavings);
  }
  function update() {
    updateLifestyle(); updatePay(); updateEquity(); updateCareer(); persist();
  }
  function applyLifestyle() {
    set("careerSpend",Math.round(upperLifestyleMonthly()*12));
    update();
  }
  function preset(key) {
    const values={current:150000,"senior-low":200000,"senior-mid":250000,"senior-high":300000,"snap-l4":350000,"snap-l5":400000};
    if(values[key]!=null){set("careerBase",values[key]);document.querySelectorAll("[data-career-preset]").forEach(b=>b.classList.toggle("active",b.dataset.careerPreset===key));}
    update();
  }
  function exportCsv() {
    const rows=[["Base salary","Monthly take-home","Annual cash surplus","Annual 401k","Total annual savings","Conventional savings rate"]];
    snapshots().forEach((row)=>rows.push([row.base.toFixed(0),(row.takeHome/12).toFixed(2),row.cashSurplus.toFixed(2),row.retirement401k.toFixed(2),row.totalSavings.toFixed(2),(row.totalSavings/(row.takeHome+row.retirement401k||1)).toFixed(4)]));
    const csv=rows.map(row=>row.join(",")).join("\r\n"),url=URL.createObjectURL(new Blob([csv],{type:"text/csv"}));
    const a=document.createElement("a");a.href=url;a.download="compensation-scenario-comparison.csv";a.click();URL.revokeObjectURL(url);
  }
  function exportExitBenchmarks() {
    const rows=[
      ["Company / role","Level","Total compensation USD","Base USD","Annualized equity USD","Bonus USD","Sample / interpretation","Source"],
      ["US broad market ML Engineer","All","288000","","","","1000+ reports; median", "https://www.levels.fyi/t/software-engineer/title/machine-learning-engineer"],
      ["Company A Software Engineer","L3-L6","199000 / 383000 / 550000 / 748000","","","","Level TC medians include annualized equity and bonus; not an individual offer", "https://www.levels.fyi/companies/snap/salaries/software-engineer"],
      ["Google ML Engineer","L3","208000","157000","38500","11900","Entry-level comparator", "https://www.levels.fyi/companies/google/salaries/software-engineer/title/machine-learning-engineer"],
      ["Google ML Engineer","L4","316000","189000","107000","19300","Mid-level comparator", "https://www.levels.fyi/companies/google/salaries/software-engineer/title/machine-learning-engineer"],
      ["Google ML Engineer","L5","445000","216000","194000","35300","Senior comparator", "https://www.levels.fyi/companies/google/salaries/software-engineer/title/machine-learning-engineer"],
      ["Google ML Engineer","L6","646000","272000","335000","39000","Staff comparator", "https://www.levels.fyi/companies/google/salaries/software-engineer/title/machine-learning-engineer"],
      ["Meta SWE / AI-ML ladder","E3-E6","195000-691000","","","","TC by level E3/E4/E5/E6: 195/295/445/691K", "https://www.levels.fyi/companies/meta/salaries/software-engineer"],
      ["NVIDIA ML Engineer","IC1-IC4","205000-340000","","","","261K median; 35 MLE reports", "https://www.levels.fyi/companies/nvidia/salaries/software-engineer/title/machine-learning-engineer?country=254"],
      ["Tesla ML Engineer","P2","330000","163000","167000","250","15 MLE reports across levels", "https://www.levels.fyi/companies/tesla/salaries/software-engineer/title/machine-learning-engineer?country=254"],
      ["Tesla ML Engineer","P3","426000","199000","223000","4000","Not Autopilot-only", "https://www.levels.fyi/companies/tesla/salaries/software-engineer/title/machine-learning-engineer?country=254"],
      ["Tesla ML Engineer","P4","504000","229000","265000","10000","Staff-level entry on this sample", "https://www.levels.fyi/companies/tesla/salaries/software-engineer/title/machine-learning-engineer?country=254"],
      ["SpaceX SWE proxy","L1-L4","197000-404000","","","","Not AI/ML-specific; level totals 197/225/335/404K", "https://www.levels.fyi/companies/spacex/salaries/software-engineer"],
      ["xAI ML Engineer","L4","690000","290000","400000","0","Reported profile: 9 years experience", "https://www.levels.fyi/companies/xai/salaries/software-engineer/title/machine-learning-engineer"],
      ["OpenAI Applied AI Engineer","L5","623000","285000","338000","0","Role median 605K", "https://www.levels.fyi/companies/openai/salaries/software-engineer/title/applied-ai-engineer"],
      ["OpenAI Research Engineer","L4","893000","333000","560000","0","Selective; limited level coverage", "https://www.levels.fyi/companies/openai/salaries/software-engineer/title/research-engineer"],
      ["OpenAI Research Scientist","L4-L5","818000-1470000","306000-390000","512000-1080000","0","Sparse high-end reports; not a typical forecast", "https://www.levels.fyi/companies/openai/salaries/software-engineer/title/research-scientist"],
      ["Anthropic SWE ladder","Engineer-Staff","483000-1300000","","","","Engineer/Senior/Lead/Staff level totals", "https://www.levels.fyi/companies/anthropic/salaries/software-engineer"]
    ];
    const esc=(v)=>`"${String(v).replaceAll('"','""')}"`;
    const csv=rows.map(row=>row.map(esc).join(",")).join("\r\n");
    const url=URL.createObjectURL(new Blob([csv],{type:"text/csv"}));
    const a=document.createElement("a");a.href=url;a.download="ai-ml-exit-compensation-benchmarks.csv";a.click();URL.revokeObjectURL(url);
  }
  restore();
  set("careerPayout1", privateInputs.payout1 ?? 0);
  set("careerPayout2", privateInputs.payout2 ?? 0);
  set("careerPayout3", privateInputs.payout3 ?? 0);
  set("careerStartingAt27", privateInputs.startingAt27 ?? 25000);
  set("careerSavingsAfter27", privateInputs.savingsAfter27 ?? 50000);
  ids.forEach((id)=>$(id)?.addEventListener("input",update));
  ["lifeInclude401k","lifeSavingsTarget","lifeExpenseBufferRate"].forEach((id)=>$(id)?.addEventListener("change",update));
  $("lifeApply").addEventListener("click",applyLifestyle);
  $("careerInflation").addEventListener("change",update);
  document.querySelectorAll("[data-career-preset]").forEach((b)=>b.addEventListener("click",()=>preset(b.dataset.careerPreset)));
  document.querySelectorAll("[data-career-pane]").forEach((b)=>b.addEventListener("click",()=>{
    document.querySelectorAll("[data-career-pane]").forEach((x)=>x.classList.toggle("active",x===b));
    document.querySelectorAll("[data-career-pane-content]").forEach((p)=>p.hidden=p.dataset.careerPaneContent!==b.dataset.careerPane);
  }));
  $("careerExport").addEventListener("click",exportCsv);
  $("exitBenchmarksExport").addEventListener("click",exportExitBenchmarks);
  update();
})();
