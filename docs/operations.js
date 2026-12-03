const BASE_DATE = '2026-12-03';
const BASE_SUNDAY = '2026-11-29';
const DAY = 86_400_000;
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const SHORT = new Intl.DateTimeFormat('en-US', {month:'short', day:'numeric', timeZone:'UTC'});
const LONG = new Intl.DateTimeFormat('en-US', {weekday:'long', month:'long', day:'numeric', timeZone:'UTC'});
const WEEKDAY = new Intl.DateTimeFormat('en-US', {weekday:'short', timeZone:'UTC'});

const toDate = value => new Date(value + 'T00:00:00Z');
const iso = value => value.toISOString().slice(0, 10);
const addDays = (date, count) => iso(new Date(toDate(date).getTime() + count * DAY));
const short = date => SHORT.format(toDate(date));
const large = date => LONG.format(toDate(date));
const weekDates = offset => Array.from({length:7}, (_, day) => addDays(BASE_SUNDAY, offset * 7 + day));
const sunday = date => addDays(date, -toDate(date).getUTCDay());
const weekOf = date => Math.round((toDate(sunday(date)) - toDate(BASE_SUNDAY)) / (7 * DAY));
const number = text => {
  const [hours, mins] = text.split(':').map(Number);
  return hours * 60 + mins;
};
const duration = (start, end) => (number(end) - number(start) + 1440) % 1440;
const clock = time => {
  if (!time) return '—';
  const [hours, mins] = time.split(':').map(Number);
  return (hours % 12 || 12) + (mins ? ':' + String(mins).padStart(2, '0') : '') + (hours >= 12 ? 'p' : 'a');
};
const span = shift => clock(shift.start) + '–' + clock(shift.end);
const elementValue = el => el.value || el.dataset.value || '';
const viewButton = (ctx, label, path, icon) => `<button type="button" class="btn" data-action="ops:go" data-value="${ctx.esc(path)}">${icon ? ctx.icon(icon, 15) : ''}${ctx.esc(label)}</button>`;
const button = (ctx, label, action, value = '', variant = '', icon = '') => `<button type="button" class="btn ${variant}" data-action="ops:${action}" data-value="${ctx.esc(String(value))}">${icon ? ctx.icon(icon, 15) : ''}${ctx.esc(label)}</button>`;
const iconButton = (ctx, icon, label, action, value) => `<button type="button" class="btn ops-icon-btn" aria-label="${ctx.esc(label)}" title="${ctx.esc(label)}" data-action="ops:${action}" data-value="${ctx.esc(String(value))}">${ctx.icon(icon, 15)}</button>`;
const controls = (ctx, cancel = 'Cancel') => button(ctx, cancel, 'close');
const submit = (form, label, variant = 'primary') => `<button type="submit" form="${form}" class="btn ${variant}">${label}</button>`;
const empty = (ctx, icon, title, body) => `<div class="ops-empty panel"><span>${ctx.icon(icon, 25)}</span><strong>${ctx.esc(title)}</strong>${body ? `<p>${ctx.esc(body)}</p>` : ''}</div>`;

function ops(ctx) {
  ctx.state.ops ??= {
    week: 0, rosterDate: BASE_DATE, checklistDate: BASE_DATE, timeOffMonth: '2026-12-01', deliveryMonth: '2026-12-01',
    scheduleStore: 'all', scheduleMode: 'working', shifts: {}, breaks: {}, checklists: {}, notes: {}, timeOff: null, deliveries: null,
    deliveryFilter: 'all', timeOffView: 'calendar', showNotes: true, history: [],
  };
  return ctx.state.ops;
}

function currentStores(ctx) {
  const available = ctx.spaceStores?.length ? ctx.spaceStores : ctx.stores;
  return available || [];
}

function storeMatches(store, selection) {
  return String(store?.id) === String(selection) || store?.name === selection;
}

function location(ctx) {
  const stores = currentStores(ctx);
  return stores.find(store => storeMatches(store, ctx.state.location)) || stores[0];
}

function selectStore(ctx, selection, action, {all = false, label = 'Location'} = {}) {
  return `<select class="field ops-select" aria-label="${label}" data-action="ops:${action}">
    ${all ? `<option value="all" ${selection === 'all' ? 'selected' : ''}>All locations</option>` : ''}
    ${currentStores(ctx).map(store => `<option value="${ctx.esc(String(store.id))}" ${storeMatches(store, selection) ? 'selected' : ''}>${ctx.esc(store.name)}</option>`).join('')}
  </select>`;
}

function dateInput(ctx, value, action) {
  return `<label class="ops-date-field">${ctx.icon('calendar', 14)}<input class="field" type="date" aria-label="Date" value="${value}" data-action="ops:${action}"></label>`;
}

function team(ctx, store) {
  let available = ctx.people.filter(person => storeMatches(store, person.location));
  if (available.length < 4) {
    const eligible = ctx.people.filter(person => ctx.stores.some(candidate => candidate.space === store?.space && storeMatches(candidate, person.location)));
    const index = Math.max(0, ctx.stores.findIndex(candidate => candidate.id === store?.id)) * 3 % Math.max(eligible.length, 1);
    const rotated = [...eligible.slice(index), ...eligible.slice(0, index)];
    available = [...new Map([...available, ...rotated].map(person => [person.id, person])).values()];
  }
  return available;
}

function personById(ctx, id) {
  return ctx.people.find(person => String(person.id) === String(id));
}

function abbreviated(person) {
  if (!person) return 'Open shift';
  const words = person.name.split(' ');
  return words[0] + (words.length > 1 ? ' ' + words.at(-1)[0] + '.' : '');
}

function roleAbbr(role) {
  if (/manager/i.test(role)) return 'Mgr';
  if (/keyholder/i.test(role)) return 'KH';
  if (/inventory/i.test(role)) return 'Inv';
  if (/adoption/i.test(role)) return 'AC';
  if (/driver/i.test(role)) return 'Drv';
  return 'Staff';
}

const initialShifts = [
  {start:'06:30', end:'14:30', kind:'Opening', assignment:'Inventory count and orders'},
  {start:'07:30', end:'15:30', kind:'Opening', assignment:'Open register, warm handoff'},
  {start:'09:30', end:'14:00', kind:'Mid', assignment:'Pickups and stock rotation'},
  {start:'12:30', end:'19:00', kind:'Mid', assignment:'Receiving and floor coverage'},
  {start:'14:00', end:'22:00', kind:'Closing', assignment:'Counts, facing, closing'},
  {start:'15:00', end:'22:00', kind:'Closing', assignment:'Customer pickup and close'},
];

