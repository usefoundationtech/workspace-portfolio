const types = {
  shoutout: {label: 'Shout-Out', tone: 'mint'},
  coaching: {label: 'Coaching / Training', tone: 'sky'},
  location: {label: 'Location Document', tone: 'gold'},
  callout: {label: 'Callout', tone: 'orange'},
  tardy: {label: 'Tardy', tone: 'violet'},
  early: {label: 'Early Dismissal', tone: 'violet'},
  warning: {label: 'Written Warning', tone: 'rose'},
};

const audienceNames = {
  general: 'General',
  keyholders: 'Keyholders',
  managers: 'Managers',
  location: 'Location Managers',
  restricted: 'Named recipients',
};

const permissions = {
  documentRead: {title: 'View Document Center', text: 'Open documents within the role’s audience.'},
  documentDraft: {title: 'Create documents', text: 'Create and submit permitted types.'},
  messageCompose: {title: 'Send messages', text: 'Start and reply to staff conversations.'},
  employeeDetails: {title: 'View employee details', text: 'Open sample profile and app access details.'},
};

const defaults = {
  Manager: {documentRead: true, documentDraft: true, messageCompose: true, employeeDetails: true},
  Keyholder: {documentRead: true, documentDraft: true, messageCompose: true, employeeDetails: true},
  Staff: {documentRead: false, documentDraft: false, messageCompose: true, employeeDetails: false},
};

const roleTones = {Manager: 'indigo', Keyholder: 'violet', Staff: 'sky'};
const wideDate = new Intl.DateTimeFormat('en-US', {timeZone: 'UTC', month: 'short', day: 'numeric', year: 'numeric'});
const dateDisplay = date => wideDate.format(new Date(date + 'T12:00:00Z'));
const dateDefault = '2026-12-03';
const formValue = (form, name) => String(new FormData(form).get(name) || '');
const data = ctx => ctx.state.team ??= {};
const can = (ctx, permission) => (data(ctx).roleAccess?.[ctx.state.persona]?.[permission] ?? defaults[ctx.state.persona]?.[permission]) === true;
const person = (ctx, id) => agentPeople(ctx).find(row => row.id === id);
const badge = (ctx, label, tone = 'neutral') => `<span class="people-badge people-badge--${tone}">${ctx.esc(label)}</span>`;
const initial = (label) => (label || 'Team').split(/\s+/).map(word => word[0]).slice(0, 2).join('').toUpperCase();
const picture = (ctx, label, tone = 'violet') => `<span aria-hidden="true" class="people-avatar people-avatar--${tone}">${ctx.esc(initial(label))}</span>`;
const personName = (ctx, id) => person(ctx, id)?.name ?? 'Team member';
const simpleButton = (ctx, name, action, {icon, value, className = '', aria} = {}) => `<button type="button" class="btn ${className}" data-action="people:${action}"${value ? ` data-value="${ctx.esc(value)}"` : ''}${aria ? ` aria-label="${ctx.esc(aria)}"` : ''}>${icon ? ctx.icon(icon, 15) : ''}${ctx.esc(name)}</button>`;
const accessNote = (ctx, text) => `<div class="people-empty">${ctx.icon('lock', 20)}<p>${ctx.esc(text)}</p></div>`;

function tabs(ctx, action, selected, items, label) {
  return `<div class="people-tabs" aria-label="${ctx.esc(label)}">${items.map(([key, name, count]) => `
    <button type="button" class="people-tab" data-action="people:${action}" data-value="${ctx.esc(key)}" aria-pressed="${key === selected}">
      ${ctx.esc(name)}${count !== undefined ? ` <span>${ctx.esc(count)}</span>` : ''}
    </button>`).join('')}</div>`;
}

function searchBox(ctx, action, query, placeholder) {
  return `<form class="people-search" data-action="people:${action}">
    ${ctx.icon('search', 16)}
    <input type="search" name="query" autocomplete="off" value="${ctx.esc(query || '')}" aria-label="${ctx.esc(placeholder)}" placeholder="${ctx.esc(placeholder)}">
    <button class="btn" type="submit">Search</button>
  </form>`;
}

function seedThreads(ctx) {
  const first = ctx.people[1] ?? ctx.people[0];
  const second = ctx.people[2] ?? ctx.people[0];
  const third = ctx.people[3] ?? ctx.people[0];
  return [
    {id: 'handoff', group: false, title: first?.name ?? 'Opening team', unseen: true, time: '2:14 PM', messages: [
      {author: first?.name ?? 'Opening team', time: '1:45 PM', text: 'Northside’s delivery is here. I added the counts to the roster and set aside the two damaged cartons.'},
      {author: 'You', time: '2:02 PM', text: 'Thanks. I’ll confirm the counts before the evening handoff.'},
      {author: first?.name ?? 'Opening team', time: '2:14 PM', text: 'Sounds good. The closing crew also has the stockroom spot check in today’s checklist.'},
    ]},
    {id: 'coverage', group: false, title: second?.name ?? 'Coverage team', unseen: true, time: '11:02 AM', messages: [
      {author: second?.name ?? 'Coverage team', time: '11:02 AM', text: 'I can cover the last hour Friday if you still need someone.'},
    ]},
    {id: 'events', group: false, title: third?.name ?? 'Events team', unseen: false, time: 'Yesterday', messages: [
      {author: third?.name ?? 'Events team', time: 'Yesterday', text: 'I confirmed the community event for Saturday. The schedule note has the final timing.'},
    ]},
    {id: 'northside-eod', group: true, title: 'Northside · EOD', unseen: true, time: 'Yesterday', report: true, messages: [
      {author: first?.name ?? 'Closing lead', time: 'Yesterday, 9:52 PM', text: 'The evening handoff is complete. The back-room count is ready for the morning team.', report: true},
      {author: 'You', time: '9:08 AM', text: 'Thanks for noting the inventory handoff.'},
    ]},
    {id: 'parkview-eod', group: true, title: 'Parkview · EOD', unseen: false, time: 'Yesterday', report: true, messages: [
      {author: second?.name ?? 'Closing lead', time: 'Yesterday, 9:36 PM', text: 'The register and opening notes are ready for tomorrow.', report: true},
    ]},
    {id: 'leadership', group: true, title: 'Location leads', unseen: false, time: 'Yesterday', messages: [
      {author: third?.name ?? 'Location lead', time: 'Yesterday', text: 'The December schedule is published. Add location events by Thursday so we can coordinate staffing.'},
    ]},
  ];
}

