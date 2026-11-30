/* Workspace Designer split view controls and sizing. */

var splitViewState: SplitViewRuntimeState = {
    isActive: false,
    isDragging: false,
    rightWidthPct: 0,
    iframeLoaded: false
};

let SPLIT_VIEW_CLOSE_PCT = 12;
let SPLIT_VIEW_MIN_PCT = 25;
let SPLIT_VIEW_MAX_PCT = 75;
let SPLIT_VIEW_FULL_PCT = 88;
let SPLIT_VIEW_DEFAULT_PCT = 33;

function customSplitView(): void {
    const dlg = document.getElementById('dialogCustomSplitView');
    const input = document.getElementById('customSplitViewInput');
    if (!(dlg instanceof HTMLDialogElement) || !(input instanceof HTMLInputElement)) return;
    dlg.showModal();
    setTimeout(() => { input.focus(); }, 0);
}

function confirmCustomSplitViewFromDialog(): void {
    const input = document.getElementById('customSplitViewInput');
    if (!(input instanceof HTMLInputElement)) return;
    const value = parseInt(input.value, 10);
    if (value >= 25 && value <= 100) {
        copyLinkToClipboard(value);
        const dlg = document.getElementById('dialogCustomSplitView');
        if (dlg instanceof HTMLDialogElement) dlg.close();
    } else {
        alert('Please enter a number 25-100');
    }
}

/* Makes an html element draggable. If the element has an ID of {element.id}-dragger, use the that -dragger element as the part to drag, otherwise make the whole element draggable. Works on touch devices too. */
function dragElement(element: HTMLElement): void {
    let pos1 = 0, pos2 = 0, pos3 = 0, pos4 = 0;
    const dragger = document.getElementById(element.id + "-dragger");

    if (dragger) {
        dragger.onmousedown = dragMouseDown;
        dragger.ontouchstart = dragTouchStart;
    } else {
        element.onmousedown = dragMouseDown;
        element.ontouchstart = dragTouchStart;
    }

    function dragMouseDown(e: MouseEvent): void {
        e.preventDefault();
        pos3 = e.clientX;
        pos4 = e.clientY;
        document.onmouseup = closeDragElement;
        document.onmousemove = elementDrag;
        element.style.boxShadow = 'var(--vrc-shadow-2)';
    }

    function dragTouchStart(e: TouchEvent): void {
        e.preventDefault();
        const touch = e.touches[0];
        pos3 = touch.clientX;
        pos4 = touch.clientY;
        document.ontouchend = closeDragElement;
        document.ontouchmove = elementTouchDrag;
        element.style.boxShadow = 'var(--vrc-shadow-2)';
    }

    function elementDrag(e: MouseEvent): void {
        e.preventDefault();
        pos1 = pos3 - e.clientX;
        pos2 = pos4 - e.clientY;
        pos3 = e.clientX;
        pos4 = e.clientY;
        moveElement();
    }

    function elementTouchDrag(e: TouchEvent): void {
        e.preventDefault();
        const touch = e.touches[0];
        pos1 = pos3 - touch.clientX;
        pos2 = pos4 - touch.clientY;
        pos3 = touch.clientX;
        pos4 = touch.clientY;
        moveElement();
    }

    function moveElement() {
        let elementTop = (element.offsetTop - pos2);
        let elementLeft = (element.offsetLeft - pos1);

        let boundRect = element.getBoundingClientRect();

        if (elementTop < 0) {
            elementTop = 0;
        }

        if (elementTop > window.innerHeight - 40) {
            elementTop = window.innerHeight - 40;
        }

        if (elementLeft < (0 - boundRect.width + 50)) {
            elementLeft = (0 - boundRect.width + 50);
        }

        if (elementLeft > window.innerWidth - 150) {
            elementLeft = window.innerWidth - 150;
        }

        element.style.top = elementTop + 'px';
        element.style.left = elementLeft + 'px';
        element.style.boxShadow = 'var(--vrc-shadow-2)';
    }

    function closeDragElement() {
        document.onmouseup = null;
        document.onmousemove = null;
        document.ontouchend = null;
        document.ontouchmove = null;
    }

}

