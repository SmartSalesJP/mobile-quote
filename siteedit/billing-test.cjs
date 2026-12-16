const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const file=fs.existsSync('index.html')?'index.html':'siteedit/billing-index.html';const html=fs.readFileSync(file,'utf8'),ctx=vm.createContext({Intl,Date,Math,console});vm.runInContext(html.split('<script>')[1].split('</script>')[0],ctx);const run=s=>vm.runInContext(s,ctx);let checks=0;const eq=(a,b)=>{assert.equal(a,b);checks++},ok=a=>{assert(a);checks++};
run(`var q=makeQuote(),l=q.lines[0];Object.assign(l,{brand:2,plan:'d-mini6',device:'dev61',method:'program',oldBrand:3,oldBill:3278});q.date='2026-12-16'`);
eq(run('compute(q).fees'),4950);eq(run('compute(q).firstDevices'),11);eq(run('compute(q,2).devices'),1);eq(run('compute(q,23).devices'),1);eq(run('compute(q,24).devices'),0);
eq(run('compute(q).firstTotal'),run('compute(q).old+compute(q).first+compute(q).newNetFirst+compute(q).once+11'));
ok(run("firstUI(q).includes('携帯の契約事務手数料')&&firstUI(q).includes('11円')&&laterUI(q).includes('2〜23カ月目')"));
run('q.deviceStart=2');eq(run('compute(q).firstDevices'),0);eq(run('compute(q,2).devices'),11);eq(run('compute(q,3).devices'),1);eq(run('compute(q,24).devices'),1);eq(run('compute(q,25).devices'),0);ok(run("laterUI(q).includes('2カ月目')"));
run('q.fee=3850');eq(run('compute(q).fees'),0);ok(run("compute(q).feeRows[0].reason.includes('オンライン')"));
run(`q.fee=4950;l.plan=PLANS.find(p=>p.kind==='ahamo').id`);eq(run('compute(q).fees'),4950);run('q.fee=3850');eq(run('compute(q).fees'),0);run('q.ahamoSupport=true');eq(run('compute(q).supportFees'),3300);
run('q.ahamoSupport=false;q.fee=4950;q.lines.push({...l,user:"母",id:"second",plan:"d-mini6"})');eq(run('compute(q).fees'),9900);
run('q.fee=0');eq(run('compute(q).fees'),0);
run('q.netFee=4950;q.netInclude=false');eq(run('compute(q).networkFees'),0);run('q.netInclude=true');eq(run('compute(q).networkFees'),4950);
run('q.lines=[l];l.method="cash"');eq(run('compute(q).firstDevices'),0);eq(run('compute(q,2).devices'),0);eq(run('compute(q).upfrontDevices'),run('deviceTerms(q,l).paid'));
ok(run("difference(100,200).includes('＋100円')&&difference(100,200).includes('increase')"));eq(run('difference(200,100)'), '100円 節約');eq(run('difference(100,100)'), '同額');ok(html.includes('.increase{color:#1262bd}'));
// Reconcile every registered device with either initial-payment allocation.
run(`var cases=0;for(const d of DEVICES)for(const start of [1,2])for(const method of ['cash','24','36','48','program']){let z=makeQuote(),a=z.lines[0];z.deviceStart=start;Object.assign(a,{brand:d.b,plan:PLANS.find(p=>p.b===d.b).id,device:d.id,method,oldBrand:d.b===2?3:2,cardRak:true,data:true});let x=compute(z),next=compute(z,2);if(x.firstDevices!==deviceMonthly(deviceTerms(z,a),1))throw Error('Initial device mismatch');if(x.firstTotal!==x.old+x.first+x.newNetFirst+x.once+x.firstDevices)throw Error('Initial total mismatch');if(next.total!==Math.max(0,next.mobile+next.devices+next.fixed-next.cut))throw Error('Monthly mismatch');if(!Number.isFinite(x.firstTotal))throw Error('Invalid total');cases++}`);
console.log({status:'PASS',checks,deviceBillingCases:run('cases')});
