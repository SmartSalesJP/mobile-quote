const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const file=fs.existsSync('index.html')?'index.html':'siteedit/return-policy-index.html',html=fs.readFileSync(file,'utf8'),ctx=vm.createContext({Intl,Date,Math,console});vm.runInContext(html.split('<script>')[1].split('</script>')[0],ctx);const run=s=>vm.runInContext(s,ctx);let checks=0;function eq(a,b,label){assert.equal(a,b,label);checks++}
run(`var q=makeQuote(),l=q.lines[0];Object.assign(l,{brand:2,plan:'ahamo40',oldBrand:3,oldPlan:'au-value',oldDevice:1800,device:'dev61',method:'program'});q.date='2026-12-16'`);
eq(run('compute(q,2).devices'),1,'Only discounted new handset after switch');
eq(run('compute(q,2).total'),3136,'Ahamo plus 1 yen, no returned debt');
eq(run('compute(q).firstDevices'),11,'Initial discounted handset payment');
eq(run('compute(q).oldMobile'),9808,'Old handset included in full old monthly bill');
eq(run('compute(q).firstTotal'),run('compute(q).old+compute(q).first+compute(q).newNetFirst+compute(q).once+11'),'Old debt counted once in opening month');
eq(run('compute(q,23).devices'),1,'Last discounted installment');eq(run('compute(q,24).devices'),0,'Returned new device stops');
eq(run('paymentPeriods(q)[0].x.devices'),1,'Later detail discounted');
run(`storeState={quotes:[q],index:0,comparing:true,compareMonth:2}`);eq(run('comparisonData(2).data[0].x.total'),3136,'Comparison same as estimate');
run(`l.oldDeviceMode='continue'`);eq(run('compute(q,2).devices'),1801,'Explicit retain device');
run(`l.oldDeviceMonths=1`);eq(run('compute(q,3).devices'),1,'Retained device term respected');
run(`l.oldDeviceMode='auto';l.oldDeviceMonths=0;l.device=''`);eq(run('compute(q,2).devices'),1800,'SIM-only keeps current handset');
run(`l.oldDeviceMode='return'`);eq(run('compute(q,2).devices'),0,'Explicit payoff without buying handset');
run(`l.oldDeviceMode='auto';l.device='dev61';l.method='cash'`);eq(run('compute(q,2).devices'),0,'Cash handset also replaces old one');
eq(run('compute(q).upfrontDevices'),155793,'Discounted cash purchase remains one-time');
run(`render=()=>{};storeState={quotes:[q],index:0};setLine('device','');`);eq(run('compute(q,2).devices'),1800,'Clearing handset restores old debt');
run(`setLine('device','dev61');setLine('method','program')`);eq(run('compute(q,2).devices'),1,'Selecting handset removes old debt again');
run(`q.deviceStart=2`);eq(run('compute(q).firstDevices'),0,'Next-month start honored');eq(run('compute(q,2).devices'),11,'Next-month first discounted installment');eq(run('compute(q,3).devices'),1,'Next-month regular discounted installment');
// Traverse each valid carrier/model/method/promotion through first month,
// monthly bill, payment periods, customer paper, comparison and item breakdown.
run(`var cases=0,validCases=0;for(const d of DEVICES)for(const method of ['cash','24','36','48','program'])for(const promo of [true,false])for(const start of [1,2]){let z=makeQuote(),a=z.lines[0];Object.assign(a,{brand:d.b,plan:PLANS.find(p=>p.b===d.b).id,oldBrand:d.b===2?3:2,oldPlan:PLANS.find(p=>p.b===(d.b===2?3:2)).id,oldDevice:1800,device:d.id,method,devicePromo:promo,cardRak:true,data:true});z.deviceStart=start;let terms=deviceTerms(z,a);if(!terms.valid)continue;validCases++;for(const month of [2,3,13,14,23,24,25,26,49,50]){let x=compute(z,month),expected=deviceMonthly(terms,month);if(x.devices!==expected||x.items[0].oldDeviceMonthly!==0)throw Error('Returned debt or handset mismatch '+d.id);if(x.mobile!==lineRows(z,a,month).total)throw Error('Communication discounts differ');if(x.total!==Math.max(0,x.mobile+x.devices+x.fixed-x.cut))throw Error('Monthly components differ');let period=paymentPeriods(z).find(p=>p.start<=month&&p.end>=month);if(period.x.total!==x.total)throw Error('Period differs');storeState={quotes:[z],index:0,compareMonth:month};if(comparisonData(month).data[0].x.total!==x.total)throw Error('Comparison differs');cases++}}`);
console.log({status:'PASS',checks,validDeviceConfigurations:run('validCases'),monthlySurfaceChecks:run('cases')});