function seedNotifications() {
  return [
    {id: 'notice-eod', icon: 'report', text: 'Northside submitted its end-of-day report.', when: 'Yesterday, 9:52 PM', path: 'eod', read: false},
    {id: 'notice-schedule', icon: 'calendar', text: 'The schedule for Nov 29–Dec 5 was published.', when: 'Yesterday, 4:20 PM', path: 'schedule', read: false},
    {id: 'notice-task', icon: 'check-square', text: 'A store checklist is ready for the opening lead.', when: 'Today, 7:00 AM', path: 'checklist', read: true},
  ];
}

function threadList(ctx) {
  const threads = data(ctx).threads ??= seedThreads(ctx);
  for (const report of ctx.state.report?.created || []) {
    const store = ctx.stores.find(row => row.id === report.store);
    if (!store) continue;
    const id = store.id + '-eod';
    let thread = threads.find(row => row.id === id);
    if (!thread) {
      thread = {id, group: true, title: store.name + ' · EOD', report: true, messages: []};
      threads.unshift(thread);
    }
    const previous = thread.messages.find(message => message.reportKey === report.date);
    if (previous) {
      previous.report = report;
      previous.text = report.notes || 'The end-of-day report is ready to review.';
      continue;
    }
    thread.messages.push({author: report.author || 'You', time: 'Just now', text: report.notes || 'The end-of-day report is ready to review.', report, reportKey: report.date});
    thread.unseen = true;
    thread.time = 'Just now';
  }
  return threads;
}
const visibleThreads = ctx => threadList(ctx).filter(thread =>
  !thread.report || ctx.spaceStores.some(store => thread.id === store.id + '-eod'));
const noticeList = ctx => data(ctx).notifications ??= seedNotifications();

function reportCard(ctx, report) {
  const currency = new Intl.NumberFormat('en-US', {style: 'currency', currency: 'USD'});
  const store = report ? ctx.stores.find(row => row.id === report.store)?.name : 'Northside';
  const date = report?.date || '2026-12-02';
  const metrics = report ? [
    ['Sales', currency.format(report.sales), 'Goal · ' + currency.format(report.goal)],
    ['Average sale', currency.format(report.transactions ? report.sales / report.transactions : 0), 'Average transaction'],
    ['Transactions', String(report.transactions), 'Submitted count'],
  ] : [['Sales', '$4,272.10', 'Goal · $3,980.00'], ['Average sale', '$53.40', 'Goal · $50.10'], ['Transactions', '80', 'Last year · 74']];
  return `<div class="people-inbox-report">
    <div class="people-inbox-report-title">${ctx.icon('report', 16)} <strong>${ctx.esc(store || 'Location')} · ${dateDisplay(date)}</strong> ${badge(ctx, 'Submitted', 'mint')}</div>
    <div class="people-report-metrics">${metrics.map(([key, value, compare]) => `<div><span>${key}</span><strong>${value}</strong><small>${compare}</small></div>`).join('')}</div>
    ${simpleButton(ctx, 'View EOD Reports', 'navigate', {icon: 'arrow-up-right', value: 'eod'})}
  </div>`;
}