function weekRecord(ctx, store, offset = ops(ctx).week) {
  const key = store.id + '@' + offset;
  const data = ops(ctx);
  if (!data.shifts[key]) {
    const all = team(ctx, store);
    const floor = all.filter(person => person.role !== 'Driver');
    const drivers = all.filter(person => person.role === 'Driver');
    const dates = weekDates(offset);
    const published = dates.flatMap((date, day) => {
      const assignments = day === 0 || day === 6 ? [0, 2, 4] : [0, 1, 2, 4, 5];
      const shiftList = assignments.filter((_, order) => order < floor.length).map((index, order) => {
        const member = floor[((day * 2 + offset + order) % floor.length + floor.length) % floor.length];
        const pattern = initialShifts[index];
        return {...pattern, id: key + '|' + day + '|' + order, person: member.id, date, status:'scheduled'};
      });
      const calledOut = day === 2 && offset === 0 && store.id === 'northside'
        ? floor.find(person => !shiftList.some(shift => shift.person === person.id)) : null;
      if (calledOut) {
        shiftList.push({id:key + '|2|callout', person:calledOut.id, date, start:'14:00', end:'22:00', kind:'Closing', assignment:'Floor coverage', status:'called out'});
      }
      if (date === BASE_DATE && store.id === currentStores(ctx)[0]?.id && shiftList[2]) {
        const mid = shiftList[2];
        shiftList.push({...mid, id:key + '|4|split', start:'15:30', end:'18:30', assignment:'Return for evening coverage'});
      }
      if (drivers.length && day !== 0) {
        shiftList.push({id:key + '|' + day + '|driver', person:drivers[day % drivers.length].id, date, start:'08:00', end:'14:00', kind:'Driver', assignment:'Local delivery route', status:'scheduled'});
      }
      return shiftList;
    });
    data.shifts[key] = {published, draft:null};
  }
  return data.shifts[key];
}

const byStart = (a, b) => number(a.start) - number(b.start);
const activeShifts = list => list.filter(shift => shift.status !== 'called out');
const weeklyHours = list => Math.round(activeShifts(list).reduce((sum, shift) => sum + duration(shift.start, shift.end) / 60, 0) * 10) / 10;

const canReviewSchedule = ctx => ctx.state.persona === 'Manager';
const canAddEvent = ctx => canReviewSchedule(ctx) || ctx.state.persona === 'Adoption Coordinator';
const showingDraft = ctx => canReviewSchedule(ctx) && ops(ctx).scheduleMode === 'working';

function currentWeekShifts(ctx, selected) {
  const record = weekRecord(ctx, selected);
  return showingDraft(ctx) ? record.draft || record.published : record.published;
}

function findShift(ctx, id) {
  for (const store of currentStores(ctx)) {
    const record = weekRecord(ctx, store);
    const list = showingDraft(ctx) ? record.draft || record.published : record.published;
    const shift = list.find(item => item.id === id);
    if (shift) return {store, record, shift};
  }
  return null;
}

function scheduleStores(ctx) {
  const selection = ops(ctx).scheduleStore;
  const stores = currentStores(ctx);
  return stores.some(store => storeMatches(store, selection)) ? stores.filter(store => storeMatches(store, selection)) : stores;
}

function nativeWeekHeader(ctx) {
  const data = ops(ctx);
  const dates = weekDates(data.week);
  const label = short(dates[0]) + ' – ' + short(dates[6]) + ', ' + dates[6].slice(0, 4);
  return `<div class="ops-week-control">
    ${iconButton(ctx, 'chevron-left', 'Previous week', 'week', -1)}
    <strong>${label}</strong>
    ${iconButton(ctx, 'chevron-right', 'Next week', 'week', 1)}
    ${button(ctx, 'This week', 'this-week', '', 'ops-today')}
  </div>`;
}

function scheduleCard(ctx, shift) {
  const person = personById(ctx, shift.person);
  const state = shift.status !== 'scheduled' ? shift.status : '';
  const kind = shift.kind.toLowerCase();
  return `<button type="button" class="ops-shift ops-shift--${kind} ${state === 'called out' ? 'is-called-out' : ''}" data-action="ops:shift" data-value="${ctx.esc(shift.id)}" aria-label="${ctx.esc([person?.name || 'Open shift', large(shift.date), span(shift), kind, state].filter(Boolean).join(', '))}">
    <span><strong>${ctx.esc(abbreviated(person))}</strong>${person && kind !== 'driver' ? ` <small>[${roleAbbr(person.role)}]</small>` : ''}</span>
    ${state === 'called out' ? `<span class="ops-shift-icon" title="Called out">${ctx.icon('warning', 12)}</span>` : ''}
    <span class="ops-shift-time">${shift.kind === 'Opening' ? 'Open' : shift.kind === 'Closing' ? 'Close' : ctx.esc(shift.kind)} <span>${span(shift)}</span></span>
  </button>`;
}

function holidayName(date) {
  const day = date.slice(5);
  if (day === '12-24') return 'Christmas Eve';
  if (day === '12-25') return 'Christmas';
  if (day === '12-31') return 'New Year’s Eve';
  if (day === '01-01') return 'New Year’s Day';
  return '';
}

function eventsFor(ctx, store, dates) {
  const custom = ops(ctx).notes[store.id] || [];
  const starter = dates.includes('2026-12-05') && currentStores(ctx)[0]?.id === store.id
    ? [{id:'winter-adoption', date:'2026-12-05', text:'Community adoption event', kind:'General event'}] : [];
  return [...starter, ...custom]
    .filter(event => dates.includes(event.date) && (event.kind === 'General event' || ctx.state.persona === 'Manager'))
    .sort((a, b) => a.date.localeCompare(b.date));
}

function renderStoreWeek(ctx, store, index) {
  const data = ops(ctx);
  const record = weekRecord(ctx, store);
  const dates = weekDates(data.week);
  const shifts = currentWeekShifts(ctx, store);
  const editable = showingDraft(ctx);
  const hasDraft = editable && record.draft;
  const notes = eventsFor(ctx, store, dates);
  return `<section class="ops-week-store ops-tone-${index % 3}" aria-label="${ctx.esc(store.name)} schedule">
    <div class="ops-store-band">
      <span class="ops-store-dot"></span><strong>${ctx.esc(store.name)}</strong>
      <span class="pill ${hasDraft ? 'ops-draft-pill' : 'ops-ok-pill'}">${hasDraft ? 'Draft changes' : 'Published'}</span>
      ${editable ? button(ctx, 'Manage', 'store-manage', store.id, 'ops-minor', 'settings') : ''}
      <span class="ops-store-status">${ctx.icon(hasDraft ? 'edit' : 'lock', 12)} ${hasDraft ? 'Awaiting review' : 'Published · changes require review'}</span>
    </div>
    <div class="ops-week-grid">
      ${dates.map(date => {
        const holiday = holidayName(date);
        const own = shifts.filter(shift => shift.date === date).sort((a, b) => Number(a.kind === 'Driver') - Number(b.kind === 'Driver') || byStart(a, b));
        return `<div class="ops-week-day ${date === BASE_DATE ? 'is-today' : ''}">
          <div class="ops-day-head ${holiday ? 'is-holiday' : ''}"><span>${WEEKDAY.format(toDate(date))}</span><strong>${toDate(date).getUTCDate()}</strong>${holiday ? `<em>${holiday}</em>` : ''}</div>
          <div class="ops-day-shifts">
            ${own.map(shift => scheduleCard(ctx, shift)).join('')}
            ${editable ? iconButton(ctx, 'plus', 'Add shift on ' + large(date), 'add-shift', store.id + '|' + date) : ''}
          </div>
          <span class="ops-day-hours">${weeklyHours(own)}h</span>
        </div>`;
      }).join('')}
    </div>
    <div class="ops-total-line"><span class="pill">${weeklyHours(shifts)}h total</span></div>
    <div class="ops-store-events">
      <div class="ops-event-toolbar">
        <button type="button" class="ops-event-toggle" data-action="ops:toggle-notes" aria-expanded="${data.showNotes}">
          ${ctx.icon('calendar', 15)} Notes &amp; events <span class="pill">${notes.length}</span> ${ctx.icon(data.showNotes ? 'up' : 'chevron-down', 13)}
        </button>
        ${canAddEvent(ctx) ? button(ctx, 'Add event', 'add-event', store.id, 'ops-minor', 'plus') : ''}
      </div>
      ${data.showNotes && notes.length ? `<div class="ops-event-list">${notes.map(event => `<div class="ops-event"><time datetime="${event.date}">${short(event.date)}</time><div><small>${ctx.esc(event.kind)}</small><strong>${ctx.esc(event.text)}</strong></div></div>`).join('')}</div>` : ''}
    </div>
  </section>`;
}