function floatingWorkspaceResize(size: 'fullScreen' | 'slideOver' | 'pip'): void {

    const fullScreenButton = document.getElementById('floatingWorkspaceBtnFullScreen');
    const pipButton = document.getElementById('floatingWorkspaceBtnPip');
    const slideOverButton = document.getElementById('floatingWorkspaceBtnSlideOver');
    const workspace = document.getElementById('floatingWorkspace');
    if (!fullScreenButton || !pipButton || !slideOverButton || !workspace) return;

    fullScreenButton.style.borderStyle = 'hidden';
    pipButton.style.borderStyle = 'hidden';
    slideOverButton.style.borderStyle = 'hidden';

    if (size === 'fullScreen') {
        workspace.style.left = 0 + 'px';
        fullScreenButton.style.borderStyle = '';
        workspace.style.top = 0 + 'px';
        workspace.style.width = '100%';
        workspace.style.height = '100%';
    }
    else if (size === 'slideOver') {
        slideOverButton.style.borderStyle = '';
        workspace.style.left = window.innerWidth * 0.595 + 'px';
        workspace.style.top = '1%';
        workspace.style.width = window.innerWidth * 0.4 + 'px';
        workspace.style.height = '98%';
    }
    else if (size === 'pip') {
        pipButton.style.borderStyle = '';
        workspace.style.left = (window.innerWidth * 3 / 4 - 10) + 'px';
        workspace.style.top = (window.innerHeight * 1 / 2 + 70) + 'px';
        workspace.style.width = (window.innerWidth * .25) + 'px';
        workspace.style.height = (window.innerHeight * .25) + 'px';
    }

}

function splitViewOpen(desiredPct?: number, forceExact?: boolean): void {

    if (splitViewState.isActive && splitViewState.rightWidthPct > 0) {
        splitViewClose();
        return;
    }
    splitViewState.isActive = true;

    const toggleLabel = document.getElementById('txtOpenWorkspaceDesigner');
    if (toggleLabel) toggleLabel.innerText = "Toggle Workspace Designer";

    let container = document.getElementById('splitViewContainer');
    let reopenTab = document.getElementById('splitViewReopenTab');

    let right = document.getElementById('splitViewRight');

    if (mobileDevice === 'RoomOS' && right) {
        right.style.borderRightColor = 'black';
        right.style.borderRightStyle = 'solid';
        right.style.borderRightWidth = '25px';
    }

    if (container) { container.style.display = 'flex'; }
    if (reopenTab) { reopenTab.style.display = 'none'; }


    if (typeof desiredPct === 'number' && Number.isFinite(desiredPct)) {
        splitViewSetWidth(desiredPct, forceExact === true);
    } else if (window.innerWidth < 800) {
        splitViewSetWidth(100);
    } else {
        splitViewSetWidth(SPLIT_VIEW_DEFAULT_PCT);
    }
}

/* splitViewToggle(): called by ctrl-3 / ctrl-w. Opens if closed, closes if open. */
function splitViewToggle(): void {
    if (splitViewState.isActive && splitViewState.rightWidthPct > 0) {
        splitViewClose();
    } else {
        splitViewOpen();
    }
}

/* splitViewClose(): hides the panel, resets widths.
    fromDrag=false (Preview toggle) hides it completely. */
function splitViewClose(fromDrag = false): void {
    let container = document.getElementById('splitViewContainer');

    let expandBtn = document.getElementById('splitViewExpandBtn');

    let reopenTab = document.getElementById('splitViewReopenTab');

    if (container) { container.style.display = 'none'; }
    if (expandBtn) { expandBtn.style.display = 'none'; }

    let header = document.getElementById('ContainerHeader');
    if (header) { header.style.width = ''; }
    /* Reset body content constraint */
    document.body.style.maxWidth = '';


    /* show reopen tab only when drag-closed */
    if (fromDrag) {
        if (reopenTab) { reopenTab.style.display = 'flex'; }
    } else {
        if (reopenTab) { reopenTab.style.display = 'none'; }
    }
    splitViewState.isActive = false;

    const toggleLabel = document.getElementById('txtOpenWorkspaceDesigner');
    if (toggleLabel) toggleLabel.innerText = "Open Workspace Designer";

    splitViewState.rightWidthPct = 0;

    if (typeof windowResizeEventName === 'function') { windowResizeEventName(); }
    splitViewUpdateBreakpointClasses();

}

