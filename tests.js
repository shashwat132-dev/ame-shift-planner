"use strict";
/* Tests for the AME Shift Planner core logic.
   Run with:  node tests.js
   The logic is extracted from index.html so the tests always
   exercise exactly the code that ships in the page. */

const fs = require("fs");
const path = require("path");
const vm = require("vm");

const html = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
const match = html.match(/<script>([\s\S]*?)<\/script>/);
if (!match) {
  console.error("FAIL: no <script> block found in index.html");
  process.exit(1);
}

const sandbox = { module: { exports: {} }, console };
vm.createContext(sandbox);
vm.runInContext(match[1], sandbox);
const L = sandbox.module.exports;

let passed = 0, failed = 0;
function check(name, condition) {
  if (condition) { passed++; console.log("  ok  " + name); }
  else { failed++; console.error("FAIL  " + name); }
}
function eq(name, actual, expected) {
  check(name + " (expected " + expected + ", got " + actual + ")", actual === expected);
}

const TIMES = {
  morning:   { start: "06:00", end: "14:00" },
  afternoon: { start: "14:30", end: "21:30" },
  night:     { start: "21:00", end: "07:00" }
};
const START = new Date(2026, 11, 21); // a Monday

console.log("Time helpers");
eq("parseTimeToMinutes 06:30", L.parseTimeToMinutes("06:30"), 390);
eq("formatMinutes wraps past midnight", L.formatMinutes(1500), "01:00");
eq("formatHours whole", L.formatHours(12), "12h");
eq("formatHours fractional", L.formatHours(11.5), "11.5h");

console.log("Shift timing");
eq("morning duration", L.shiftTiming("morning", TIMES).durationH, 8);
eq("afternoon duration", L.shiftTiming("afternoon", TIMES).durationH, 7);
eq("night duration crosses midnight", L.shiftTiming("night", TIMES).durationH, 10);
eq("night end is next day", L.shiftTiming("night", TIMES).endMin, 1440 + 420);
eq("off has no timing", L.shiftTiming("off", TIMES), null);

console.log("Schedule building");
const pattern = ["morning", "morning", "afternoon", "afternoon", "night", "night", "off", "off"];
const sched = L.buildSchedule(pattern, START, 56, TIMES);
eq("8 weeks = 56 days", sched.length, 56);
eq("pattern repeats", sched[8].type, "morning");
eq("day 4 is night", sched[4].type, "night");
eq("dates advance", sched[1].date.getDate(), 22);

console.log("Rest between shifts");
const quick = L.buildSchedule(["night", "morning"], START, 2, TIMES);
// Night ends 07:00 next day; morning starts 06:00 that same day => -1h
eq("night into next-day morning rest", L.restBetween(quick[0], quick[1]), -1);
const normal = L.buildSchedule(["morning", "morning"], START, 2, TIMES);
eq("morning into morning rest", L.restBetween(normal[0], normal[1]), 16);
const withOff = L.buildSchedule(["night", "off", "morning"], START, 3, TIMES);
eq("rest across an off day", L.restBetween(withOff[0], withOff[2]), 23);
eq("rest involving off day is null", L.restBetween(withOff[0], withOff[1]), null);
const rests = L.restBeforeEach(withOff);
eq("restBeforeEach skips off", rests[1], null);
eq("restBeforeEach after off", rests[2], 23);

console.log("Risk detection");
const opts = { minRestH: 12, maxConsecutiveNights: 4 };
const quickRisks = L.findRisks(quick, opts);
check("night->morning flagged", quickRisks.some(r => r.level === "danger"));
check("quick return named", quickRisks.some(r => /Quick return/.test(r.message)));

const manyNights = L.buildSchedule(
  ["night", "night", "night", "night", "night", "night", "off", "off"], START, 8, TIMES);
const nightRisks = L.findRisks(manyNights, opts);
check(">4 consecutive nights flagged",
  nightRisks.some(r => /consecutive night/.test(r.message)));

const backward = L.buildSchedule(["afternoon", "morning"], START, 2, TIMES);
check("afternoon->morning backward rotation flagged",
  L.findRisks(backward, opts).some(r => /Backward rotation/.test(r.message)));

const clean = L.buildSchedule(pattern, START, 56, TIMES);
const cleanRisks = L.findRisks(clean, opts);
check("example pattern has no danger-level risks",
  !cleanRisks.some(r => r.level === "danger"));