function renderTotals(ctx, stores) {
  const all = stores.flatMap(store => currentWeekShifts(ctx, store));
  const grand = weeklyHours(all);
  const rank = ctx.people.map(person => ({person, hours: weeklyHours(all.filter(shift => String(shift.person) === String(person.id)))}))
    .filter(item => item.hours).sort((a, b) => b.hours - a.hours);
  return `<aside class="ops-week-totals" aria-label="Weekly totals">
    <div class="ops-totals-heading"><span>Weekly totals</span><strong>${grand}h</strong></div>
    <div class="ops-totals-grid">${weekDates(ops(ctx).week).map(date => `<div><span>${WEEKDAY.format(toDate(date))}</span><b>${weeklyHours(all.filter(shift => shift.date === date))}</b></div>`).join('')}</div>
    <div class="ops-totals-subheading">By employee</div>
    ${rank.map(({person, hours}) => `<div class="ops-hours-row"><span>${ctx.esc(person.name)}</span><strong>${hours}h</strong></div>`).join('')}
  </aside>`;
}

function schedule(ctx) {
  const data = ops(ctx);
  const stores = scheduleStores(ctx);
  const date = weekDates(data.week)[4];
  const hasDraft = showingDraft(ctx) && stores.some(store => weekRecord(ctx, store).draft);
  return `<div class="ops-wrap ops-schedule">
    <div class="ops-schedule-top">
      ${nativeWeekHeader(ctx)}
      ${selectStore(ctx, data.scheduleStore, 'schedule-store', {all:true})}
      ${canReviewSchedule(ctx) ? `<div class="ops-tabs" role="group" aria-label="Schedule version">
        <button type="button" data-action="ops:mode" data-value="working" aria-pressed="${data.scheduleMode === 'working'}">Working copy</button>
        <button type="button" data-action="ops:mode" data-value="published" aria-pressed="${data.scheduleMode === 'published'}">Published</button>
      </div>` : '<span class="pill ops-ok-pill">Published schedule</span>'}
    </div>
    <div class="ops-schedule-top ops-schedule-actions">
      ${viewButton(ctx, 'Time off requests', 'time-off', 'calendar')}
      ${button(ctx, 'View daily roster', 'go-roster', date, '', 'roster')}
      ${button(ctx, 'History', 'history', '', '', 'history')}
      ${hasDraft && ctx.state.persona === 'Manager' && data.scheduleMode === 'working' ? button(ctx, 'Review changes', 'review', '', 'primary', 'check') : ''}
    </div>
    ${hasDraft && data.scheduleMode === 'working' ? `<div class="ops-notice">${ctx.icon('file-text', 16)} <span><strong>Draft changes are waiting for review.</strong> The live roster still uses the published schedule.</span></div>` : ''}
    <div class="ops-schedule-grid">
      <div class="ops-schedule-main">${stores.map((store, index) => renderStoreWeek(ctx, store, index)).join('')}</div>
      ${renderTotals(ctx, stores)}
    </div>
  </div>`;
}

function editableRoster(ctx) {
  return ctx.state.persona !== 'Staff';
}

function breakData(ctx, shift, index) {
  const data = ops(ctx);
  if (!data.breaks[shift.id]) {
    const defaultEntered = index < 2 && duration(shift.start, shift.end) > 360 && shift.kind !== 'Driver';
    data.breaks[shift.id] = {
      out: defaultEntered ? (index ? '11:30' : '10:30') : '',
      in: defaultEntered ? (index ? '12:00' : '11:00') : '',
      ten: defaultEntered, ten2: false, mealInitials: '', assignment: null, initials: '',
    };
  }
  return data.breaks[shift.id];
}

function rosterField(ctx, shift, value, key, mode = 'text', placeholder = '', maxLength = '') {
  const label = key === 'out' ? 'Lunch out' : key === 'in' ? 'Lunch in' : key === 'mealInitials' ? 'Meal initials' : key === 'assignment' ? 'Tasks' : 'Initials';
  if (!editableRoster(ctx)) return `<span class="ops-roster-field">${mode === 'time' ? clock(value) : ctx.esc(value || '—')}</span>`;
  return `<input class="ops-roster-field" type="${mode}" aria-label="${label} for ${ctx.esc(personById(ctx, shift.person)?.name || 'employee')}" value="${ctx.esc(value || '')}" placeholder="${placeholder}" ${maxLength ? `maxlength="${maxLength}"` : ''} data-action="ops:break" data-id="${ctx.esc(shift.id)}" data-key="${key}">`;
}

function rosterCheck(ctx, shift, checked, key, label) {
  return `<input type="checkbox" aria-label="${label} for ${ctx.esc(personById(ctx, shift.person)?.name || 'employee')}" data-action="ops:break" data-id="${ctx.esc(shift.id)}" data-key="${key}" ${checked ? 'checked' : ''} ${!editableRoster(ctx) ? 'disabled' : ''}>`;
}

