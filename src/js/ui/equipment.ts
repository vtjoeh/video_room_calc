/* Equipment sidebar and Quick Add picker. */

/* Scroll to category panel; re-populate Custom Items on each visit. */
function selectEquipmentCategory(tabName: string) {
    const panel = document.getElementById(tabName);
    const scrollArea = document.getElementById('equipmentScrollArea');

    if (panel && scrollArea) {
        const top = panel.getBoundingClientRect().top
            - scrollArea.getBoundingClientRect().top
            + scrollArea.scrollTop;

        _equipmentScrollProgrammatic = true;
        if (_equipmentScrollProgrammaticTimer) clearTimeout(_equipmentScrollProgrammaticTimer);
        _equipmentScrollProgrammaticTimer = setTimeout(function () {
            _equipmentScrollProgrammatic = false;
        }, 600);

        scrollArea.scrollTo({ top: Math.max(0, top - 4), behavior: 'smooth' });
    }

    _setActivePillSilent(tabName);

    if (tabName === 'CustomItems') {
        populateCustomItemsMenuContainer();
    }
}

function _setActivePillSilent(tabName: string) {
    if (_activeEquipmentCategory === tabName) return;

    const pills = document.getElementsByClassName('equipmentCategoryPill');
    for (let i = 0; i < pills.length; i++) {
        pills[i].classList.remove('active');
    }
    const pill = document.querySelector('.equipmentCategoryPill[data-target="' + tabName + '"]');
    if (pill) {
        pill.classList.add('active');
        if (typeof pill.scrollIntoView === 'function') {
            pill.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
        }
    }

    _activeEquipmentCategory = tabName;

    if (tabName === 'CustomItems'
        && typeof populateCustomItemsMenuContainer === 'function') {
        populateCustomItemsMenuContainer();
    }
}

/* Scroll-spy: active pill = last panel with top ≤ 80px; at scroll max → last panel. */
function initEquipmentScrollSpy() {
    const equipmentScrollArea = document.getElementById('equipmentScrollArea');
    if (!equipmentScrollArea) return;
    const scrollArea = equipmentScrollArea;
    /* Skip searchOnlyPanel (no matching pill). */
    const panels = Array.from(scrollArea.querySelectorAll(
        ':scope > .subtabcontent:not(.searchOnlyPanel)'));
    if (!panels.length) return;

    let ticking = false;

    function onScroll() {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(function () {
            ticking = false;
            if (_equipmentScrollProgrammatic) return;

            const scrollerRect = scrollArea.getBoundingClientRect();
            const threshold = 80;
            let active: Element | undefined;
            for (let i = 0; i < panels.length; i++) {
                const p = panels[i];
                if (p.classList.contains('searchHidden')) continue;
                const top = p.getBoundingClientRect().top - scrollerRect.top;
                if (top <= threshold) {
                    active = p;
                } else {
                    break;
                }
            }
            if (!active) {
                active = panels.find(function (p) { return !p.classList.contains('searchHidden'); });
            }
            const atMax = scrollArea.scrollTop + scrollArea.clientHeight
                >= scrollArea.scrollHeight - 2;
            if (atMax) {
                for (let i = panels.length - 1; i >= 0; i--) {
                    if (!panels[i].classList.contains('searchHidden')) {
                        active = panels[i];
                        break;
                    }
                }
            }
            if (active) _setActivePillSilent(active.id);
        });
    }

    scrollArea.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    /* IntersectionObserver: re-populate Custom Items when panel enters scroller. */
    const customItemsPanel = document.getElementById('CustomItems');
    if (customItemsPanel && typeof IntersectionObserver !== 'undefined') {
        const io = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting
                    && typeof populateCustomItemsMenuContainer === 'function') {
                    populateCustomItemsMenuContainer();
                }
            });
        }, { root: scrollArea, threshold: 0 });
        io.observe(customItemsPanel);
    }
}