console.log("Weekly hours");
const weeks = L.weeklyHours(sched);
eq("8 weekly buckets", weeks.length, 8);
// Week 1: M M A A N N Off = 8+8+7+7+10+10+0
eq("week 1 hours", weeks[0].hours, 50);
eq("week 1 shifts", weeks[0].shifts, 6);
eq("week 1 nights", weeks[0].nights, 2);

console.log("Sleep / gym windows");
const nightDay = sched[4];
const nightWin = L.suggestWindows(nightDay, sched[5]);
check("night sleep window mentions main sleep", /main sleep/.test(nightWin.sleep));
check("night gym avoids post-shift training", /avoid/.test(nightWin.gym));
const offWin = L.suggestWindows(sched[6], sched[7]);
check("off day has a sleep window", typeof offWin.sleep === "string" && offWin.sleep.length > 0);
const morningWin = L.suggestWindows(sched[0], sched[1]);
check("morning gym is after shift", /onwards/.test(morningWin.gym));

console.log("Saved / shared state");
const state = {
  pattern, startDate: "2026-12-21", weeks: 8, times: TIMES,
  minRestH: 12, maxNights: 4
};
const roundTrip = L.decodeState("?" + L.encodeState(state));
check("state round-trips through a share link",
  JSON.stringify(roundTrip) === JSON.stringify(state));
eq("bad pattern rejected", L.decodeState("p=XYZ&s=2026-12-21&w=8&ms=06:00&me=14:00&as=14:30&ae=21:30&ns=21:00&ne=07:00&mr=12&mn=4"), null);
eq("bad time rejected", L.decodeState(L.encodeState(state).replace("ms=06:00", "ms=25:99")), null);
eq("empty query rejected", L.decodeState(""), null);


console.log("PDF export");
const pdfLines = L.buildPdfLines(sched, L.restBeforeEach(sched), cleanRisks, state);
check("pdf lines start with title", pdfLines[0] === "AME Shift Planner");
check("pdf lines include a night shift with (+1)",
  pdfLines.some(l => /Night/.test(l) && /\(\+1\)/.test(l)));
const pdf = L.makePdf(pdfLines);
check("pdf has header and EOF", pdf.startsWith("%PDF-1.4") && pdf.trimEnd().endsWith("%%EOF"));
check("pdf has xref and catalog", /xref/.test(pdf) && /\/Type \/Catalog/.test(pdf));
const longPdf = L.makePdf(Array.from({ length: 200 }, (_, i) => "line " + i));
check("long pdf paginates", (longPdf.match(/\/Type \/Page[^s]/g) || []).length >= 4);

eq("long date format", L.longDate(new Date(2026, 11, 20)), "20th December 2026");
eq("ordinal 1st", L.longDate(new Date(2027, 0, 1)), "1st January 2027");
eq("ordinal 23rd", L.longDate(new Date(2027, 0, 23)), "23rd January 2027");
check("pdf lines use long dates", pdfLines.some(l => /\d+(st|nd|rd|th) [A-Z][a-z]+ 202\d/.test(l)));
check("pdf includes life-around-the-roster plan",
  pdfLines.some(l => /Life around the roster \(next 14 days\)/.test(l)) &&
  pdfLines.some(l => /Protect the day sleep/.test(l)));
check("pdf life lines fit the page", pdfLines.every(l => l.length <= 100));


console.log("Life around the roster");
const lifeNight = L.planLifeDay(sched[4], sched[5]);
check("night day protects sleep", /Protect the day sleep/.test(lifeNight.anchor));
check("night day avoids hard training", lifeNight.plan.some(x => /no hard training/.test(x)));
const lifeOff = L.planLifeDay(sched[7], sched[8]);
check("off day is for people", lifeOff.plan.some(x => /Family/.test(x)));
const lifeMorning = L.planLifeDay(sched[0], sched[1]);
check("morning day has gym after shift", /Gym after shift/.test(lifeMorning.anchor));
const lifeAfternoon = L.planLifeDay(sched[2], sched[3]);
check("afternoon day owns the morning", /Own the morning/.test(lifeAfternoon.anchor));

console.log("\n" + passed + " passed, " + failed + " failed");
process.exit(failed ? 1 : 0);
