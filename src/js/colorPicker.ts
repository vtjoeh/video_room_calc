/* Custom color/opacity popover. See notes/COLOR_PICKER.md */
(function () {
    'use strict';

    interface ColorPickerState {
        h: number;
        s: number;
        v: number;
        alpha: number;
        cfg: ColorPickerConfig & { showColor: boolean; showOpacity: boolean };
    }
    interface ColorPickerDom {
        root: HTMLDivElement;
        close: HTMLButtonElement;
        colorSection: HTMLElement;
        hexRow: HTMLElement;
        sv: HTMLElement;
        svThumb: HTMLElement;
        hue: HTMLInputElement;
        hexInput: HTMLInputElement;
        copy: HTMLButtonElement;
        opacitySection: HTMLElement;
        opacitySlider: HTMLInputElement;
        opacityInput: HTMLInputElement;
        reset: HTMLButtonElement;
        preview: HTMLElement;
        done: HTMLButtonElement;
    }

    const APPLY_DEBOUNCE_MS = 250;

    function clamp(v: number, min: number, max: number): number {
        return Math.min(max, Math.max(min, v));
    }

    function normalizeHex(hex: unknown): string | null {
        if (typeof hex !== 'string') return null;
        let h = hex.trim().replace(/^#/, '');
        if (/^[0-9a-fA-F]{3}$/.test(h)) {
            h = h.split('').map(c => c + c).join('');
        }
        if (/^[0-9a-fA-F]{6}$/.test(h)) {
            return '#' + h;
        }
        return null;
    }

    function colorNameToHex(name: unknown): string | null {
        if (typeof name !== 'string') return null;
        const key = name.trim();
        if (!key) return null;
        const hex = normalizeHex(key);
        if (hex) return hex;

        try {
            const probe = document.createElement('div');
            probe.style.color = '';
            probe.style.color = key;
            if (probe.style.color !== '') {
                document.body.appendChild(probe);
                const rgb = getComputedStyle(probe).color;
                document.body.removeChild(probe);
                const m = rgb && rgb.match(/^rgba?\((\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
                if (m) {
                    const r = Math.min(255, parseInt(m[1], 10));
                    const g = Math.min(255, parseInt(m[2], 10));
                    const b = Math.min(255, parseInt(m[3], 10));
                    return '#' + r.toString(16).padStart(2, '0')
                               + g.toString(16).padStart(2, '0')
                               + b.toString(16).padStart(2, '0');
                }
            }
        } catch (_) {}
        return null;
    }

    function hexToRgb(hex: unknown): { r: number; g: number; b: number } {
        const h = normalizeHex(hex) || '#FFFFFF';
        return {
            r: parseInt(h.slice(1, 3), 16),
            g: parseInt(h.slice(3, 5), 16),
            b: parseInt(h.slice(5, 7), 16),
        };
    }

    function rgbToHex(r: number, g: number, b: number): string {
        const to2 = (n: number): string => clamp(Math.round(n), 0, 255).toString(16).padStart(2, '0');
        return '#' + to2(r) + to2(g) + to2(b);
    }

    function rgbToHsv(r: number, g: number, b: number): { h: number; s: number; v: number } {
        r /= 255; g /= 255; b /= 255;
        const max = Math.max(r, g, b), min = Math.min(r, g, b);
        const d = max - min;
        let h = 0;
        if (d !== 0) {
            if (max === r) h = ((g - b) / d) % 6;
            else if (max === g) h = (b - r) / d + 2;
            else h = (r - g) / d + 4;
            h *= 60;
            if (h < 0) h += 360;
        }
        const s = max === 0 ? 0 : d / max;
        const v = max;
        return { h, s, v };
    }

    function hsvToRgb(h: number, s: number, v: number): { r: number; g: number; b: number } {
        const c = v * s;
        const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
        const m = v - c;
        let r = 0, g = 0, b = 0;
        if (h < 60) { r = c; g = x; }
        else if (h < 120) { r = x; g = c; }
        else if (h < 180) { g = c; b = x; }
        else if (h < 240) { g = x; b = c; }
        else if (h < 300) { r = x; b = c; }
        else { r = c; b = x; }
        return {
            r: Math.round((r + m) * 255),
            g: Math.round((g + m) * 255),
            b: Math.round((b + m) * 255),
        };
    }

    let dom: ColorPickerDom;
    let state: ColorPickerState;
    let applyTimer: ReturnType<typeof setTimeout> | null = null;
    let currentSwatch: HTMLElement | null = null;

    function requiredElement<T extends Element>(parent: ParentNode, selector: string, type: { new(): T }): T {
        const element = parent.querySelector(selector);
        if (!(element instanceof type)) throw new Error(`Color picker element ${selector} is missing.`);
        return element;
    }

    function buildDom() {
        const root = document.createElement('div');
        root.id = 'colorPickerPopover';
        root.className = 'colorPickerPopover';
        root.setAttribute('role', 'dialog');
        root.setAttribute('aria-label', 'Choose color and opacity');
        root.style.display = 'none';

        root.innerHTML = `
            <div class="colorPickerHeader">
              <span class="colorPickerTitle">Color &amp; Opacity</span>
              <button type="button" class="colorPickerClose" title="Close" aria-label="Close">
                <i class="icon icon-cancel-bold"></i>
              </button>
            </div>

            <div class="colorPickerColorSection">
              <div class="colorPickerSV" tabindex="0">
                <div class="colorPickerSVWhite"></div>
                <div class="colorPickerSVBlack"></div>
                <div class="colorPickerSVThumb"></div>
              </div>
              <input type="range" class="colorPickerHue" min="0" max="360" step="1" aria-label="Hue">
            </div>

            <div class="colorPickerHexRow">
              <label class="colorPickerHexLabel tooltip">HEX <i class="icon icon-info-circle-bold"></i><span class="tooltiptext">Enter a HEX color code (e.g. #FF0000) or a CSS color name (e.g. blue, AliceBlue).</span></label>
              <input type="text" class="colorPickerHexInput" spellcheck="false" autocomplete="off"
                     maxlength="30" aria-label="Hex color code">
              <button type="button" class="colorPickerCopy" title="Copy hex code">
                <i class="icon icon-copy-bold"></i>
              </button>
            </div>

            <div class="colorPickerOpacitySection">
              <label class="colorPickerOpacityLabel">Opacity</label>
              <input type="range" class="colorPickerOpacitySlider" min="0" max="100" step="1" aria-label="Opacity">
              <div class="colorPickerOpacityValueWrap">
                <input type="number" class="colorPickerOpacityInput" min="0" max="100" step="1"
                       aria-label="Opacity percent">
                <span class="colorPickerOpacityPct">%</span>
              </div>
            </div>

            <div class="colorPickerFooter">
              <button type="button" class="colorPickerReset button" title="Reset to default"><i class="icon icon-reset-bold"></i></button>
              <div class="colorPickerPreviewWrap">
                <span class="colorPickerPreviewLabel">Preview</span>
                <span class="colorPickerPreview"><span class="colorPickerPreviewColor"></span></span>
              </div>
              <button type="button" class="colorPickerDone button">Done</button>
            </div>
        `;

        document.body.appendChild(root);

        dom = {
            root,
            close: requiredElement(root, '.colorPickerClose', HTMLButtonElement),
            colorSection: requiredElement(root, '.colorPickerColorSection', HTMLElement),
            hexRow: requiredElement(root, '.colorPickerHexRow', HTMLElement),
            sv: requiredElement(root, '.colorPickerSV', HTMLElement),
            svThumb: requiredElement(root, '.colorPickerSVThumb', HTMLElement),
            hue: requiredElement(root, '.colorPickerHue', HTMLInputElement),
            hexInput: requiredElement(root, '.colorPickerHexInput', HTMLInputElement),
            copy: requiredElement(root, '.colorPickerCopy', HTMLButtonElement),
            opacitySection: requiredElement(root, '.colorPickerOpacitySection', HTMLElement),
            opacitySlider: requiredElement(root, '.colorPickerOpacitySlider', HTMLInputElement),
            opacityInput: requiredElement(root, '.colorPickerOpacityInput', HTMLInputElement),
            reset: requiredElement(root, '.colorPickerReset', HTMLButtonElement),
            preview: requiredElement(root, '.colorPickerPreviewColor', HTMLElement),
            done: requiredElement(root, '.colorPickerDone', HTMLButtonElement),
        };

        wireEvents();
    }

    /* Anchor the popover above-left of its swatch, clamped to the viewport. */
    function positionPopover(): void {
        const root = dom.root;
        root.style.visibility = 'hidden';
        root.style.display = 'block';
        if (currentSwatch) {
            const pop = root.getBoundingClientRect();
            const sw = currentSwatch.getBoundingClientRect();
            const m = 8;
            let top = sw.top - pop.height - m;
            if (top < m) top = sw.bottom + m;
            let left = sw.right - pop.width;
            left = Math.max(m, Math.min(left, window.innerWidth - pop.width - m));
            top = Math.max(m, Math.min(top, window.innerHeight - pop.height - m));
            root.style.left = left + 'px';
            root.style.top = top + 'px';
        }
        root.style.visibility = '';
    }

    function onDocPointerDown(e: PointerEvent): void {
        const target = e.target;
        if (!(target instanceof Node)) return;
        if (dom.root.contains(target)) return;
        if (currentSwatch && currentSwatch.contains(target)) return;
        closePicker();
    }

    function currentHex(): string {
        const rgb = hsvToRgb(state.h, state.s, state.v);
        return rgbToHex(rgb.r, rgb.g, rgb.b);
    }

    function render(skipHexInput = false): void {
        const hex = currentHex();
        const hueRgb = hsvToRgb(state.h, 1, 1);

        dom.sv.style.backgroundColor = rgbToHex(hueRgb.r, hueRgb.g, hueRgb.b);
        dom.svThumb.style.left = (state.s * 100) + '%';
        dom.svThumb.style.top = ((1 - state.v) * 100) + '%';
        dom.svThumb.style.backgroundColor = hex;

        dom.hue.value = String(Math.round(state.h));

        if (!skipHexInput) dom.hexInput.value = hex;

        const pct = Math.round(state.alpha * 100);
        dom.opacitySlider.value = String(pct);
        dom.opacityInput.value = String(pct);

        dom.preview.style.backgroundColor = hex;
        dom.preview.style.opacity = String(state.alpha);
    }

    function commit(): void {
        const cfg = state.cfg;
        const fillCandidate = document.getElementById(cfg.fillId);
        const opacityCandidate = document.getElementById(cfg.opacityId);
        const fillEl = fillCandidate instanceof HTMLInputElement ? fillCandidate : null;
        const opEl = opacityCandidate instanceof HTMLInputElement ? opacityCandidate : null;

        if (fillEl && cfg.showColor) {
            fillEl.value = currentHex();
        }
        if (opEl && cfg.showOpacity) {
            /* App-wide convention: opacity 1.0 (100%) means "no override, use the device
             * default" and is stored as '' so it round-trips through updateItem()'s
             * delete-on-default rule (see CLAUDE.md "Configurable Fill & Opacity"). That
             * assumes the device's own default IS full opacity, which is true for most
             * configurableColor/wdOpacity devices but NOT for every caller (e.g. the
             * Window Editor's glass window, whose default is 0.15) — cfg.omitOpacityAtFull
             * (default true, preserving this behavior for every existing caller) lets a
             * caller opt out so 100% is written and read back as a real, explicit '1'. */
            const omitAtFull = cfg.omitOpacityAtFull !== false;
            opEl.value = (omitAtFull && state.alpha >= 1) ? '' : String(Math.round(state.alpha * 100) / 100);
        }

        if (typeof window.updateFillSwatch === 'function') {
            window.updateFillSwatch(cfg.fillId, cfg.opacityId, cfg.swatchId);
        }

        const onApply = cfg.onApply;
        if (typeof onApply === 'function') {
            if (applyTimer) clearTimeout(applyTimer);
            applyTimer = setTimeout(() => {
                applyTimer = null;
                onApply();
            }, APPLY_DEBOUNCE_MS);
        }
    }

    function svPointer(evt: PointerEvent): void {
        const rect = dom.sv.getBoundingClientRect();
        const x = clamp(evt.clientX - rect.left, 0, rect.width);
        const y = clamp(evt.clientY - rect.top, 0, rect.height);
        state.s = rect.width ? x / rect.width : 0;
        state.v = rect.height ? 1 - y / rect.height : 0;
        render();
        commit();
    }

    function wireEvents(): void {
        dom.close.addEventListener('click', closePicker);
        dom.done.addEventListener('click', closePicker);
        document.addEventListener('keydown', onKeyDown);

        let svDragging = false;
        dom.sv.addEventListener('pointerdown', (e) => {
            svDragging = true;
            dom.sv.setPointerCapture(e.pointerId);
            svPointer(e);
        });
        dom.sv.addEventListener('pointermove', (e) => {
            if (svDragging) svPointer(e);
        });
        dom.sv.addEventListener('pointerup', (e) => {
            svDragging = false;
            try { dom.sv.releasePointerCapture(e.pointerId); } catch (_) { }
        });

        dom.hue.addEventListener('input', () => {
            state.h = Number(dom.hue.value);
            render();
            commit();
        });

        dom.hexInput.addEventListener('input', () => {
            const norm = normalizeHex(dom.hexInput.value);
            if (norm) {
                const rgb = hexToRgb(norm);
                const hsv = rgbToHsv(rgb.r, rgb.g, rgb.b);
                state.h = hsv.h; state.s = hsv.s; state.v = hsv.v;
                render(true);
                commit();
            }
        });
        dom.hexInput.addEventListener('blur', () => {
            const norm = normalizeHex(dom.hexInput.value) || colorNameToHex(dom.hexInput.value);
            if (norm) {
                const rgb = hexToRgb(norm);
                const hsv = rgbToHsv(rgb.r, rgb.g, rgb.b);
                state.h = hsv.h; state.s = hsv.s; state.v = hsv.v;
                render();
                commit();
            } else {
                dom.hexInput.value = currentHex();
            }
        });
        dom.hexInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') dom.hexInput.blur();
        });

        dom.copy.addEventListener('click', async () => {
            const hex = currentHex();
            try {
                await navigator.clipboard.writeText(hex);
            } catch (_) {
                dom.hexInput.select();
                document.execCommand && document.execCommand('copy');
            }
            dom.copy.classList.add('colorPickerCopied');
            setTimeout(() => dom.copy.classList.remove('colorPickerCopied'), 900);
        });

        dom.opacitySlider.addEventListener('input', () => {
            state.alpha = clamp(Number(dom.opacitySlider.value) / 100, 0, 1);
            render();
            commit();
        });
        dom.opacityInput.addEventListener('input', () => {
            const pct = clamp(Number(dom.opacityInput.value), 0, 100);
            if (!isNaN(pct)) {
                state.alpha = pct / 100;
                render();
                commit();
            }
        });

        dom.reset.addEventListener('click', () => {
            /* Resets to the caller's own "no override" default (cfg.resetHex/resetAlpha),
             * not unconditionally white/100% — the main Details panel's #FFFFFF/'' sentinel
             * IS that default for most devices (so the two happen to coincide there), but a
             * caller whose default isn't white/opaque (e.g. the Window Editor's glass
             * window, default #2FA6C0/0.15) needs Reset to land on ITS default instead. */
            const resetHex = normalizeHex(state.cfg.resetHex) || '#FFFFFF';
            const resetRgb = hexToRgb(resetHex);
            const resetHsv = rgbToHsv(resetRgb.r, resetRgb.g, resetRgb.b);
            state.h = resetHsv.h; state.s = resetHsv.s; state.v = resetHsv.v;
            state.alpha = (state.cfg.resetAlpha != null) ? clamp(Number(state.cfg.resetAlpha), 0, 1) : 1;
            render();
            commit();
        });
    }

    function onKeyDown(e: KeyboardEvent): void {
        if (e.key === 'Escape' && dom && dom.root.style.display !== 'none') {
            closePicker();
        }
    }

    function closePicker(): void {
        if (applyTimer) {
            clearTimeout(applyTimer);
            applyTimer = null;
            if (state && typeof state.cfg.onApply === 'function') state.cfg.onApply();
        }
        document.removeEventListener('pointerdown', onDocPointerDown, true);
        if (dom) dom.root.style.display = 'none';
    }

    window.VRC_openColorPicker = function (cfg: ColorPickerConfig): void {
        if (!dom) buildDom();

        /* Reparent the (singleton, lazily-built) popover into cfg.container when given —
         * needed because a native <dialog> shown via showModal() renders in the browser's
         * top layer, which always wins over z-index for anything outside that dialog's own
         * subtree. Without this, opening the picker from inside a modal (e.g. the Window
         * Editor) draws the popover BEHIND the modal regardless of .colorPickerPopover's
         * z-index. Defaults to document.body, matching the original always-body behavior
         * for every non-modal caller (the main Details panel). */
        const targetParent = cfg.container || document.body;
        if (dom.root.parentNode !== targetParent) targetParent.appendChild(dom.root);

        currentSwatch = document.getElementById(cfg.swatchId) || null;
        const fillCandidate = document.getElementById(cfg.fillId);
        const opacityCandidate = document.getElementById(cfg.opacityId);
        const fillEl = fillCandidate instanceof HTMLInputElement ? fillCandidate : null;
        const opEl = opacityCandidate instanceof HTMLInputElement ? opacityCandidate : null;

        const showColor = cfg.showColor !== false;
        const showOpacity = cfg.showOpacity !== false;

        const hex = (fillEl && normalizeHex(fillEl.value)) || '#FFFFFF';
        const rgb = hexToRgb(hex);
        const hsv = rgbToHsv(rgb.r, rgb.g, rgb.b);

        let alpha = 1;
        if (opEl && opEl.value !== '' && !isNaN(Number(opEl.value))) {
            alpha = clamp(Number(opEl.value), 0, 1);
        }

        state = {
            h: hsv.h, s: hsv.s, v: hsv.v,
            alpha,
            cfg: {
                fillId: cfg.fillId,
                opacityId: cfg.opacityId,
                swatchId: cfg.swatchId,
                showColor,
                showOpacity,
                onApply: cfg.onApply,
                omitOpacityAtFull: cfg.omitOpacityAtFull,
                resetHex: cfg.resetHex,
                resetAlpha: cfg.resetAlpha,
            },
        };

        dom.colorSection.style.display = showColor ? '' : 'none';
        dom.hexRow.style.display = showColor ? '' : 'none';
        dom.opacitySection.style.display = showOpacity ? '' : 'none';

        render();
        positionPopover();
        setTimeout(() => document.addEventListener('pointerdown', onDocPointerDown, true), 0);
        dom.hexInput.focus();
        dom.hexInput.select();
    };
})();
