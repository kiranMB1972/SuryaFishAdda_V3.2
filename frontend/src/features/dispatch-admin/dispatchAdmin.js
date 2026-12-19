// Feature: dispatch-admin (V4.1) - pure text helpers for the hotel admin "Messages" panel.
export const summary = (c) => c ? c.sent + ' sent, ' + c.queued + ' waiting, ' + c.retry + ' retrying, ' + c.failed + ' failed' : '';
/** Panel colour: red when something failed, amber when retrying, green otherwise. */
export const tone = (c) => (!c ? 'ok' : c.failed > 0 ? 'bad' : (c.retry > 0 || c.queued > 0) ? 'warn' : 'ok');
export const actionLabel = (a) => (a.startsWith('demote:') ? 'Approve: move down' : a === 'resend-failed' ? 'Approve: resend' : a.startsWith('resend:') ? 'Resend' : 'OK');
export const approvable = (a) => a !== 'info';
