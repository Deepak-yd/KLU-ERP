// A zero outstanding amount does not imply fee clearance before a real term
// and its fee demand exist. Fallback supports the previous server response.
export function getRegistrationStatus(workspace) {
  const semesters = Array.isArray(workspace?.availableSemesters) ? workspace.availableSemesters : [];
  const actualTerm = typeof workspace?.semester === 'string' ? workspace.semester : '';
  const termConfigured = typeof workspace?.termConfigured === 'boolean'
    ? workspace.termConfigured && semesters.includes(actualTerm)
    : Boolean(actualTerm && semesters.includes(actualTerm));
  const reasons = Array.isArray(workspace?.lockReasons) ? workspace.lockReasons : [];
  const missingDemand = reasons.some(reason => /finance has not generated a fee demand/i.test(String(reason)));
  const windowClosed = reasons.some(reason => /registration window is closed/i.test(String(reason)));
  const demandGenerated = termConfigured && (typeof workspace?.feeDemandGenerated === 'boolean'
    ? workspace.feeDemandGenerated : !missingDemand);
  const registrationOpen = termConfigured && (typeof workspace?.registrationWindowOpen === 'boolean'
    ? workspace.registrationWindowOpen : !windowClosed && !workspace?.registrationSaved);
  const due = Number(workspace?.outstandingFeeDue);
  const dueKnown = workspace?.outstandingFeeDue !== undefined && workspace?.outstandingFeeDue !== null && Number.isFinite(due) && due >= 0;
  return {
    semesters, termConfigured, demandGenerated, registrationOpen, dueKnown, due: dueKnown ? due : null,
    feesCleared: termConfigured && demandGenerated && dueKnown && due === 0 && workspace?.feesCleared === true
  };
}
