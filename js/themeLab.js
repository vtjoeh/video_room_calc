/* Theme lab: tune the surface colours live and copy the result out as CSS. Loaded by theme.js only when
   the address carries ?themelab. Values are kept per theme in this browser and never reach a room file. */
(() => {
    const STORE_KEY = 'vrcThemeLab';

    const SURFACE = '--mds-color-theme-background-solid-primary-normal';
    const BACKGROUND = '--mds-color-theme-background-solid-secondary-normal';
    const FILL = '--mds-color-theme-background-solid-tertiary-normal';

    /* key is the name a value is saved under; prop is the CSS variable it sets (the key itself when absent).
       header: true puts the declaration on the header bar, which also beats the scheme class the header may wear.
       button: true also derives the hover and pressed shades, the way Momentum fades its own. */
    const KNOBS = [
        { key: SURFACE, label: 'Surface', group: 'Base colours (whole app)' },
        { key: BACKGROUND, label: 'Background' },
        { key: FILL, label: 'Fill' },
        { key: '--vrc-button-bg', label: 'Main buttons', group: 'Buttons', button: true },
        { key: '--vrc-button-text', label: 'Main button text' },
        { key: '--vrc-header-bg', label: 'Header', group: 'Header bar', header: true },
        { key: '--vrc-header-border', label: 'Header divider', header: true },
        { key: 'header:--vrc-button-bg', prop: '--vrc-button-bg', label: '3D View button', header: true, button: true },
        { key: 'header:--vrc-button-text', prop: '--vrc-button-text', label: '3D View button text', header: true },
        { key: '--vrc-picker-bg', label: 'Box', group: 'Theme dropdown', header: true },
        { key: '--vrc-picker-border', label: 'Box outline', header: true },
        { key: '--vrc-picker-menu-bg', label: 'Menu', header: true },
        { key: '--vrc-picker-selected-bg', label: 'Selected row', header: true },
        { key: '--vrc-page-bg', label: 'Page background', group: 'Surfaces' },
        { key: '--vrc-panel-bg', label: 'Side panel' },
        { key: '--vrc-toolbar-bg', label: 'Toolbar buttons' },
        { key: '--vrc-dialog-bg', label: 'Dialogs and menus' },
        { key: '--vrc-input-bg', label: 'Inputs and dropdowns' },
        { key: '--vrc-canvas-surround', label: 'Canvas margin', group: 'Canvas' },
        { key: '--vrc-canvas-floor', label: 'Room floor' },
    ];

    /* Short names for writing presets. */
    const ALIAS = {
        surface: SURFACE, background: BACKGROUND, fill: FILL,
        button: '--vrc-button-bg', buttonText: '--vrc-button-text',
        header: '--vrc-header-bg', headerLine: '--vrc-header-border',
        headerButton: 'header:--vrc-button-bg', headerButtonText: 'header:--vrc-button-text',
        picker: '--vrc-picker-bg', pickerLine: '--vrc-picker-border',
        pickerMenu: '--vrc-picker-menu-bg', pickerSelected: '--vrc-picker-selected-bg',
        page: '--vrc-page-bg', panel: '--vrc-panel-bg', toolbar: '--vrc-toolbar-bg',
        dialog: '--vrc-dialog-bg', input: '--vrc-input-bg',
        margin: '--vrc-canvas-surround', floor: '--vrc-canvas-floor',
    };

    function preset(values, headerScheme) {
        const vars = {};
        Object.entries(values).forEach(([name, value]) => { vars[ALIAS[name]] = value; });
        return { vars, headerScheme: headerScheme || 'match' };
    }

    /* A coloured header carries the dropdown as an outline on the bar itself rather than a filled box. */
    const ON_DARK_HEADER = { picker: 'transparent', pickerLine: '#ffffff59', pickerSelected: '#ffffff26' };
    const SOFT_GREY = {
        surface: '#fafbfc', background: '#eceef1', fill: '#e2e5e9', dialog: '#ffffff', input: '#ffffff',
        headerLine: '#dfe2e6', margin: '#f1f3f5', floor: '#ffffff',
    };

    const PRESETS = {
        light: {
            'Plain Momentum': preset({}),
            'Soft grey': preset({ ...SOFT_GREY, button: '#30343a', buttonText: '#ffffff', pickerLine: '#00000040', pickerSelected: '#0000001a' }),
            'Warm paper': preset({
                surface: '#f8f6f2', background: '#ece9e3', fill: '#e2ded6', dialog: '#fcfbf9', input: '#ffffff',
                headerLine: '#dcd7cf', margin: '#f2efe9', floor: '#fffdf9',
                button: '#3a342d', buttonText: '#ffffff', pickerLine: '#00000040', pickerSelected: '#0000001a',
            }),
            'Soft grey, dark header': preset({
                ...SOFT_GREY, ...ON_DARK_HEADER, header: '#1d2025', headerLine: '#000000', pickerMenu: '#2a2e35',
                headerButton: '#f2f3f5', headerButtonText: '#1d2025', button: '#1d2025', buttonText: '#ffffff',
            }, 'dark'),
            'Soft grey, blue header': preset({
                ...SOFT_GREY, ...ON_DARK_HEADER, header: '#0d3a6e', headerLine: '#08294f', pickerMenu: '#124884',
                headerButton: '#ffffff', headerButtonText: '#0d3a6e', button: '#0d3a6e', buttonText: '#ffffff',
            }, 'dark'),
            'Mist': preset({
                surface: '#f6f8fb', background: '#e6ebf2', fill: '#d8e0ea', dialog: '#ffffff', input: '#ffffff',
                headerLine: '#d5dde8', margin: '#edf1f6', floor: '#ffffff',
                button: '#1f5fae', buttonText: '#ffffff', pickerLine: '#00000040', pickerSelected: '#1f5fae26',
            }),
            'Periwinkle': preset({
                surface: '#f7f8fd', background: '#e9ecf7', fill: '#dadff1', dialog: '#ffffff', input: '#ffffff',
                header: '#e3e8fa', headerLine: '#cbd3f0', margin: '#eff1f9', floor: '#ffffff',
                button: '#4059d6', buttonText: '#ffffff',
                picker: '#ffffff', pickerLine: '#4059d64d', pickerSelected: '#4059d626',
            }),
            'Graphite, blue accent': preset({
                ...SOFT_GREY, ...ON_DARK_HEADER, header: '#272b33', headerLine: '#17191e', pickerMenu: '#343943',
                headerButton: '#1b72d8', headerButtonText: '#ffffff', button: '#1b72d8', buttonText: '#ffffff',
            }, 'dark'),
            'Cloud, navy header': preset({
                surface: '#f8fafc', background: '#e8edf3', fill: '#dae1ea', dialog: '#ffffff', input: '#ffffff',
                margin: '#eef2f6', floor: '#ffffff', ...ON_DARK_HEADER,
                header: '#14284b', headerLine: '#0c1a33', pickerMenu: '#1d3661',
                headerButton: '#64b4fa', headerButtonText: '#0c1a33', button: '#14284b', buttonText: '#ffffff',
            }, 'dark'),
            /* Read from designer.webex.com: white page and panels, #f2f5fa behind the room, one blue for actions. */
            'Workspace Designer': preset({
                surface: '#ffffff', background: '#f2f5fa', fill: '#e6ebf2',
                page: '#ffffff', header: '#ffffff', headerLine: '#d7dfe9', dialog: '#ffffff', input: '#ffffff',
                margin: '#f2f5fa', floor: '#ffffff',
                button: '#1d69cc', buttonText: '#ffffff',
                picker: '#ffffff', pickerLine: '#788391', pickerSelected: '#1d69cc26',
            }),
            'Dove (dimmer)': preset({
                surface: '#eceef0', background: '#dcdfe3', fill: '#cdd1d6', dialog: '#f5f6f7', input: '#f7f8f9',
                headerLine: '#c9cdd2', margin: '#e3e5e8', floor: '#fbfbfc',
                button: '#3a3f46', buttonText: '#ffffff', pickerLine: '#00000040', pickerSelected: '#0000001a',
            }),
        },
        dark: {
            'Plain Momentum': preset({}),
            'Charcoal': preset({
                surface: '#161717', background: '#1d1f22', fill: '#33363a', dialog: '#303337',
                headerLine: '#3a3d42', margin: '#3a3d42', floor: '#e9eaec',
                button: '#dfe1e4', buttonText: '#1d1f22', pickerLine: '#ffffff40',
            }),
            'Slate': preset({
                surface: '#2a303a', background: '#20252d', fill: '#363d49', dialog: '#333a46',
                headerLine: '#3b4250', margin: '#3d4452', floor: '#e6e9ee',
                button: '#dde2ea', buttonText: '#20252d', pickerLine: '#ffffff40',
            }),
            'Graphite': preset({
                surface: '#333333', background: '#262626', fill: '#404040', dialog: '#3d3d3d',
                headerLine: '#474747', margin: '#4a4a4a', floor: '#ededed',
                button: '#e0e0e0', buttonText: '#262626', pickerLine: '#ffffff40',
            }),
            'Midnight': preset({
                surface: '#1b2436', background: '#131a28', fill: '#283349', dialog: '#222c41',
                headerLine: '#2c3850', margin: '#283349', floor: '#e6eaf2',
                button: '#6cb4f5', buttonText: '#0d1626', pickerLine: '#ffffff40', pickerSelected: '#6cb4f533',
            }),
            'Forest': preset({
                surface: '#1e2925', background: '#151d1a', fill: '#2a3832', dialog: '#25322c',
                headerLine: '#2f3e38', margin: '#2a3832', floor: '#e7ece9',
                button: '#86d0b0', buttonText: '#0f1a15', pickerLine: '#ffffff40', pickerSelected: '#86d0b033',
            }),
            'Espresso': preset({
                surface: '#2a2420', background: '#1e1a17', fill: '#382f29', dialog: '#322b26',
                headerLine: '#40362f', margin: '#382f29', floor: '#efeae3',
                button: '#e3c59b', buttonText: '#221c17', pickerLine: '#ffffff40', pickerSelected: '#e3c59b33',
            }),
            'Arctic': preset({
                surface: '#3b4252', background: '#2e3440', fill: '#434c5e', dialog: '#434c5e', input: '#2e3440',
                headerLine: '#4c566a', margin: '#434c5e', floor: '#eceff4',
                button: '#88c0d0', buttonText: '#2e3440', pickerLine: '#ffffff40', pickerSelected: '#88c0d033',
            }),
            /* Read from designer.webex.com in dark: #0b1118 page, #131a23 panels, #1b232d behind the room, which stays light. */
            'Workspace Designer': preset({
                surface: '#131a23', background: '#1b232d', fill: '#232c36',
                page: '#0b1118', header: '#0b1118', headerLine: '#414a56', dialog: '#131a23', input: '#131a23',
                margin: '#1b232d', floor: '#e6eaf0',
                button: '#649ef5', buttonText: '#131a23',
                picker: '#131a23', pickerLine: '#6e7784', pickerSelected: '#649ef533',
            }),
            'Dusk (lighter)': preset({
                surface: '#40444a', background: '#33363b', fill: '#4d5158', dialog: '#484c53', input: '#383c41',
                headerLine: '#54585f', margin: '#4d5158', floor: '#ecedee',
                button: '#eef0f2', buttonText: '#2a2d31', pickerLine: '#ffffff40',
            }),
        },
    };

    const HEADER_SCHEMES = [['match', 'Match theme'], ['light', 'Light header'], ['dark', 'Dark header']];

    /* What each theme starts as when the lab is on and nothing has been saved for it yet. */
    const DEFAULT_PRESET = { light: 'Soft grey, blue header', dark: 'Charcoal' };

    function emptyTheme() {
        return { vars: {}, headerScheme: 'match' };
    }

    function fromPreset(theme, name) {
        const chosen = PRESETS[theme][name];
        return { vars: Object.assign({}, chosen.vars), headerScheme: chosen.headerScheme };
    }

    const defaultTheme = theme => fromPreset(theme, DEFAULT_PRESET[theme]);

    /* The preset whose colours and header style are exactly what the theme holds now, if there is one. */
    function matchingPreset(theme) {
        const t = state[theme];
        const same = (a, b) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase();
        const keys = Object.keys(t.vars);
        return Object.keys(PRESETS[theme]).find(name => {
            const p = PRESETS[theme][name];
            const pKeys = Object.keys(p.vars);
            return p.headerScheme === t.headerScheme && pKeys.length === keys.length
                && pKeys.every(k => k in t.vars && same(p.vars[k], t.vars[k]));
        }) || '';
    }

    function load() {
        let saved = {};
        try {
            saved = JSON.parse(localStorage.getItem(STORE_KEY)) || {};
        } catch {
            saved = {};
        }
        return {
            light: saved.light ? Object.assign(emptyTheme(), saved.light) : defaultTheme('light'),
            dark: saved.dark ? Object.assign(emptyTheme(), saved.dark) : defaultTheme('dark'),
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
            const prop = k.prop || k.key;
            const list = k.header ? header : root;
            list.push(`  ${prop}: ${v};`);
            if (k.button) {
                list.push(`  ${prop}-hover: color-mix(in srgb, ${v} 84%, transparent);`);
                list.push(`  ${prop}-pressed: color-mix(in srgb, ${v} 72%, transparent);`);
            }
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
        const raw = getComputedStyle(host || document.documentElement).getPropertyValue(knob.prop || knob.key).trim();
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
        const current = matchingPreset(theme);
        if (!current) presetSelect.appendChild(el('option', { value: '', text: 'Custom' }));
        Object.keys(PRESETS[theme]).forEach(name => {
            const label = name === DEFAULT_PRESET[theme] ? name + ' (default)' : name;
            presetSelect.appendChild(el('option', { value: name, text: label }));
        });
        presetSelect.value = current;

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
        panel.querySelector('.vrcLabApply').hidden = true;
        area.hidden = false;
        area.readOnly = true;
        area.value = css;
        area.select();
        flash('Select all and copy from the box');
    }

    function togglePasteBox() {
        const area = panel.querySelector('.vrcLabCss');
        const applyBtn = panel.querySelector('.vrcLabApply');
        const opening = area.hidden || area.readOnly;
        area.hidden = !opening;
        applyBtn.hidden = !opening;
        if (!opening) return;
        area.readOnly = false;
        area.value = '';
        area.placeholder = 'Paste CSS copied from the theme lab here, then press Apply';
        area.focus();
    }

    /* Reads what Copy CSS writes. A theme named in the CSS is replaced whole; one that is not named is left alone.
       The hover and pressed lines are skipped, since they are derived again from the button colour. */
    function importCss(css) {
        const found = {};
        const blocks = /:root\[data-theme="(light|dark)"\]\s*(\.ContainerHeader)?\s*\{([^}]*)\}/g;
        let block;
        let count = 0;
        let skipped = 0;
        while ((block = blocks.exec(css))) {
            const theme = block[1];
            const inHeader = !!block[2];
            found[theme] = found[theme] || emptyTheme();
            const decls = /(--[\w-]+)\s*:\s*([^;]+);/g;
            let d;
            while ((d = decls.exec(block[3]))) {
                const prop = d[1];
                const value = d[2].trim();
                if (/-(hover|pressed)$/.test(prop)) continue;
                const knob = KNOBS.find(k => (k.prop || k.key) === prop && !!k.header === inHeader)
                    || KNOBS.find(k => (k.prop || k.key) === prop);
                if (!knob || !isColor(value)) { skipped++; continue; }
                found[theme].vars[knob.key] = value;
                count++;
            }
        }
        const schemes = /\/\*\s*(light|dark): header uses the (light|dark) scheme/g;
        let m;
        while ((m = schemes.exec(css))) {
            if (found[m[1]]) found[m[1]].headerScheme = m[2];
        }
        const themes = Object.keys(found);
        if (!count) {
            flash('No theme lab colours found in that text');
            return;
        }
        themes.forEach(theme => { state[theme] = found[theme]; });
        save();
        apply();
        refreshPanel();
        panel.querySelector('.vrcLabCss').hidden = true;
        panel.querySelector('.vrcLabApply').hidden = true;
        flash(`Loaded ${count} colours for ${themes.join(' and ')}` + (skipped ? `, skipped ${skipped} it did not recognise` : ''));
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
                if (!PRESETS[currentTheme()][presetSelect.value]) return;
                state[currentTheme()] = fromPreset(currentTheme(), presetSelect.value);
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
                type: 'button', text: 'Reset this theme', title: 'Back to the default preset for this theme',
                onclick: () => { state[currentTheme()] = defaultTheme(currentTheme()); save(); apply(); refreshPanel(); },
            }),
            el('button', { type: 'button', text: 'Copy CSS', onclick: copyCss }),
            el('button', { type: 'button', text: 'Paste CSS', title: 'Load colours from CSS that Copy CSS produced', onclick: togglePasteBox }),
            el('button', { type: 'button', text: 'Sample dialog', title: 'Opens the Save dialog without blocking the page, so this panel stays usable', onclick: toggleSampleDialog }),
        ]));
        body.appendChild(el('div', { class: 'vrcLabNote' }));
        const area = el('textarea', { class: 'vrcLabCss', readonly: '', spellcheck: 'false' });
        area.hidden = true;
        body.appendChild(area);
        const applyBtn = el('button', { type: 'button', class: 'vrcLabApply', text: 'Apply', onclick: () => importCss(area.value) });
        applyBtn.hidden = true;
        body.appendChild(applyBtn);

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
        /* The app takes a pasted image as a floor plan; a paste into this panel is only ever text for the panel. */
        panel.addEventListener('paste', e => e.stopPropagation());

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
        keepPanelOnScreen();
        window.addEventListener('resize', keepPanelOnScreen);
    }

    /* A dragged panel is pinned by left and top, so a smaller window can leave it outside. The saved position
       is left alone, so the panel goes back to where it was put when the window grows again. */
    function keepPanelOnScreen() {
        if (!panel || !state.pos) return;
        const r = panel.getBoundingClientRect();
        const x = Math.max(0, Math.min(window.innerWidth - r.width, parseFloat(state.pos.left) || 0));
        const y = Math.max(0, Math.min(window.innerHeight - r.height, parseFloat(state.pos.top) || 0));
        Object.assign(panel.style, { left: x + 'px', top: y + 'px' });
    }

    window.addEventListener('vrc:themechange', () => {
        apply();
        refreshPanel();
    });

    /* The saved colours go on at once so the page never shows the shipped ones first. The panel is built
       once the app has finished loading and the browser is idle, so it costs the app's own start nothing. */
    apply();
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', apply, { once: true });
    const buildWhenIdle = () => (window.requestIdleCallback || setTimeout)(() => { apply(); buildPanel(); });
    if (document.readyState === 'complete') buildWhenIdle();
    else window.addEventListener('load', buildWhenIdle, { once: true });
})();
