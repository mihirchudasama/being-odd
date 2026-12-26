// Small helper that keeps each page in step with its own state.
class DCLogic {
  constructor(props) { this.props = props || {}; this.state = {}; }
  setState(change) { Object.assign(this.state, typeof change === 'function' ? change(this.state) : change); if (this.refresh) this.refresh(); }
}
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return; } catch (e) { /* older way, for pages opened from a folder */ }
  const box = document.createElement('textarea');
  box.value = text; box.style.position = 'fixed'; box.style.opacity = '0';
  document.body.appendChild(box); box.select();
  const ok = document.execCommand('copy'); box.remove();
  if (!ok) throw new Error('copy failed');
}
function startPage(Component) {
  const page = new Component({});
  let vals = page.renderVals();
  const get = (path) => path.split('.').reduce((v, k) => (v == null ? v : v[k]), vals);
  const fill = (text) => text.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_, p) => { const v = get(p); return v == null ? '' : String(v); });
  const jobs = [];
  document.querySelectorAll('[data-bind]').forEach((el) => {
    const binds = JSON.parse(el.dataset.bind);
    Object.entries(binds).forEach(([kind, value]) => {
      if (kind.startsWith('on:')) { el.addEventListener(kind.slice(3), (e) => { const f = get(value); if (f) f(e); }); return; }
      let last;
      jobs.push(() => {
        const now = kind === 'if' ? Boolean(get(value)) : fill(value);
        if (now === last) return;
        last = now;
        if (kind === 'if') el.hidden = !now;
        else if (kind === 'text') { if (el.textContent !== now) el.textContent = now; }
        else if (kind === 'value') { if (el.value !== now) el.value = now; }
        else if (el.getAttribute(kind) !== now) el.setAttribute(kind, now);
      });
    });
  });
  page.refresh = () => { vals = page.renderVals(); jobs.forEach((job) => job()); };
  page.refresh();
  if (page.rootRef) page.rootRef(document.getElementById('page'));
  if (page.componentDidMount) page.componentDidMount();
}