/* splitViewSetWidth(pct, forceExact): sets right-panel width with snap rules.
   pct < 25  → close
   pct 25-75 → keep value
   pct > 75  → fullscreen (100%)
   Loads the iframe on the first non-zero call.
*/
function splitViewSetWidth(pct: number, forceExact = false): void {
    if (forceExact === true) {
        if (!Number.isFinite(pct)) { return; }
        if (pct < 1) { splitViewClose(true); return; }
        if (pct > 100) { pct = 100; }
    } else {
        /* Apply snap zones on explicit set (e.g. restore button at 50%) */
        if (pct < SPLIT_VIEW_CLOSE_PCT) { splitViewClose(true); return; }
        if (pct < SPLIT_VIEW_MIN_PCT) { pct = SPLIT_VIEW_MIN_PCT; }
        if (pct > SPLIT_VIEW_FULL_PCT) { pct = 100; }
        else if (pct > SPLIT_VIEW_MAX_PCT) { pct = SPLIT_VIEW_MAX_PCT; }
    }


    splitViewState.rightWidthPct = pct;

    let container = document.getElementById('splitViewContainer');
    let right = document.getElementById('splitViewRight');
    let expandBtn = document.getElementById('splitViewExpandBtn');
    let reopenTab = document.getElementById('splitViewReopenTab');
    let leftPct = 100 - pct;

    if (container) { container.style.display = 'flex'; }
    if (reopenTab) { reopenTab.style.display = 'none'; } /* hide reopen tab while open */

    /* Set left pane + right panel widths */
    let left = document.getElementById('splitViewLeft');
    if (left) { left.style.width = 'calc(' + leftPct + '% - 10px)'; }
    if (right) { right.style.width = pct + '%'; }
    let header = document.getElementById('ContainerHeader');
    if (header) { header.style.width = leftPct + '%'; }
    /* Constrain body content width so sidebar/canvas reflow properly */
    document.body.style.maxWidth = leftPct + '%';

    if (!splitViewState.iframeLoaded) loadSplitViewIframe();

    if (expandBtn) { expandBtn.style.display = (pct === 100) ? 'flex' : 'none'; }
    splitViewState.isActive = true;
    /* switch label text at 100% */
    let labelFull = document.getElementById('splitViewLabelFull');
    let labelShort = document.getElementById('splitViewLabelShort');
    let labelVRC = document.getElementById('splitViewLabelVRC');
    if (pct === 100 && window.innerWidth > 500) {
        if (labelFull) { labelFull.style.display = 'none'; }
        if (labelShort) { labelShort.style.display = 'none'; }
        if (labelVRC) { labelVRC.style.display = 'inline'; }
    } else {
        if (labelVRC) { labelVRC.style.display = 'none'; }
        if (labelFull) { labelFull.style.display = ''; }
        if (labelShort) { labelShort.style.display = ''; }
    }

    /* Canvas resize: redraw room after width change */
    if (typeof windowResizeEventName === 'function') { windowResizeEventName(); }

    splitViewUpdateBreakpointClasses();

}

/* splitViewInitDragBar(): attaches mouse/touch events to the bar.
   Called once from DOMContentLoaded.
   IMPORTANT: mousemove and mouseup are on window at CAPTURE phase so they
   fire before Konva.js canvas listeners can swallow them during drag. */
function splitViewInitDragBar(): void {
    let bar = document.getElementById('splitViewBar');
    if (!bar) { return; }

    /* ── Mouse ── */
    bar.addEventListener('mousedown', function (e: MouseEvent) {
        e.preventDefault();
        e.stopPropagation();
        splitViewState.isDragging = true;
        bar.classList.add('dragging');
        document.body.style.cursor = 'col-resize';
        document.body.style.userSelect = 'none';
        /* Disable iframe pointer-events so mouse can leave the bar area */
        let iframe = document.getElementById('splitViewIframe');
        if (iframe) { iframe.style.pointerEvents = 'none'; }
    });

    /* Capture phase on window — fires before Konva canvas handlers */
    window.addEventListener('mousemove', function (e: MouseEvent) {
        if (!splitViewState.isDragging) { return; }
        e.preventDefault();
        splitViewApplyDrag(e.clientX);
    }, true);

    window.addEventListener('mouseup', function (_e: MouseEvent) {
        if (!splitViewState.isDragging) { return; }
        splitViewState.isDragging = false;
        bar.classList.remove('dragging');
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
        let iframe = document.getElementById('splitViewIframe');
        if (iframe) { iframe.style.pointerEvents = ''; }
        splitViewSnapOnRelease();
    }, true);

    /* ── Touch (iPad / touchscreen Mac) ── */
    bar.addEventListener('touchstart', function (e: TouchEvent) {
        if (e.touches.length !== 1) { return; }
        e.preventDefault();   /* stops scroll and long-press */
        e.stopPropagation();
        splitViewState.isDragging = true;
        bar.classList.add('dragging');
    }, { passive: false, capture: true });

    window.addEventListener('touchmove', function (e: TouchEvent) {
        if (!splitViewState.isDragging || e.touches.length !== 1) { return; }
        e.preventDefault();
        splitViewApplyDrag(e.touches[0].clientX);
    }, { passive: false, capture: true });

    window.addEventListener('touchend', function (_e: TouchEvent) {
        if (!splitViewState.isDragging) { return; }
        splitViewState.isDragging = false;
        bar.classList.remove('dragging');
        splitViewSnapOnRelease();
    }, { passive: true, capture: true });
}

