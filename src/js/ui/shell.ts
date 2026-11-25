/* Browser controls, sidebar visibility and scrolling. */

function blurRoom(): void {
    const blurryDiv = document.getElementById('scroll-container');
    if (!blurryDiv) return;
    blurryDiv.classList.add('my-blurred-div');

    setTimeout(() => {
        blurryDiv.classList.remove('my-blurred-div');
    }, 500);
}

function windowResizeEvent(): void {
    window.addEventListener('resize', windowResizeEventName);
}

function update(): void {
    /* Zoomed into a Room Part the width/length inputs show the PART's dims — writing them back would resize the floor. */
    if (!isActiveRoomPart) {
        roomObj.room.roomWidth = getNumberValue('roomWidth');
        roomObj.room.roomLength = getNumberValue('roomLength');
        /* roomHeight is written inside updateRoomDetails() (single writer). */
    }

    updateRoomDetails();
    drawRoom(true);
    makeButtonsVisible();
}

function redirectToCollabExpereince(): void {
    if (location.href.match(/^https:\/\/www\.collabexperience\.com/)) {
        let redirectUrl = location.href;
        window.location.href = redirectUrl.replace(/^https:\/\/www\.collabexperience\.com/, 'https://collabexperience.com');
    }
}

function getNumberValue(id: string): number {
    const element = document.getElementById(id);
    return element instanceof HTMLInputElement ? parseFloat(element.value) : Number.NaN;
}

function makeButtonsVisible(): void {
    const roomOsMessage = document.getElementById('RoomOSmessage');
    const downloadButtons = document.getElementById('downloadButtons');

    if (mobileDevice === 'RoomOS') {

        roomOsMessage?.setAttribute('style', 'visibility: visible;');
        if (downloadButtons instanceof HTMLElement) downloadButtons.style.display = 'none';
        roomOsMessage?.setAttribute('style', 'visibility: visible;');
        testiFrame = true;
    }
    else if (qrCodeButtonsVisible === true || mobileDevice === 'Tesla') {
        roomOsMessage?.setAttribute('style', 'visibility: visible;');
        downloadButtons?.setAttribute('style', 'visibility: visible;');
    }
    else {
        downloadButtons?.setAttribute('style', 'visibility: visible;');
        if (roomOsMessage instanceof HTMLElement) roomOsMessage.style.display = 'none';
    }

    if (testiFrame) {
        const workspaceButton = document.getElementById('btnModalWorkspace');
        if (workspaceButton instanceof HTMLElement) workspaceButton.style.display = '';
    }
}

function openTab(evt: Event, tabName: string): void {
    document.querySelectorAll<HTMLElement>(".tabcontent").forEach(element => element.style.display = "none");
    document.querySelectorAll<HTMLElement>(".tablinks").forEach(element => {
        element.className = element.className.replace(" active", "");
    });

    /* Show tab (display:flex keeps sub-tab layout per CSS .tabcontent). */
    const tab = document.getElementById(tabName);
    const activeTab = evt.currentTarget;
    if (tab instanceof HTMLElement) tab.style.display = "flex";

    if (activeTab instanceof HTMLElement) activeTab.className += " active";

    resetBackgroundImageFloorSettings();
    updateAllScrollHints();

    if (tabName === 'Insert') {
        const scrollArea = document.getElementById('equipmentScrollArea');
        if (scrollArea) scrollArea.dispatchEvent(new Event('scroll'));
    }
}

function openSubTab2(evt: Event, tabName: string): void {
    /* Scoped to the clicked bar's tabcontent so Room-tab switching can't hide
     * #ItemDetails (which keeps .subtabcontent2 for styling and scroll hints
     * but sits in #Item, where the sub-tab bar was removed). */
    let i, tabcontent, tablinks;
    const activeTab = evt.currentTarget;
    const scope = activeTab instanceof HTMLElement ? activeTab.closest('.tabcontent') || document : document;
    scope.querySelectorAll<HTMLElement>(".subtabcontent2").forEach(element => element.style.display = "none");
    scope.querySelectorAll<HTMLElement>(".subtablinks2").forEach(element => {
        element.className = element.className.replace(" active", "");
    });

    const tab = document.getElementById(tabName);
    if (tab instanceof HTMLElement) tab.style.display = "block";
    if (activeTab instanceof HTMLElement) activeTab.className += " active";

    if (tabName === 'SettingDetails') {
        syncMultiRoomFloorPlanModeToggle();
    }

    resetBackgroundImageFloorSettings();
    updateAllScrollHints();

}

function openTabBottom(evt: Event, tabName: string): void {
    document.querySelectorAll<HTMLElement>(".tabcontent2").forEach(element => element.style.display = "none");
    document.querySelectorAll<HTMLElement>(".tablinks2").forEach(element => {
        element.className = element.className.replace(" active", "");
    });

    const tab = document.getElementById(tabName);
    const activeTab = evt.currentTarget;
    if (tab instanceof HTMLElement) tab.style.display = "block";
    if (activeTab instanceof HTMLElement) activeTab.className += " active";
}

