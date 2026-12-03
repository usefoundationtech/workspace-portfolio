"use strict";

const people = [
  { name: "Mina Park", role: "Lead", task: "Opening checklist and coverage" },
  { name: "Tessa Vale", role: "Lead", task: "Closing checklist and shift handoff" },
  { name: "Sam Rivera", role: "Associate", task: "Service counter and restock" },
  { name: "Eli Stone", role: "Inventory", task: "Delivery check and inventory count" },
  { name: "Ivy Cole", role: "Associate", task: "Order pickup and floor coverage" },
  { name: "Otis Bell", role: "Inventory", task: "Stockroom count and staging" },
  { name: "June Wynn", role: "Lead", task: "Coverage check and closing handoff" },
  { name: "Noa Moss", role: "Associate", task: "Customer pickup and exchanges" },
  { name: "Rory Lane", role: "Lead", task: "Opening checklist and team briefing" },
];

const locations = {
  harbor: { name: "Harbor", team: [0, 1, 2, 3, 4] },
  maple: { name: "Maple", team: [6, 8, 4, 5, 7] },
  cedar: { name: "Cedar", team: [1, 6, 7, 3, 2] },
};

const state = { view: "schedule", location: "harbor", week: 0, day: 0 };
const firstMonday = Date.UTC(2026, 10, 30);
const dayMs = 86_400_000;
const timeZone = "UTC";
const monthFormatter = new Intl.DateTimeFormat("en-US", { timeZone, month: "short" });
const weekdayFormatter = new Intl.DateTimeFormat("en-US", { timeZone, weekday: "short" });
const dayFormatter = new Intl.DateTimeFormat("en-US", { timeZone, weekday: "long", month: "short", day: "numeric" });
const clockFormatter = new Intl.DateTimeFormat("en-US", { timeZone, hour: "numeric", minute: "2-digit" });

const get = (id) => document.getElementById(id);
const viewTitle = get("view-title");
const viewDescription = get("view-description");
const periodLabel = get("period-label");
const summary = get("summary");
const assignments = get("assignments");
const dayControl = get("day-control");
const rosterDay = get("roster-day");
const shiftDetails = get("shift-details");
let lastShiftButton;