function inbox(ctx) {
  const team = data(ctx);
  const threads = visibleThreads(ctx);
  const notices = noticeList(ctx);
  const tab = team.inboxTab || 'conversations';
  const filter = (team.inboxSearch || '').toLowerCase();
  const rows = threads.filter(row => (
    tab === 'archived' ? row.archived : !row.archived && (tab === 'groups') === row.group
  ) && row.title.toLowerCase().includes(filter));
  const current = rows.find(row => row.id === team.thread) || rows[0];
  const sections = [
    ['conversations', 'Conversations', threads.filter(row => !row.group && !row.archived).length],
    ['groups', 'Groups', threads.filter(row => row.group && !row.archived).length],
    ['notifications', 'Notifications', notices.filter(row => !row.read).length],
    ['archived', 'Archived', threads.filter(row => row.archived).length],
  ];
  return `<div class="people-page people-inbox">
    <div class="people-page-top">
      ${tabs(ctx, 'inbox-tab', tab, sections, 'Inbox views')}
      ${can(ctx, 'messageCompose') && tab !== 'notifications' ? simpleButton(ctx, 'New message', 'compose', {icon: 'plus', className: 'primary'}) : ''}
      ${tab === 'notifications' ? simpleButton(ctx, 'Mark all read', 'read-all', {icon: 'check'}) : ''}
    </div>
    ${tab === 'notifications' ? `<div class="panel people-notice-list">
      ${notices.map(notice => `<button class="people-notice ${notice.read ? '' : 'is-unread'}" type="button" data-action="people:open-notice" data-value="${notice.id}">
        ${ctx.icon(notice.icon, 18)}
        <span><strong>${ctx.esc(notice.text)}</strong><small>${ctx.esc(notice.when)}</small></span>
        ${notice.read ? '' : '<i class="people-unread-dot" aria-label="Unread"></i>'}
        ${ctx.icon('chevron-right', 15)}
      </button>`).join('')}
    </div>` : `<div class="panel people-inbox-layout">
      <aside class="people-inbox-list">
        ${searchBox(ctx, 'inbox-search', team.inboxSearch, tab === 'groups' ? 'Find a group' : 'Find a conversation')}
        <div class="people-threads">
          ${rows.map(row => {
            const last = row.messages.at(-1);
            return `<button type="button" class="people-thread" data-action="people:thread" data-value="${ctx.esc(row.id)}" aria-pressed="${current?.id === row.id}">
              ${picture(ctx, row.title, row.group ? 'sky' : 'violet')}
              <span class="people-thread-text"><strong>${ctx.esc(row.title)}</strong><small>${ctx.esc(last?.text || 'New conversation')}</small></span>
              <span class="people-thread-date">${ctx.esc(row.time)}${row.unseen ? '<i class="people-unread-dot" aria-label="Unread"></i>' : ''}</span>
            </button>`;
          }).join('') || '<div class="people-empty"><p>No conversations here.</p></div>'}
        </div>
      </aside>
      <section class="people-inbox-detail">
        ${current ? `<div class="people-inbox-heading">
          ${picture(ctx, current.title, current.group ? 'sky' : 'violet')}
          <div><strong>${ctx.esc(current.title)}</strong><small>${current.report ? 'End-of-day group' : current.group ? 'Team group' : 'Conversation'}</small></div>
          ${simpleButton(ctx, current.archived ? 'Restore' : 'Archive', 'archive-thread', {icon: 'folder', value: current.id})}
        </div>
        <div class="people-message-list">
          <div class="people-message-divider"><span>${current.report ? 'Dec 2, 2026' : 'Dec 3, 2026'}</span></div>
          ${current.messages.map(message => `<article class="people-message ${message.author === 'You' ? 'is-mine' : ''}">
            ${picture(ctx, message.author, message.author === 'You' ? 'sky' : 'violet')}
            <div><div class="people-message-by"><strong>${ctx.esc(message.author)}</strong><small>${ctx.esc(message.time)}</small></div>
            <div class="people-message-body">${ctx.esc(message.text).replaceAll('\n', '<br>')}${message.report && (message.report !== true || current.id === 'northside-eod') ? reportCard(ctx, message.report === true ? null : message.report) : ''}</div></div>
          </article>`).join('')}
        </div>
        ${can(ctx, 'messageCompose') && !current.archived ? `<form class="people-reply" data-action="people:reply" data-value="${ctx.esc(current.id)}">
          <textarea name="message" aria-label="Write a reply" placeholder="Write a reply" rows="2" maxlength="1500" required></textarea>
          <button class="btn primary" type="submit">${ctx.icon('send', 15)} Send</button>
        </form>` : ''}` : '<div class="people-empty"><p>Select a conversation to view it.</p></div>'}
      </section>
    </div>`}
  </div>`;
}

function compose(ctx) {
  if (!can(ctx, 'messageCompose')) return;
  ctx.modal({title: 'New message', body: `<form id="people-compose" class="people-form" data-action="people:send-new">
    <label class="field">To <select name="person" required><option value="">Choose an employee</option>${agentPeople(ctx).map(row => `<option value="${ctx.esc(row.id)}">${ctx.esc(row.name)}</option>`).join('')}</select></label>
    <label class="field">Message <textarea name="message" rows="4" maxlength="1500" required></textarea></label>
  </form>`, footer: `${simpleButton(ctx, 'Cancel', 'close')}<button type="submit" class="btn primary" form="people-compose">${ctx.icon('send', 15)} Send</button>`});
}

function employeeRows(ctx) {
  return [
    ...ctx.people.map((row, index) => ({
      ...row, app: index % 5 !== 4, flag: index === 3, archived: index === ctx.people.length - 1,
    })),
    ...(data(ctx).additionalEmployees || []).map(row => ({...row, app: false, flag: false, archived: false})),
  ];
}

function employeeList(ctx) {
  const team = data(ctx);
  const people = employeeRows(ctx);
  const scope = team.employeeScope || 'active';
  const filter = (team.employeeSearch || '').toLowerCase();
  const followup = team.employeeFollowup || 'all';
  const source = people.filter(row => scope === 'all' || (scope === 'accounts' ? row.app : row.archived === (scope === 'archived')));
  const match = source.filter(row => (!filter || `${row.name} ${row.role} ${row.location}`.toLowerCase().includes(filter)) &&
    (!team.employeeRole || row.role === team.employeeRole) &&
    (!team.employeeLocation || row.location === team.employeeLocation));
  const rows = match.filter(row => followup === 'all' || (followup === 'flags' ? row.flag : !row.app));
  return `<div class="people-page people-employees">
    <div class="people-page-top people-employee-top">
      <p>${people.filter(row => !row.archived).length} active · ${people.filter(row => row.archived).length} archived</p>
      <div class="people-actions">${simpleButton(ctx, 'Tardy Flags', 'employee-followup', {value: 'flags', icon: 'warning', className: 'people-alert-btn'})}
        ${ctx.state.persona === 'Manager' ? simpleButton(ctx, 'Add employee', 'add-employee', {icon: 'plus', className: 'primary'}) : ''}
      </div>
    </div>
    ${tabs(ctx, 'employee-scope', scope, [
      ['active', 'Active', people.filter(row => !row.archived).length],
      ['archived', 'Archived', people.filter(row => row.archived).length],
      ['accounts', 'App accounts', people.filter(row => row.app).length],
      ['all', 'All employees', people.length],
    ], 'Employee status')}
    <div class="panel people-filter-panel">
      ${searchBox(ctx, 'employee-search', team.employeeSearch, 'Find a person, role, or location')}
      <label class="field">Role<select data-action="people:employee-role"><option value="">All roles</option>${[...new Set(people.map(row => row.role))].map(role => `<option value="${ctx.esc(role)}"${team.employeeRole === role ? ' selected' : ''}>${ctx.esc(role)}</option>`).join('')}</select></label>
      <label class="field">Location<select data-action="people:employee-location"><option value="">All locations</option>${[...new Set(people.map(row => row.location))].map(location => `<option value="${ctx.esc(location)}"${team.employeeLocation === location ? ' selected' : ''}>${ctx.esc(location)}</option>`).join('')}</select></label>
    </div>
    <div class="people-page-top">${tabs(ctx, 'employee-followup', followup, [
      ['all', 'Everyone', match.length], ['flags', 'Tardy flag', match.filter(row => row.flag).length], ['not-joined', 'Not joined', match.filter(row => !row.app).length],
    ], 'Follow-up filter')}<small>${rows.length} ${rows.length === 1 ? 'person' : 'people'}</small></div>
    <div class="panel people-table-wrap">
      <table class="table people-table">
        <thead><tr><th>Person</th><th>Role &amp; location</th><th>Follow-up</th><th>App access</th><th>Actions</th></tr></thead>
        <tbody>${rows.map(row => `<tr>
          <td><div class="people-table-person">${picture(ctx, row.name)}<div><strong>${ctx.esc(row.name)}</strong><small>${ctx.esc(ctx.stores.find(store => store.name === row.location)?.space || 'Retail')}</small></div></div></td>
          <td>${badge(ctx, row.role, roleTones[row.role] || 'violet')}<small class="people-location">${ctx.esc(row.location)}</small></td>
          <td>${row.flag ? badge(ctx, 'Tardy flag', 'orange') : '—'}</td>
          <td>${row.app ? `<span class="people-joined">${ctx.icon('check-circle', 14)} Joined Oct ${17 + people.indexOf(row)}, 2026</span>` : badge(ctx, row.archived ? 'Archived' : 'Not joined', 'neutral')}</td>
          <td><div class="people-actions">
            ${can(ctx, 'documentDraft') ? simpleButton(ctx, 'Document', 'employee-document', {icon: 'file', value: row.id}) : ''}
            ${can(ctx, 'employeeDetails') ? simpleButton(ctx, 'Profile', 'employee-profile', {icon: 'chevron-right', value: row.id, aria: 'View ' + row.name}) : ''}
          </div></td>
        </tr>`).join('') || '<tr><td colspan="5" class="people-table-empty">No employees match these filters.</td></tr>'}</tbody>
      </table>
    </div>
  </div>`;
}

