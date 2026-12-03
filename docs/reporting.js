const today = '2026-12-03';
const lastDay = '2026-12-02';
const dateAt = (day, offset = 0) => {
  const date = new Date(day + 'T12:00:00Z');
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
};
const dateFormat = new Intl.DateTimeFormat('en-US', {month:'short',day:'numeric',timeZone:'UTC'});
const chartDay = day => dateFormat.format(new Date(day + 'T12:00:00Z'));
const weekDay = day => new Date(day + 'T12:00:00Z').getUTCDay();
const dayNames = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const usd = (n, digits = 0) => new Intl.NumberFormat('en-US', {style:'currency',currency:'USD',minimumFractionDigits:digits,maximumFractionDigits:digits}).format(n);
const number = n => Math.round(n).toLocaleString('en-US');
const period = (from, to) => chartDay(from) + ' – ' + chartDay(to) + ', ' + to.slice(0,4);
const signedPct = (value, benchmark) => benchmark > 0 ? (value >= benchmark ? '+' : '−') + Math.round(Math.abs(value / benchmark - 1) * 100) + '%' : '—';
const initialTasks = [
  {id:'supplies',name:'Review weekend supply counts',due:'2026-12-03',assignee:'Floor lead',status:'Pending'},
  {id:'handoff',name:'Update the closing handoff',due:'2026-12-03',assignee:'Closing team',status:'Pending'},
  {id:'display',name:'Check winter display labels',due:'2026-12-05',assignee:'Inventory',status:'Pending'},
  {id:'signage',name:'Replace entry signage',due:'2026-12-02',assignee:'Opening team',status:'Completed'},
  {id:'stock',name:'Move overstock to the back room',due:'2026-12-01',assignee:'Inventory',status:'Completed'}
];
const procedures = [
  {id:'opening',name:'Opening and cash drawer',group:'Daily operations',minutes:4,body:['Open the Daily Checklist for your location and confirm the date.', 'Count the opening drawer with a second team member. Record the count in the checklist.', 'Check outstanding deliveries and the posted schedule before opening.'],required:true},
  {id:'closing',name:'End-of-day handoff',group:'Daily operations',minutes:5,body:['Reconcile sales with the till totals.', 'Record exceptions, delivery notes, and follow-up tasks in the EOD report.', 'Review the report and confirm the location before submitting.'],required:true},
  {id:'schedule',name:'Schedule change review',group:'Scheduling',minutes:3,body:['Open the current week and select the affected shift.', 'Review coverage and add a short change reason.', 'Review the changes, then publish the updated week.']},
  {id:'recovery',name:'Handling a shared workstation',group:'Workspace',minutes:3,body:['Use your own profile on the PIN screen.', 'Save your work before locking the workspace.', 'Check the active profile before opening a staff record.']}
];
const courseItems = [
  {id:'first-day',name:'Your first shift',category:'Onboarding',lessons:['Find your published shifts','Read the daily roster','Complete the opening checklist']},
  {id:'close',name:'Closing the store',category:'Daily operations',lessons:['Review the close checklist','Reconcile daily sales','Send the end-of-day handoff']},
  {id:'privacy',name:'Handling staff records',category:'Workspace',lessons:['Review document audiences','Save work as a draft','Verify the audience before submitting']}
];
const forms = [
  {id:'incident',name:'Customer incident report',description:'Record what happened and the follow-up needed.',icon:'file'},
  {id:'maintenance',name:'Maintenance request',description:'Report a store issue with its location and urgency.',icon:'settings'},
  {id:'stock',name:'Stock discrepancy',description:'Record a discrepancy found during a stock count.',icon:'folder'}
];
const storeShape = [1, .77, .87, .59, .52, .68];
const weekdays = [.78, .94, 1, .91, 1.05, 1.15, 1.23];

function stateFor({state}) {
  state.report ??= {};
  const report = state.report;
  report.eodView ??= 'reports';
  report.store ??= 'all';
  report.range ??= '30';
  report.compare ??= 'none';
  report.horizon ??= 7;
  report.expanded ??= {};
  report.created ??= [];
  report.savedByStore ??= report.saved ? {[report.saved.store]: report.saved} : {};
  delete report.saved;
  report.tasks ??= initialTasks.map(task => ({...task}));
  report.taskTab ??= 'Pending';
  report.taskDue ??= 'any';
  report.acknowledged ??= [];
  report.training ??= {};
  report.submissions ??= [];
  return report;
}
const storeList = ctx => ctx.spaceStores?.length ? ctx.spaceStores : ctx.stores;
const storeName = (ctx, id) => ctx.stores.find(store => String(store.id) === String(id))?.name || 'All locations';
function canManage(ctx) { return ctx.state.persona !== 'Staff'; }
const badge = (copy, tone = 'plain') => '<span class="rp-badge rp-' + tone + '">' + copy + '</span>';
const toggle = (active, action, value, text) => `<button type="button" class="btn rp-tab${active ? ' rp-active' : ''}" aria-pressed="${active}" data-action="reporting:${action}" data-value="${value}">${text}</button>`;
const actionButton = (action, copy, icon = '', value = '', extra = '') => `<button type="button" class="btn ${extra}" data-action="reporting:${action}"${value !== '' ? ` data-value="${value}"` : ''}>${icon}${copy}</button>`;
const metricDefs = [
  {key:'sales',name:'Total sales',format:value=>usd(value),tone:'teal'},
  {key:'transactions',name:'Transactions',format:number,tone:'amber'},
  {key:'average',name:'Average transaction',format:value=>usd(value,2),tone:'violet'},
  {key:'roundups',name:'Round-ups ($)',format:value=>usd(value,2),tone:'rose'},
  {key:'roundCount',name:'Round-up count',format:number,tone:'blue'}
];