/* Legacy openSubTab shim → selectEquipmentCategory. */
function openSubTab(evt: Event, tabName: string) {
    selectEquipmentCategory(tabName);
}

function initEquipmentCategoryPills() {
    const pillRow = document.getElementById('equipmentCategoryPills');
    const wrap = document.getElementById('equipmentCategoryPillsWrap');
    if (!pillRow || !wrap) return;

    const chevLeft = wrap.querySelector('.pillScrollChevronLeft');
    const chevRight = wrap.querySelector('.pillScrollChevronRight');

    pillRow.querySelectorAll<HTMLButtonElement>('.equipmentCategoryPill').forEach((pill) => {
        pill.addEventListener('click', () => {
            const target = pill.dataset.target;
            if (target) selectEquipmentCategory(target);
        });
    });

    /* Chevron visibility: shown only when scrollable in that direction; 4px slop avoids sub-pixel flicker at the extremes. */
    const updateChevrons = () => {
        if (!chevLeft || !chevRight) return;
        const canLeft = pillRow.scrollLeft > 4;
        const canRight = pillRow.scrollLeft < pillRow.scrollWidth - pillRow.clientWidth - 4;
        chevLeft.classList.toggle('visible', canLeft);
        chevRight.classList.toggle('visible', canRight);
    };
    pillRow.addEventListener('scroll', updateChevrons, { passive: true });
    window.addEventListener('resize', updateChevrons);

    if (chevLeft) chevLeft.addEventListener('click', () =>
        pillRow.scrollBy({ left: -120, behavior: 'smooth' }));
    if (chevRight) chevRight.addEventListener('click', () =>
        pillRow.scrollBy({ left: 120, behavior: 'smooth' }));

    /* First paint: defer one frame so the row has its final layout width before measuring. */
    requestAnimationFrame(updateChevrons);

    /* ResizeObserver re-evaluates chevrons when the Equipment tab goes display:none → flex (clientWidth=0 at boot would otherwise leave the right chevron hidden). */
    if (typeof ResizeObserver !== 'undefined') {
        new ResizeObserver(updateChevrons).observe(pillRow);
    }
}