/* splitViewApplyDrag(clientX): updates pane widths and vrcWrapper live. */
function splitViewApplyDrag(clientX: number): void {
    let totalW = window.innerWidth;
    let rightPx = totalW - clientX;
    let rightPct = Math.max(0, Math.min(100, (rightPx / totalW) * 100));
    let leftPct = 100 - rightPct;

    splitViewState.rightWidthPct = rightPct;

    let left = document.getElementById('splitViewLeft');
    let right = document.getElementById('splitViewRight');


    if (left) { left.style.width = 'calc(' + leftPct + '% - 10px)'; }
    if (right) { right.style.width = rightPct + '%'; }

    /*  set header width directly */
    let header = document.getElementById('ContainerHeader');
    if (header) { header.style.width = leftPct + '%'; }
    /* Constrain body content width so sidebar/canvas reflow during drag */
    document.body.style.maxWidth = leftPct + '%';

    let expandBtn = document.getElementById('splitViewExpandBtn');
    if (expandBtn) { expandBtn.style.display = (rightPct >= 98) ? 'flex' : 'none'; }

    splitViewUpdateBreakpointClasses();

}

/* splitViewSnapOnRelease(): applies new snap zones on mouseup/touchend. */
function splitViewSnapOnRelease(): void {
    let pct = splitViewState.rightWidthPct;
    let right = document.getElementById('splitViewRight');
    let left = document.getElementById('splitViewLeft');

    /* Brief CSS transition for snap animation on both panels */
    if (right) { right.style.transition = 'width 0.15s ease'; }
    if (left) { left.style.transition = 'width 0.15s ease'; }
    setTimeout(function () {
        if (right) { right.style.transition = ''; }
        if (left) { left.style.transition = ''; }
    }, 200);

    /* New snap zones:                                          */
    /*   0  – 12%  → close                                     */
    /*   12 – 25%  → snap to 25%                               */
    /*   25 – 75%  → stay at value                             */
    /*   75 – 88%  → snap to 75%                               */
    /*   88 – 100% → snap to 100%                              */
    if (pct < SPLIT_VIEW_CLOSE_PCT) {
        splitViewClose(true);  /* fromDrag=true shows reopen tab */
    } else if (pct < SPLIT_VIEW_MIN_PCT) {
        splitViewSetWidth(SPLIT_VIEW_MIN_PCT);
    } else if (pct > SPLIT_VIEW_FULL_PCT) {
        splitViewSetWidth(100);
    } else if (pct > SPLIT_VIEW_MAX_PCT) {
        splitViewSetWidth(SPLIT_VIEW_MAX_PCT);
    } else {
        splitViewSetWidth(Math.round(pct));
    }
}

/* responsive breakpoint classes on body     */
/* Mirrors @media breakpoints based on actual content width during split    */
/* view. Called from splitViewSetWidth, splitViewApplyDrag, splitViewClose.  */
function splitViewUpdateBreakpointClasses(): void {
    let bodyEl = document.body;
    if (!splitViewState.isActive || splitViewState.rightWidthPct <= 0) {
        bodyEl.classList.remove('svBp900', 'svBp783', 'svBp650', 'svBp405');
        return;
    }
    /* Use the header width as proxy for available content width */
    let header = document.getElementById('ContainerHeader');
    let leftPxWidth = header ? header.offsetWidth : window.innerWidth;


    bodyEl.classList.toggle('svBp900', leftPxWidth <= 1050);
    bodyEl.classList.toggle('svBp783', leftPxWidth <= 800);
    bodyEl.classList.toggle('svBp650', leftPxWidth <= 665);
    bodyEl.classList.toggle('svBp405', leftPxWidth <= 455);
}