function sampleRow(store, date, index, author = 'Demo manager') {
  const seed = (Date.parse(date + 'T12:00:00Z') / 86400000) | 0;
  const weekday = weekDay(date), size = storeShape[index % storeShape.length];
  const variation = (Math.sin(seed * 1.76 + index) + Math.cos(seed * .93 - index)) * .072;
  const sales = Math.round((4180 + 30 * ((seed % 9) + index)) * size * (weekdays[weekday] + variation) * 100) / 100;
  const goal = Math.round(4290 * size * weekdays[weekday]);
  const transactions = Math.round(sales / (43 + (seed + index) % 12));
  return {
    id:`${store.id}~${date}`,store:String(store.id),date,sales,goal,transactions,
    previousSales:Math.round(sales * (.79 + .24 * ((seed + 2 * index) % 7) / 6) * 100) / 100,
    previousTransactions:Math.round(transactions * (.86 + (seed % 9) / 36)),
    avgGoal:49.5 + index * .37,
    roundups:Math.round(transactions * (.17 + (seed % 5) / 38) * 100) / 100,
    roundCount: Math.round(transactions * .24),
    previousRoundups:Math.round(transactions * .195 * 100) / 100,
    author,
    notes:['Replenished the entry display and organized deliveries for the opening team.', 'Inventory counts are current. One delivery is expected tomorrow morning.', 'Closed on time. The handoff checklist has been completed.'][seed % 3],
  };
}

function rowsBetween(ctx, from, to, stores) {
  if (!from || !to || from > to) return [];
  const end = to < lastDay ? to : lastDay;
  const first = from < dateAt(lastDay,-370) ? dateAt(lastDay,-370) : from;
  const created = stateFor(ctx).created;
  const edits = new Set(created.map(row => row.store + '~' + row.date));
  const rows = created.filter(row => row.date >= from && row.date <= to && stores.some(store => String(store.id) === row.store));
  for(let date=first;date<=end;date=dateAt(date,1)) {
    for(const store of stores) {
      const manager=ctx.people.find(person=>person.location===store.name&&person.role.includes('Manager'));
      if(!edits.has(store.id + '~' + date)) rows.push(sampleRow(store,date,ctx.stores.findIndex(entry=>entry.id===store.id),manager?.name));
    }
  }
  return rows;
}
function aggregate(rows) {
  const totals = {sales:0,goal:0,transactions:0,roundups:0,roundCount:0,average:0};
  rows.forEach(row => { for(const key of Object.keys(totals)) if(key !== 'average') totals[key] += row[key] || 0; });
  totals.average = totals.transactions ? totals.sales / totals.transactions : 0;
  return totals;
}
function filterStores(ctx, current) {
  const stores = storeList(ctx);
  return current === 'all' || !stores.some(store => String(store.id)===current) ? stores : stores.filter(store => String(store.id)===current);
}
function reportSelector(ctx, selected) {
  return `<select class="field" aria-label="Filter reports by location" data-action="reporting:store"><option value="all"${selected==='all'?' selected':''}>All locations</option>${storeList(ctx).map(store=>`<option value="${ctx.esc(store.id)}"${selected===String(store.id)?' selected':''}>${ctx.esc(store.name)}</option>`).join('')}</select>`;
}
function eodToolbar(ctx, r) {
  return `<div class="rp-eod-toolbar toolbar">
    <div class="rp-segment" role="group" aria-label="Report views">${[['reports','Reports'],['analytics','Analytics'],['projections','Flagged projections']].map(([view,title])=>toggle(view===r.eodView,'view',view,title)).join('')}</div>
    <div class="rp-controls">${reportSelector(ctx, r.store)}${canManage(ctx)?actionButton('new-eod','New report',ctx.icon('plus',14),'','primary'):''}</div>
  </div>`;
}
function metricChange(value, previous, caption, formatter) {
  return `<div class="rp-compare"><span>${caption}</span><strong>${formatter(value)}</strong><div><small>${formatter(previous)}</small>${badge(signedPct(value, previous),value >= previous?'positive':'attention')}</div></div>`;
}
function reportDetails(row) {
  const average = row.transactions ? row.sales / row.transactions : 0;
  const previousAverage = row.previousTransactions ? row.previousSales / row.previousTransactions : 0;
  return `<div class="rp-report-comparisons">
    ${metricChange(row.sales,row.goal,'Sales vs goal',value=>usd(value,2))}
    ${metricChange(average,row.avgGoal,'Average vs goal',value=>usd(value,2))}
    ${metricChange(row.transactions,row.previousTransactions,'Customers vs last year',number)}
    ${metricChange(row.sales,row.previousSales,'Sales vs last year',value=>usd(value,2))}
    ${metricChange(average,previousAverage,'Average vs last year',value=>usd(value,2))}
    ${metricChange(row.roundups,row.previousRoundups,'Round-ups vs last year',value=>usd(value,2))}
  </div>`;
}
function reportCard(ctx, r, row, featured) {
  const {esc, icon}=ctx;
  const expanded = r.expanded[row.id] ?? featured;
  return `<article class="panel rp-report-card">
    <button type="button" class="rp-report-title" aria-expanded="${expanded}" data-action="reporting:expand" data-value="${esc(row.id)}">
      <span class="rp-date-tile"><small>${chartDay(row.date).split(' ')[0]}</small><b>${Number(row.date.slice(-2))}</b></span>
      <span><b>${dayNames[weekDay(row.date)]}</b><small>${esc(row.author)} · Submitted</small></span>
      <span class="rp-card-summary">${badge(Math.round(row.sales / row.goal * 1000)/10 + '% of goal',row.sales>=row.goal?'positive':'attention')}${icon(expanded?'up':'down',14)}</span>
    </button>
    ${expanded?reportDetails(row)+`<div class="rp-report-note"><b>Today’s updates</b><p>${esc(row.notes)}</p>${actionButton('open-report','View report',icon('external',13),esc(row.id))}</div>`:''}
    </article>`;
}
function reportsView(ctx,r) {
  const stores=filterStores(ctx,r.store);
  const start=dateAt(lastDay,-6);
  const rows=rowsBetween(ctx,start,today,stores);
  const latestDate=rows.some(row=>row.date===today)?today:lastDay;
  const latest=aggregate(rows.filter(row=>row.date===latestDate));
  return `<div class="rp-eod-metrics rp-eod-metrics-4">
    ${[
      ['Daily gross sales',usd(latest.sales,2),'teal'],
      ['Sales vs goal',signedPct(latest.sales,latest.goal),latest.sales>=latest.goal?'teal':'amber'],
      ['Avg transaction',usd(latest.average,2),'violet'],
      ['Round-ups',usd(latest.roundups,2),'rose']
    ].map(([title,value,tone])=>`<div class="panel rp-metric rp-${tone}"><span>${title}</span><strong>${value}</strong><small>${chartDay(latestDate)}</small></div>`).join('')}
  </div>
  ${canManage(ctx)?stores.map(store=>r.savedByStore[store.id]).filter(Boolean).map(draft=>
    `<section class="panel rp-saved"><div>${ctx.icon('file',17)} <strong>EOD draft</strong> · ${ctx.esc(storeName(ctx,draft.store))} · ${chartDay(draft.date)}</div>${actionButton('new-eod','Continue draft',ctx.icon('arrow-right',14),draft.store)}</section>`).join(''):''}
  <div class="rp-section-heading"><h2>Recent reports</h2><span>${period(start,lastDay)}</span></div>
  <div class="rp-report-columns" style="--report-columns:${Math.min(3,stores.length)}">${stores.map(store=>{
    const recent=rows.filter(row=>row.store===String(store.id)).sort((a,b)=>b.date.localeCompare(a.date));
    return `<section><div class="rp-store-title"><strong>${ctx.esc(store.name)}</strong><span>${recent.length} reports</span></div>
      ${recent.map((row,index)=>reportCard(ctx,r,row,index===0)).join('')}</section>`;
  }).join('')}</div>`;
}