/* Equipment search: filter tiles/panels; extras go to Other panel. */
function onEquipmentSearchChange(e: { target: EventTarget | { value: string } | null }) {
    const bar = document.getElementById('equipmentSearchBar');
    const insertTab = document.getElementById('Insert');
    const scrollArea = document.getElementById('equipmentScrollArea');
    const target = e?.target;
    const query = (target && 'value' in target && typeof target.value === 'string' ? target.value : '').trim();
    if (bar) bar.classList.toggle('hasValue', query.length > 0);

    /* Curated panels only; Other panel uses `.hasMatches` (excludes `.searchOnlyPanel`). */
    const allPanels = scrollArea
        ? Array.from(scrollArea.querySelectorAll(
            ':scope > .subtabcontent:not(.searchOnlyPanel)'))
        : [];

    const otherPanel = document.getElementById('OtherSearch');
    const otherContainer = document.getElementById('otherSearchMenuContainer');

    if (query.length < 2) {
        if (insertTab) insertTab.classList.remove('searching');
        document.querySelectorAll<HTMLElement>('#Insert .equipmentItemOnMenu')
            .forEach(t => { t.style.display = ''; });
        document.querySelectorAll('#Insert .menuDivider.searchHidden, '
            + '#Insert .containerItems.searchHidden, '
            + '#Insert .subtabcontent.searchHidden')
            .forEach(el => el.classList.remove('searchHidden'));
        document.querySelectorAll<HTMLButtonElement>('.equipmentCategoryPill:disabled')
            .forEach(pill => { pill.disabled = false; });
        /* Other panel tiles exist only during search. */
        if (otherContainer) otherContainer.innerHTML = '';
        if (otherPanel) otherPanel.classList.remove('hasMatches');
        setEquipmentSearchNoResults(false);
        return;
    }

    if (insertTab) insertTab.classList.add('searching');

    /* Same regex/stripping as searchQuickItem. */
    const { regex, stripped } = (typeof getEquipmentSearchRegex === 'function')
        ? getEquipmentSearchRegex(query)
        : { regex: /(^_.*)|(.*\*$)/, stripped: query };

    const needle = stripped.toLowerCase().replace(/\s/g, '');

    if (otherContainer) {
        otherContainer.innerHTML = '';
        const fullDeviceList = tables.concat(videoDevices, microphones, chairs, displays, boxes, stageFloors, rooms);
        const matchedDevices = fullDeviceList.filter(function (d) {
            if (!d || !d.name || !d.id) return false;
            if (regex.test(d.name)) return false;
            const hay = String(d.name).toLowerCase().replace(/\s/g, '');
            return hay.length > 0 && hay.includes(needle);
        });
        /* Devices matching search but not already in a curated panel tile. */
        const extraIds: string[] = [];
        const seen = new Set();
        matchedDevices.forEach(function (d) {
            if (seen.has(d.id)) return;
            seen.add(d.id);
            const existingTileId = (d.parentGroup ? d.parentGroup + '-' : '') + d.id + '-div';
            if (d.parentGroup && document.getElementById(existingTileId)) return;
            extraIds.push(d.id);
        });
        if (extraIds.length && typeof createItemsOnMenu === 'function') {
            createItemsOnMenu('otherSearchMenuContainer', extraIds);
        }
        if (otherPanel) otherPanel.classList.toggle('hasMatches', extraIds.length > 0);
    }

    const panelMatchCounts: Record<string, number> = {};

    /* Tile-level: show only label substring matches. */
    document.querySelectorAll<HTMLElement>('#Insert .equipmentItemOnMenu').forEach((tile) => {
        const labelEl = tile.querySelector('.flexSubItemLabel') || tile.querySelector('label');
        const labelText = (labelEl?.textContent ?? '').toLowerCase().replace(/\s/g, '');
        const match = labelText.length > 0 && labelText.includes(needle);
        tile.style.display = match ? '' : 'none';
        if (match) {
            const panel = tile.closest('.subtabcontent');
            if (panel && panel.id) {
                panelMatchCounts[panel.id] = (panelMatchCounts[panel.id] || 0) + 1;
            }
        }
    });

    /* Section-level: hide empty divider/container chains. */
    document.querySelectorAll('#Insert .subtabcontent .menuDivider').forEach((divider) => {
        const containers = [];
        let sib = divider.nextElementSibling;
        while (sib && !sib.classList.contains('menuDivider')) {
            if (sib.classList.contains('containerItems')) containers.push(sib);
            sib = sib.nextElementSibling;
        }
        const visibleCount = containers.reduce(function (acc, c) {
            const tiles = c.querySelectorAll<HTMLElement>('.equipmentItemOnMenu');
            let n = 0;
            for (let i = 0; i < tiles.length; i++) {
                if (tiles[i].style.display !== 'none') n++;
            }
            return acc + n;
        }, 0);

        divider.classList.toggle('searchHidden', visibleCount === 0);
        containers.forEach(c => c.classList.toggle('searchHidden', visibleCount === 0));
    });

    /* Panel-level: hide empty panels and mute pills. */
    allPanels.forEach((panel) => {
        const matched = panelMatchCounts[panel.id] > 0;
        panel.classList.toggle('searchHidden', !matched);
        const pill = document.querySelector<HTMLButtonElement>(
            '.equipmentCategoryPill[data-target="' + panel.id + '"]');
        if (pill) pill.disabled = !matched;
    });

    /* Auto-scroll to first matching panel (or Other if only match). */
    const firstMatchPanel = allPanels.find(p => panelMatchCounts[p.id] > 0);
    if (firstMatchPanel && _activeEquipmentCategory !== firstMatchPanel.id) {
        selectEquipmentCategory(firstMatchPanel.id);
    } else if (!firstMatchPanel && otherPanel
        && otherPanel.classList.contains('hasMatches')
        && typeof otherPanel.scrollIntoView === 'function') {
        otherPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    const curatedMatches = Object.values(panelMatchCounts).reduce((a, b) => a + b, 0);
    const otherMatches = (otherPanel && otherPanel.classList.contains('hasMatches')) ? 1 : 0;
    setEquipmentSearchNoResults((curatedMatches + otherMatches) === 0);
}

function clearEquipmentSearch() {
    const input = document.getElementById('equipmentSearch');
    if (input instanceof HTMLInputElement) input.value = '';
    onEquipmentSearchChange({ target: { value: '' } });
    if (input) input.focus();
}

/* Empty-state banner when equipment search has no matches. */
function setEquipmentSearchNoResults(show: boolean) {
    let el = document.getElementById('equipmentSearchNoResults');
    if (!show) {
        if (el) el.style.display = 'none';
        return;
    }
    if (!el) {
        el = document.createElement('div');
        el.id = 'equipmentSearchNoResults';
        el.className = 'customItemsEmpty';
        /* Fixed markup only — no caller data. */
        el.innerHTML = '<b>No matches.</b><br />Press <code>Space</code> to open the full Quick Add palette.';
        const insertTab = document.getElementById('Insert');
        if (insertTab) insertTab.appendChild(el);
    }
    el.style.display = 'block';
}

function showNonWorkspaceItems(e: Event) {
    if (e.target instanceof HTMLInputElement && e.target.checked) {
        setItemForLocalStorage('useNonWorkspaceItems', 'true');
    } else {
        setItemForLocalStorage('useNonWorkspaceItems', 'false');
    }
    createEquipmentMenu();
}

function createItemsOnMenu(divMenuContainerId: string, menuItems: string[]) {

    const divMenuContainer = document.getElementById(divMenuContainerId);
    if (!divMenuContainer) return;

    /* Room sub-mode: can't insert a Room Part inside a room. */
    if (isRoomSubMode()) {
        menuItems = menuItems.filter(id => !isRoomPart(id));
    }

    menuItems.forEach((menuItem) => {

        let item = allDeviceTypes[menuItem];

        const frontImage = typeof item.frontImage === 'string' && item.frontImage ? VRC.items.imageUrl(item.frontImage) : './assets/images/wd.svg';

        let name = item.name || 'No Name';

        let parentGroup = item.parentGroup;

        let flexItemDiv = document.createElement("div");
        flexItemDiv.classList.add('flexItems');
        flexItemDiv.classList.add('equipmentItemOnMenu');
        flexItemDiv.id = `${parentGroup}-${menuItem}-div`;
        flexItemDiv.draggable = true;
        divMenuContainer.appendChild(flexItemDiv);

        let flexItemImage = document.createElement("img");
        flexItemImage.classList.add('flexSubItemImage');
        flexItemImage.id = `${parentGroup}-${menuItem}-img`;
        flexItemImage.draggable = true;
        flexItemImage.src = frontImage;
        flexItemDiv.appendChild(flexItemImage);

        let labelDiv = document.createElement("div");
        labelDiv.classList.add('flexSubItemLabel');
        labelDiv.innerText = name;
        labelDiv.id = `${parentGroup}-${menuItem}-label`;
        flexItemDiv.appendChild(labelDiv);

        if (item.newItem && item.newItem === true) {
            let newBadgeDiv = document.createElement("div");
            newBadgeDiv.classList.add('newBadge');
            newBadgeDiv.innerText = 'New';
            flexItemDiv.appendChild(newBadgeDiv);
        }

        if (menuItem === 'wallBuilder') {
            flexItemDiv.classList.add('flexItemsWallBuilder');
            flexItemDiv.addEventListener('pointerdown', () => {
                wallBuilderOn(true);

            });
        }

        flexItemDiv.addEventListener('dragstart', dragStart);
        flexItemDiv.addEventListener('drag', drag);
        flexItemDiv.addEventListener('dragend', dragEnd);

        flexItemDiv.addEventListener('touchstart', touchStart);
        flexItemDiv.addEventListener('touchmove', touchMove);
        flexItemDiv.addEventListener('touchend', touchEnd);
        flexItemDiv.addEventListener('touchcancel', touchCancel);

        flexItemDiv.addEventListener('pointerup', pointerupInsertMenu);




    });

}

function createEquipmentMenu() {
    removeElementsByClass('equipmentItemOnMenu');
    const includeLegacy = document.querySelector<HTMLInputElement>('#useNonWorkspaceItemsCheckBox')!.checked;
    document.getElementById('legacyVideoDevicesMenuDivider')!.style.display = includeLegacy ? '' : 'none';
    window.VRC.items.equipmentSections!(includeLegacy, allDeviceTypes).forEach(({ container, ids }) => {
        createItemsOnMenu(container, ids);
    });
}

function toggleQuickAdd(show: boolean) {
    const dialog = document.querySelector<HTMLElement>('.quick-dialog');
    if (!dialog) return;

    tr.nodes([]);

    // already open
    if (show && dialog.style.display === 'flex') return

    if (show) {
        if (isWallBuilderOn) wallBuilderOn(false);
        if (isWallWriterOn2) wallBuilderOn2(false);
        if (isMeasuringToolOn) hideMeasuringTool();
    }

    dialog.style.display = show ? 'flex' : 'none';
    const input = dialog.querySelector('input');

    if (show) {
        /* Fetch the VRC Custom Item Library into the in-memory cache (fire-and-forget), then re-fire the change handler so library matches surface without re-typing. */
        loadCustomItemLibraryRecordsForQuickAdd().then(function (records) {
            if (!records || !records.length) return;
            if (dialog.style.display !== 'flex') return; /* dialog closed during fetch */
            if (input && input.value && input.value.length >= 2) {
                /* Synthesize an oninput event so onQuickAddChange re-runs with the loaded library records. */
                onQuickAddChange({ target: input });
            }
        });

        if (input) {
            setTimeout(() => {
                input.focus();
                input.select();
            }, 20)
        }
    }
    else {
        /* Drop the in-memory cache on close (base64 menuImages can total several MB); cheap to refetch on next open. */
        _customItemQuickAddRecordsCache = [];
        if (input) input.blur();
    }
}

/* Compute the include/exclude regex + the query stripped of any `**` prefix. Three-way rule:
 *   Default        → exclude `_name` AND `name*` (covers `*` and `**`).
 *   WD-partial on  → exclude `_name` AND `name**` only (`name*` allowed; the toggle is an explicit opt-in to non-WD items).
 *   Query starts ** → exclude `_name` ONLY (both `name*` and `name**` pass; `**` stripped so `**phone` matches "Phone 9871").
 * Shared by searchQuickItem and onEquipmentSearchChange; optional chaining guards early-boot DOM. */
function getEquipmentSearchRegex(rawQuery: string) {
    let regex = /(^_.*)|(.*\*$)/;
    let stripped = rawQuery;
    if (document.querySelector<HTMLInputElement>('#useNonWorkspaceItemsCheckBox')?.checked) {
        regex = /(^_.*)|(.*\*\*$)/;
    }
    if (/^\*\*.*/.test(rawQuery)) {
        regex = /(^_.*)/;
        stripped = rawQuery.replace(/\*\*/, '');
    }
    return { regex, stripped };
}

function searchQuickItem<T extends { name: string }>(items: T[], word = '') {
    if (word.length < 2) return []

    const { regex, stripped } = getEquipmentSearchRegex(word);

    const match = (search = '', fullWord = '') =>
        fullWord.toLowerCase().replaceAll(' ', '')
            .includes(search.toLowerCase().replaceAll(' ', ''))

    const all = items.filter(i => match(stripped, i.name))


    return all.filter(i => !regex.test(i.name));
}

function onQuickAddChange(e: { target: EventTarget | null }) {
    if (!(e.target instanceof HTMLInputElement)) return;
    const deviceItems = tables.concat(videoDevices, microphones, chairs, displays, boxes, stageFloors, rooms)
        .filter(item => !item.retired);

    const libraryEntries = (_customItemQuickAddRecordsCache || [])
        .filter(Boolean)
        .map(record => ({
            id: typeof record.customItemBaseId === 'string' ? record.customItemBaseId : '',
            name: VRC.state.customItemLibrary.getRecordName(record),
            record,
            kind: 'library' as const,
        }))
        .filter(entry => entry.name.trim());

    /* Library entries go FIRST so user-curated templates rank above shipped devices for the same search term. */
    const allItems = [
        ...libraryEntries,
        ...deviceItems.map(device => ({ id: device.id, name: device.name, device, kind: 'catalog' as const })),
    ];

    const word = e.target.value;
    let matches = searchQuickItem(allItems, word);

    /* Room sub-mode: can't insert a Room Part inside a room. */
    if (isRoomSubMode()) {
        matches = matches.filter(m => m && !isRoomPart(m.id));
    }

    const gallery = document.querySelector('.quick-dialog .gallery');
    if (!gallery) return;

    gallery.innerHTML = '';
    matches.forEach(m => {

        if (m.kind === 'library') {
            /* Library customItem tile via shared buildCustomItemTile() (identical to the sidebar pill); 'insertCenter' = click-to-insert, drag disabled. */
            gallery.appendChild(buildCustomItemTile(m.record, { onClick: 'insertCenter' }));
            return;
        }

        const btnItem = document.createElement('button');

        /* Standard device tile (unchanged from the original handler). */
        const parentGroup = allDeviceTypes[m.id]?.parentGroup;

        const img = m.device.frontImage || m.device.topImage;
        if (typeof img === 'string' && img) {
            const i = document.createElement('img');
            i.src = VRC.items.imageUrl(img);
            i.draggable = false;
            btnItem.appendChild(i);
            i.id = `${parentGroup}-${m.id}-img`;
        }
        const label = document.createElement('label');
        label.innerText = m.name?.slice(0, 30);
        btnItem.title = `${m.name} - Tap to add to room`;
        btnItem.appendChild(label);



        btnItem.classList.add('flexItems');
        btnItem.classList.add('equipmentItemOnMenu');
        btnItem.id = `${parentGroup}-${m.device.data_deviceid}-div`;
        btnItem.draggable = false;

        if (allDeviceTypes[m.id] && allDeviceTypes[m.id].newItem === true) {
            let newBadgeDiv = document.createElement("div");
            newBadgeDiv.classList.add('newBadge');
            newBadgeDiv.innerText = 'New';
            btnItem.appendChild(newBadgeDiv);
        }

        btnItem.onclick = () => {
            const { roomWidth, roomLength } = roomObj.room;

            const attrs = { x: 0, y: 0 };
            let b; /* boundary */
            b = roomObj.unit === 'feet' ? 0.6 : 0.2;

            if (quickAddMouse.x > -b && quickAddMouse.x < (Number(roomWidth) + b) && quickAddMouse.y > -b && quickAddMouse.y < (Number(roomLength) + b)) {
                attrs.x = quickAddMouse.x;
                attrs.y = quickAddMouse.y;
            } else {
                attrs.x = Number(roomWidth) / 2;
                attrs.y = Number(roomLength) / 2;
            }

            insertItemFromMenu(m.id, attrs);

            toggleQuickAdd(false);

        }


        gallery.appendChild(btnItem);
    })

    if (!matches.length) {
        const msg = word.length > 1 ? 'No matching object found.' : 'Type at least 2 characters.'
        gallery.innerHTML = `<i>${msg}</i>`;
    }
}

function onQuickInputKey(event: KeyboardEvent) {
    if (event.key === 'Enter') {
        const first = document.querySelector<HTMLButtonElement>('.quick-dialog button');
        if (first) {
            first.click();
        }
    }
    else if (event.key === 'Escape') {
        toggleQuickAdd(false);
    }
}
