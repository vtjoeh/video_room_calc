/* Browser controls, sidebar visibility and scrolling. */

function blurRoom() {
    let blurryDiv = document.getElementById('scroll-container');
    blurryDiv.classList.add('my-blurred-div');

    setTimeout(() => {
        blurryDiv.classList.remove('my-blurred-div');
    }, 500);
}

function windowResizeEvent() {
    window.addEventListener('resize', windowResizeEventName);
}

function update() {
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

function redirectToCollabExpereince() {
    if (location.href.match(/^https:\/\/www\.collabexperience\.com/)) {
        let redirectUrl = location.href;
        window.location.href = redirectUrl.replace(/^https:\/\/www\.collabexperience\.com/, 'https://collabexperience.com');
    }
}

function getNumberValue(id) {
    return parseFloat(document.getElementById(id).value);
}

function makeButtonsVisible() {

    if (mobileDevice === 'RoomOS') {

        document.getElementById('RoomOSmessage').setAttribute('style', 'visibility: visible;');
        document.getElementById('downloadButtons').style.display = 'none';
        document.getElementById('RoomOSmessage').setAttribute('style', 'visibility: visible;');
        testiFrame = true;
    }
    else if (qrCodeButtonsVisible == true || mobileDevice === 'Tesla') {
        document.getElementById('RoomOSmessage').setAttribute('style', 'visibility: visible;');
        document.getElementById('downloadButtons').setAttribute('style', 'visibility: visible;');
    }
    else {
        document.getElementById('downloadButtons').setAttribute('style', 'visibility: visible;');
        document.getElementById('RoomOSmessage').style.display = 'none';
    }

    if (testiFrame) {
        document.getElementById('btnModalWorkspace').style.display = '';
    }
}

function openTab(evt, tabName) {
    let i, tabcontent, tablinks;
    tabcontent = document.getElementsByClassName("tabcontent");
    for (i = 0; i < tabcontent.length; i++) {
        tabcontent[i].style.display = "none";
    }

    tablinks = document.getElementsByClassName("tablinks");
    for (i = 0; i < tablinks.length; i++) {
        tablinks[i].className = tablinks[i].className.replace(" active", "");
    }

    /* Show tab (display:flex keeps sub-tab layout per CSS .tabcontent). */
    document.getElementById(tabName).style.display = "flex";

    evt.currentTarget.className += " active";

    resetBackgroundImageFloorSettings();
    updateAllScrollHints();

    if (tabName === 'Insert') {
        const scrollArea = document.getElementById('equipmentScrollArea');
        if (scrollArea) scrollArea.dispatchEvent(new Event('scroll'));
    }
}

function openSubTab2(evt, tabName) {
    /* Scoped to the clicked bar's tabcontent so Room-tab switching can't hide
     * #ItemDetails (which keeps .subtabcontent2 for styling and scroll hints
     * but sits in #Item, where the sub-tab bar was removed). */
    let i, tabcontent, tablinks;
    const scope = (evt && evt.currentTarget && evt.currentTarget.closest('.tabcontent')) || document;
    tabcontent = scope.getElementsByClassName("subtabcontent2");
    for (i = 0; i < tabcontent.length; i++) {
        tabcontent[i].style.display = "none";
    }

    tablinks = scope.getElementsByClassName("subtablinks2");
    for (i = 0; i < tablinks.length; i++) {
        tablinks[i].className = tablinks[i].className.replace(" active", "");
    }

    document.getElementById(tabName).style.display = "block";

    evt.currentTarget.className += " active";

    if (tabName === 'SettingDetails') {
        syncMultiRoomFloorPlanModeToggle();
    }

    resetBackgroundImageFloorSettings();
    updateAllScrollHints();

}

function openTabBottom(evt, tabName) {
    let i, tabcontent, tablinks;
    tabcontent = document.getElementsByClassName("tabcontent2");
    for (i = 0; i < tabcontent.length; i++) {
        tabcontent[i].style.display = "none";
    }

    tablinks = document.getElementsByClassName("tablinks2");
    for (i = 0; i < tablinks.length; i++) {
        tablinks[i].className = tablinks[i].className.replace(" active", "");
    }

    document.getElementById(tabName).style.display = "block";

    evt.currentTarget.className += " active";
}

function closeAllMenus() {
    let attributeTypeArray = ['hasMic', 'hasCamera', 'hasDisplay', 'hasSpeaker'];
    attributeTypeArray.forEach((attributeType) => {
        let menu = document.getElementById(`deviceMenu-${attributeType}`);
        if (menu) menu.remove();
    });

}

function closeDeviceMenu(attributeType) {
    const menu = document.getElementById(`deviceMenu-${attributeType}`);
    if (menu) { menu.remove(); }
}

function closeOpenSidebar(tabToOpen) {

    let closeOpenMenu = document.getElementById('closeOpenMenu');
    const openSideBarBtn = document.getElementById('openSideBarBtn');
    let sideBar = document.getElementById('sidebar');
    let openSidebarDiv = document.getElementById('openSideBar');
    let containerRoomSvg = document.getElementById('ContainerRoomSvg');
    if (sideBar.style.display === 'none') {
        const restoreFocus = document.activeElement === openSideBarBtn;
        sideBar.style.display = '';
        openSidebarDiv.style.display = 'none';
        if (restoreFocus) closeOpenMenu.focus();
        //  containerRoomSvg.style.paddingLeft = '';


    } else {
        const restoreFocus = document.activeElement === closeOpenMenu;
        sideBar.style.display = 'none';
        openSidebarDiv.style.display = '';
        if (restoreFocus) openSideBarBtn.focus();
        //  containerRoomSvg.style.paddingLeft = '0px';

    }

    if (tabToOpen) {

        document.getElementById(tabToOpen).click();

    }

    // const width = window.innerWidth || document.documentElement.clientWidth || document.body.clientWidth;

    const width = document.getElementById('ContainerHeader').offsetWidth;

    if (width > 900) {
        windowResizeEventName();
    }


}

function removeElementsByClass(className) {
    const removeDivs = document.getElementsByClassName(className)

    Array.from(removeDivs).forEach(removeDiv => {
        removeDiv.remove();
    });
}

function isPanelOverflowing(panel) {
    return panel.scrollHeight - panel.clientHeight > SCROLL_HINT_OVERFLOW_SLOP_PX;
}

function isPanelAtBottom(panel) {
    return panel.scrollTop + panel.clientHeight
        >= panel.scrollHeight - SCROLL_HINT_OVERFLOW_SLOP_PX;
}

function updateScrollHintForPanel(panel) {
    const show = isPanelOverflowing(panel) && !isPanelAtBottom(panel);
    panel.classList.toggle('hasScrollHint', show);
}

function updateAllScrollHints() {
    document
        .querySelectorAll(SCROLL_HINT_PANEL_SELECTOR)
        .forEach(updateScrollHintForPanel);
}

function initScrollHints() {
    document
        .querySelectorAll(SCROLL_HINT_PANEL_SELECTOR)
        .forEach((panel) => {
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
function type(value) {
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
    const tag = value[Symbol.toStringTag];
    if (typeof tag === "string") {
        return tag;
    }

    /* If it's a function whose source code starts with the "class" keyword */
    if (
        baseType === "function" &&
        Function.prototype.toString.call(value).startsWith("class")
    ) {
        return "class";
    }

    /* The name of the constructor; for example `Array`, `GeneratorFunction`, `Number`, `String`, `Boolean` or `MyCustomClass` */
    const className = value.constructor.name;
    if (typeof className === "string" && className !== "") {
        return className;
    }

    /*  At this point there's no robust way to get the type of value, so we use the base implementation. */
    return baseType;
}