function sampleDocs(ctx) {
  const employee = (index) => ctx.people[index % Math.max(1, ctx.people.length)]?.id || '';
  const spawn = [
    ['callout', 2, '2026-12-02', 'managers', 'Shift coverage', 'Opening shift was reassigned after the team received a callout. Coverage was confirmed with the location lead.'],
    ['coaching', 3, '2026-12-02', 'managers', 'Inventory handoff', 'Reviewed the stockroom checklist and how to record delivery exceptions before shift handoff.'],
    ['location', 0, '2026-12-01', 'general', 'December floor reset', 'Moved the holiday display to the front window and updated the opening checklist.'],
    ['shoutout', 1, '2026-12-01', 'general', 'Weekend coverage', 'Stepped in to cover the floor during a busy weekend and kept the handoff up to date.'],
    ['early', 4, '2026-11-30', 'keyholders', 'Updated shift end', 'A location lead confirmed the revised shift end and shared the handoff with the next lead.'],
    ['tardy', 3, '2026-11-28', 'managers', 'Opening shift', 'Updated the attendance record and confirmed which checklist items were covered.'],
    ['location', 0, '2026-11-27', 'keyholders', 'Receiving procedure', 'Added the new delivery handoff instructions to the location checklist.'],
    ['coaching', 2, '2026-11-24', 'location', 'Closing walkthrough', 'Reviewed closing procedures and assigned a follow-up walkthrough.'],
    ['shoutout', 4, '2026-11-21', 'general', 'Store recovery', 'Organized the closing aisles and helped prep the opening crew.'],
  ];
  return spawn.map(([type, index, date, audience, topic, notes], i) => ({
    id: 'sample-doc-' + i, type, employee: type === 'location' ? '' : employee(index),
    location: ctx.stores[i % Math.min(ctx.stores.length || 1, 3)]?.name || 'Northside', author: personName(ctx, employee(i + 1)),
    audience, date, topic, notes,
  }));
}

const documentsFor = ctx => data(ctx).documents ??= sampleDocs(ctx);
const draftsFor = ctx => data(ctx).drafts ??= [];
const inCurrentSpace = (ctx, doc) => ctx.spaceStores.some(store => store.name === doc.location);
const ownsDraft = (ctx, doc) => doc.owner === ctx.state.persona && inCurrentSpace(ctx, doc);
const canView = (ctx, doc) => can(ctx, 'documentRead') && inCurrentSpace(ctx, doc) && (
  doc.owner === ctx.state.persona || doc.audience === 'general' ||
  (ctx.state.persona === 'Keyholder' && doc.audience === 'keyholders') ||
  (ctx.state.persona === 'Manager' && doc.audience !== 'restricted')
);
const allowedTypes = ctx => ctx.state.persona === 'Manager' ? Object.keys(types) : ['shoutout', 'location'];

function titleFor(ctx, doc, hide) {
  const label = types[doc.type].label;
  const employee = doc.employee && !hide ? personName(ctx, doc.employee) : '';
  return `${label} · ${employee || doc.topic || 'Untitled document'} · ${dateDisplay(doc.date).replace(', 2026', '')}`;
}

function detailDoc(ctx, doc, hide = false) {
  return `<div class="people-document-detail">
    <div class="people-badges">${badge(ctx, types[doc.type].label, types[doc.type].tone)}${badge(ctx, audienceNames[doc.audience] || 'General')}</div>
    <h3>${ctx.esc(doc.topic)}</h3>
    <dl><div><dt>Date</dt><dd>${dateDisplay(doc.date)}</dd></div><div><dt>Location</dt><dd>${ctx.esc(doc.location)}</dd></div>
      ${doc.employee && !hide ? `<div><dt>Employee</dt><dd>${ctx.esc(personName(ctx, doc.employee))}</dd></div>` : ''}
      ${!hide ? `<div><dt>Filed by</dt><dd>${ctx.esc(doc.author)}</dd></div>` : ''}</dl>
    <p>${ctx.esc(doc.notes).replaceAll('\n', '<br>')}</p>
  </div>`;
}