function closeAllMenus(): void {
    let attributeTypeArray = ['hasMic', 'hasCamera', 'hasDisplay', 'hasSpeaker'];
    attributeTypeArray.forEach((attributeType) => {
        let menu = document.getElementById(`deviceMenu-${attributeType}`);
        if (menu) menu.remove();
    });

}

function closeDeviceMenu(attributeType: string): void {
    const menu = document.getElementById(`deviceMenu-${attributeType}`);
    if (menu) { menu.remove(); }
}

function closeOpenSidebar(tabToOpen?: string): void {

    let closeOpenMenu = document.getElementById('closeOpenMenu');
    const openSideBarBtn = document.getElementById('openSideBarBtn');
    let sideBar = document.getElementById('sidebar');
    let openSidebarDiv = document.getElementById('openSideBar');
    let containerRoomSvg = document.getElementById('ContainerRoomSvg');
    if (!(sideBar instanceof HTMLElement) || !(openSidebarDiv instanceof HTMLElement)) return;
    if (sideBar.style.display === 'none') {
        const restoreFocus = document.activeElement === openSideBarBtn;
        sideBar.style.display = '';
        openSidebarDiv.style.display = 'none';
        if (restoreFocus) closeOpenMenu?.focus();
        //  containerRoomSvg.style.paddingLeft = '';


    } else {
        const restoreFocus = document.activeElement === closeOpenMenu;
        sideBar.style.display = 'none';
        openSidebarDiv.style.display = '';
        if (restoreFocus) openSideBarBtn?.focus();
        //  containerRoomSvg.style.paddingLeft = '0px';

    }

    if (tabToOpen) {

        document.getElementById(tabToOpen)?.click();

    }

    // const width = window.innerWidth || document.documentElement.clientWidth || document.body.clientWidth;

    const header = document.getElementById('ContainerHeader');
    const width = header instanceof HTMLElement ? header.offsetWidth : 0;

    if (width > 900) {
        windowResizeEventName();
    }


}

function removeElementsByClass(className: string): void {
    const removeDivs = document.getElementsByClassName(className)

    Array.from(removeDivs).forEach(removeDiv => {
        removeDiv.remove();
    });
}

function isPanelOverflowing(panel: HTMLElement): boolean {
    return panel.scrollHeight - panel.clientHeight > SCROLL_HINT_OVERFLOW_SLOP_PX;
}

function isPanelAtBottom(panel: HTMLElement): boolean {
    return panel.scrollTop + panel.clientHeight
        >= panel.scrollHeight - SCROLL_HINT_OVERFLOW_SLOP_PX;
}

function updateScrollHintForPanel(panel: Element): void {
    if (!(panel instanceof HTMLElement)) return;
    const show = isPanelOverflowing(panel) && !isPanelAtBottom(panel);
    panel.classList.toggle('hasScrollHint', show);
}

function updateAllScrollHints(): void {
    document
        .querySelectorAll(SCROLL_HINT_PANEL_SELECTOR)
        .forEach(updateScrollHintForPanel);
}

function initScrollHints(): void {
    document
        .querySelectorAll(SCROLL_HINT_PANEL_SELECTOR)
        .forEach((panel) => {
            if (!(panel instanceof HTMLElement)) return;
            if (panel.dataset.scrollHintInit === '1') return;
            panel.dataset.scrollHintInit = '1';

            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'scrollHintBtn';
            btn.title = 'Scroll down';
            btn.setAttribute('aria-label', 'Scroll down');
            btn.innerHTML = '<i class="icon icon-arrow-down-bold"></i>';
            btn.addEventListener('click', () => {
                panel.scrollBy({
                    top: Math.round(panel.clientHeight * SCROLL_HINT_PAGE_FRACTION),
                    behavior: 'smooth'
                });
            });
            panel.appendChild(btn);

            const update = () => updateScrollHintForPanel(panel);
            panel.addEventListener('scroll', update, { passive: true });
            if (typeof ResizeObserver !== 'undefined') {
                new ResizeObserver(update).observe(panel);
            }
        });

    updateAllScrollHints();
}

/* returns the type of object. Similar to typeof but more specific on objects */
function type(value: unknown): string {
    if (value === null) {
        return "null";
    }
    const baseType = typeof value;
    /* Primitive types */
    if (!["object", "function"].includes(baseType)) {
        return baseType;
    }

    /* Symbol.toStringTag often specifies the "display name" of the
     object's class. It's used in Object.prototype.toString(). */
    /* If it's a function whose source code starts with the "class" keyword */
    if (
        baseType === "function" &&
        Function.prototype.toString.call(value).startsWith("class")
    ) {
        return "class";
    }

    /* The name of the constructor; for example `Array`, `GeneratorFunction`, `Number`, `String`, `Boolean` or `MyCustomClass` */
    return Object.prototype.toString.call(value).slice(8, -1) || baseType;
}
