import type { RecurrenceRule, TimeOfDay } from "../types/schedule.js";

/* -------------------------------------------------------------------------- */
/*                                   Helpers                                  */
/* -------------------------------------------------------------------------- */

function addCalendarUnit(
  date: Date,
  unit: "minutes" | "hours" | "days" | "weeks" | "months",
  amount: number,
): Date {
  const next = new Date(date);

  switch (unit) {
    case "minutes":
      next.setMinutes(next.getMinutes() + amount);
      break;
    case "hours":
      next.setHours(next.getHours() + amount);
      break;
    case "days":
      next.setDate(next.getDate() + amount);
      break;
    case "weeks":
      next.setDate(next.getDate() + amount * 7);
      break;
    case "months":
      next.setMonth(next.getMonth() + amount);
      break;
  }

  return next;
}

function timeOfDay(date: Date): TimeOfDay {
  return { hour: date.getHours(), minute: date.getMinutes() };
}

function withTimeOfDay(date: Date, at: TimeOfDay): Date {
  const next = new Date(date);
  next.setHours(at.hour, at.minute, 0, 0);
  return next;
}

function withDayOfMonthAndTime(date: Date, day: number, at: TimeOfDay): Date {
  const next = new Date(date);
  next.setDate(1);

  const daysInMonth = new Date(
    next.getFullYear(),
    next.getMonth() + 1,
    0,
  ).getDate();

  next.setDate(Math.min(day, daysInMonth));
  next.setHours(at.hour, at.minute, 0, 0);

  return next;
}

/* -------------------------------------------------------------------------- */
/*                                Rule Handlers                               */
/* -------------------------------------------------------------------------- */

type RecurringRule = Extract<RecurrenceRule, { type: "recurring" }>;

function nextForMinutesOrHours(rule: RecurringRule, from: Date): Date {
  return addCalendarUnit(from, rule.unit, rule.every);
}

function nextForDays(rule: RecurringRule, from: Date): Date {
  const at = rule.at ?? timeOfDay(from);
  let candidate = withTimeOfDay(from, at);

  if (candidate.getTime() <= from.getTime()) {
    candidate = addCalendarUnit(candidate, "days", rule.every);
  }

  return candidate;
}

function nextForWeeks(rule: RecurringRule, from: Date): Date {
  const at = rule.at ?? timeOfDay(from);
  const days =
    rule.daysOfWeek && rule.daysOfWeek.length > 0
      ? rule.daysOfWeek
      : [from.getDay()];
  const every = Math.max(rule.every, 1);

  let candidate: Date | undefined;

  for (let offset = 0; offset <= 7; offset += 1) {
    const attempt = withTimeOfDay(addCalendarUnit(from, "days", offset), at);

    if (days.includes(attempt.getDay()) && attempt.getTime() > from.getTime()) {
      candidate = attempt;
      break;
    }
  }

  if (!candidate) {
    throw new Error("Unable to compute next weekly run.");
  }

  if (every > 1) {
    candidate = addCalendarUnit(candidate, "days", (every - 1) * 7);
  }

  return candidate;
}

function nextForMonths(rule: RecurringRule, from: Date): Date {
  const at = rule.at ?? timeOfDay(from);
  const dayOfMonth = rule.dayOfMonth ?? from.getDate();

  let candidate = withDayOfMonthAndTime(from, dayOfMonth, at);

  if (candidate.getTime() <= from.getTime()) {
    candidate = withDayOfMonthAndTime(
      addCalendarUnit(candidate, "months", rule.every),
      dayOfMonth,
      at,
    );
  }

  return candidate;
}

/* -------------------------------------------------------------------------- */
/*                                   Public                                   */
/* -------------------------------------------------------------------------- */

export function computeNextRun(rule: RecurrenceRule, from: Date): Date {
  if (rule.type === "once") {
    return new Date(rule.at);
  }

  switch (rule.unit) {
    case "minutes":
    case "hours":
      return nextForMinutesOrHours(rule, from);
    case "days":
      return nextForDays(rule, from);
    case "weeks":
      return nextForWeeks(rule, from);
    case "months":
      return nextForMonths(rule, from);
  }
}