function roster(ctx) {
  const date = ops(ctx).rosterDate;
  const store = location(ctx);
  if (!store) return empty(ctx, 'store', 'Choose a location', 'Select a workspace location to see the roster.');
  const list = activeShifts(weekRecord(ctx, store, weekOf(date)).published.filter(shift => shift.date === date));
  const groups = new Map();
  for (const shift of list.filter(item => item.kind !== 'Driver').sort(byStart)) {
    const key = shift.person || shift.id;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(shift);
  }
  const shifts = [...groups.values()].flat();
  const drivers = list.filter(shift => shift.kind === 'Driver');
  const deliveries = deliveryRecords(ctx).filter(item => item.date === date && storeMatches(store, item.store));
  return `<div class="ops-wrap ops-roster">
    <div class="panel ops-tool-panel">
      ${selectStore(ctx, store.id, 'location')}${dateInput(ctx, date, 'roster-date')}<span class="pill ops-store-label">${ctx.esc(store.name)}</span>
      <span class="ops-spacer"></span>${viewButton(ctx, 'Daily Checklist', 'checklist', 'checklist')}${viewButton(ctx, 'Schedule', 'schedule', 'calendar')}
    </div>
    <div class="ops-goal-grid">
      ${[['Daily sales goal','$3,950.00'],['Daily avg goal','$48.50'],['Last year’s customers','82'],['Last year’s total sales','$3,468.72'],['Last year’s avg sale','$42.30'],['Last year’s round-ups to beat','$16.25']].map(([label, value]) => `<div class="panel ops-goal"><span>${label}</span><strong>${value}</strong></div>`).join('')}
    </div>
    <div class="panel ops-deliveries-strip">
      <div><strong>${ctx.icon('truck', 16)} Deliveries</strong><p>${deliveries.length ? deliveries.map(item => ctx.esc(item.vendor + ' · ' + clock(item.time))).join(' · ') : 'No deliveries.'}</p></div>
      <div class="ops-inline">${viewButton(ctx, 'Log', 'delivery-log', 'roster')}${viewButton(ctx, 'Calendar', 'delivery-calendar', 'calendar')}</div>
    </div>
    ${shifts.length ? `<div class="panel ops-roster-sheet ops-scroll">
      <table class="table ops-roster-table">
        <thead><tr><th scope="col"></th><th scope="col">Employee name</th><th scope="col">Shift</th><th scope="col">Lunch</th><th scope="col">10 min</th><th scope="col">Lunch out</th><th scope="col">Lunch in</th><th scope="col">30 min initials</th><th scope="col">10 min</th><th scope="col">Tasks</th><th scope="col">Initials</th></tr></thead>
        <tbody>${shifts.map((shift, index) => {
          const details = breakData(ctx, shift, index);
          const required = duration(shift.start, shift.end);
          const status = required <= 300 ? 'Not req' : required <= 360 ? 'Waivable' : 'Req';
          const missed = details.out === '00:00' && details.in === '00:00';
          return `<tr>
            <td>${index + 1}</td><td><span class="ops-roster-field ops-roster-name">${ctx.esc(personById(ctx, shift.person)?.name || 'Open shift')}</span></td>
            <td><span class="ops-roster-field">${span(shift)}</span></td>
            <td><span class="ops-meal-flag ${status === 'Req' ? 'is-required' : ''}">${status}</span></td>
            <td>${rosterCheck(ctx, shift, details.ten, 'ten', 'First 10-minute break')}</td>
            <td>${rosterField(ctx, shift, details.out, 'out', 'time')}</td>
            <td>${rosterField(ctx, shift, details.in, 'in', 'time')}</td>
            <td>${rosterField(ctx, shift, details.mealInitials, 'mealInitials', 'text', 'Initials', 4)}${missed ? '<small class="ops-missed">Missed lunch</small>' : ''}</td>
            <td>${rosterCheck(ctx, shift, details.ten2, 'ten2', 'Second 10-minute break')}</td>
            <td>${rosterField(ctx, shift, details.assignment ?? shift.assignment, 'assignment', 'text', 'Daily assignments', 100)}</td>
            <td>${rosterField(ctx, shift, details.initials, 'initials', 'text', '', 4)}</td>
          </tr>`;
        }).join('')}</tbody>
      </table>
      ${drivers.length ? `<div class="ops-drivers">${ctx.icon('truck', 14)} <strong>Drivers</strong>${drivers.map(shift => `<span>${ctx.esc(personById(ctx, shift.person)?.name || 'Open shift')} <b>${span(shift)}</b></span>`).join('')}</div>` : ''}
    </div>` : empty(ctx, 'roster', 'No published shifts', 'Pick a location and date with a published schedule.')}
  </div>`;
}

const CHECKLIST = [
  {name:'Opening', description:'Before opening the floor', tasks:['Review the posted schedule','Set registers and verify tills','Check delivery and pickup queue','Walk sales floor and stockroom']},
  {name:'Midday', description:'During the shift', tasks:['Verify break coverage','Check counts and reorder list','Log any deliveries received']},
  {name:'Closing', description:'Before the end-of-day handoff', tasks:['Record cash and pickup exceptions','Finish aisle recovery','Lock up and submit the EOD report']},
];

function checklist(ctx) {
  const data = ops(ctx);
  const store = location(ctx);
  const key = store?.id + '@' + data.checklistDate;
  const completed = data.checklists[key] || (data.checklistDate === BASE_DATE ? [CHECKLIST[0].tasks[0], CHECKLIST[0].tasks[1]] : []);
  const total = CHECKLIST.reduce((sum, group) => sum + group.tasks.length, 0);
  return `<div class="ops-wrap ops-checklist">
    <div class="panel ops-tool-panel">${selectStore(ctx, store?.id, 'location')}${dateInput(ctx, data.checklistDate, 'checklist-date')}<span class="ops-spacer"></span>${viewButton(ctx, 'Daily roster', 'roster', 'roster')}${viewButton(ctx, 'EOD Reports', 'eod', 'file-text')}</div>
    <div class="panel ops-check-progress">
      <div><strong>Checklist progress</strong><span>${completed.length} of ${total} complete</span></div>
      <progress aria-label="Daily checklist completion" value="${completed.length}" max="${total}"></progress>
    </div>
    <div class="ops-check-sections">
      ${CHECKLIST.map(group => `<section class="panel ops-check-card"><div class="ops-check-head"><h2>${group.name}</h2><p>${group.description}</p></div>
        ${group.tasks.map(item => `<label class="ops-check-task ${completed.includes(item) ? 'is-checked' : ''}">
          <input type="checkbox" data-action="ops:checklist-task" data-value="${ctx.esc(item)}" ${completed.includes(item) ? 'checked' : ''}>
          <span>${ctx.esc(item)}</span>
        </label>`).join('')}
      </section>`).join('')}
    </div>
  </div>`;
}

function calendarMonth(date) {
  const start = toDate(date);
  const title = MONTHS[start.getUTCMonth()] + ' ' + start.getUTCFullYear();
  const first = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), 1));
  const last = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 0));
  const earliest = addDays(iso(first), -first.getUTCDay());
  const cells = Math.ceil((first.getUTCDay() + last.getUTCDate()) / 7) * 7;
  return {title, dates:Array.from({length:cells}, (_, index) => addDays(earliest, index))};
}

function shiftMonth(date, step) {
  const current = toDate(date);
  return iso(new Date(Date.UTC(current.getUTCFullYear(), current.getUTCMonth() + step, 1)));
}

function monthControls(ctx, date, action) {
  return `<div class="ops-month-controls">
    ${iconButton(ctx, 'chevron-left', 'Previous month', action, -1)}
    <strong>${calendarMonth(date).title}</strong>
    ${iconButton(ctx, 'chevron-right', 'Next month', action, 1)}
  </div>`;
}

function monthGrid(ctx, month, action, renderItems, aria) {
  const {dates} = calendarMonth(month);
  return `<div class="ops-calendar-scroll">
    <div class="ops-calendar" aria-label="${aria}">
      ${['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(day => `<div class="ops-cal-head">${day}</div>`).join('')}
      ${dates.map(date => `<button type="button" class="ops-cal-day ${date.slice(0,7) === month.slice(0,7) ? 'in-month' : 'outside-month'} ${date === BASE_DATE ? 'is-today' : ''}" data-action="ops:${action}" data-value="${date}" aria-label="${large(date)}">
        <time datetime="${date}">${toDate(date).getUTCDate()}</time>${renderItems(date)}
      </button>`).join('')}
    </div>
  </div>`;
}

