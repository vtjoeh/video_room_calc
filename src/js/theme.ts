const THEME_STORAGE_KEY = 'vrcTheme';
type ThemePreference = 'system' | 'light' | 'dark';

(() => {
    const systemDark = window.matchMedia('(prefers-color-scheme: dark)');
    const themeColor = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    let preference: ThemePreference = 'system';
    let updatePicker: (() => void) | undefined;

    function applyTheme(value: string | null = preference): void {
        preference = value === 'light' || value === 'dark' ? value : 'system';
        const isDark = preference === 'dark' || (preference === 'system' && systemDark.matches);
        const theme = isDark ? 'dark' : 'light';
        const previousTheme = document.documentElement.dataset.theme;
        document.documentElement.dataset.theme = theme;
        if (themeColor) themeColor.content = isDark ? '#000000' : '#ffffff';
        updatePicker?.();
        if (theme !== previousTheme) window.dispatchEvent(new Event('vrc:themechange'));
    }

    try {
        applyTheme(localStorage.getItem(THEME_STORAGE_KEY));
    } catch {
        applyTheme();
    }

    systemDark.addEventListener('change', () => {
        if (preference === 'system') applyTheme();
    });

    window.addEventListener('storage', (event) => {
        if ((event.key === THEME_STORAGE_KEY || event.key === null) && event.storageArea === localStorage) {
            applyTheme(event.newValue);
        }
    });

    document.addEventListener('DOMContentLoaded', () => {
        const trigger = document.getElementById('themeSelect');
        if (!(trigger instanceof HTMLButtonElement)) return;
        const themeTrigger = trigger;

        const listbox = document.getElementById('themeOptions');
        if (!(listbox instanceof HTMLElement)) return;
        const themeListbox = listbox;
        const options = Array.from(listbox.querySelectorAll<HTMLElement>('[role="option"]'));
        const value = document.getElementById('themeSelectValue');
        const icon = document.getElementById('themeSelectIcon');
        const picker = trigger.closest('.theme-picker');
        if (!(value instanceof HTMLElement) || !(icon instanceof HTMLElement) || !picker || options.length === 0) return;
        let activeIndex = 0;

        function setActiveOption(index: number): void {
            options[activeIndex].classList.remove('is-active');
            activeIndex = Math.max(0, Math.min(index, options.length - 1));
            const option = options[activeIndex];
            option.classList.add('is-active');
            themeTrigger.setAttribute('aria-activedescendant', option.id);
            option.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        }

        const selectedIndex = (): number => Math.max(0, options.findIndex(option => option.dataset.value === preference));

        function openMenu(index: number): void {
            themeListbox.hidden = false;
            themeTrigger.setAttribute('aria-expanded', 'true');
            themeTrigger.focus({ preventScroll: true });
            setActiveOption(index);
        }

        function closeMenu(): void {
            themeListbox.hidden = true;
            themeTrigger.setAttribute('aria-expanded', 'false');
            themeTrigger.removeAttribute('aria-activedescendant');
            options[activeIndex].classList.remove('is-active');
        }

        function chooseOption(option: HTMLElement): void {
            closeMenu();
            applyTheme(option.dataset.value);
            try {
                localStorage.setItem(THEME_STORAGE_KEY, preference);
            } catch {
                // Storage can be blocked while the selected theme still works in this page.
            }
        }

        updatePicker = () => {
            const selected = options[selectedIndex()];
            const selectedLabel = selected.querySelector('span');
            const selectedIcon = selected.querySelector<HTMLElement>('.icon');
            if (!selectedLabel || !selectedIcon) return;
            value.textContent = selectedLabel.textContent;
            icon.className = selectedIcon.className;
            options.forEach(option => option.setAttribute('aria-selected', String(option === selected)));
        };
        updatePicker();

        themeTrigger.addEventListener('click', () => {
            if (themeListbox.hidden) openMenu(selectedIndex());
            else closeMenu();
        });
        themeTrigger.addEventListener('keydown', (event) => {
            event.stopPropagation();
            if (event.ctrlKey || event.metaKey) return;

            const { key } = event;
            if (key === 'Escape' && !listbox.hidden) {
                event.preventDefault();
                closeMenu();
                return;
            }
            if (key === 'Enter' || key === ' ') {
                if (themeListbox.hidden) return;
                event.preventDefault();
                chooseOption(options[activeIndex]);
                return;
            }

            let index;
            switch (key) {
                case 'ArrowDown':
                case 'ArrowUp':
                    index = themeListbox.hidden ? selectedIndex() : activeIndex + (key === 'ArrowDown' ? 1 : -1);
                    break;
                case 'Home':
                    index = 0;
                    break;
                case 'End':
                    index = options.length - 1;
                    break;
                default:
                    if (key.length !== 1 || event.altKey) return;
                    index = options.findIndex(option => (option.dataset.value || '').startsWith(key.toLowerCase()));
                    if (index < 0) return;
            }
            event.preventDefault();
            if (themeListbox.hidden) openMenu(index);
            else setActiveOption(index);
        });
        themeListbox.addEventListener('pointerdown', event => event.preventDefault());
        themeListbox.addEventListener('click', event => {
            const target = event.target;
            if (!(target instanceof Element)) return;
            const option = target.closest<HTMLElement>('[role="option"]');
            if (option) chooseOption(option);
        });
        themeTrigger.addEventListener('blur', closeMenu);
        window.addEventListener('blur', closeMenu);
        document.addEventListener('pointerdown', event => {
            const target = event.target;
            if (!themeListbox.hidden && target instanceof Node && !picker.contains(target)) closeMenu();
        });
    });
})();