function rangeFor(r) {
  const count = Number(r.range);
  return r.range === 'custom' ? {from:r.from||dateAt(lastDay,-29),to:r.to||lastDay} : {from:dateAt(lastDay,1-count),to:lastDay};
}
const sumsByDay = rows => {
  const daily=new Map();
  for(const row of rows){const prev=daily.get(row.date)||{sales:0,transactions:0};daily.set(row.date,{sales:prev.sales+row.sales,transactions:prev.transactions+row.transactions});}
  return [...daily].sort(([a],[b])=>a.localeCompare(b)).map(([date,totals])=>({date,...totals}));
};
function segments(values, max, tone) {
  if(values.length<2)return '';
  const point = (value, i) => [i/(values.length-1)*100,100-value/max*100];
  return values.slice(1).map((value,index)=>{
    const [x1,y1]=point(values[index],index),[x2,y2]=point(value,index+1);
    return `<i class="rp-chart-line rp-line-${tone}" style="--x:${x1}%;--x2:${x2}%;--y:${y1}%;--y2:${y2}%"></i>`;
  }).join('');
}
function lineChart(daily) {
  if(!daily.length)return '<p class="rp-empty">No submitted reports in this period.</p>';
  const selected = daily.length>32?daily.filter((_,i)=>i%Math.ceil(daily.length/28)===0||i===daily.length-1):daily;
  const maxSales = Math.ceil(Math.max(1,...selected.map(row=>row.sales))/4000)*4000;
  const maxTransactions = Math.ceil(Math.max(1,...selected.map(row=>row.transactions))/100)*100;
  return `<div class="rp-chart-layout" role="img" aria-label="Daily total sales and transactions over the selected date range">
    <div class="rp-chart-axis">${[1,.75,.5,.25,0].map(percent=>`<span>${usd(maxSales*percent)}</span>`).join('')}</div>
    <div class="rp-chart-plot">${segments(selected.map(row=>row.sales),maxSales,'teal')}${segments(selected.map(row=>row.transactions),maxTransactions,'amber')}</div>
    <div class="rp-chart-axis rp-chart-axis-right">${[1,.75,.5,.25,0].map(percent=>`<span>${number(maxTransactions*percent)}</span>`).join('')}</div>
    <div class="rp-chart-dates">${selected.filter((_,index)=>index%Math.max(1,Math.floor(selected.length/5))===0||index===selected.length-1).map(row=>`<span>${chartDay(row.date)}</span>`).join('')}</div>
  </div><div class="rp-chart-legend"><span>Total sales</span><span>Transactions</span></div>`;
}
function storeComparison(ctx, rows, stores) {
  const data=stores.map(store=>({name:store.name,...aggregate(rows.filter(row=>row.store===String(store.id)))}));
  const maxSales=Math.max(1,...data.map(row=>row.sales)),maxTransactions=Math.max(1,...data.map(row=>row.transactions));
  return `<div class="rp-bar-chart" role="img" aria-label="Total sales and transactions by location">${data.map(row=>`<div class="rp-bar-store"><div class="rp-bars">
    <div class="rp-bar rp-bar-sales" style="height:${row.sales/maxSales*100}%" title="${usd(row.sales)} total sales"></div>
    <div class="rp-bar rp-bar-transactions" style="height:${row.transactions/maxTransactions*100}%" title="${number(row.transactions)} transactions"></div>
    </div><small>${ctx.esc(row.name)}</small></div>`).join('')}</div><div class="rp-chart-legend"><span>Total sales</span><span>Transactions</span></div>`;
}
function forecast(ctx,stores,horizon,from=today) {
  const prior=rowsBetween(ctx,dateAt(from,-42),dateAt(from,-1),stores);
  const baseline=Array.from({length:7},(_,weekday)=>aggregate(prior.filter(row=>weekDay(row.date)===weekday)));
  const count=Array.from({length:7},(_,weekday)=>Math.max(1,new Set(prior.filter(row=>weekDay(row.date)===weekday).map(row=>row.date)).size));
  const total={sales:0,transactions:0,roundups:0,roundCount:0,average:0};
  for(let i=0;i<horizon;i++){
    const weekday=weekDay(dateAt(from,i));
    for(const key of ['sales','transactions','roundups','roundCount'])total[key]+=baseline[weekday][key]/count[weekday];
  }
  total.average = total.transactions ? total.sales/total.transactions : 0;
  return total;
}
function projectionCard(ctx,r,stores) {
  const {icon}=ctx;
  const totals=forecast(ctx,stores,r.horizon);
  return `<section class="panel rp-projection">
    <div class="rp-section-heading"><div><h3>Sales projection</h3><p>${period(today,dateAt(today,r.horizon-1))} · Based on six weeks of submitted reports</p></div>
      <div class="rp-controls"><div class="rp-segment" role="group" aria-label="Projection window">${[7,30].map(n=>toggle(n===r.horizon,'horizon',n,n+' days')).join('')}</div>
      ${canManage(ctx)?actionButton('flag','Flag projection',icon('flag',14),'','primary'):''}</div></div>
    <div class="rp-projection-grid">${metricDefs.map(m=>`<div><span>${m.name}</span><strong>${m.format(totals[m.key])}</strong></div>`).join('')}</div>
  </section>`;
}
function analyticsView(ctx,r) {
  const {esc}=ctx;
  const {from,to}=rangeFor(r);
  const stores=filterStores(ctx,r.store);
  const current=rowsBetween(ctx,from,to,stores);
  const length=from<=to?Math.round((Date.parse(to)-Date.parse(from))/86400000)+1:0;
  const previous=r.compare==='previous'&&length?rowsBetween(ctx,dateAt(from,-length),dateAt(from,-1),stores):[];
  const totals=aggregate(current);
  const comparison=r.compare==='year'?aggregate(current.map(row=>({...row,sales:row.previousSales,transactions:row.previousTransactions,roundups:row.previousRoundups,roundCount:row.previousRoundCount || Math.round(row.previousTransactions*.25)}))):aggregate(previous);
  const goalPercent=totals.goal?totals.sales/totals.goal*100:0;
  return `<div class="rp-analytics-toolbar toolbar">
    <div class="rp-segment" role="group" aria-label="Analytics date range">${[['7','7D'],['30','30D'],['60','60D'],['90','90D'],['180','All'],['custom','Custom']].map(([value,label])=>toggle(r.range===value,'range',value,label)).join('')}</div>
    <div class="rp-controls">${r.range==='custom'?`<label>From <input class="field" type="date" data-action="reporting:from" value="${esc(from)}"></label><label>To <input class="field" type="date" data-action="reporting:to" value="${esc(to)}"></label>`:''}
      <label>Compare <select class="field" data-action="reporting:compare"><option value="none"${r.compare==='none'?' selected':''}>No comparison</option><option value="previous"${r.compare==='previous'?' selected':''}>Previous period</option><option value="year"${r.compare==='year'?' selected':''}>Last year</option></select></label></div>
  </div>
  <div class="rp-coverage"><span>${from<=to?period(from,to):'Choose an end date on or after the start date.'}</span><span>${stores.length} ${stores.length===1?'location':'locations'} · ${current.length} reports</span></div>
  <div class="rp-eod-metrics rp-eod-metrics-5">${metricDefs.map(m=>`<div class="panel rp-metric rp-${m.tone}"><span>${m.name}</span><strong>${m.format(totals[m.key])}</strong><small>${r.compare==='none'?'No comparison':badge(signedPct(totals[m.key],comparison[m.key]),totals[m.key]>=comparison[m.key]?'positive':'attention')+' '+m.format(comparison[m.key])}</small></div>`).join('')}</div>
  <div class="rp-chart-grid">
   <section class="panel rp-chart-card"><div class="rp-chart-heading"><h3>Daily trend</h3><span>${period(from,to)}</span></div>${lineChart(sumsByDay(current))}</section>
   <section class="panel rp-chart-card"><div class="rp-chart-heading"><h3>Location comparison</h3><span>${period(from,to)}</span></div>${storeComparison(ctx,current,stores)}</section>
   <section class="panel rp-chart-card rp-goal"><div class="rp-chart-heading"><h3>Goal performance</h3><span>${current.length} daily reports</span></div>
    <strong>${goalPercent.toFixed(1)}%</strong><span> of recorded sales goals</span><div class="rp-goal-track" role="meter" aria-label="Percent of sales goal" aria-valuenow="${Math.round(goalPercent)}" aria-valuemax="${Math.max(100,Math.round(goalPercent))}"><div style="width:${Math.min(100,goalPercent)}%"></div></div><small>${usd(totals.sales)} of ${usd(totals.goal)} goal</small>
   </section>
   <section class="panel rp-chart-card"><div class="rp-chart-heading"><h3>Day-of-week patterns</h3><span>Average sales</span></div>
    <div class="rp-week-bars">${dayNames.map((day,i)=>{const group=current.filter(row=>weekDay(row.date)===i); const value=group.length?aggregate(group).sales/new Set(group.map(row=>row.date)).size:0;return `<div><span>${day}</span><i style="width:${Math.min(100,value/Math.max(1,totals.sales/Math.max(1,length))*74)}%"></i><small>${usd(value)}</small></div>`;}).join('')}</div>
   </section>
  </div>
  ${projectionCard(ctx,r,stores)}`;
}
function savedFlags(ctx, r) {
  r.flags ??= ['Retail','Washers'].flatMap(space=>{
    const stores=ctx.stores.filter(store=>store.space===space).slice(0,1);
    return stores.length?[{id:'demo-forecast-'+space,stores:stores.map(store=>String(store.id)),
      horizon:7,from:'2026-11-24',to:'2026-11-30',date:'2026-11-23',
      metrics:forecast(ctx,stores,7,'2026-11-24')}]:[];
  });
  return r.flags;
}
function flaggedView(ctx,r) {
  const {esc,icon}=ctx;
  const visible=storeList(ctx).map(store=>String(store.id));
  const flags=savedFlags(ctx,r).filter(flag=>flag.stores.every(id=>visible.includes(id)))
    .filter(flag=>r.store==='all'||!visible.includes(r.store)||flag.stores.includes(r.store));
  return `<div class="rp-section-heading"><div><h2>Projection vs actual</h2><p>Flag a projection to compare it with submitted end-of-day reports.</p></div>${actionButton('view','Open analytics',icon('chart',15),'analytics')}</div>
  <div class="rp-flag-list">${flags.length?flags.map(flag=>{
    const stores=ctx.stores.filter(store=>flag.stores.includes(String(store.id))&&visible.includes(String(store.id)));
    const rows=rowsBetween(ctx,flag.from,flag.to,stores);
    const complete=rows.length>=flag.horizon*stores.length;
    const actual=aggregate(rows);
    return `<article class="panel rp-flag-card"><div class="rp-section-heading"><div><h3>${esc(stores.map(store=>store.name).join(' · '))}</h3><p>${period(flag.from,flag.to)} · Flagged ${chartDay(flag.date)}</p></div>${badge(complete?'Complete':'Waiting for reports',complete?'positive':'plain')}</div>
    <div class="rp-table-wrap"><table class="table rp-flag-table"><thead><tr><th>Metric</th><th>Projection</th><th>Actual</th><th>Variance</th></tr></thead><tbody>${metricDefs.map(m=>`<tr><th scope="row">${m.name}</th><td>${m.format(flag.metrics[m.key])}</td><td>${rows.length?m.format(actual[m.key]):'—'}</td><td>${complete?badge(signedPct(actual[m.key],flag.metrics[m.key]),actual[m.key]>=flag.metrics[m.key]?'positive':'attention'):'—'}</td></tr>`).join('')}</tbody></table></div>
    <footer>${rows.length} of ${flag.horizon*stores.length} store-day reports</footer></article>`;
  }).join(''):'<div class="panel rp-empty">No flagged projections for these locations.</div>'}</div>`;
}
function eod(ctx) {
  const r=stateFor(ctx);
  return `<div class="rp-page rp-eod">${eodToolbar(ctx,r)}${r.eodView==='analytics'?analyticsView(ctx,r):r.eodView==='projections'?flaggedView(ctx,r):reportsView(ctx,r)}</div>`;
}