function timeOffRecords(ctx) {
  const data = ops(ctx);
  if (!data.timeOff) {
    const sample = [
      [2, 4, 5, 'approved'], [1, 5, 6, 'pending'], [0, 8, 8, 'pending'], [3, 10, 12, 'approved'],
      [4, 5, 5, 'pending'], [5, 18, 19, 'approved'], [6, 22, 25, 'pending'], [0, 23, 24, 'approved'],
      [2, 21, 24, 'pending'], [1, 23, 27, 'pending'], [5, 23, 27, 'pending'], [7, 23, 24, 'pending'],
      [8, 23, 26, 'approved'], [3, 24, 25, 'pending'], [4, 28, 31, 'denied'],
    ];
    data.timeOff = sample.map(([index, start, end, status], seq) => ({
      id:'request-' + seq,
      person:ctx.people[index % ctx.people.length]?.id,
      start:'2026-12-' + String(start).padStart(2,'0'), end:'2026-12-' + String(end).padStart(2,'0'),
      note: seq === 0 ? 'Travel booked for the weekend.' : seq === 2 ? 'Appointment.' : 'Personal time.',
      status,
    }));
  }
  return data.timeOff;
}

function timeOffAt(ctx, date) {
  return timeOffRecords(ctx).filter(request => request.start <= date && request.end >= date);
}

const requestStatus = value => ({approved:'Approved',pending:'Pending',denied:'Denied'})[value] || 'Pending';
const statusDot = value => `<span class="ops-status-dot is-${value}" aria-hidden="true"></span>`;

function timeOff(ctx) {
  const data = ops(ctx);
  const records = timeOffRecords(ctx);
  const count = status => records.filter(request => request.status === status).length;
  const namesFor = date => {
    const list = timeOffAt(ctx, date);
    return `<span class="ops-calendar-names ${list.length > 3 ? 'has-two-rows' : ''}">${list.slice(0, 6).map(
      request => `<span class="ops-calendar-person" title="${ctx.esc(personById(ctx,request.person)?.name || 'Employee')} · ${requestStatus(request.status)}">${statusDot(request.status)}<span>${ctx.esc(abbreviated(personById(ctx,request.person)))}</span></span>`).join('')}
      ${list.length > 6 ? `<small class="ops-cal-more">+${list.length - 6} more</small>` : ''}
    </span>`;
  };
  return `<div class="ops-wrap ops-timeoff">
    <div class="ops-timeoff-top">
      <div class="ops-status-set">${['pending','approved','denied'].map(status => `<span class="pill">${statusDot(status)} ${count(status)} ${requestStatus(status)}</span>`).join('')}<span>${records.length} total</span></div>
      ${monthControls(ctx, data.timeOffMonth, 'time-off-month')}
      <div class="ops-inline"><div class="ops-tabs" role="group" aria-label="Request view">
        <button type="button" data-action="ops:time-off-view" data-value="calendar" aria-pressed="${data.timeOffView==='calendar'}">Calendar</button>
        <button type="button" data-action="ops:time-off-view" data-value="list" aria-pressed="${data.timeOffView==='list'}">List</button>
      </div>
      ${button(ctx, 'Request Time Off', 'new-request', '', 'primary', 'plus')}</div>
    </div>
    ${data.timeOffView === 'calendar' ? monthGrid(ctx, data.timeOffMonth, 'time-off-day', namesFor, 'Time off calendar') : `<div class="panel ops-scroll"><table class="table ops-data-table"><thead><tr><th>Employee</th><th>Dates</th><th>Status</th><th></th></tr></thead><tbody>${records.map(request => `<tr><td>${ctx.esc(personById(ctx, request.person)?.name || 'Employee')}</td><td>${short(request.start)}–${short(request.end)}</td><td>${statusDot(request.status)} ${requestStatus(request.status)}</td><td>${button(ctx, 'View', 'view-request', request.id, 'ops-minor')}</td></tr>`).join('')}</tbody></table></div>`}
  </div>`;
}

function deliveryRecords(ctx) {
  const data = ops(ctx);
  if (!data.deliveries) {
    const samples = [
      ['2026-12-02','10:00','Greenline Distribution','Inventory replenishment','Received'],
      ['2026-12-03','09:30','North Coast Supply','Weekly supplies and floor products','Scheduled'],
      ['2026-12-04','12:00','Market Lane Wholesale','Community event display','Scheduled'],
      ['2026-12-08','10:00','Greenline Distribution','Monthly bulk inventory','Scheduled'],
      ['2026-12-11','11:30','North Coast Supply','Endcap refresh','Scheduled'],
      ['2026-12-14','13:00','Harbor Route Co.','Transfer from partner location','Scheduled'],
    ];
    data.deliveries = samples.map(([date, time, vendor, contents, status], index) => ({
      id:'delivery-' + index, date, time, vendor, contents, status,
      store:ctx.stores[index % ctx.stores.length]?.id,
    }));
    if (ctx.stores[0]) data.deliveries[1].store = ctx.stores[0].id;
  }
  return data.deliveries;
}

function deliveryForStore(ctx) {
  const data = ops(ctx);
  const available = currentStores(ctx);
  return deliveryRecords(ctx).filter(item => (data.deliveryFilter === 'all' || String(item.store) === String(data.deliveryFilter))
    && available.some(store => storeMatches(store, item.store)));
}

function deliveryTools(ctx, inCalendar) {
  const data = ops(ctx);
  return `<div class="panel ops-tool-panel">${selectStore(ctx, data.deliveryFilter, 'delivery-store', {all:true})}
    ${inCalendar ? monthControls(ctx, data.deliveryMonth, 'delivery-month') : ''}
    <span class="ops-spacer"></span>${viewButton(ctx, inCalendar ? 'Delivery Log' : 'Delivery Calendar', inCalendar ? 'delivery-log' : 'delivery-calendar', inCalendar ? 'roster' : 'calendar')}
    ${ctx.state.persona !== 'Staff' ? button(ctx, 'New delivery', 'new-delivery', BASE_DATE, 'primary', 'plus') : ''}
  </div>`;
}

function deliveryCalendar(ctx) {
  const data = ops(ctx);
  const list = deliveryForStore(ctx);
  return `<div class="ops-wrap ops-delivery">${deliveryTools(ctx, true)}
    ${monthGrid(ctx, data.deliveryMonth, 'delivery-day', date => list.filter(item => item.date === date).slice(0, 4)
      .map(item => `<span class="ops-cal-delivery ${item.status === 'Received' ? 'is-received' : ''}">${ctx.esc(item.vendor)} <strong>${clock(item.time)}</strong></span>`).join(''), 'Delivery calendar')}
  </div>`;
}

function deliveryLog(ctx) {
  const list = deliveryForStore(ctx).sort((a, b) => a.date.localeCompare(b.date));
  return `<div class="ops-wrap ops-delivery">${deliveryTools(ctx, false)}
    <div class="panel ops-scroll">
      <table class="table ops-data-table"><thead><tr><th>Date</th><th>Supplier</th><th>Location</th><th>Contents</th><th>Status</th><th></th></tr></thead>
        <tbody>${list.map(item => `<tr><td>${short(item.date)} · ${clock(item.time)}</td><td><strong>${ctx.esc(item.vendor)}</strong></td><td>${ctx.esc(ctx.stores.find(store => storeMatches(store,item.store))?.name || 'Location')}</td><td>${ctx.esc(item.contents)}</td><td><span class="pill ${item.status === 'Received' ? 'ops-ok-pill' : 'ops-pending-pill'}">${item.status}</span></td><td>${button(ctx, 'View', 'delivery-detail', item.id, 'ops-minor')}</td></tr>`).join('')}</tbody>
      </table>
      ${!list.length ? '<p class="ops-quiet">No deliveries for this location.</p>' : ''}
    </div>
  </div>`;
}