function documentCenter(ctx) {
  const team = data(ctx);
  if (!can(ctx, 'documentRead')) return `<div class="people-page">
    <div class="panel">${accessNote(ctx, 'Document Center is unavailable for this role.')}</div>
  </div>`;
  const hide = team.documentPrivacy !== false;
  const tab = team.documentTab || 'feed';
  const query = (team.documentQuery || '').toLowerCase();
  const docs = documentsFor(ctx).filter(doc => canView(ctx, doc));
  const drafts = draftsFor(ctx).filter(doc => ownsDraft(ctx, doc));
  const matching = (tab === 'drafts' ? drafts : docs).filter(doc => (!team.documentType || doc.type === team.documentType) &&
    (!team.documentAudience || doc.audience === team.documentAudience) &&
    (!query || `${doc.topic} ${doc.location} ${types[doc.type].label} ${hide ? '' : personName(ctx, doc.employee)}`.toLowerCase().includes(query)));
  const preview = tab === 'feed' && matching.find(doc => doc.id === team.previewDoc);
  return `<div class="people-page people-documents">
    <div class="people-page-top">
      ${tabs(ctx, 'document-tab', tab, [['feed', 'Documents', docs.length], ['drafts', 'Drafted documents', drafts.length]], 'Document views')}
      <div class="people-actions">
        <button class="btn people-privacy ${hide ? 'privacy-on' : ''}" type="button" data-action="people:privacy" aria-pressed="${hide}">${ctx.icon(hide ? 'eye-off' : 'eye', 16)} Privacy Filter: ${hide ? 'ON' : 'OFF'}</button>
        ${can(ctx, 'documentDraft') ? simpleButton(ctx, 'New document', 'new-document', {icon: 'file', className: 'primary'}) : ''}
      </div>
    </div>
    <div class="panel people-filter-panel">
      ${searchBox(ctx, 'document-search', team.documentQuery, 'Find by title, type, or location')}
      <label class="field">Type<select data-action="people:document-type"><option value="">All types</option>${Object.entries(types).map(([key, type]) => `<option value="${key}"${team.documentType === key ? ' selected' : ''}>${type.label}</option>`).join('')}</select></label>
      <label class="field">Audience<select data-action="people:document-audience"><option value="">All audiences</option>${Object.entries(audienceNames).map(([key, name]) => `<option value="${key}"${team.documentAudience === key ? ' selected' : ''}>${name}</option>`).join('')}</select></label>
    </div>
    <div class="people-document-layout">
      <div class="panel people-document-list">
        <div class="people-doc-list-head"><span>${tab === 'drafts' ? 'Draft / recipient' : 'Document / recipient'}</span><span>Actions</span></div>
        ${matching.map(doc => `<article class="people-doc-row ${preview?.id === doc.id ? 'people-doc-row--selected' : ''}">
          <span class="people-doc-icon">${ctx.icon('file', 17)}</span>
          <div class="people-doc-info">
            <div class="people-badges">${badge(ctx, types[doc.type].label, types[doc.type].tone)}${badge(ctx, audienceNames[doc.audience] || 'General')}${tab === 'drafts' ? badge(ctx, 'Draft') : ''}</div>
            <strong>${ctx.esc(titleFor(ctx, doc, hide))}</strong>
            <small>${ctx.icon('calendar', 13)} ${dateDisplay(doc.date)} · ${ctx.esc(doc.location)}${!hide && doc.author ? ' · by ' + ctx.esc(doc.author) : ''}</small>
          </div>
          <div class="people-actions">${tab === 'drafts' ?
            `${simpleButton(ctx, 'Resume', 'resume-draft', {value: doc.id})}${simpleButton(ctx, '', 'delete-draft', {value: doc.id, icon: 'trash', aria: 'Delete this draft', className: 'people-icon-btn'})}` :
            simpleButton(ctx, 'Quick view', 'peek-document', {value: doc.id})}</div>
        </article>`).join('') || '<div class="people-empty"><p>No documents match these filters.</p></div>'}
      </div>
      <aside class="panel people-quick-view">
        <h2>${tab === 'drafts' ? 'Drafts' : 'Quick view'}</h2>
        ${preview ? detailDoc(ctx, preview, hide) : accessNote(ctx, tab === 'drafts' ? 'Resume a draft when you’re ready to review it.' : 'Select a document to view it.')}
      </aside>
    </div>
  </div>`;
}


function agentPeople(ctx) {
  return [...ctx.people, ...(data(ctx).additionalEmployees || [])];
}

function employeeProfile(ctx, id) {
  if (!can(ctx, 'employeeDetails')) return;
  const item = employeeRows(ctx).find(row => row.id === id);
  if (!item) return;
  ctx.modal({title: item.name, body: `<div class="people-profile">
    ${picture(ctx, item.name, roleTones[item.role])} <div>${badge(ctx, item.role, roleTones[item.role] || 'violet')}<p>${ctx.esc(item.location)}</p></div>
  </div><div class="people-document-detail"><dl>
    <div><dt>App access</dt><dd>${item.app ? 'Active' : 'Invitation not accepted'}</dd></div>
    <div><dt>Initials</dt><dd>${ctx.esc(item.initials)}</dd></div>
    <div><dt>Follow-up</dt><dd>${item.flag ? 'Attendance flagged for review' : 'None'}</dd></div>
  </dl></div>`, footer: simpleButton(ctx, 'Done', 'close')});
}