function node(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function formatTime(minutes) {
  return clockFormatter.format(new Date(minutes * 60_000)).replace(":00", "");
}

function timeRange(shift) {
  return formatTime(shift.start) + " – " + formatTime(shift.end);
}

function assignmentsForWeek() {
  const { team } = locations[state.location];
  return Array.from({ length: 7 }, (_, day) => {
    const weekday = new Date(firstMonday + (state.week * 7 + day) * dayMs);
    const rotation = ((day + state.week) % 2 + 2) % 2;
    const shifts = [
      { person: people[team[rotation]], start: 8 * 60, end: 15 * 60, label: "Opening" },
      { person: people[team[2 + rotation]], start: 10 * 60, end: 16 * 60, label: "Midday" },
      { person: people[team[1 - rotation]], start: 14 * 60, end: 21 * 60, label: "Closing" },
    ];
    if (day === 1 || day === 4) {
      const inventory = team.find((id) => people[id].role === "Inventory");
      if (inventory !== team[2 + rotation]) {
        shifts.splice(1, 0, { person: people[inventory], start: 9 * 60, end: 14 * 60, label: "Stock" });
      }
    }
    return { weekday, shifts };
  });
}

function showShift(shift, date, event) {
  lastShiftButton = event.currentTarget;
  get("shift-title").textContent = shift.person.name;
  const facts = [
    ["Location", locations[state.location].name],
    ["Day", dayFormatter.format(date)],
    ["Shift", timeRange(shift)],
    ["Role", shift.person.role],
    ["Assignment", shift.person.task],
  ];
  get("shift-facts").replaceChildren(...facts.map(([label, value]) => {
    const row = node("div", "fact");
    row.append(node("dt", undefined, label), node("dd", undefined, value));
    return row;
  }));
  if (typeof shiftDetails.showModal === "function") shiftDetails.showModal();
  else shiftDetails.setAttribute("open", "");
}

function makeShiftButton(shift, date, compact = false) {
  const button = node("button", compact ? "roster-person" : "shift");
  button.type = "button";
  button.dataset.role = shift.person.role;
  button.setAttribute("aria-label", shift.person.name + ", " + timeRange(shift) + ", shift details");
  if (compact) {
    button.textContent = shift.person.name;
  } else {
    button.append(node("strong", undefined, shift.person.name),
      node("span", undefined, timeRange(shift)), node("small", undefined, shift.label));
  }
  button.addEventListener("click", (event) => showShift(shift, date, event));
  return button;
}

function renderSchedule(week) {
  const scroller = node("div", "days-scroll");
  scroller.tabIndex = 0;
  scroller.setAttribute("role", "region");
  scroller.setAttribute("aria-label", "Weekly schedule");
  const columns = node("div", "days");
  for (const { weekday, shifts } of week) {
    const column = node("article", "day");
    column.setAttribute("aria-label", dayFormatter.format(weekday));
    const heading = node("header", "day-head");
    const date = node("time", undefined, weekday.getUTCDate());
    date.dateTime = weekday.toISOString().slice(0, 10);
    heading.append(node("span", undefined, weekdayFormatter.format(weekday)), date);
    column.append(heading, ...shifts.map((shift) => makeShiftButton(shift, weekday)));
    columns.append(column);
  }
  scroller.append(columns);
  assignments.replaceChildren(scroller);
}

function renderRoster({ weekday, shifts }) {
  const scroller = node("div", "table-scroll");
  scroller.tabIndex = 0;
  scroller.setAttribute("role", "region");
  scroller.setAttribute("aria-label", "Daily roster");
  const table = node("table");
  const headRow = table.createTHead().insertRow();
  for (const label of ["Staff member", "Shift", "Role", "Assignment"]) {
    const header = node("th", undefined, label);
    header.scope = "col";
    headRow.append(header);
  }
  const body = table.createTBody();
  for (const shift of shifts) {
    const row = body.insertRow();
    row.insertCell().append(makeShiftButton(shift, weekday, true));
    row.insertCell().textContent = timeRange(shift);
    row.insertCell().textContent = shift.person.role;
    row.insertCell().textContent = shift.person.task;
  }
  scroller.append(table);
  assignments.replaceChildren(scroller);
}

function renderStats(shifts, isRoster) {
  const blocks = [
    [isRoster ? "Staff on duty" : "Team members", new Set(shifts.map((shift) => shift.person.name)).size],
    ["Scheduled shifts", shifts.length],
    ["Scheduled hours", shifts.reduce((total, shift) => total + (shift.end - shift.start) / 60, 0)],
  ];
  summary.replaceChildren(...blocks.map(([label, value]) => {
    const block = node("div", "stat");
    block.append(node("span", undefined, label), node("strong", undefined, value));
    return block;
  }));
}

function render() {
  const week = assignmentsForWeek();
  const [monday, sunday] = [week[0].weekday, week[6].weekday];
  const firstMonth = monthFormatter.format(monday);
  const lastMonth = monthFormatter.format(sunday);
  periodLabel.textContent = firstMonth + " " + monday.getUTCDate()
    + " – " + (firstMonth === lastMonth ? "" : lastMonth + " ")
    + sunday.getUTCDate() + ", " + sunday.getUTCFullYear();
  const isRoster = state.view === "roster";
  viewTitle.textContent = isRoster ? "Daily roster" : "Schedule";
  viewDescription.textContent = isRoster
    ? "See who is working, when they’re on, and what they’re assigned."
    : "Review coverage and see what’s on the published week.";
  dayControl.hidden = !isRoster;
  rosterDay.replaceChildren(...week.map(({ weekday }, index) => {
    const option = node("option", undefined, dayFormatter.format(weekday));
    option.value = index;
    return option;
  }));
  rosterDay.value = state.day;
  renderStats(isRoster ? week[state.day].shifts : week.flatMap((day) => day.shifts), isRoster);
  if (isRoster) renderRoster(week[state.day]);
  else renderSchedule(week);
}

function changeWeek(direction) {
  state.week += direction;
  render();
}

function selectView(event) {
  const button = event.currentTarget;
  state.view = button.dataset.view;
  document.querySelector("[data-view][aria-current]")?.removeAttribute("aria-current");
  button.setAttribute("aria-current", "page");
  render();
}

document.querySelectorAll("[data-view]").forEach((button) => button.addEventListener("click", selectView));
get("location").addEventListener("change", (event) => {
  state.location = event.currentTarget.value;
  render();
});
rosterDay.addEventListener("change", (event) => {
  state.day = Number(event.currentTarget.value);
  render();
});
get("previous-week").addEventListener("click", () => changeWeek(-1));
get("next-week").addEventListener("click", () => changeWeek(1));
get("close-details").addEventListener("click", () => {
  if (typeof shiftDetails.close === "function") shiftDetails.close();
  else shiftDetails.removeAttribute("open");
  lastShiftButton?.focus();
});
render();