export const operationViews = {
  schedule,
  roster,
  checklist,
  'daily-checklist': checklist,
  'time-off': timeOff,
  'delivery-calendar': deliveryCalendar,
  'delivery-log': deliveryLog,
};

function shiftForm(ctx, store, shift, date) {
  const identifier = shift ? shift.id : '';
  const selectPerson = team(ctx, store).map(person => `<option value="${ctx.esc(String(person.id))}" ${String(shift?.person) === String(person.id) ? 'selected' : ''}>${ctx.esc(person.name)} · ${ctx.esc(person.role)}</option>`).join('');
  const editable = showingDraft(ctx);
  if (!editable && shift) {
    const person = personById(ctx, shift.person);
    ctx.modal({
      title: person?.name || 'Published shift',
      body: `<dl class="ops-detail"><dt>Location</dt><dd>${ctx.esc(store.name)}</dd><dt>Date</dt><dd>${large(date)}</dd><dt>Shift</dt><dd>${span(shift)} · ${ctx.esc(shift.kind)}</dd><dt>Assignment</dt><dd>${ctx.esc(shift.assignment)}</dd></dl>`,
      footer:button(ctx,'Close','close'),
    });
    return;
  }
  ctx.modal({
    title: shift ? 'Edit scheduled shift' : 'Add shift',
    body: `<div class="ops-modal-lead">${large(date)} · ${ctx.esc(store.name)}</div>
      <form id="ops-shift-form" class="ops-modal-form" data-action="ops:save-shift" data-store="${ctx.esc(String(store.id))}" data-date="${date}" data-id="${ctx.esc(identifier)}">
      <label>Employee<select class="field" name="person" required>${selectPerson}</select></label>
      <div class="ops-form-row"><label>Starts<input class="field" name="start" type="time" value="${shift?.start || '08:00'}" required></label>
      <label>Ends<input class="field" name="end" type="time" value="${shift?.end || '15:00'}" required></label></div>
      <div class="ops-form-row"><label>Shift type<select class="field" name="kind">${['Opening','Mid','Closing','Driver'].map(value => `<option ${(shift?.kind || 'Opening') === value ? 'selected' : ''}>${value}</option>`).join('')}</select></label>
      <label>Status<select class="field" name="status"><option value="scheduled">Scheduled</option><option value="called out" ${shift?.status === 'called out' ? 'selected' : ''}>Called out</option></select></label></div>
      <label>Assignment<input class="field" name="assignment" maxlength="100" value="${ctx.esc(shift?.assignment || '')}" placeholder="Optional handoff or assignment"></label>
    </form>`,
    footer: `${shift ? button(ctx, 'Remove shift', 'remove-shift', identifier, 'danger') : ''}${controls(ctx)}${submit('ops-shift-form', 'Save changes')}`,
  });
}

function addEvent(ctx, store) {
  const defaultDate = ops(ctx).week === 0 ? BASE_DATE : weekDates(ops(ctx).week)[0];
  ctx.modal({
    title: 'Add schedule event',
    body: `<div class="ops-modal-lead">${ctx.esc(store.name)}</div><form id="ops-event-form" class="ops-modal-form" data-action="ops:save-event" data-store="${ctx.esc(String(store.id))}">
      <label>Event<input class="field" name="text" required maxlength="80" placeholder="e.g. Adoption event"></label>
      <label>Date<input class="field" name="date" type="date" value="${defaultDate}" required></label>
      <label>Visibility<select class="field" name="kind"><option>General event</option>${ctx.state.persona === 'Manager' ? '<option>Management note</option>' : ''}</select></label>
    </form>`,
    footer:controls(ctx) + submit('ops-event-form', 'Add event'),
  });
}

function changedShifts(ctx, stores) {
  return stores.flatMap(store => {
    const {published, draft} = weekRecord(ctx, store);
    if (!draft) return [];
    const changes = [];
    for (const after of draft) {
      const before = published.find(item => item.id === after.id);
      if (JSON.stringify(before) !== JSON.stringify(after)) changes.push({store, before, after});
    }
    for (const before of published) {
      if (!draft.some(item => item.id === before.id)) changes.push({store, before, after:null});
    }
    return changes;
  });
}

function changeLabel(ctx, {store, before, after}) {
  const summary = shift => [abbreviated(personById(ctx,shift.person)), span(shift), shift.kind, shift.status === 'called out' ? 'Called out' : ''].filter(Boolean).join(' · ');
  const original = before ? summary(before) : 'No shift';
  const updated = after ? summary(after) : 'Shift removed';
  const assignment = before && after && before.assignment !== after.assignment
    ? `<small>Assignment · ${ctx.esc(before.assignment)} → ${ctx.esc(after.assignment)}</small>` : '';
  return `<div class="ops-review-row"><small>${ctx.esc(store.name)} · ${short((after || before).date)}</small><strong>${ctx.esc(original)} ${ctx.icon('arrow-right', 13)} ${ctx.esc(updated)}</strong>${assignment}</div>`;
}

function reviewSchedule(ctx) {
  const changes = changedShifts(ctx, scheduleStores(ctx));
  if (!changes.length) {
    ctx.toast('There are no changes to publish.');
    return;
  }
  ctx.modal({
    title: 'Review schedule changes',
    body: `<p class="ops-modal-lead">These changes will update the published schedule and daily roster.</p>
      <div class="ops-review-list">${changes.map(change => changeLabel(ctx, change)).join('')}</div>`,
    footer: controls(ctx, 'Keep editing') + button(ctx, 'Publish changes', 'publish', '', 'primary', 'check'),
  });
}

function scheduleHistory(ctx) {
  const items = ops(ctx).history.slice().reverse();
  ctx.modal({
    title:'Schedule history',
    body:items.length ? `<div class="ops-review-list">${items.map(item => `<div class="ops-review-row"><strong>Published ${item.count} ${item.count === 1 ? 'change' : 'changes'}</strong><small>${ctx.esc(item.locations.join(', '))} · ${ctx.esc(item.range)}</small></div>`).join('')}</div>`
      : '<div class="ops-review-row"><strong>Weekly schedule published</strong><small>Nov 28, 2026 · Sample workspace</small></div>',
    footer:controls(ctx, 'Close'),
  });
}

function requestPeople(ctx) {
  if (ctx.state.persona === 'Manager') return ctx.people;
  const available = ctx.people.filter(person => currentStores(ctx).some(store => storeMatches(store, person.location)));
  const eligible = available.find(person => person.role === (ctx.state.persona === 'Keyholder' ? 'Keyholder' : 'Associate'));
  return eligible ? [eligible] : available.slice(0, 1);
}

function requestForm(ctx) {
  ctx.modal({
    title: 'Request time off',
    body: `<form id="ops-request-form" class="ops-modal-form" data-action="ops:save-request">
      <label>Employee<select class="field" name="person" required>${requestPeople(ctx).map(person => `<option value="${ctx.esc(String(person.id))}">${ctx.esc(person.name)}</option>`).join('')}</select></label>
      <div class="ops-form-row"><label>Starts<input class="field" type="date" name="start" value="${BASE_DATE}" required></label><label>Ends<input class="field" type="date" name="end" value="${BASE_DATE}" required></label></div>
      <label>Reason<textarea class="field" name="note" rows="3" maxlength="160" placeholder="Optional note to the scheduling manager"></textarea></label>
    </form>`,
    footer: controls(ctx) + submit('ops-request-form', 'Submit request'),
  });
}