function employeeAdd(ctx) {
  if (ctx.state.persona !== 'Manager') return;
  ctx.modal({title: 'Add employee', body: `<form class="people-form" id="people-add-employee" data-action="people:save-employee">
    <label class="field">Full name<input name="name" required maxlength="60" placeholder="Enter a fictional employee name"></label>
    <div class="people-form-row">
      <label class="field">Role<select name="role"><option>Staff</option><option>Keyholder</option><option>Manager</option></select></label>
      <label class="field">Location<select name="location">${ctx.stores.map(store => `<option value="${ctx.esc(store.name)}">${ctx.esc(store.name)}</option>`).join('')}</select></label>
    </div>
  </form>`, footer: `${simpleButton(ctx, 'Cancel', 'close')}<button type="submit" class="btn primary" form="people-add-employee">Add employee</button>`});
}

const descriptions = {
  shoutout: 'Recognize someone for the work they did.',
  coaching: 'Save a coaching conversation or training follow-up.',
  location: 'Document updates that apply to a location.',
  callout: 'Record a missed scheduled shift.',
  tardy: 'Record a late arrival.',
  early: 'Record an employee’s early departure.',
  warning: 'Prepare a written warning for review and sign-off.',
};

function startDocument(ctx, employee = '') {
  if (!can(ctx, 'documentDraft')) return;
  const team = data(ctx);
  team.editor = {employee};
  ctx.modal({title: 'Choose a document type', body: `
    <div class="people-doc-type-grid">${allowedTypes(ctx).map(key => `<button type="button" class="people-doc-type" data-action="people:choose-type" data-value="${key}">
      ${badge(ctx, types[key].label, types[key].tone)}<small>${ctx.esc(descriptions[key])}</small>
    </button>`).join('')}</div>`, footer: simpleButton(ctx, 'Cancel', 'close')});
}

function managerType(type) {
  return !['shoutout', 'location'].includes(type);
}

function routeAudience(ctx, doc) {
  if (!managerType(doc.type)) {
    if (doc.audience === 'managers' && ctx.state.persona === 'Manager' && doc.type === 'location') return 'managers';
    return doc.audience === 'keyholders' ? 'keyholders' : 'general';
  }
  if (doc.type === 'warning' && doc.restricted) return 'restricted';
  return /manager/i.test(person(ctx, doc.employee)?.role || '') ? 'location' : 'managers';
}

function editDocument(ctx) {
  const doc = data(ctx).editor;
  if (!doc || !can(ctx, 'documentDraft') || !allowedTypes(ctx).includes(doc.type)) return;
  const locations = ctx.spaceStores.length ? ctx.spaceStores : ctx.stores;
  const people = agentPeople(ctx).filter(row => locations.some(store => store.name === row.location) || row.id === doc.employee);
  const audience = doc.audience || 'general';
  ctx.modal({title: doc.id ? 'Resume draft' : 'New document', body: `
    <div class="people-editor-meta">${badge(ctx, types[doc.type].label, types[doc.type].tone)}<small>Details</small></div>
    <form class="people-form" id="people-document-form" data-action="people:review-document">
      ${doc.type !== 'location' ? `<label class="field">Employee<select name="employee" required><option value="">Choose an employee</option>
        ${people.map(row => `<option value="${ctx.esc(row.id)}"${doc.employee === row.id ? ' selected' : ''}>${ctx.esc(row.name)} · ${ctx.esc(row.role)}</option>`).join('')}
      </select></label>` : ''}
      <div class="people-form-row">
        <label class="field">Location<select name="location" required>${locations.map(store => `<option value="${ctx.esc(store.name)}"${(doc.location || ctx.state.location) === store.name ? ' selected' : ''}>${ctx.esc(store.name)}</option>`).join('')}</select></label>
        <label class="field">Date<input type="date" name="date" value="${ctx.esc(doc.date || dateDefault)}" required></label>
      </div>
      <label class="field">Subject<input name="topic" maxlength="90" required value="${ctx.esc(doc.topic || '')}" placeholder="What happened?"></label>
      <label class="field">Details<textarea name="notes" rows="4" maxlength="1500" required placeholder="Add the details to include in this document">${ctx.esc(doc.notes || '')}</textarea></label>
      ${managerType(doc.type) ? `<p class="people-audience-note">${ctx.icon('lock', 15)} The employee’s role determines this document’s audience.</p>` :
        `<label class="field">Visibility<select name="audience">${['general', 'keyholders', ...(doc.type === 'location' && ctx.state.persona === 'Manager' ? ['managers'] : [])].map(key => `<option value="${key}"${audience === key ? ' selected' : ''}>${audienceNames[key]}</option>`).join('')}</select></label>`}
      ${doc.type === 'warning' ? `<label class="people-check"><input name="restricted" type="checkbox"${doc.restricted ? ' checked' : ''}> Limit to the executive team</label>` : ''}
    </form>`, footer: `
      ${simpleButton(ctx, 'Cancel', 'close')}
      <button type="button" class="btn" form="people-document-form" data-action="people:save-draft">Save draft</button>
      <button type="submit" class="btn primary" form="people-document-form">Review document ${ctx.icon('arrow-right', 15)}</button>`});
}

function readEditor(ctx, form) {
  const editor = data(ctx).editor;
  const doc = {
    ...editor, date: formValue(form, 'date') || dateDefault, employee: formValue(form, 'employee'),
    topic: formValue(form, 'topic').trim(), location: formValue(form, 'location'), notes: formValue(form, 'notes').trim(),
    audience: formValue(form, 'audience'), restricted: formValue(form, 'restricted') === 'on',
    owner: ctx.state.persona, author: 'You',
  };
  doc.audience = routeAudience(ctx, doc);
  return doc;
}

function reviewDocument(ctx) {
  const team = data(ctx);
  const doc = team.editor;
  if (!doc || !can(ctx, 'documentDraft')) return;
  const signing = doc.type === 'warning';
  const signed = !signing || doc.signature === true;
  ctx.modal({title: 'Review and submit', body: `${detailDoc(ctx, doc)}
    ${signing ? `<div class="panel people-signature">
      <div>${ctx.icon('edit', 19)}<div><strong>Employee sign-off</strong><small>${signed ? 'Sample acknowledgment recorded' : 'Required before submission'}</small></div></div>
      ${signed ? badge(ctx, 'Signed', 'mint') : simpleButton(ctx, 'Simulate sign-off', 'sign-document', {icon: 'check'})}
    </div>` : ''}`,
    footer: `${simpleButton(ctx, 'Edit details', 'edit-document')}
      ${simpleButton(ctx, 'Save draft', 'save-review-draft')}
      <button type="button" data-action="people:submit-document" class="btn primary"${signed ? '' : ' disabled'}>${ctx.icon('send', 15)} Submit document</button>`});
}

