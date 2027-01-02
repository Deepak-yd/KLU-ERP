// Assignment priority is a deterministic deadline planner, never an inferred grade or effort.
const HOUR = 3600000;
export const deadlineMillis = assignment => {
  const value = assignment.deadlineAt || assignment.deadline;
  return value ? new Date(value).getTime() : NaN;
};

export function assignmentPriority(assignment, now = Date.now()) {
  const deadline = deadlineMillis(assignment);
  const hours = (deadline - now) / HOUR;
  const status = assignment.own?.status;
  if (status === 'GRADED') return { key: 'graded', label: 'Graded', rank: 6, reason: 'Faculty has graded this assignment.', hours };
  if (status === 'SUBMITTED') return { key: 'submitted', label: 'Submitted', rank: 5, reason: 'Work received. Awaiting faculty review.', hours };
  if (!Number.isFinite(hours)) return { key: 'undated', label: 'No deadline', rank: 3, reason: 'No confirmed deadline; ask your faculty.', hours };
  if (hours <= 0) return { key: 'overdue', label: 'Overdue', rank: 4, reason: 'Deadline passed without a submission. Contact your faculty.', hours };
  if (hours <= 24) return { key: 'urgent', label: 'Urgent', rank: 0, reason: 'Due within 24 hours. Start here.', hours };
  if (hours <= 72) return { key: 'high', label: 'High priority', rank: 1, reason: 'Due within 3 days. Plan time now.', hours };
  return { key: 'upcoming', label: 'Upcoming', rank: 2, reason: 'More than 3 days remaining. Plan ahead.', hours };
}

export function prioritizeAssignments(assignments, now = Date.now()) {
  return assignments.map(a => ({ ...a, planning: assignmentPriority(a, now) })).sort((a, b) =>
    a.planning.rank - b.planning.rank ||
    (deadlineMillis(a) || Infinity) - (deadlineMillis(b) || Infinity) ||
    String(a.title).localeCompare(String(b.title)) ||
    String(a.id).localeCompare(String(b.id)));
}

export const isPending = row => ['urgent','high','upcoming','undated'].includes(row.planning.key);
export const isCompleted = row => ['graded','submitted'].includes(row.planning.key);