function tasks(ctx) {
  const {esc,icon}=ctx,r=stateFor(ctx);
  const states=['Pending','Completed','Cancelled','All'];
  const visible=r.tasks.filter(task=>r.taskTab==='All'||task.status===r.taskTab)
    .filter(task=>r.taskDue==='any'||(r.taskDue==='today'?task.due===today:task.due>=today&&task.due<=dateAt(today,6)));
  return `<div class="rp-page">
    <div class="panel rp-resource-bar toolbar"><div class="rp-segment" role="group" aria-label="Task status">
      ${states.map(status=>toggle(r.taskTab===status,'task-tab',status,status)).join('')}</div>
      <div class="rp-controls"><label>Due <select class="field" data-action="reporting:task-due"><option value="any"${r.taskDue==='any'?' selected':''}>Any date</option><option value="today"${r.taskDue==='today'?' selected':''}>Today</option><option value="week"${r.taskDue==='week'?' selected':''}>Next 7 days</option></select></label>
      ${canManage(ctx)?actionButton('new-task','New task',icon('plus',14),'','primary'):''}</div></div>
    <div class="rp-task-list">${visible.length?visible.map(task=>`<article class="panel rp-task"><div class="rp-resource-icon">${icon(task.status==='Completed'?'check':'tasks',18)}</div>
      <div><h3>${esc(task.name)}</h3><p>${esc(task.assignee)} · Due ${chartDay(task.due)}</p></div>
      <div class="rp-task-actions">${badge(esc(task.status),task.status==='Completed'?'positive':'plain')}${task.status==='Pending'?actionButton('complete-task','Complete',icon('check',13),esc(task.id)):task.status==='Completed'?actionButton('reopen-task','Reopen','',esc(task.id)):''}
      ${task.status==='Pending'&&canManage(ctx)?actionButton('cancel-task','Cancel','',esc(task.id)):''}</div>
    </article>`).join(''):'<div class="panel rp-empty">No tasks match these filters.</div>'}</div>
  </div>`;
}