function requestDetails(ctx, request) {
  ctx.modal({
    title: 'Time off request',
    body:`<dl class="ops-detail"><dt>Employee</dt><dd>${ctx.esc(personById(ctx,request.person)?.name || 'Employee')}</dd><dt>Dates</dt><dd>${short(request.start)}–${short(request.end)}</dd><dt>Status</dt><dd>${statusDot(request.status)} ${requestStatus(request.status)}</dd><dt>Reason</dt><dd>${ctx.esc(request.note || '—')}</dd></dl>`,
    footer: request.status === 'pending' && ctx.state.persona === 'Manager'
      ? controls(ctx) + button(ctx, 'Deny', 'review-request', request.id + '|denied', 'danger')
        + button(ctx, 'Approve', 'review-request', request.id + '|approved', 'primary', 'check')
      : controls(ctx, 'Close'),
  });
}

function showTimeOffDay(ctx, date) {
  const list = timeOffAt(ctx,date);
  ctx.modal({
    title: large(date),
    body: list.length ? `<div class="ops-review-list">${list.map(item => `<div class="ops-review-row ops-review-spread">
      <span><strong>${ctx.esc(personById(ctx,item.person)?.name || 'Employee')}</strong><small>${statusDot(item.status)} ${requestStatus(item.status)}</small></span>
      ${button(ctx,'View','view-request',item.id,'ops-minor')}
    </div>`).join('')}</div>` : '<p class="ops-modal-lead">No requests for this date.</p>',
    footer: controls(ctx, 'Close'),
  });
}

function newDelivery(ctx, date) {
  const chosen = location(ctx);
  ctx.modal({
    title: 'New delivery',
    body: `<form id="ops-delivery-form" class="ops-modal-form" data-action="ops:save-delivery">
      <label>Supplier<input class="field" name="vendor" required maxlength="80" placeholder="Supplier name"></label>
      <label>Location<select class="field" name="store" required>${currentStores(ctx).map(store => `<option value="${ctx.esc(String(store.id))}" ${store.id === chosen?.id ? 'selected' : ''}>${ctx.esc(store.name)}</option>`).join('')}</select></label>
      <div class="ops-form-row"><label>Date<input class="field" type="date" name="date" value="${date}" required></label><label>Time<input class="field" type="time" name="time" value="10:00" required></label></div>
      <label>Contents<textarea class="field" name="contents" rows="2" maxlength="140" placeholder="What is arriving?"></textarea></label>
    </form>`,
    footer: controls(ctx) + submit('ops-delivery-form', 'Save delivery'),
  });
}

function deliveryDetails(ctx, item) {
  const store = ctx.stores.find(candidate => storeMatches(candidate,item.store));
  ctx.modal({
    title: item.vendor,
    body: `<dl class="ops-detail"><dt>Location</dt><dd>${ctx.esc(store?.name || 'Location')}</dd><dt>Expected</dt><dd>${large(item.date)} · ${clock(item.time)}</dd><dt>Contents</dt><dd>${ctx.esc(item.contents || '—')}</dd><dt>Status</dt><dd>${item.status}</dd></dl>`,
    footer:controls(ctx,'Close') + (ctx.state.persona !== 'Staff' && item.status !== 'Received'
      ? button(ctx, 'Mark received', 'receive-delivery', item.id, 'primary', 'check') : ''),
  });
}

function deliveryDay(ctx, date) {
  const list = deliveryForStore(ctx).filter(item => item.date === date);
  ctx.modal({
    title: large(date),
    body: list.length ? `<div class="ops-review-list">${list.map(item => `<div class="ops-review-row ops-review-spread"><span><strong>${ctx.esc(item.vendor)}</strong><small>${clock(item.time)} · ${item.status}</small></span>${button(ctx,'View','delivery-detail',item.id,'ops-minor')}</div>`).join('')}</div>`
      : '<p class="ops-modal-lead">No deliveries scheduled.</p>',
    footer: controls(ctx, 'Close') + (ctx.state.persona !== 'Staff' ? button(ctx, 'Add delivery', 'new-delivery', date, 'primary', 'plus') : ''),
  });
}

function saveShift(ctx, form) {
  if (ctx.state.persona !== 'Manager') return;
  const store = currentStores(ctx).find(item => storeMatches(item, form.dataset.store));
  if (!store) return;
  const fields = Object.fromEntries(new FormData(form));
  if (!duration(fields.start, fields.end)) {
    ctx.toast('Choose a start and end time.');
    return;
  }
  if (duration(fields.start, fields.end) > 16 * 60) {
    ctx.toast('That shift is more than 16 hours. Check the times before saving.');
    return;
  }
  const record = weekRecord(ctx, store);
  const draft = record.draft || record.published;
  const id = form.dataset.id || 'shift-' + Date.now();
  const shift = {id,date:form.dataset.date,...fields,assignment:fields.assignment.trim() || 'Floor coverage'};
  const remaining = draft.filter(item => item.id !== id);
  const overlaps = shift.status === 'scheduled' && remaining.some(item => (
    String(item.person) === String(shift.person) && item.date === shift.date && item.status === 'scheduled'
      && number(shift.start) < number(item.end) && number(item.start) < number(shift.end)
  ));
  if (overlaps) {
    ctx.toast('That employee already has a shift during this time.');
    return;
  }
  record.draft = [...remaining,shift];
  ctx.closeModal();
  ctx.toast('Draft saved. Review and publish to update the roster.');
}

function saveBreak(ctx, el) {
  if (!editableRoster(ctx)) return;
  const data = ops(ctx);
  const record = data.breaks[el.dataset.id];
  const key = el.dataset.key;
  if (!record || !Object.hasOwn(record,key)) return;
  const value = el.type === 'checkbox' ? el.checked : el.value;
  if (key === 'out' || key === 'in') {
    const out = key === 'out' ? value : record.out;
    const end = key === 'in' ? value : record.in;
    if (out && end && !(out === '00:00' && end === '00:00')) {
      const minutes = duration(out,end);
      if (minutes > 12 * 60 || minutes < 30) {
        el.value = record[key];
        ctx.toast(minutes > 12 * 60 ? 'Lunch in must follow lunch out.'
          : 'Lunch out and lunch in must be at least 30 minutes apart. Use 12:00 AM in both fields for a missed lunch.');
        return;
      }
    }
  }
  record[key] = value;
  ctx.toast('Roster entry saved.');
}

