/* Theme lab: tune the surface colours live and copy the result out as CSS. Loaded by theme.js only when
   the address carries ?themelab. Values are kept per theme in this browser and never reach a room file. */
(() => {
    const STORE_KEY = 'vrcThemeLab';

    /* The three Momentum base colours feed hundreds of small controls; the per-surface knobs below default to them. */
    const KNOBS = [
        { key: '--mds-color-theme-background-solid-primary-normal', label: 'Surface', group: 'Base colours (whole app)' },
        { key: '--mds-color-theme-background-solid-secondary-normal', label: 'Background' },
        { key: '--mds-color-theme-background-solid-tertiary-normal', label: 'Fill' },
        { key: '--vrc-page-bg', label: 'Page background', group: 'Surfaces' },
        { key: '--vrc-header-bg', label: 'Header', header: true },
        { key: '--vrc-header-border', label: 'Header divider', header: true },
        { key: '--vrc-panel-bg', label: 'Side panel' },
        { key: '--vrc-toolbar-bg', label: 'Toolbar buttons' },
        { key: '--vrc-dialog-bg', label: 'Dialogs and menus' },
        { key: '--vrc-input-bg', label: 'Inputs and dropdowns' },
        { key: '--vrc-canvas-surround', label: 'Canvas margin', group: 'Canvas' },
        { key: '--vrc-canvas-floor', label: 'Room floor' },
    ];

    const PRESETS = {
        light: {
            'As shipped': { vars: {}, headerScheme: 'match' },
            'Soft grey': {
                vars: {
                    '--mds-color-theme-background-solid-primary-normal': '#fafbfc',
                    '--mds-color-theme-background-solid-secondary-normal': '#eceef1',
                    '--mds-color-theme-background-solid-tertiary-normal': '#e2e5e9',
                    '--vrc-dialog-bg': '#ffffff',
                    '--vrc-input-bg': '#ffffff',
                    '--vrc-header-border': '#dfe2e6',
                    '--vrc-canvas-surround': '#f1f3f5',
                    '--vrc-canvas-floor': '#ffffff',
                },
                headerScheme: 'match',
            },
            'Warm paper': {
                vars: {
                    '--mds-color-theme-background-solid-primary-normal': '#f8f6f2',
                    '--mds-color-theme-background-solid-secondary-normal': '#ece9e3',
                    '--mds-color-theme-background-solid-tertiary-normal': '#e2ded6',
                    '--vrc-dialog-bg': '#fcfbf9',
                    '--vrc-input-bg': '#ffffff',
                    '--vrc-header-border': '#dcd7cf',
                    '--vrc-canvas-surround': '#f2efe9',
                    '--vrc-canvas-floor': '#fffdf9',
                },
                headerScheme: 'match',
            },
            'Soft grey, dark header': {
                vars: {
                    '--mds-color-theme-background-solid-primary-normal': '#fafbfc',
                    '--mds-color-theme-background-solid-secondary-normal': '#eceef1',
                    '--mds-color-theme-background-solid-tertiary-normal': '#e2e5e9',
                    '--vrc-dialog-bg': '#ffffff',
                    '--vrc-input-bg': '#ffffff',
                    '--vrc-header-border': '#000000',
                    '--vrc-canvas-surround': '#f1f3f5',
                    '--vrc-canvas-floor': '#ffffff',
                    '--vrc-header-bg': '#1d2025',
                },
                headerScheme: 'dark',
            },
            'Soft grey, blue header': {
                vars: {
                    '--mds-color-theme-background-solid-primary-normal': '#fafbfc',
                    '--mds-color-theme-background-solid-secondary-normal': '#eceef1',
                    '--mds-color-theme-background-solid-tertiary-normal': '#e2e5e9',
                    '--vrc-dialog-bg': '#ffffff',
                    '--vrc-input-bg': '#ffffff',
                    '--vrc-header-border': '#08294f',
                    '--vrc-canvas-surround': '#f1f3f5',
                    '--vrc-canvas-floor': '#ffffff',
                    '--vrc-header-bg': '#0d3a6e',
                },
                headerScheme: 'dark',
            },
        },
        dark: {
            'As shipped': { vars: {}, headerScheme: 'match' },
            'Charcoal': {
                vars: {
                    '--mds-color-theme-background-solid-primary-normal': '#26282b',
                    '--mds-color-theme-background-solid-secondary-normal': '#1d1f22',
                    '--mds-color-theme-background-solid-tertiary-normal': '#33363a',
                    '--vrc-dialog-bg': '#303337',
                    '--vrc-header-border': '#3a3d42',
                    '--vrc-canvas-surround': '#3a3d42',
                    '--vrc-canvas-floor': '#e9eaec',
                },
                headerScheme: 'match',
            },
            'Slate': {
                vars: {
                    '--mds-color-theme-background-solid-primary-normal': '#2a303a',
                    '--mds-color-theme-background-solid-secondary-normal': '#20252d',
                    '--mds-color-theme-background-solid-tertiary-normal': '#363d49',
                    '--vrc-dialog-bg': '#333a46',
                    '--vrc-header-border': '#3b4250',
                    '--vrc-canvas-surround': '#3d4452',
                    '--vrc-canvas-floor': '#e6e9ee',
                },
                headerScheme: 'match',
            },
            'Graphite': {
                vars: {
                    '--mds-color-theme-background-solid-primary-normal': '#333333',
                    '--mds-color-theme-background-solid-secondary-normal': '#262626',
                    '--mds-color-theme-background-solid-tertiary-normal': '#404040',
                    '--vrc-dialog-bg': '#3d3d3d',
                    '--vrc-header-border': '#474747',
                    '--vrc-canvas-surround': '#4a4a4a',
                    '--vrc-canvas-floor': '#ededed',
                },
                headerScheme: 'match',
            },
        },
    };

    const HEADER_SCHEMES = [['match', 'Match theme'], ['light', 'Light header'], ['dark', 'Dark header']];

    function emptyTheme() {
        return { vars: {}, headerScheme: 'match' };
    }

    function load() {
        let saved = {};
        try {
            saved = JSON.parse(localStorage.getItem(STORE_KEY)) || {};
        } catch {
            saved = {};
        }
        return {
            light: Object.assign(emptyTheme(), saved.light),
            dark: Object.assign(emptyTheme(), saved.dark),
            pos: saved.pos || null,
            collapsed: !!saved.collapsed,
        };
    }

    const state = load();

    function save() {
        try {
            localStorage.setItem(STORE_KEY, JSON.stringify(state));
        } catch {
            // The lab still works for this page without storage.
        }
    }

    const currentTheme = () => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');

    function cssFor(theme, forCopy) {
        const t = state[theme];
        const root = [];
        const header = [];
        KNOBS.forEach(k => {
            const v = t.vars[k.key];
            if (!v) return;
            (k.header ? header : root).push(`  ${k.key}: ${v};`);
        });
        let out = '';
        const sel = `:root[data-theme="${theme}"]`;
        if (root.length) out += `${sel} {\n${root.join('\n')}\n}\n`;
        if (header.length) out += `${sel} .ContainerHeader {\n${header.join('\n')}\n}\n`;
        if (forCopy && t.headerScheme !== 'match') {
            out += `/* ${theme}: header uses the ${t.headerScheme} scheme (class vrc-scheme-${t.headerScheme} on #ContainerHeader) */\n`;
        }
        return out;
    }

    let styleEl;
    function apply() {
        if (!styleEl) {
            styleEl = document.createElement('style');
            styleEl.id = 'vrcThemeLabStyle';
            document.head.appendChild(styleEl);
        }
        styleEl.textContent = cssFor('light') + cssFor('dark');

        const headerEl = document.getElementById('ContainerHeader');
        if (headerEl) {
            const scheme = state[currentTheme()].headerScheme;
            headerEl.classList.toggle('vrc-scheme-light', scheme === 'light');
            headerEl.classList.toggle('vrc-scheme-dark', scheme === 'dark');
        }
        if (typeof window.applyCanvasSurfaceColors === 'function') window.applyCanvasSurfaceColors();
    }

    /* What a knob resolves to right now, as #rrggbb for the colour input (which has no alpha). */
    function resolvedHex(knob) {
        const host = knob.header ? document.getElementById('ContainerHeader') : document.documentElement;
        const raw = getComputedStyle(host || document.documentElement).getPropertyValue(knob.key).trim();
        return { raw, hex: toHex(raw) };
    }

    const probe = document.createElement('span');
    function toHex(value) {
        if (!value) return '#ffffff';
        probe.style.color = '';
        probe.style.color = value;
        if (!probe.style.color) return '#ffffff';
        document.body.appendChild(probe);
        const rgb = getComputedStyle(probe).color.match(/[\d.]+/g) || ['255', '255', '255'];
        probe.remove();
        return '#' + rgb.slice(0, 3).map(n => Math.round(Number(n)).toString(16).padStart(2, '0')).join('');
    }

    function isColor(value) {
        probe.style.color = '';
        probe.style.color = value;
        return !!probe.style.color;
    }

    function el(tag, attrs, children) {
        const node = document.createElement(tag);
        Object.entries(attrs || {}).forEach(([k, v]) => {
            if (k === 'text') node.textContent = v;
            else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
            else node.setAttribute(k, v);
        });
        (children || []).forEach(c => c && node.appendChild(c));
        return node;
    }

    let panel;
    let rows = [];
    let presetSelect;
    let schemeSelect;
    let themeButtons = {};

    function refreshPanel() {
        if (!panel) return;
        const theme = currentTheme();
        const t = state[theme];
        Object.entries(themeButtons).forEach(([name, btn]) => btn.classList.toggle('on', name === theme));

        presetSelect.textContent = '';
        presetSelect.appendChild(el('option', { value: '', text: 'Choose a preset…' }));
        Object.keys(PRESETS[theme]).forEach(name => presetSelect.appendChild(el('option', { value: name, text: name })));
        presetSelect.value = '';

        schemeSelect.value = t.headerScheme;

        rows.forEach(({ knob, swatch, text, reset }) => {
            const overridden = !!t.vars[knob.key];
            const { raw, hex } = resolvedHex(knob);
            swatch.value = hex;
            if (document.activeElement !== text) text.value = overridden ? t.vars[knob.key] : raw;
            text.classList.toggle('default', !overridden);
            reset.disabled = !overridden;
        });
    }

    function setVar(key, value) {
        const t = state[currentTheme()];
        if (value) t.vars[key] = value;
        else delete t.vars[key];
        save();
        apply();
        refreshPanel();
    }

    function copyCss() {
        const css = '/* Theme lab values */\n' + cssFor('light', true) + cssFor('dark', true);
        const done = () => flash('Copied the CSS for both themes');
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(css).then(done, () => showCss(css));
        } else {
            showCss(css);
        }
        console.info(css);
    }

    function showCss(css) {
        const area = panel.querySelector('.vrcLabCss');
        area.hidden = false;
        area.value = css;
        area.select();
        flash('Select all and copy from the box');
    }

    /* A modal dialog makes everything outside it inert, this panel included, so the sample opens non-modally. */
    function toggleSampleDialog() {
        const d = document.getElementById('dialogSave');
        if (!d) return;
        if (d.open) {
            d.close();
            return;
        }
        /* A non-modal dialog is laid out in the page flow, so pin it where showModal() would have put it. */
        Object.assign(d.style, { position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', margin: '0', zIndex: '1000' });
        d.addEventListener('close', () => {
            ['position', 'top', 'left', 'transform', 'margin', 'zIndex'].forEach(p => { d.style[p] = ''; });
        }, { once: true });
        d.show();
    }

    let flashTimer;
    function flash(message) {
        const note = panel.querySelector('.vrcLabNote');
        note.textContent = message;
        clearTimeout(flashTimer);
        flashTimer = setTimeout(() => { note.textContent = ''; }, 2500);
    }

    function buildPanel() {
        const style = el('style', {});
        style.textContent = `
#vrcThemeLab { position: fixed; z-index: 2147483000; width: 300px; max-height: calc(100vh - 80px); overflow: auto;
  right: 16px; bottom: 16px; font: 12px/1.35 Inter, Arial, sans-serif; color: #111; background: #fff;
  border: 1px solid #0003; border-radius: 10px; box-shadow: 0 8px 28px #0005; }
#vrcThemeLab * { box-sizing: border-box; }
#vrcThemeLab .vrcLabHead { display: flex; align-items: center; gap: 6px; padding: 8px 10px; cursor: move;
  background: #f3f4f6; border-bottom: 1px solid #0002; border-radius: 10px 10px 0 0; position: sticky; top: 0; }
#vrcThemeLab .vrcLabTitle { font-weight: 700; flex: 1; }
#vrcThemeLab button { font: inherit; color: #111; background: #fff; border: 1px solid #0004; border-radius: 6px;
  padding: 3px 8px; cursor: pointer; }
#vrcThemeLab button:disabled { opacity: .35; cursor: default; }
#vrcThemeLab button.on { background: #111; color: #fff; border-color: #111; }
#vrcThemeLab .vrcLabBody { padding: 8px 10px 10px; display: grid; gap: 6px; }
#vrcThemeLab.collapsed .vrcLabBody { display: none; }
#vrcThemeLab select, #vrcThemeLab input[type=text], #vrcThemeLab textarea { font: inherit; color: #111;
  background: #fff; border: 1px solid #0004; border-radius: 6px; padding: 3px 6px; }
#vrcThemeLab .vrcLabRow { display: grid; grid-template-columns: 1fr 30px 86px 24px; gap: 5px; align-items: center; }
#vrcThemeLab .vrcLabRow input[type=color] { width: 30px; height: 24px; padding: 0; border: 1px solid #0004;
  border-radius: 5px; background: none; cursor: pointer; }
#vrcThemeLab .vrcLabRow input[type=text].default { color: #888; }
#vrcThemeLab .vrcLabRow button { padding: 2px 0; }
#vrcThemeLab .vrcLabGroup { font-weight: 700; margin-top: 4px; color: #555; }
#vrcThemeLab .vrcLabSep { border-top: 1px solid #0002; margin: 2px 0; }
#vrcThemeLab .vrcLabFoot { display: flex; gap: 6px; flex-wrap: wrap; }
#vrcThemeLab .vrcLabNote { color: #1170cf; min-height: 1em; }
#vrcThemeLab textarea { width: 100%; height: 140px; font-family: ui-monospace, Menlo, monospace; font-size: 11px; }
#vrcThemeLab label.vrcLabField { display: grid; grid-template-columns: 1fr 150px; gap: 5px; align-items: center; }
`;
        document.head.appendChild(style);

        themeButtons.light = el('button', { type: 'button', text: 'Light', onclick: () => window.VRCTheme && window.VRCTheme.set('light') });
        themeButtons.dark = el('button', { type: 'button', text: 'Dark', onclick: () => window.VRCTheme && window.VRCTheme.set('dark') });
        const collapse = el('button', { type: 'button', title: 'Fold the lab away', text: state.collapsed ? '▸' : '▾' });

        const head = el('div', { class: 'vrcLabHead' }, [
            el('span', { class: 'vrcLabTitle', text: 'Theme lab' }),
            themeButtons.light, themeButtons.dark, collapse,
        ]);

        presetSelect = el('select', {
            onchange: () => {
                const preset = PRESETS[currentTheme()][presetSelect.value];
                if (!preset) return;
                state[currentTheme()] = { vars: Object.assign({}, preset.vars), headerScheme: preset.headerScheme };
                save();
                apply();
                refreshPanel();
            },
        });

        schemeSelect = el('select', {
            onchange: () => {
                state[currentTheme()].headerScheme = schemeSelect.value;
                save();
                apply();
                refreshPanel();
            },
        }, HEADER_SCHEMES.map(([v, label]) => el('option', { value: v, text: label })));

        const body = el('div', { class: 'vrcLabBody' }, [
            el('label', { class: 'vrcLabField' }, [el('span', { text: 'Preset' }), presetSelect]),
            el('label', { class: 'vrcLabField', title: 'Which scheme the header text and buttons use' }, [el('span', { text: 'Header style' }), schemeSelect]),
            el('div', { class: 'vrcLabSep' }),
        ]);

        rows = KNOBS.map(knob => {
            if (knob.group) body.appendChild(el('div', { class: 'vrcLabGroup', text: knob.group }));
            const swatch = el('input', { type: 'color', title: knob.label });
            const text = el('input', { type: 'text', spellcheck: 'false', title: 'Any CSS colour, including #rrggbbaa' });
            const reset = el('button', { type: 'button', title: 'Back to the shipped value', text: '↺' });
            swatch.addEventListener('input', () => setVar(knob.key, swatch.value));
            text.addEventListener('change', () => {
                const v = text.value.trim();
                if (!v) setVar(knob.key, '');
                else if (isColor(v)) setVar(knob.key, v);
                else flash(`"${v}" is not a colour`);
            });
            reset.addEventListener('click', () => setVar(knob.key, ''));
            body.appendChild(el('div', { class: 'vrcLabRow' }, [el('span', { text: knob.label }), swatch, text, reset]));
            return { knob, swatch, text, reset };
        });

        body.appendChild(el('div', { class: 'vrcLabSep' }));
        body.appendChild(el('div', { class: 'vrcLabFoot' }, [
            el('button', {
                type: 'button', text: 'Reset this theme',
                onclick: () => { state[currentTheme()] = emptyTheme(); save(); apply(); refreshPanel(); },
            }),
            el('button', { type: 'button', text: 'Copy CSS', onclick: copyCss }),
            el('button', { type: 'button', text: 'Sample dialog', title: 'Opens the Save dialog without blocking the page, so this panel stays usable', onclick: toggleSampleDialog }),
        ]));
        body.appendChild(el('div', { class: 'vrcLabNote' }));
        const area = el('textarea', { class: 'vrcLabCss', readonly: '' });
        area.hidden = true;
        body.appendChild(area);

        panel = el('div', { id: 'vrcThemeLab' }, [head, body]);
        panel.classList.toggle('collapsed', state.collapsed);

        collapse.addEventListener('click', () => {
            state.collapsed = !state.collapsed;
            panel.classList.toggle('collapsed', state.collapsed);
            collapse.textContent = state.collapsed ? '▸' : '▾';
            save();
        });

        /* The app's own shortcuts (Delete, Space, Ctrl+Z) listen on the document, so typing here stops at the panel. */
        panel.addEventListener('keydown', e => e.stopPropagation());

        let drag = null;
        head.addEventListener('pointerdown', e => {
            if (e.target.closest('button')) return;
            const r = panel.getBoundingClientRect();
            drag = { dx: e.clientX - r.left, dy: e.clientY - r.top };
            head.setPointerCapture(e.pointerId);
        });
        head.addEventListener('pointermove', e => {
            if (!drag) return;
            const x = Math.max(0, Math.min(window.innerWidth - 60, e.clientX - drag.dx));
            const y = Math.max(0, Math.min(window.innerHeight - 30, e.clientY - drag.dy));
            Object.assign(panel.style, { left: x + 'px', top: y + 'px', right: 'auto', bottom: 'auto' });
        });
        head.addEventListener('pointerup', () => {
            if (!drag) return;
            drag = null;
            state.pos = { left: panel.style.left, top: panel.style.top };
            save();
        });
        if (state.pos) Object.assign(panel.style, { left: state.pos.left, top: state.pos.top, right: 'auto', bottom: 'auto' });

        document.body.appendChild(panel);
        refreshPanel();
    }

    window.addEventListener('vrc:themechange', () => {
        apply();
        refreshPanel();
    });

    apply();
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => { apply(); buildPanel(); });
    } else {
        buildPanel();
    }
})();
