/**
 * Shared design tokens, base styles and theme controls for all rendered pages.
 * Keeping them in one string avoids duplicating a design system across the
 * home, dashboard and privacy views.
 */

export const themeHead = `<script>
  (function () {
    try {
      var stored = localStorage.getItem('bb-theme');
      var preferred = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
      document.documentElement.dataset.theme = stored || preferred;
    } catch (error) {
      document.documentElement.dataset.theme = 'light';
    }
  })();
</script>`;

export const themeToggleScript = `<script>
  function bbToggleTheme() {
    var root = document.documentElement;
    var next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    try { localStorage.setItem('bb-theme', next); } catch (error) {}
  }
</script>`;

export const themeToggleButton = `<button class="theme-toggle" type="button" onclick="bbToggleTheme()" aria-label="Toggle colour theme" title="Toggle colour theme">
  <svg class="icon sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.4v2.2M12 19.4v2.2M4.2 4.2l1.6 1.6M18.2 18.2l1.6 1.6M2.4 12h2.2M19.4 12h2.2M4.2 19.8l1.6-1.6M18.2 5.8l1.6-1.6"/></svg>
  <svg class="icon moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.5 14.2A8.4 8.4 0 0 1 9.8 3.5 8.6 8.6 0 1 0 20.5 14.2Z"/></svg>
</button>`;