function upsertDraft(ctx, doc) {
  if (!can(ctx, 'documentDraft')) return;
  doc.id ||= 'draft-' + Date.now();
  const drafts = draftsFor(ctx);
  const index = drafts.findIndex(row => row.id === doc.id && row.owner === ctx.state.persona);
  if (index < 0) drafts.unshift(doc);
  else drafts[index] = doc;
  const team = data(ctx);
  team.documentTab = 'drafts';
  team.editor = null;
  team.documentQuery = '';
  team.documentType = '';
  team.documentAudience = '';
  ctx.closeModal();
  ctx.toast('Draft saved.');
}

function roleSettings(ctx) {
  const team = data(ctx);
  const role = team.selectedRole || 'Manager';
  const editable = ctx.state.persona === 'Manager';
  const summaries = {
    Manager: 'Schedule, workforce records, and role administration.',
    Keyholder: 'Run shifts, send updates, and work with team documents.',
    Staff: 'View published work and communicate with the team.',
  };
  return `<div class="people-page people-role-layout">
    <section class="people-role-list">
      ${Object.keys(defaults).map(value => {
        const activeCount = Object.keys(permissions).filter(key => (team.roleAccess?.[value]?.[key] ?? defaults[value][key]) === true).length;
        return `<button type="button" class="panel people-role-card" aria-pressed="${value === role}" data-action="people:select-role" data-value="${value}">
          <span>${badge(ctx, value, roleTones[value])}</span>
          <span><strong>${value}</strong><small>${summaries[value]}</small></span>
          <span class="people-role-number">${activeCount} access settings enabled</span>
          ${ctx.icon('chevron-right', 17)}
        </button>`;
      }).join('')}
    </section>
    <aside class="panel people-role-detail">
      <div class="people-role-detail-title"><h2>${role}</h2>${badge(ctx, role === ctx.state.persona ? 'Current role' : 'Demo role', roleTones[role])}</div>
      ${Object.entries(permissions).map(([key, permission]) => {
        const checked = team.roleAccess?.[role]?.[key] ?? defaults[role][key];
        return `<label class="people-role-control">
          <span><strong>${permission.title}</strong><small>${permission.text}</small></span>
          <input type="checkbox" role="switch" aria-label="${permission.title}" data-action="people:permission" data-key="${key}" data-value="${role}"${checked ? ' checked' : ''}${!editable || role === 'Manager' ? ' disabled' : ''}>
        </label>`;
      }).join('')}
      <div class="people-actions">${simpleButton(ctx, role === ctx.state.persona ? 'Open Document Center' : 'Switch to this role', 'try-role', {icon: 'arrow-right', value: role, className: 'primary'})}</div>
    </aside>
  </div>`;
}

export const visibleDemoDocuments = ctx => documentsFor(ctx).filter(doc => canView(ctx, doc));

export const peopleViews = {inbox, employees: employeeList, documents: documentCenter, roles: roleSettings};