function sops(ctx) {
  const {esc,icon}=ctx,r=stateFor(ctx);
  const search=r.sopQuery || '';
  const shown=procedures.filter(sop=>[sop.name,sop.group].join(' ').toLowerCase().includes(search.toLowerCase()));
  return `<div class="rp-page">
    <div class="panel rp-resource-bar toolbar">
      <form class="rp-search" data-action="reporting:search-sop"><label for="sop-demo-search">Find a procedure</label><div><input id="sop-demo-search" class="field" name="q" type="search" placeholder="Search procedures" value="${esc(search)}"><button class="btn" type="submit">${icon('search',14)} Search</button></div></form>
      ${r.acknowledged.length?badge(r.acknowledged.length+' acknowledged','positive'):''}
    </div>
    <div class="rp-resource-grid">${shown.length?shown.map(sop=>{
      const read=r.acknowledged.includes(sop.id);
      return `<article class="panel rp-resource-card"><div class="rp-resource-top"><div class="rp-resource-icon">${icon('book',18)}</div>${read?badge('Acknowledged','positive'):sop.required?badge('Acknowledgment required','attention'):''}</div>
        <h3>${sop.name}</h3><p>${sop.group} · ${sop.minutes} min read</p>${actionButton('open-sop','Read procedure',icon('external',14),sop.id)}</article>`;
    }).join(''):'<div class="panel rp-empty">No procedures match your search.</div>'}</div>
    </div>`;
}
function training(ctx) {
  const {icon}=ctx,r=stateFor(ctx);
  return `<div class="rp-page">
    <div class="rp-section-heading"><h2>My courses</h2><span>${courseItems.filter(course=>(r.training[course.id]||[]).length===course.lessons.length).length} completed</span></div>
    <div class="rp-resource-grid">${courseItems.map(course=>{
      const count=(r.training[course.id]||[]).length;
      const finished=count===course.lessons.length;
      return `<article class="panel rp-resource-card"><div class="rp-resource-top"><div class="rp-resource-icon">${icon('training',19)}</div>${finished?badge('Complete','positive'):''}</div>
        <h3>${course.name}</h3><p>${course.category} · ${course.lessons.length} lessons</p>
        <div class="rp-progress" role="progressbar" aria-label="${course.name} progress" aria-valuemin="0" aria-valuemax="${course.lessons.length}" aria-valuenow="${count}"><span style="width:${count/course.lessons.length*100}%"></span></div><small>${count} of ${course.lessons.length} complete</small>
        ${actionButton('open-course',finished?'Review course':count?'Continue course':'Open course',icon('arrow-right',14),course.id)}</article>`;
    }).join('')}</div></div>`;
}
function formsView(ctx) {
  const {esc,icon}=ctx,r=stateFor(ctx);
  return `<div class="rp-page"><div class="rp-section-heading"><h2>Available forms</h2></div>
    <div class="rp-resource-grid">${forms.map(form=>`<article class="panel rp-resource-card"><div class="rp-resource-icon">${icon(form.icon,18)}</div><h3>${form.name}</h3><p>${form.description}</p>${actionButton('open-form','Open form',icon('external',14),form.id)}</article>`).join('')}</div>
    <div class="rp-section-heading"><h2>My submissions</h2><span>${r.submissions.length} submitted</span></div>
    <section class="panel rp-submissions">${r.submissions.length?r.submissions.map(form=>`<div><span><b>${esc(form.name)}</b><small>${esc(form.location)} · ${esc(form.subject)}</small></span>${badge('Submitted','positive')}</div>`).join(''):'<p class="rp-empty">Your submitted forms will appear here.</p>'}</section></div>`;
}
function whatsNew(ctx) {
  const {icon}=ctx,r=stateFor(ctx);
  return `<div class="rp-page rp-whats-new">
    <article class="panel rp-release"><div class="rp-resource-icon">${icon('sparkles',18)}</div><div><time datetime="2026-12-03">Dec 3, 2026</time><h3>December in The Space</h3><p>Holiday lights and two familiar faces have joined the workspace headers for December.</p></div></article>
    <article class="panel rp-release"><div class="rp-resource-icon">${icon('chart',18)}</div><div><time datetime="2026-12-03">Dec 3, 2026</time><h3>Track flagged sales projections</h3><p>Compare a saved forecast with actual sales as end-of-day reports come in.</p>${actionButton('show-forecast','Open flagged projections',icon('external',14))}</div></article>
    <article class="panel rp-release"><div class="rp-resource-icon">${icon('file',18)}</div><div><time datetime="2026-12-02">Dec 2, 2026</time><h3>Drafts have their own place</h3><p>Pick up a saved document draft through Drafted documents while starting a fresh document separately.</p>${actionButton('go-documents','Open Document Center',icon('external',14))}</div></article>
    ${r.readRelease?badge('Up to date','positive'):actionButton('read-release','Mark updates read',icon('check',14))}
  </div>`;
}
function storesForInput(ctx, selected) {
  return storeList(ctx).map(store=>`<option value="${ctx.esc(store.id)}"${String(store.id)===String(selected)?' selected':''}>${ctx.esc(store.name)}</option>`).join('');
}
function openNewEod(ctx,r,draftStore) {
  const selected=filterStores(ctx,r.store)[0];
  if(!selected)return;
  const resumed=storeList(ctx).some(store=>store.id===draftStore)?r.savedByStore[draftStore]:null;
  const draft=resumed||{date:today,store:selected.id,sales:'',transactions:'',roundups:'',roundCount:'',notes:''};
  ctx.modal({title:resumed?'Continue EOD draft':'New EOD report',
    body:`<form class="rp-form" id="portfolio-eod-form" data-action="reporting:submit-eod">
      <label>Location<select name="store" class="field" required>${resumed?`<option value="${ctx.esc(draft.store)}">${ctx.esc(storeName(ctx,draft.store))}</option>`:storesForInput(ctx,draft.store)}</select></label>
      <label>Report date<input name="date" class="field" type="date" value="${ctx.esc(draft.date)}" max="${today}" required></label>
      <label>Total sales<input name="sales" class="field" type="number" min="0" max="500000" step=".01" value="${ctx.esc(draft.sales)}" required></label>
      <label>Transactions<input name="transactions" class="field" type="number" min="0" max="10000" value="${ctx.esc(draft.transactions)}" required></label>
      <label>Round-ups ($)<input name="roundups" class="field" type="number" min="0" max="500000" step=".01" value="${ctx.esc(draft.roundups)}"></label>
      <label>Round-up count<input name="roundCount" class="field" type="number" min="0" max="10000" value="${ctx.esc(draft.roundCount)}"></label>
      <label class="rp-form-wide">Today’s updates<textarea name="notes" class="field" rows="4" placeholder="Store notes and handoff details" maxlength="500">${ctx.esc(draft.notes)}</textarea></label></form>`,
    footer:`<button class="btn" type="button" form="portfolio-eod-form" data-action="reporting:save-eod">Save draft</button><button class="btn primary" type="submit" form="portfolio-eod-form">Submit report</button>`});
}
function openReport(ctx,id) {
  const [storeId,date]=id.split('~');
  const store=filterStores(ctx,'all').find(item=>String(item.id)===storeId);
  if(!store||!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(date||''))return;
  const row=rowsBetween(ctx,date,date,[store])[0];
  if(!row)return;
  ctx.modal({title:store.name+' · '+chartDay(date),body:`<div class="rp-detail-modal">${reportDetails(row)}<div class="rp-report-note"><b>Today’s updates</b><p>${ctx.esc(row.notes)}</p><small>Submitted by ${ctx.esc(row.author)}</small></div></div>`,
    footer:`<button class="btn" type="button" data-action="reporting:close">Close report</button>`});
}
function openNewTask(ctx) {
  ctx.modal({title:'New task',body:`<form id="portfolio-task-form" data-action="reporting:add-task" class="rp-form">
    <label class="rp-form-wide">Task<input class="field" name="title" placeholder="What needs to be done?" maxlength="90" required></label>
    <label>Assigned to<select class="field" name="assignee"><option>Store team</option>${ctx.people.map(person=>`<option>${ctx.esc(person.name)}</option>`).join('')}</select></label>
    <label>Due date<input class="field" name="due" type="date" value="${today}" required></label></form>`,
    footer:'<button class="btn primary" type="submit" form="portfolio-task-form">Create task</button>'});
}
function openSop(ctx,r,id) {
  const sop=procedures.find(item=>item.id===id);
  if(!sop)return;
  const acknowledged=r.acknowledged.includes(id);
  ctx.modal({title:sop.name,
    body:`<div class="rp-detail-modal"><p class="rp-context">${sop.group} · ${sop.minutes} min read</p><ol class="rp-step-list">${sop.body.map(item=>'<li>'+item+'</li>').join('')}</ol></div>`,
    footer:acknowledged?badge('Acknowledged','positive'):actionButton('ack-sop','Acknowledge',ctx.icon('check',14),id,'primary')});
}
function openTraining(ctx,r,id) {
  const course=courseItems.find(item=>item.id===id);
  if(!course)return;
  const completed=r.training[id]||[];
  ctx.modal({title:course.name,body:`<div class="rp-course-lessons">${course.lessons.map((lesson,index)=>`<div><span>${badge(String(index+1))} <b>${lesson}</b></span>${completed.includes(index)?badge('Completed','positive'):actionButton('complete-lesson','Mark complete',ctx.icon('check',14),id+'~'+index)}</div>`).join('')}</div>`,
    footer:actionButton('close','Done','','','primary')});
}
function openForm(ctx,id) {
  const form=forms.find(item=>item.id===id);
  if(!form)return;
  ctx.modal({title:form.name,body:`<form id="portfolio-resource-form" class="rp-form" data-action="reporting:submit-form" data-value="${form.id}">
      <label>Location<select name="store" class="field" required>${storesForInput(ctx,ctx.state.location)}</select></label>
      <label>Priority<select name="priority" class="field"><option>Routine</option><option>Urgent</option></select></label>
      <label class="rp-form-wide">Subject<input name="subject" class="field" required maxlength="100"></label>
      <label class="rp-form-wide">Details<textarea name="details" class="field" rows="4" required maxlength="500"></textarea></label>
    </form>`,footer:'<button class="btn primary" type="submit" form="portfolio-resource-form">Submit form</button>'});
}
const dataFrom = el => Object.fromEntries(new FormData(el instanceof HTMLFormElement?el:el.form));

