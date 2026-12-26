// Landing screen and session for the sample-data demo.
// (The Security hub's Google Sheets loader can be added here later; the views read the same globals.)
const CFG = window.SIQ_CONFIG || {};
const SESSION = { token: null, user: null, mode: null, loadedAt: null, issues: [] };
function gateState(kind, title, detail, actions) {
  $('#gate-msg').innerHTML = title ? `<div class="gm-${kind}"><b>${esc(title)}</b>${detail ? `<span>${esc(detail)}</span>` : ''}</div>` : '';
  $('#gate-actions').innerHTML = actions || '';
  $$('#gate-actions [data-act]').forEach(b => b.onclick = () => ({ sample: useSample })[b.dataset.act]());
}
function showGate() {
  $('#app').hidden = true; $('#lock').hidden = false;
  gateState('', '', '', `<button class="go" data-act="sample">Explore the demo</button><p class="fine" style="margin-top:8px">Sample data for a fictional company (Northwind Cloud). No sign-in needed.</p>`);
  const b = $('#gate-actions .go'); if (b) b.focus();
}
function useSample() { TODAY = SAMPLE_TODAY; SESSION.mode = 'sample'; SESSION.loadedAt = new Date(); afterData(); }
function signout() { SESSION.mode = null; showGate(); }
function staleDays() { return 0; }