const ACTIONS = {
  close: ctx => ctx.closeModal(),
  go: (ctx, el) => ctx.navigate(elementValue(el)),
  'go-roster': (ctx, el) => {
    ops(ctx).rosterDate = elementValue(el);
    const selected = scheduleStores(ctx)[0];
    if (selected) ctx.state.location = selected.name;
    ctx.navigate('roster');
  },
  week: (ctx, el) => { ops(ctx).week += Number(elementValue(el)); },
  'this-week': ctx => { ops(ctx).week = 0; },
  mode: (ctx, el) => { ops(ctx).scheduleMode = elementValue(el); },
  'schedule-store': (ctx, el) => { ops(ctx).scheduleStore = elementValue(el); },
  location: (ctx, el) => {
    const selected = currentStores(ctx).find(store => storeMatches(store,elementValue(el)));
    if (selected) ctx.state.location = selected.name;
  },
  'roster-date': (ctx, el) => { if(el.value) ops(ctx).rosterDate = el.value; },
  'checklist-date': (ctx, el) => { if(el.value) ops(ctx).checklistDate = el.value; },
  'toggle-notes': ctx => { ops(ctx).showNotes = !ops(ctx).showNotes; },
  'store-manage': (ctx, el) => {
    const store = currentStores(ctx).find(item => storeMatches(item, elementValue(el)));
    if (!store) return;
    const draft = weekRecord(ctx, store).draft;
    ctx.modal({
      title:'Manage ' + store.name,
      body:`<p class="ops-modal-lead">${draft ? 'This location has changes awaiting review.' : 'The current schedule is published. Edit an existing shift or add a shift to start a draft.'}</p>`,
      footer: controls(ctx,'Close') + (draft ? button(ctx,'Review changes','review','','primary') : ''),
    });
  },
  'add-shift': (ctx, el) => {
    if(ctx.state.persona !== 'Manager') return;
    const [id,date] = elementValue(el).split('|');
    const store = currentStores(ctx).find(item => storeMatches(item,id));
    if(store) shiftForm(ctx,store,null,date);
  },
  shift: (ctx, el) => {
    const result = findShift(ctx,elementValue(el));
    if(result) shiftForm(ctx,result.store,result.shift,result.shift.date);
  },
  'save-shift': saveShift,
  'remove-shift': (ctx, el) => {
    if(ctx.state.persona !== 'Manager') return;
    const id = elementValue(el);
    const result = findShift(ctx,id);
    if (!result) return;
    result.record.draft = (result.record.draft || result.record.published).filter(shift => shift.id !== id);
    ctx.closeModal();
    ctx.toast('Removal saved to draft.');
  },
  'add-event': (ctx, el) => {
    if(!canAddEvent(ctx)) return;
    const store = currentStores(ctx).find(item => storeMatches(item,elementValue(el)));
    if(store) addEvent(ctx,store);
  },
  'save-event': (ctx, form) => {
    if(!canAddEvent(ctx)) return;
    const values = Object.fromEntries(new FormData(form));
    if(!values.text.trim() || (values.kind === 'Management note' && !canReviewSchedule(ctx))) return;
    const notes = ops(ctx).notes;
    notes[form.dataset.store] ??= [];
    notes[form.dataset.store].push({id:'event-' + Date.now(), ...values, text:values.text.trim()});
    ops(ctx).week = weekOf(values.date);
    ops(ctx).showNotes = true;
    ctx.closeModal();
    ctx.toast('Schedule event added.');
  },
  review: reviewSchedule,
  publish: ctx => {
    if(ctx.state.persona !== 'Manager') return;
    const stores = scheduleStores(ctx);
    const changes = changedShifts(ctx,stores);
    if(!changes.length) return;
    for (const store of stores) {
      const record = weekRecord(ctx,store);
      if (record.draft) {
        record.published = record.draft;
        record.draft = null;
      }
    }
    const data = ops(ctx);
    const dates = weekDates(data.week);
    data.history.push({locations:[...new Set(changes.map(change => change.store.name))], count:changes.length, range:short(dates[0]) + ' – ' + short(dates[6])});
    ctx.closeModal();
    ctx.toast('Schedule published. The daily roster now reflects these changes.');
  },
  history: scheduleHistory,
  break: saveBreak,
  'checklist-task': (ctx, el) => {
    const data = ops(ctx);
    const key = location(ctx)?.id + '@' + data.checklistDate;
    const current = data.checklists[key] || (data.checklistDate === BASE_DATE ? [CHECKLIST[0].tasks[0], CHECKLIST[0].tasks[1]] : []);
    const next = new Set(current);
    if (el.checked) next.add(elementValue(el)); else next.delete(elementValue(el));
    data.checklists[key] = [...next];
    ctx.toast('Checklist saved.');
  },
  'time-off-month': (ctx, el) => { const d = ops(ctx); d.timeOffMonth = shiftMonth(d.timeOffMonth,Number(elementValue(el))); },
  'time-off-view': (ctx, el) => { ops(ctx).timeOffView = elementValue(el); },
  'time-off-day': (ctx, el) => showTimeOffDay(ctx, elementValue(el)),
  'new-request': requestForm,
  'save-request': (ctx, form) => {
    const request = Object.fromEntries(new FormData(form));
    if(!requestPeople(ctx).some(person => String(person.id) === String(request.person))) return;
    if(request.start > request.end) {
      ctx.toast('The end date must be on or after the start date.');
      return;
    }
    timeOffRecords(ctx).push({...request,id:'request-' + Date.now(),status:'pending'});
    ops(ctx).timeOffMonth = request.start.slice(0,7) + '-01';
    ctx.closeModal();
    ctx.toast('Time off request submitted.');
  },
  'view-request': (ctx, el) => {
    const request = timeOffRecords(ctx).find(item => item.id === elementValue(el));
    if(request) requestDetails(ctx,request);
  },
  'review-request': (ctx, el) => {
    if(ctx.state.persona !== 'Manager') return;
    const [id,status] = elementValue(el).split('|');
    const request = timeOffRecords(ctx).find(item => item.id === id);
    if(request?.status !== 'pending') return;
    request.status = status;
    ctx.closeModal();
    ctx.toast('Request ' + status + '.');
  },
  'delivery-month': (ctx, el) => { const d = ops(ctx); d.deliveryMonth = shiftMonth(d.deliveryMonth,Number(elementValue(el))); },
  'delivery-store': (ctx, el) => { ops(ctx).deliveryFilter = elementValue(el); },
  'delivery-day': (ctx, el) => deliveryDay(ctx,elementValue(el)),
  'new-delivery': (ctx, el) => { if(ctx.state.persona !== 'Staff') newDelivery(ctx,elementValue(el)); },
  'save-delivery': (ctx, form) => {
    if(ctx.state.persona === 'Staff') return;
    const values = Object.fromEntries(new FormData(form));
    if(!values.vendor.trim()) return;
    deliveryRecords(ctx).push({...values,id:'delivery-' + Date.now(),status:'Scheduled'});
    ops(ctx).deliveryMonth = values.date.slice(0,7) + '-01';
    ctx.closeModal();
    ctx.toast('Delivery added.');
  },
  'delivery-detail': (ctx, el) => {
    const item = deliveryRecords(ctx).find(delivery => delivery.id === elementValue(el));
    if(item) deliveryDetails(ctx,item);
  },
  'receive-delivery': (ctx, el) => {
    if(ctx.state.persona === 'Staff') return;
    const item = deliveryRecords(ctx).find(delivery => delivery.id === elementValue(el));
    if(!item) return;
    item.status = 'Received';
    ctx.closeModal();
    ctx.toast('Delivery marked received.');
  },
};

export function operationAction(action, el, ctx) {
  ACTIONS[action.replace(/^ops:/,'')]?.(ctx, el);
}