export const reportingViews = {eod,tasks,forms:formsView,sops,training,'whats-new':whatsNew};

export function reportingAction(raw,el,ctx) {
  const action=raw.replace(/^reporting:/,'');
  const value=el.dataset.value ?? el.value;
  const r=stateFor(ctx);
  switch (action) {
    case 'view': r.eodView=value; break;
    case 'store': r.store=value; break;
    case 'range': r.range=value; break;
    case 'compare': r.compare=value; break;
    case 'from': r.from=value; break;
    case 'to': r.to=value; break;
    case 'horizon': r.horizon=Number(value); break;
    case 'expand': {
      const expanded=r.expanded[value] ?? value.endsWith(lastDay);
      r.expanded[value]=!expanded;
      break;
    }
    case 'open-report': openReport(ctx,value); break;
    case 'new-eod': if(canManage(ctx))openNewEod(ctx,r,value); break;
    case 'save-eod': {
      if(!canManage(ctx))return;
      const draft=dataFrom(el);
      if(!storeList(ctx).some(store=>store.id===draft.store))return;
      r.savedByStore[draft.store]=draft;
      ctx.closeModal();
      ctx.toast('EOD draft saved.');
      break;
    }
    case 'submit-eod': {
      if(!canManage(ctx)||!el.checkValidity())return;
      const fields=dataFrom(el);
      const store=storeList(ctx).find(item=>String(item.id)===fields.store);
      if(!store)return;
      const sample=sampleRow(store,fields.date,ctx.stores.indexOf(store));
      const row={...sample,sales:Number(fields.sales),transactions:Number(fields.transactions),roundups:Number(fields.roundups),roundCount:Number(fields.roundCount),notes:fields.notes||'Closing report submitted.',author:ctx.people[0]?.name||'Demo manager'};
      r.created=[row,...r.created.filter(item=>item.id!==row.id)];
      if(r.savedByStore[fields.store]?.date===fields.date)delete r.savedByStore[fields.store];
      r.eodView='reports';
      r.expanded[row.id]=true;
      ctx.closeModal();
      ctx.toast('End-of-day report submitted for '+store.name+'.');
      break;
    }
    case 'flag': {
      if(!canManage(ctx))return;
      const stores=filterStores(ctx,r.store);
      const ids=stores.map(store=>String(store.id));
      const flags=savedFlags(ctx,r);
      if(flags.some(flag=>flag.from===today&&flag.horizon===r.horizon&&flag.stores.join()===ids.join())){
        ctx.toast('This projection is already flagged.');
      }else{
        flags.unshift({id:'flag-'+Date.now(),stores:ids,from:today,to:dateAt(today,r.horizon-1),date:today,horizon:r.horizon,metrics:forecast(ctx,stores,r.horizon)});
        ctx.toast('Projection flagged for comparison.');
      }
      r.eodView='projections';
      break;
    }
    case 'task-tab': r.taskTab=value; break;
    case 'task-due': r.taskDue=value; break;
    case 'new-task': if(canManage(ctx))openNewTask(ctx); break;
    case 'add-task': {
      if(!canManage(ctx)||!el.checkValidity())return;
      const data=dataFrom(el);
      if(!data.title.trim())return;
      r.tasks.unshift({id:'task-'+Date.now(),name:data.title.trim(),due:data.due,assignee:data.assignee,status:'Pending'});
      r.taskTab='Pending';
      ctx.closeModal();
      ctx.toast('Task added.');
      break;
    }
    case 'complete-task':
    case 'reopen-task':
    case 'cancel-task': {
      if(action==='cancel-task'&&!canManage(ctx))return;
      const task=r.tasks.find(item=>item.id===value);
      if(!task)return;
      task.status={'complete-task':'Completed','reopen-task':'Pending','cancel-task':'Cancelled'}[action];
      ctx.toast('Task '+(action==='reopen-task'?'reopened':task.status.toLowerCase())+'.');
      break;
    }
    case 'search-sop': r.sopQuery=dataFrom(el).q; break;
    case 'open-sop': openSop(ctx,r,value); break;
    case 'ack-sop':
      if(!r.acknowledged.includes(value))r.acknowledged.push(value);
      ctx.closeModal();
      ctx.toast('Procedure acknowledged.');
      break;
    case 'open-course': openTraining(ctx,r,value); break;
    case 'complete-lesson': {
      const [id,index]=value.split('~');
      const completed=r.training[id] ||= [];
      if(!completed.includes(Number(index)))completed.push(Number(index));
      openTraining(ctx,r,id);
      ctx.toast('Lesson completed.');
      break;
    }
    case 'open-form': openForm(ctx,value); break;
    case 'submit-form': {
      if(!el.checkValidity())return;
      const form=forms.find(item=>item.id===value);
      const fields=dataFrom(el);
      if(!form||!fields.subject.trim()||!fields.details.trim())return;
      r.submissions.unshift({name:form.name,subject:fields.subject,location:storeName(ctx,fields.store),priority:fields.priority});
      ctx.closeModal();
      ctx.toast('Form submitted.');
      break;
    }
    case 'show-forecast': r.eodView='projections';ctx.navigate('eod');break;
    case 'go-documents': ctx.navigate('documents');break;
    case 'read-release': r.readRelease=true;ctx.toast('Updates marked read.');break;
    case 'close': ctx.closeModal();break;
    default: return false;
  }
  return true;
}