export const baseStyles = `
:root {
  color-scheme: light;
  --bg: #f6f4f1;
  --bg-elevated: #fbfaf8;
  --surface: #ffffff;
  --surface-muted: #f8f6f3;
  --border: #e6e1da;
  --border-strong: #d6d0c7;
  --text: #1e1b18;
  --text-soft: #4a4540;
  --muted: #75706a;
  --accent: #5b57d1;
  --accent-strong: #4b47bd;
  --accent-soft: #eeedff;
  --accent-contrast: #ffffff;
  --success: #157a5b;
  --success-soft: #e4f4ee;
  --danger: #b42318;
  --danger-soft: #fdecea;
  --danger-contrast: #ffffff;
  --warning: #8a5300;
  --warning-soft: #fff4e5;
  --shadow-sm: 0 1px 2px rgba(29, 25, 21, 0.06);
  --shadow-md: 0 16px 40px -22px rgba(29, 25, 21, 0.28);
  --radius-sm: 9px;
  --radius: 16px;
  --radius-lg: 24px;
  --font: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  --mono: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace;
  --max-width: 1120px;
}

[data-theme="dark"] {
  color-scheme: dark;
  --bg: #101116;
  --bg-elevated: #15161c;
  --surface: #1a1b22;
  --surface-muted: #20212a;
  --border: #2b2d38;
  --border-strong: #3a3d4b;
  --text: #f3f1ee;
  --text-soft: #cfccc7;
  --muted: #9b9aa5;
  --accent: #8b87ff;
  --accent-strong: #a5a2ff;
  --accent-soft: #262447;
  --accent-contrast: #14121f;
  --success: #5fd3a8;
  --success-soft: #14352b;
  --danger: #ff8a7a;
  --danger-soft: #3a1c1a;
  --danger-contrast: #1a1b22;
  --warning: #f0b45c;
  --warning-soft: #3a2c14;
  --shadow-sm: 0 1px 2px rgba(0, 0, 0, 0.4);
  --shadow-md: 0 18px 48px -20px rgba(0, 0, 0, 0.75);
}

*, *::before, *::after { box-sizing: border-box; }
[hidden] { display: none !important; }
html { scroll-behavior: smooth; -webkit-text-size-adjust: 100%; }
body {
  margin: 0;
  font-family: var(--font);
  background: var(--bg);
  color: var(--text);
  line-height: 1.55;
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
}
h1, h2, h3, h4, p { margin: 0; }
h1, h2, h3 { letter-spacing: -0.025em; line-height: 1.18; }
a { color: var(--accent); text-decoration: none; }
a:hover { text-decoration: underline; }
img, svg { display: block; max-width: 100%; }
button, input, select, textarea { font: inherit; color: inherit; }
button { cursor: pointer; }
:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
::selection { background: var(--accent-soft); color: var(--text); }

.skip-link {
  position: absolute;
  left: 1rem;
  top: -4rem;
  z-index: 100;
  padding: 0.6rem 0.9rem;
  border-radius: 999px;
  background: var(--accent);
  color: var(--accent-contrast);
  font-weight: 600;
}
.skip-link:focus { top: 1rem; }

.brand {
  display: inline-flex;
  align-items: center;
  gap: 0.6rem;
  color: var(--text);
  font-weight: 700;
  font-size: 1.02rem;
  letter-spacing: -0.02em;
}
.brand:hover { text-decoration: none; }
.brand-mark {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: 11px;
  background: linear-gradient(145deg, var(--accent), #8d5cf6);
  color: #fff;
  box-shadow: 0 6px 14px -6px rgba(91, 87, 209, 0.8);
  flex: none;
}
.brand-mark svg { width: 19px; height: 19px; }

.site-header {
  position: sticky;
  top: 0;
  z-index: 40;
  background: var(--bg-elevated);
  border-bottom: 1px solid var(--border);
}
.site-header-inner {
  max-width: var(--max-width);
  margin: 0 auto;
  padding: 0.85rem clamp(1rem, 4vw, 2rem);
  display: flex;
  align-items: center;
  gap: 1.25rem;
}
.nav-links { display: flex; align-items: center; gap: 1.4rem; margin-left: 0.5rem; }
.nav-links a { color: var(--muted); font-size: 0.9rem; font-weight: 550; }
.nav-links a:hover { color: var(--text); text-decoration: none; }
.header-actions { display: flex; align-items: center; gap: 0.6rem; margin-left: auto; }

.theme-toggle {
  display: inline-grid;
  place-items: center;
  width: 38px;
  height: 38px;
  border-radius: 999px;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--text-soft);
  transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease;
  flex: none;
}
.theme-toggle:hover { background: var(--surface-muted); border-color: var(--border-strong); color: var(--text); }
.theme-toggle .icon { width: 17px; height: 17px; }
.theme-toggle .sun { display: none; }
[data-theme="dark"] .theme-toggle .sun { display: block; }
[data-theme="dark"] .theme-toggle .moon { display: none; }

.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  padding: 0.62rem 1.05rem;
  border-radius: 999px;
  border: 1px solid transparent;
  font-weight: 600;
  font-size: 0.9rem;
  line-height: 1.2;
  transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease, transform 0.15s ease;
  text-decoration: none;
  white-space: nowrap;
}
.btn:hover { text-decoration: none; }
.btn:active { transform: translateY(1px); }
.btn-primary { background: var(--accent); color: var(--accent-contrast); box-shadow: 0 8px 18px -10px rgba(91, 87, 209, 0.75); }
.btn-primary:hover { background: var(--accent-strong); }
.btn-secondary { background: var(--surface); color: var(--text); border-color: var(--border-strong); }
.btn-secondary:hover { background: var(--surface-muted); }
.btn-ghost { background: transparent; color: var(--text-soft); border-color: transparent; }
.btn-ghost:hover { background: var(--surface-muted); color: var(--text); }
.btn-danger { background: transparent; color: var(--danger); border-color: var(--danger-soft); }
.btn-danger:hover { background: var(--danger-soft); }
.btn-danger-solid { background: var(--danger); color: var(--danger-contrast); border-color: var(--danger); }
.btn-danger-solid:hover { background: var(--danger); filter: brightness(0.94); }
.btn-sm { padding: 0.42rem 0.8rem; font-size: 0.82rem; }
.btn-lg { padding: 0.82rem 1.35rem; font-size: 0.98rem; }
.btn:disabled { opacity: 0.55; cursor: not-allowed; transform: none; }
.btn svg { width: 18px; height: 18px; }

.card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  box-shadow: var(--shadow-sm);
}

.dialog {
  width: min(92vw, 30rem);
  padding: 0;
  border: 1px solid var(--border);
  border-radius: calc(var(--radius) + 4px);
  background: var(--surface);
  color: var(--text);
  box-shadow: var(--shadow-md);
}
.dialog::backdrop {
  background: rgba(12, 14, 24, 0.55);
  backdrop-filter: blur(2px);
}
.dialog-card { display: grid; gap: 1rem; padding: clamp(1.15rem, 3vw, 1.65rem); }
.dialog-head { display: flex; align-items: flex-start; gap: 0.8rem; }
.dialog-icon {
  display: grid;
  place-items: center;
  width: 42px;
  height: 42px;
  flex: none;
  border-radius: 12px;
  background: var(--danger-soft);
  color: var(--danger);
}
.dialog-icon svg { width: 22px; height: 22px; }
.dialog-icon.accent { background: var(--accent-soft); color: var(--accent); }
.dialog-head h2 { margin-top: 0.1rem; font-size: 1.15rem; }
.dialog-body { color: var(--muted); font-size: 0.9rem; line-height: 1.55; }
.dialog-actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 0.55rem; }

.field { display: flex; flex-direction: column; gap: 0.36rem; min-width: 0; }
.field > span, .field-label {
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.07em;
  text-transform: uppercase;
  color: var(--muted);
}
.field-hint { font-size: 0.78rem; color: var(--muted); font-weight: 400; letter-spacing: 0; text-transform: none; }
input, select, textarea {
  width: 100%;
  padding: 0.62rem 0.75rem;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: var(--surface);
  color: var(--text);
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}
input::placeholder { color: var(--muted); opacity: 0.72; }
input:focus, select:focus, textarea:focus {
  outline: none;
  border-color: var(--accent);
  box-shadow: 0 0 0 3px var(--accent-soft);
}
input[type="number"] { appearance: textfield; }

.section { scroll-margin-top: 5.5rem; }
.section-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 1rem; margin-bottom: 0.9rem; }
.section-head h2 { font-size: 1.22rem; }
.hint { color: var(--muted); font-size: 0.9rem; }
.eyebrow { color: var(--accent); font-size: 0.72rem; font-weight: 800; letter-spacing: 0.12em; text-transform: uppercase; }
.count {
  display: inline-grid;
  place-items: center;
  min-width: 2rem;
  height: 1.6rem;
  padding: 0 0.55rem;
  border-radius: 999px;
  background: var(--accent-soft);
  color: var(--accent);
  font-size: 0.76rem;
  font-weight: 800;
}

.badge {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  padding: 0.16rem 0.55rem;
  border-radius: 999px;
  font-size: 0.68rem;
  font-weight: 800;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}
.badge.active { background: var(--success-soft); color: var(--success); }
.badge.invalid { background: var(--danger-soft); color: var(--danger); }
.badge.unverified { background: var(--warning-soft); color: var(--warning); }

.channel-status { min-height: 1.2rem; margin-top: 0.5rem; font-size: 0.86rem; color: var(--muted); }
.channel-status.success { color: var(--success); }
.channel-status.error { color: var(--danger); }

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.4rem;
  padding: 2rem 1.25rem;
  text-align: center;
  color: var(--muted);
  border-style: dashed;
  box-shadow: none;
}
.empty-state svg { width: 30px; height: 30px; color: var(--border-strong); margin-bottom: 0.2rem; }
.empty-state strong { color: var(--text-soft); font-size: 0.95rem; }
.empty-state span { font-size: 0.86rem; }

#toast {
  position: fixed;
  left: 50%;
  bottom: 26px;
  z-index: 80;
  transform: translate(-50%, 12px);
  padding: 0.7rem 1.15rem;
  border-radius: 999px;
  background: var(--text);
  color: var(--bg);
  font-size: 0.88rem;
  font-weight: 600;
  box-shadow: var(--shadow-md);
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.22s ease, transform 0.22s ease;
  max-width: min(90vw, 32rem);
  text-align: center;
}
#toast.show { opacity: 1; transform: translate(-50%, 0); }
#toast.error { background: var(--danger); color: #fff; }

.site-footer {
  max-width: var(--max-width);
  margin: 0 auto;
  padding: 2rem clamp(1rem, 4vw, 2rem);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  border-top: 1px solid var(--border);
  color: var(--muted);
  font-size: 0.84rem;
}
.site-footer div { display: flex; gap: 1.1rem; }
.site-footer a { color: var(--muted); }
.site-footer a:hover { color: var(--text); }

.prose { color: var(--text-soft); font-size: 0.96rem; }
.prose h2 { margin: 1.9rem 0 0.55rem; color: var(--text); font-size: 1.08rem; }
.prose p { margin: 0.65rem 0; }
.prose ul { margin: 0.65rem 0; padding-left: 1.2rem; }
.prose li { margin: 0.28rem 0; }
.prose code {
  font-family: var(--mono);
  font-size: 0.86em;
  padding: 0.1rem 0.35rem;
  border-radius: 5px;
  background: var(--surface-muted);
  border: 1px solid var(--border);
  color: var(--text);
}
.prose strong { color: var(--text); }

@media (max-width: 760px) {
  .nav-links { display: none; }
  .site-header-inner { gap: 0.75rem; }
  .site-footer { flex-direction: column; align-items: flex-start; }
  .section-head { align-items: flex-start; }
}
`;