export function peopleAction(action, el, ctx) {
  const name = action.replace(/^people:/, '');
  const team = data(ctx);
  const value = el.dataset.value;
  switch (name) {
    case 'inbox-tab':
      team.inboxTab = value;
      team.inboxSearch = '';
      team.thread = null;
      break;
    case 'inbox-search':
      team.inboxSearch = formValue(el, 'query').trim();
      break;
    case 'thread': {
      const row = visibleThreads(ctx).find(thread => thread.id === value);
      if (row) {
        team.thread = value;
        row.unseen = false;
      }
      break;
    }
    case 'archive-thread': {
      const row = visibleThreads(ctx).find(thread => thread.id === value);
      if (row) {
        row.archived = !row.archived;
        team.thread = null;
        ctx.toast(row.archived ? 'Conversation archived.' : 'Conversation restored.');
      }
      break;
    }
    case 'compose':
      compose(ctx);
      break;
    case 'send-new': {
      if (!can(ctx, 'messageCompose')) break;
      const employee = person(ctx, formValue(el, 'person'));
      const message = formValue(el, 'message').trim();
      if (employee && message) {
        const threads = threadList(ctx);
        let row = threads.find(thread => !thread.group && thread.title === employee.name);
        if (!row) {
          row = {id: 'thread-' + Date.now(), title: employee.name, group: false, messages: []};
          threads.unshift(row);
        }
        row.messages.push({author: 'You', text: message, time: 'Just now'});
        row.time = 'Just now';
        row.archived = false;
        row.unseen = false;
        team.inboxTab = 'conversations';
        team.inboxSearch = '';
        team.thread = row.id;
        ctx.closeModal();
        ctx.toast('Message sent.');
      }
      break;
    }
    case 'reply': {
      if (!can(ctx, 'messageCompose')) break;
      const row = visibleThreads(ctx).find(thread => thread.id === value && !thread.archived);
      const message = formValue(el, 'message').trim();
      if (row && message) {
        row.messages.push({author: 'You', text: message, time: 'Just now'});
        row.time = 'Just now';
        row.unseen = false;
        team.thread = row.id;
        ctx.toast('Reply sent.');
      }
      break;
    }
    case 'read-all':
      noticeList(ctx).forEach(notice => { notice.read = true; });
      ctx.toast('Notifications marked read.');
      break;
    case 'open-notice': {
      const notice = noticeList(ctx).find(item => item.id === value);
      if (notice) {
        notice.read = true;
        ctx.navigate(notice.path);
      }
      break;
    }
    case 'navigate':
      if (value) ctx.navigate(value);
      break;
    case 'employee-scope':
      team.employeeScope = value;
      team.employeeFollowup = 'all';
      break;
    case 'employee-followup':
      team.employeeFollowup = value;
      break;
    case 'employee-search':
      team.employeeSearch = formValue(el, 'query').trim();
      break;
    case 'employee-role':
      team.employeeRole = el.value;
      break;
    case 'employee-location':
      team.employeeLocation = el.value;
      break;
    case 'employee-profile':
      employeeProfile(ctx, value);
      break;
    case 'add-employee':
      employeeAdd(ctx);
      break;
    case 'save-employee': {
      if (ctx.state.persona !== 'Manager') break;
      const fullName = formValue(el, 'name').trim();
      const role = formValue(el, 'role');
      const location = formValue(el, 'location');
      if (fullName && Object.keys(defaults).includes(role) && ctx.stores.some(row => row.name === location)) {
        (team.additionalEmployees ??= []).push({id: 'demo-employee-' + Date.now(), name: fullName, initials: initial(fullName), role, location});
        team.employeeScope = 'active';
        team.employeeSearch = '';
        team.employeeFollowup = 'all';
        team.employeeLocation = '';
        team.employeeRole = '';
        ctx.closeModal();
        ctx.toast('Sample employee added.');
      }
      break;
    }
    case 'employee-document':
      if (!can(ctx, 'documentDraft')) break;
      ctx.navigate('documents');
      startDocument(ctx, value);
      break;
    case 'document-tab':
      team.documentTab = value;
      team.documentQuery = '';
      team.documentType = '';
      team.documentAudience = '';
      break;
    case 'document-search':
      team.documentQuery = formValue(el, 'query').trim();
      break;
    case 'document-type':
      team.documentType = el.value;
      break;
    case 'document-audience':
      team.documentAudience = el.value;
      break;
    case 'privacy':
      team.documentPrivacy = team.documentPrivacy === false;
      break;
    case 'peek-document':
      if (documentsFor(ctx).some(doc => doc.id === value && canView(ctx, doc))) team.previewDoc = value;
      break;
    case 'new-document':
      startDocument(ctx);
      break;
    case 'choose-type':
      if (!can(ctx, 'documentDraft') || !allowedTypes(ctx).includes(value)) break;
      team.editor = {...team.editor, type: value, date: dateDefault};
      editDocument(ctx);
      break;
    case 'edit-document':
      editDocument(ctx);
      break;
    case 'resume-draft': {
      const saved = draftsFor(ctx).find(row => row.id === value && ownsDraft(ctx, row));
      if (saved) {
        team.editor = {...saved};
        editDocument(ctx);
      }
      break;
    }
    case 'delete-draft': {
      const exists = draftsFor(ctx).some(row => row.id === value && ownsDraft(ctx, row));
      if (exists) ctx.modal({title: 'Delete this draft?', body: '<p>This will remove the draft from your list.</p>', footer: `
        ${simpleButton(ctx, 'Cancel', 'close')}${simpleButton(ctx, 'Delete draft', 'confirm-delete-draft', {value, className: 'danger'})}`});
      break;
    }
    case 'confirm-delete-draft':
      team.drafts = draftsFor(ctx).filter(row => row.id !== value || !ownsDraft(ctx, row));
      ctx.closeModal();
      ctx.toast('Draft deleted.');
      break;
    case 'save-draft': {
      if (!el.form || !team.editor || !can(ctx, 'documentDraft')) break;
      upsertDraft(ctx, readEditor(ctx, el.form));
      break;
    }
    case 'review-document':
      if (!team.editor || !can(ctx, 'documentDraft')) break;
      team.editor = {...readEditor(ctx, el), signature: false};
      if (!team.editor.topic || !team.editor.notes) {
        ctx.toast('Enter a subject and details before reviewing.');
        break;
      }
      reviewDocument(ctx);
      break;
    case 'sign-document':
      if (ctx.state.persona === 'Manager' && team.editor?.type === 'warning') {
        team.editor.signature = true;
        reviewDocument(ctx);
      }
      break;
    case 'save-review-draft':
      if (team.editor) upsertDraft(ctx, team.editor);
      break;
    case 'submit-document': {
      const doc = team.editor;
      if (!doc || !can(ctx, 'documentDraft') || doc.owner !== ctx.state.persona || !allowedTypes(ctx).includes(doc.type) ||
          !doc.topic || !doc.notes || (doc.type === 'warning' && !doc.signature)) break;
      const submitted = {...doc, id: 'doc-' + Date.now()};
      documentsFor(ctx).unshift(submitted);
      if (doc.id) team.drafts = draftsFor(ctx).filter(row => row.id !== doc.id || row.owner !== ctx.state.persona);
      team.editor = null;
      team.documentTab = 'feed';
      team.documentQuery = '';
      team.documentType = '';
      team.documentAudience = '';
      team.previewDoc = submitted.id;
      ctx.closeModal();
      ctx.toast('Sample document submitted.');
      break;
    }
    case 'select-role':
      if (Object.keys(defaults).includes(value)) team.selectedRole = value;
      break;
    case 'permission': {
      const key = el.dataset.key;
      if (ctx.state.persona !== 'Manager' || value === 'Manager' || !Object.keys(defaults).includes(value) || !Object.keys(permissions).includes(key)) break;
      const access = team.roleAccess ??= {};
      (access[value] ??= {})[key] = el.checked;
      ctx.toast('Role permission updated.');
      break;
    }
    case 'try-role':
      if (Object.keys(defaults).includes(value)) {
        const alreadyActive = value === ctx.state.persona;
        ctx.state.persona = value;
        team.previewDoc = null;
        team.editor = null;
        ctx.navigate('documents');
        if (!alreadyActive) ctx.toast('Viewing as ' + value + '.');
      }
      break;
    case 'close':
      ctx.closeModal();
      break;
    default:
      return false;
  }
  return true;
}
