/* Common dialogs, action menus and status messages. */

/* shows an undo dialog and adds a delay on undo / redo on RoomOS devices */
function showUndoRedoRoomOs() {

    let undoTime = 350;


    if (mobileDevice === 'RoomOS') {
        undoTime = 500;
        document.querySelector<HTMLDialogElement>('#dialogUndoRedo')!.style.display = '';
    } else {
        document.querySelector<HTMLDialogElement>('#dialogUndoRedo')!.style.display = 'none';
    }

    document.querySelector<HTMLDialogElement>('#dialogUndoRedo')!.showModal();

    setTimeout(() => {
        document.querySelector<HTMLDialogElement>('#dialogUndoRedo')!.close();
    }, undoTime);
}

function showNewRoomSection(sectionId: string) {
    const showTemplates = sectionId === 'room-templates';
    document.querySelector<HTMLElement>('#room-templates')!.style.display = showTemplates ? '' : 'none'
    document.querySelector<HTMLElement>('#quick-setup')!.style.display = !showTemplates ? 'flex' : 'none'

    document.querySelector<HTMLElement>('#roomTemplateBtn')!.className = showTemplates ? 'buttonHighlight' : '';
    document.querySelector<HTMLElement>('#quickSetupBtn')!.className = !showTemplates ? 'buttonHighlight' : '';

}

function onDialogClick(e: MouseEvent) {
    if (e.target instanceof HTMLDialogElement && dialogPointerDownOnBackdrop) {
        e.target.close()
        closeAllDialogModals();
    }
}

/* PWA + File System Access API → the main button saves in place, so label it "Save File".
 * Re-evaluated every dialog open (not just boot): display-mode media queries can settle
 * late on some PWA launches, which left the label stuck on "Download File". */
function updateDownloadButtonLabelForPwa() {
    const downloadButton = document.getElementById('downloadJSONButton');
    const span = downloadButton ? downloadButton.querySelector('span') : null;
    if (!span) return;
    const isPWA = ['standalone', 'minimal-ui', 'fullscreen', 'window-controls-overlay']
        .some(mode => window.matchMedia('(display-mode: ' + mode + ')').matches)
        || ('standalone' in window.navigator && window.navigator.standalone === true);
    if ('showSaveFilePicker' in window && isPWA) {
        span.innerHTML = span.innerHTML.replace('Download File', 'Save File');
    } else {
        span.innerHTML = span.innerHTML.replace('Save File', 'Download File');
    }
}

function openSaveDialog() {
    updateDownloadButtonLabelForPwa();
    document.querySelector<HTMLDialogElement>('#dialogSave')!.showModal();

    let qrCodeDiv = document.getElementById('qrCode')!;
    if ((mobileDevice === 'RoomOS' || qrCodeAlwaysOn || mobileDevice === 'Tesla')) {

        if (!qrCodeDiv.hasChildNodes()) {
            loadQRCodeScript();
        } else {
            createShareableLink();
        }

    }

}

function openNewRoomDialog() {
    document.querySelector<HTMLInputElement>('#roomWidth2')!.value = String(roomObj.room.roomWidth);
    document.querySelector<HTMLInputElement>('#roomLength2')!.value = String(roomObj.room.roomLength);
    document.querySelector<HTMLInputElement>('#roomName2')!.value = roomObj.name;
    /* "Reload last design" tile only on first dialog open this session. */
    newRoomDialogOpenCount++;
    const populated = ensureTemplatesPopulated();
    /* Defer reload tile until templates replace placeholders. */
    populated.then(() => {
        syncReloadLastDesignButton();
    });
    document.querySelector<HTMLDialogElement>('#newRoomDialog')!.showModal();
}

function closeNewRoomDialog() {
    document.querySelector<HTMLDialogElement>('#newRoomDialog')!.close();
}

function openQuestionDialog() {
    document.querySelector<HTMLDialogElement>('#dialogQuestions')!.showModal();
}

function blockAndMessage(message = 'Please Wait', time = 2000) {
    let dialog = document.querySelector<HTMLDialogElement>('#waitMessageDialog')!;

    dialog.textContent = message;

    dialog.showModal();
    blockKeyActions = true;

    setTimeout(() => {
        dialog.close();
        blockKeyActions = false;
    }, time)

}

/* Optional dontShowAgainKey: shows a "Don't show this again" checkbox; a checked
 * close persists `dontShowAgain~<key>` to localStorage and future calls with the
 * same key skip the dialog entirely. */
function alertDialog(headerHtml: string, mainHtml: string, dontShowAgainKey?: string) {
    let dialogAlertModal = document.querySelector<HTMLDialogElement>('#dialogAlertModal')!;
    let dialogAlertHeader = document.getElementById('dialogAlertHeader')!;
    let dialogAlertMain = document.getElementById('dialogAlertMain')!;

    if (dontShowAgainKey && localStorage.getItem('dontShowAgain~' + dontShowAgainKey) === 'true') {
        return;
    }

    _alertDialogDontShowKey = dontShowAgainKey || null;
    const dontShowRow = document.getElementById('dialogAlertDontShowRow');
    const dontShowCheck = document.querySelector<HTMLInputElement>('#dialogAlertDontShowCheck');
    if (dontShowRow && dontShowCheck) {
        dontShowRow.style.display = dontShowAgainKey ? '' : 'none';
        dontShowCheck.checked = false;
        /* Persist on the change itself — the dialog 'close' event is delivered async and
         * can race a follow-up alertDialog() overwriting the key/checkbox state. */
        dontShowCheck.onchange = () => {
            if (!_alertDialogDontShowKey) return;
            if (dontShowCheck.checked) {
                localStorage.setItem('dontShowAgain~' + _alertDialogDontShowKey, 'true');
            } else {
                localStorage.removeItem('dontShowAgain~' + _alertDialogDontShowKey);
            }
        };
    }

    dialogAlertHeader.innerHTML = headerHtml;
    dialogAlertMain.innerHTML = mainHtml;

    dialogAlertModal.showModal();

}

/* Reusable confirm modal (Cancel / OK). onConfirm runs only when OK is clicked; Cancel / close run onCancel (if given) and never onConfirm. */
function vrcConfirm(headerHtml: string, mainHtml: string, okLabel: string, onConfirm: () => void, onCancel?: () => void) {
    let dialog = document.querySelector<HTMLDialogElement>('#dialogVrcConfirm');
    let header = document.getElementById('dialogVrcConfirmHeader');
    let main = document.getElementById('dialogVrcConfirmMain');
    let okBtn = document.getElementById('dialogVrcConfirmOkBtn');
    let cancelBtn = document.getElementById('dialogVrcConfirmCancelBtn');
    if (!dialog || !header || !main || !okBtn || !cancelBtn) return;

    header.innerHTML = headerHtml || '';
    main.innerHTML = mainHtml || '';
    okBtn.textContent = okLabel || 'OK';

    let settled = false;

    let cleanup = function () {
        okBtn.onclick = null;
        cancelBtn.onclick = null;
        dialog.removeEventListener('close', onClose);
    };

    let onClose = function () {
        if (settled) return;
        settled = true;
        cleanup();
        if (typeof onCancel === 'function') onCancel();
    };

    okBtn.onclick = function () {
        if (settled) return;
        settled = true;
        cleanup();
        dialog.close();
        if (typeof onConfirm === 'function') onConfirm();
    };

    cancelBtn.onclick = function () {
        dialog.close();
    };

    dialog.addEventListener('close', onClose);
    dialog.showModal();
}

/* Non-blocking toast. Container created lazily and reused; toasts stack. msg is plain text (never HTML); durationMs defaults 3000, fade 180ms. */
function showToast(msg: unknown, durationMs?: number) {
    if (msg == null) return;
    const text = String(msg);
    const visibleMs = (typeof durationMs === 'number' && durationMs > 0) ? durationMs : 3000;
    const FADE_MS = 180; /* must match CSS .vrc-toast transition duration */

    let container = document.getElementById('vrcToastContainer');
    if (!container) {
        container = document.createElement('div');
        container.id = 'vrcToastContainer';
        document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = 'vrc-toast';
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');
    /* textContent (never innerHTML) guards against unsanitized caller input (e.g. data_labelField with HTML). */
    toast.textContent = text;
    container.appendChild(toast);

    /* Two rAFs before adding .vrc-toast-visible so the initial opacity:0/translateY(8px) commits before the transition (single rAF is unreliable on Firefox). */
    requestAnimationFrame(function () {
        requestAnimationFrame(function () { toast.classList.add('vrc-toast-visible'); });
    });

    setTimeout(function () {
        toast.classList.remove('vrc-toast-visible');
        setTimeout(function () {
            if (toast.parentNode) toast.parentNode.removeChild(toast);
        }, FADE_MS + 50); /* small grace so transitionend missed-events still clean up */
    }, visibleMs);
}

function tooltipTitleHover() {

    if (mobileDevice != 'false') return; /* do not use on mobile devices */

    const tooltipTitles = document.querySelectorAll('.tooltipTitle');

    tooltipTitles.forEach(tooltipTitle => {
        tooltipTitle.addEventListener('mouseenter', function mouseover() {
            const boundingRect = tooltipTitle.getBoundingClientRect();

            const x = boundingRect.left;
            const y = boundingRect.top;

            const tip = tooltipTitle.querySelector<HTMLElement>('.tooltiptextTitle');
            if (!tip) return;
            let tipLeft = x - 40;
            let tipTop = y - 40;

            if (tipLeft < 0) tipLeft = 0;
            if (tipTop < 0) tipTop = 0;

            tip.style.left = tipLeft + 'px';
            tip.style.top = tipTop + 'px';

            toolTipTextTimeout = setTimeout(() => {
                tip.style.position = 'fixed';
                tip.style.display = 'inline';
            }
                , 1000);
        });
    });

    tooltipTitles.forEach(tooltipTitle => {
        tooltipTitle.addEventListener('mouseleave', function mouseover() {
            closeTooltipTitleText();
        });
    });
}

function closeTooltipTitleText() {
    const tooltipTextTitles = document.querySelectorAll<HTMLElement>('.tooltiptextTitle');
    clearTimeout(toolTipTextTimeout);

    tooltipTextTitles.forEach(tip => {
        tip.style.display = 'none';
    })
}

function tooltip2Hover() {


    const tooltipTitles = document.querySelectorAll('.tooltip, .tooltipIcon, .tooltipBottom');

    tooltipTitles.forEach(tooltipTitle => {
        tooltipTitle.addEventListener('pointerenter', function mouseover() {

            let tips = tooltipTitle.querySelectorAll<HTMLElement>('.tooltiptext, .tooltiptextIcon, .tooltiptextBottom');
            toolTipTextTimeout2 = setTimeout(() => {
                tips.forEach(tip => {
                    tip.style.visibility = 'visible';
                    tip.style.opacity = '1';
                });
            }
                , 1000);


        });

        let tips2 = tooltipTitle.querySelectorAll<HTMLElement>('.tooltiptext, .tooltiptextIcon, .tooltiptextBottom');

        tips2.forEach(tip => {
            tip.addEventListener('pointerenter', function pointenter() {
                closeTooltipTitleText2();
            });
        });
    });

    tooltipTitles.forEach(tooltipTitle => {
        tooltipTitle.addEventListener('pointerleave', function mouseover() {
            closeTooltipTitleText2();
        });
    });
}

function closeTooltipTitleText2() {
    const tooltipTextTitles2 = document.querySelectorAll<HTMLElement>('.tooltiptext, .tooltiptextIcon, .tooltiptextBottom');
    clearTimeout(toolTipTextTimeout2);
    tooltipTextTitles2.forEach(tip => {
        tip.style.visibility = 'hidden';
        tip.style.opacity = '0';
    })
}

function closeRightClickMenu() {
    let element = document.getElementById(rightClickMenuDialogId);
    if (element) {
        element.remove();
    } /* if the menu already exists, remove and recreate */
}

function closeItemActionsMenu() {
    const el = document.getElementById(ITEM_ACTIONS_MENU_ID);
    if (el) el.remove();
    document.removeEventListener('mousedown', _itemActionsMenuOutsideClick, true);
    document.removeEventListener('keydown', _itemActionsMenuKeydown, true);
}

function _itemActionsMenuOutsideClick(e: MouseEvent) {
    const el = document.getElementById(ITEM_ACTIONS_MENU_ID);
    if (!el) return;
    /* Don't close when the user clicks the menu itself or one of the
     * ellipse buttons (the button's own onclick handles toggle). */
    if (e.target instanceof Node && el.contains(e.target)) return;
    if (e.target instanceof Element && e.target.closest('.itemEllipseBtn')) return;
    closeItemActionsMenu();
}

function _itemActionsMenuKeydown(e: KeyboardEvent) {
    if (e.key === 'Escape') closeItemActionsMenu();
}

function toggleItemActionsMenu(event?: MouseEvent | null, mode?: 'multi' | 'single') {
    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }

    /* Toggle off if already open */
    if (document.getElementById(ITEM_ACTIONS_MENU_ID)) {
        closeItemActionsMenu();
        return;
    }

    const anchorBtn = event?.currentTarget instanceof HTMLElement ? event.currentTarget :
        (mode === 'multi'
            ? document.getElementById('btnMultiUpdateItemEllipse')
            : document.getElementById('btnUpdateItemEllipse'));
    if (!anchorBtn) return;

    /* ---- Selection introspection ----
     * Build the same canGroup / canUngroup booleans used by the
     * right-click menu (see createRightClickMenu lines ~27515-27521)
     * so the two surfaces stay in lock-step. CustomItem booleans are
     * computed here only — they don't appear on the right-click menu. */
    const trNodes = (typeof tr !== 'undefined' && tr && tr.nodes) ? tr.nodes() : [];

    const itemsOnly = trNodes.filter(n =>
        n.data_deviceid !== 'group' && n.data_deviceid !== 'customItem');

    const distinctGroupIds = new Set(itemsOnly.map(n => n.data_groupId || null));
    const allSameExistingGroup = (distinctGroupIds.size === 1 && !distinctGroupIds.has(null));

    const distinctCustomItemIds = new Set(itemsOnly.map(n => n.data_customItemId || null));
    const allSameExistingCustomItem = (distinctCustomItemIds.size === 1 && !distinctCustomItemIds.has(null));

    /* Compute the single-CustomItem-bundle predicate up front — it
     * gates both "Unjoin Custom Item" (enabled only when it's true)
     * and "Create Group" (disabled when it's true; see below). Hoisted
     * above canGroup so the boolean is in scope for both decisions. */
    const activeCustomItemSel = getActiveCustomItemSelection(trNodes);
    const singleCustomItemBundleSelected = !!activeCustomItemSel;

    /* Group disabled for: <2 real items, all already one Group, or exactly one lone CustomItem bundle — see CLAUDE.md "Create-action enable matrix". */
    const canGroup = itemsOnly.length >= 2 && !allSameExistingGroup && !singleCustomItemBundleSelected;
    const canUngroup = trNodes.some(n => n.data_deviceid === 'group' || Boolean(n.data_groupId));

    /* CustomItem rules: 2+ items (or a single pathShape) not already all one CustomItem; Groups never block creation because createCustomItem() dissolves them. */
    const isSinglePathShape =
        itemsOnly.length === 1 && itemsOnly[0].data_deviceid === 'pathShape';
    const canCustomItem =
        (itemsOnly.length >= 2 || isSinglePathShape) && !allSameExistingCustomItem;

    /* Unjoin only for exactly one CustomItem bundle — same getActiveCustomItemSelection() predicate that gates the Details panel's Custom Item Name field. */
    const canUncustomItem = singleCustomItemBundleSelected;

    /* Touch-friendly alternative to the dblclick/dbltap gesture for entering a Room
     * Part — plain taps only (select item, tap "...", tap the action), no gesture
     * timing involved at all. */
    const singleRoomPart = trNodes.length === 1 &&
        (trNodes[0].data_deviceid === 'boxRoomPart' || trNodes[0].data_deviceid === 'polyRoom');

    /* ---- Build menu DOM ---- */
    const menu = document.createElement('div');
    menu.id = ITEM_ACTIONS_MENU_ID;

    const addItem = (label: string, disabled: boolean, onClick: () => void) => {
        const div = document.createElement('div');
        div.className = disabled ? 'itemActionsMenuItemDisable' : 'itemActionsMenuItem';
        div.textContent = label;
        if (!disabled) {
            div.addEventListener('click', () => {
                closeItemActionsMenu();
                try { onClick(); } catch (err) { console.error(err); }
            });
        }
        menu.appendChild(div);
    };

    const addDivider = () => {
        const hr = document.createElement('hr');
        hr.className = 'itemActionsMenuDivider';
        menu.appendChild(hr);
    };

    if (singleRoomPart) {
        addItem('Enter Room', false, () => zoomRoomPart(trNodes[0]));
        addDivider();
    }
    addItem('Create Group', !canGroup, () => createGroup());
    addItem('Ungroup', !canUngroup, () => ungroupSelectedItems());
    addDivider();
    addItem('Create Custom Item', !canCustomItem, () => openCreateCustomItemDialog());
    addItem('Unjoin Custom Item', !canUncustomItem, () => ungroupSelectedCustomItems());

    /* Export/library actions only for exactly one CustomItem bundle (getActiveCustomItemSelection); Add/Remove From Library are mutually exclusive via the module membership cache. */
    if (activeCustomItemSel && activeCustomItemSel.customItem) {
        const sel = activeCustomItemSel.customItem;
        const baseId = sel.customItemBaseId;
        const inLibrary = VRC.state.customItemLibrary.isInLibrary(baseId);
        addDivider();
        addItem('Export Custom Item', false, () => exportCustomItem(sel));
        if (inLibrary) {
            addItem('Remove from Library', false, () => removeCustomItemFromLibrary(sel));
        } else {
            addItem('Add to Custom Library', false, () => addCustomItemToLibrary(sel));
        }
    }

    /* ---- Position & mount ----
     * Fixed-position popover anchored just below the ellipse button.
     * Pinned to the button's right edge so the menu hugs the panel's
     * right side, then nudged left if it would clip the viewport.
     * Mount first so we can measure the rendered width. */
    document.body.appendChild(menu);

    const btnRect = anchorBtn.getBoundingClientRect();
    const menuRect = menu.getBoundingClientRect();

    let left = btnRect.right - menuRect.width;
    if (left + menuRect.width > window.innerWidth - 4) {
        left = Math.max(4, window.innerWidth - menuRect.width - 4);
    }
    if (left < 4) left = 4;

    let top = btnRect.bottom + 4;
    if (top + menuRect.height > window.innerHeight - 4) {
        /* Flip above the button when there isn't room below */
        top = Math.max(4, btnRect.top - menuRect.height - 4);
    }

    menu.style.left = left + 'px';
    menu.style.top = top + 'px';

    /* Close on outside click or Escape — capture phase so we beat any
     * click handlers inside the panel itself. */
    document.addEventListener('mousedown', _itemActionsMenuOutsideClick, true);
    document.addEventListener('keydown', _itemActionsMenuKeydown, true);
}

/* createas a right click menu */
function createRightClickMenu(usePreviousPosition = false) {

    if (isMeasuringToolOn) return;

    quickAddMouse.x = mouseUnit.x;
    quickAddMouse.y = mouseUnit.y;



    let element = document.getElementById(rightClickMenuDialogId);

    if (element instanceof HTMLDialogElement && element.open) {

        element.close();
        return;
    }

    if (element) {

        element.remove();
    } /* if the menu already exists, remove and recreate */


    mouseOverRightClickMenu = false;

    let bottomBuffer = 256;
    let rightBuffer = 277;

    if (mobileDevice === 'RoomOS') {
        bottomBuffer = 380;
    }

    selecting = false; /* selecting rectangle should not be used */

    let rightClickMenuDialog = document.createElement('div');
    rightClickMenuDialog.id = rightClickMenuDialogId;
    rightClickMenuDialog.className = 'rightClickMenu';


    let rightClickMenuDiv = document.createElement('div');
    rightClickMenuDiv.id = 'rightClickMenuDiv';
    rightClickMenuDiv.className = 'rightClickMenuDiv';


    document.body.appendChild(rightClickMenuDialog); /* Adds to the end of the body, but shows up as a dialog modal where the arrow is located */

    rightClickMenuDialog.appendChild(rightClickMenuDiv);
    /* if dialog and showModal() use the following */

    let mouseX = mouse.x;
    let mouseY = mouse.y;

    if (window.innerHeight - bottomBuffer < mouseY) {
        mouseY = window.innerHeight - bottomBuffer;
    }

    if (window.innerWidth - rightBuffer < mouseX) {
        mouseX = window.innerWidth - rightBuffer;
    }

    let newX = mouseX;
    let newY = mouseY;

    if (usePreviousPosition) {
        newX = rightClickMenuDialogLastPosition.x ?? mouseX;
        newY = rightClickMenuDialogLastPosition.y ?? mouseY;
    }

    const pos = stage.getPointerPosition();
    const shape = pos ? layerTransform.getIntersection(pos) : null;

    /* Select the item under the pointer up front (same rules as left-click select) so
     * every entry's enable-state is computed against the item being right-clicked —
     * this replaces the old fixed 500 ms full-menu rebuild that flashed entries from
     * disabled to active. A right-click inside an existing selection leaves it alone
     * so multi-select actions (Group, Rotate, ...) still target the whole set. */
    const overNode = shape ? resolveItemAncestor(shape) : null;
    if (overNode && overNode.attrs && overNode.attrs.id &&
        typeof overNode.draggable === 'function' && overNode.draggable() &&
        tr.nodes().indexOf(overNode) < 0) {
        tr.nodes([overNode]);
        expandSelectionForGroups();
        if (!tr.nodes().some(n => n.data_deviceid === 'group') &&
            (isResizableParentGroup(overNode))) {
            resizeTableOrWall();
        } else if (!tr.nodes().some(n => n.data_deviceid === 'group')) {
            tr.resizeEnabled(false);
        }
        enableCopyDelBtn();
        if (tr.nodes().length === 1) updateFormatDetails(overNode.id());
    }

    const enterRoomTarget = (overNode &&
        (overNode.data_deviceid === 'boxRoomPart' || overNode.data_deviceid === 'polyRoom')) ? overNode : null;

    let hr = document.createElement('hr');
    hr.className = 'rightClickHorizontalLine';


    rightClickMenuDiv.textContent = '';

    if (!isMeasuringToolOn) {
        createMenuItem('copyMenuDiv', 'Copy', 'ctrl+c', tr.nodes().length < 1);
        createMenuItem('pasteMenuDiv', 'Paste', 'ctrl+p', !Object.keys(canvasClipBoard).length);
        createMenuItem('deleteMenuDiv', 'Delete', 'delete', tr.nodes().length < 1);
        createMenuItem('duplicateMenuDiv', 'Duplicate', 'ctrl+d', tr.nodes().length < 1);
        rightClickMenuDiv.appendChild(hr.cloneNode(true));
        /* Enter Room renders only when the pointer is over a Room Part (touch-friendly
         * alternative to the dblclick/dbltap gesture — the long-press-to-right-click
         * path already works on touch via rightClickTouchTimer). */
        if (enterRoomTarget) {
            createMenuItem('enterRoomMenuDiv', 'Enter Room', 'dbl clk', false);
            rightClickMenuDiv.appendChild(hr.cloneNode(true));
        }
        createMenuItem('quickAddMenu', 'Quick Add', 'space', false);
        rightClickMenuDiv.appendChild(hr.cloneNode(true));
        /* Group/CustomItem enable rules (itemsOnly excludes bundle rects) — must match toggleItemActionsMenu(); see CLAUDE.md "Create-action enable matrix". */
        const trNodesRC = tr.nodes();
        const itemsOnly = trNodesRC.filter(n =>
            n.data_deviceid !== 'group' && n.data_deviceid !== 'customItem');
        const distinctGroupIds = new Set(itemsOnly.map(n => n.data_groupId || null));
        const allSameExistingGroup = (distinctGroupIds.size === 1 && !distinctGroupIds.has(null));
        const distinctCustomItemIds = new Set(itemsOnly.map(n => n.data_customItemId || null));
        const allSameExistingCustomItem = (distinctCustomItemIds.size === 1 && !distinctCustomItemIds.has(null));
        const activeCustomItemSelRC = getActiveCustomItemSelection(trNodesRC);
        const singleCustomItemBundleSelectedRC = !!activeCustomItemSelRC;
        const canGroup = itemsOnly.length >= 2 && !allSameExistingGroup && !singleCustomItemBundleSelectedRC;
        const canUngroup = trNodesRC.some(n => n.data_deviceid === 'group' || Boolean(n.data_groupId));
        const isSinglePathShape =
            itemsOnly.length === 1 && itemsOnly[0].data_deviceid === 'pathShape';
        const canCustomItem =
            (itemsOnly.length >= 2 || isSinglePathShape) && !allSameExistingCustomItem;
        createMenuItem('customItemMenuDiv', 'Create Custom Item', '', !canCustomItem);
        rightClickMenuDiv.appendChild(hr.cloneNode(true));
        createMenuItem('rotateDiv', 'Rotate 90°', 'ctrl+r', trNodesRC.length < 1)
        rightClickMenuDiv.appendChild(hr.cloneNode(true));
        createMenuItem('groupMenuDiv', 'Group', 'ctrl+g', !canGroup);
        createMenuItem('ungroupMenuDiv', 'Ungroup', 'ctrl+shift+g', !canUngroup);
        rightClickMenuDiv.appendChild(hr.cloneNode(true));
        createMenuItem('undoDiv', 'Undo', 'ctrl+z', !(undoArray.length > 1));
        createMenuItem('redoDiv', 'Redo', 'ctrl+y', !(redoArray.length > 0));
    }




    /* Selection snapshot at build time — the stage mouseup handler rebuilds the open menu
     * only when tr.nodes() no longer matches this (touch long-press: the tap at finger-lift
     * can still change the selection). */
    rightClickMenuDialog.dataset.trSnapshot = tr.nodes().map(n => n.id()).join('|');

    rightClickMenuDialog.style.top = newY + 'px'; /* Distance from the top of the viewport, moved to center */
    rightClickMenuDialog.style.left = newX + 'px';

    rightClickMenuDialogLastPosition.x = newX;
    rightClickMenuDialogLastPosition.y = newY;

    rightClickMenuDialog.style.position = 'fixed';


    rightClickMenuDiv.addEventListener('mouseenter', function (event) {
        mouseOverRightClickMenu = true;

    });

    rightClickMenuDiv.addEventListener('mouseleave', function (event) {
        mouseOverRightClickMenu = false;

    });

    /* recreate menu on second right click */
    rightClickMenuDialog.addEventListener('contextmenu', function (event) {
        event.preventDefault();

        if (mouseUnit.x < 0 || mouseUnit.y < 0) {
            rightClickMenuDialog.remove();
            return;
        }

        createRightClickMenu();

    });


    function createMenuItem(menuId: string, menuText: string, shortCut: string, disableDiv = false) {
        let mainDivClass = 'rightClickMenuItem';

        if (disableDiv) {
            mainDivClass = 'rightClickMenuItemDisable';
            menuId = menuId + 'Disable';
        }

        let menuItem = document.createElement('div');
        menuItem.id = menuId;
        menuItem.className = mainDivClass;
        menuItem.textContent = menuText;
        rightClickMenuDiv.appendChild(menuItem);

        let shortCutSpan = document.createElement('span');
        shortCutSpan.id = menuId + 'shortCut';
        shortCutSpan.className = 'rightClickMenuShortCutText';
        shortCutSpan.textContent = shortCut;
        menuItem.appendChild(shortCutSpan);

        menuItem.addEventListener('click', function menuItemClick(e) {

            closeRightClickMenu();
            if (!(e.target instanceof Element)) return;
            if (e.target.id === 'copyMenuDiv') {
                copyItems();
            }
            else if (e.target.id === 'deleteMenuDiv') {
                deleteTrNodes();
            }
            else if (e.target.id === 'pasteMenuDiv') {
                pasteItems(false);
            }
            else if (e.target.id === 'duplicateMenuDiv') {
                duplicateItems();
            }
            else if (e.target.id === 'customItemMenuDiv') {
                openCreateCustomItemDialog();
            }
            else if (e.target.id === 'undoDiv') {
                btnUndoClicked();
            }
            else if (e.target.id === 'redoDiv') {
                btnRedoClicked();
            }
            else if (e.target.id === 'quickAddMenu') {
                toggleQuickAdd(true);
            }
            else if (e.target.id === 'rotateDiv') {
                rotateTrNodeItems();

                tr.nodes().forEach(node => {
                    updateShading(node);
                });

                if (tr.nodes().length === 1) {
                    updateFormatDetails(tr.nodes()[0].id());
                }
            }
            else if (e.target.id === 'groupMenuDiv') {
                createGroup();
            }
            else if (e.target.id === 'ungroupMenuDiv') {
                ungroupSelectedItems();
            }
            else if (e.target.id === 'enterRoomMenuDiv' && enterRoomTarget) {
                zoomRoomPart(enterRoomTarget);
            }
        });


    }

}

function closeAllDialogModals() {

    const dialogs = document.querySelectorAll('dialog');

    dialogs.forEach(dialog => {
        dialog.close();
    });
}

function toggleMoreMenu(action = '') {

    const rect = document.getElementById('btnMoreMenu')!.getBoundingClientRect();
    let menuMoreDiv = document.getElementById('menuMoreDiv')!

    let iconBtnMoreMenu = document.getElementById('iconBtnMoreMenu')!;

    if (iconBtnMoreMenu.classList.contains('icon-more-adr-bold') || action === 'close') {

        iconBtnMoreMenu.classList.remove('icon-more-adr-bold');
        iconBtnMoreMenu.classList.add('icon-more-bold');
        menuMoreDiv.style.cssText = 'display: none';

    } else {

        iconBtnMoreMenu.classList.remove('icon-more-bold');
        iconBtnMoreMenu.classList.add('icon-more-adr-bold');
        menuMoreDiv.style.cssText = `
        top: ${rect.bottom + window.scrollY + 7}px;
        left: ${rect.left + window.scrollX - 245}px;
        width: 281px;
        display: absolute;
        `;

        document.addEventListener('pointerdown', event => {

            if (event.target instanceof Node && !menuMoreDiv.contains(event.target) && !document.getElementById('btnMoreMenu')!.contains(event.target)) {
                toggleMoreMenu('close');
            }

        });

    }

}

function registerSaveMenuControls() {
    document.addEventListener("DOMContentLoaded", () => {

        const jsonArrowBtn = document.getElementById("drpDownBtnArrowJSON")!;
        const jsonMenu = document.getElementById("drpDownJSONContent")!;
        const jsonItems = jsonMenu.querySelectorAll(".dropDownMenuItem");

        updateDownloadButtonLabelForPwa();
        /* Some PWA launches report display-mode:browser at DOMContentLoaded and flip to
         * standalone shortly after — re-check on the transition. */
        ['standalone', 'minimal-ui', 'fullscreen', 'window-controls-overlay'].forEach(mode => {
            const mq = window.matchMedia('(display-mode: ' + mode + ')');
            if (mq.addEventListener) mq.addEventListener('change', updateDownloadButtonLabelForPwa);
        });

        //
        // PNG split-button
        //
        const pngArrowBtn = document.getElementById("drpDownBtnArrowPNG")!;
        const pngMenu = document.getElementById("drpDownPNGContent")!;
        const pngItems = pngMenu.querySelectorAll(".dropDownMenuItem");

        const pngDownloadPNGMenuItem = document.getElementById("downloadPNGMenuItem")!;

        jsonArrowBtn.addEventListener("click", (e) => {
            e.stopPropagation(); // don’t let this click close it immediately
            pngMenu.classList.remove("showPNGDropDown");
            jsonMenu.classList.toggle("showJSONDropDown");
        });

        //  Clicking anywhere else closes the JSON menu
        document.addEventListener("click", (e) => {
            if (e.target instanceof Node && !jsonArrowBtn.contains(e.target) && !jsonMenu.contains(e.target)) {
                jsonMenu.classList.remove("showJSONDropDown");
            }
        });

        //  Clicking a JSON menu-item also closes the menu
        jsonItems.forEach((item) => {
            item.addEventListener("click", () => {
                jsonMenu.classList.remove("showJSONDropDown");
                // …your “download JSON” logic here…
            });
        });


        //  Download the PNG if the Download Menu Items is clicked
        pngDownloadPNGMenuItem.addEventListener("click", () => {
            downloadCanvasPNG();
        });


        /*  Toggle PNG menu on arrow click */
        pngArrowBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            jsonMenu.classList.remove("showJSONDropDown");
            pngMenu.classList.toggle("showPNGDropDown");
        });

        //  Clicking anywhere else closes the PNG menu
        document.addEventListener("click", (e) => {
            if (e.target instanceof Node && !pngArrowBtn.contains(e.target) && !pngMenu.contains(e.target)) {
                pngMenu.classList.remove("showPNGDropDown");
            }
        });

        //  Clicking a PNG menu-item also closes the menu
        pngItems.forEach((item) => {
            item.addEventListener("click", () => {
                pngMenu.classList.remove("showPNGDropDown");
            });
        });

        //
        // ShareLink split-button
        //
        const shareLinkArrowBtn = document.getElementById("drpDownBtnArrowShareLink");
        const shareLinkMenu = document.getElementById("drpDownShareLinkContent");
        if (shareLinkArrowBtn && shareLinkMenu) {
            const shareLinkItems = shareLinkMenu.querySelectorAll(".dropDownMenuItem");
            shareLinkArrowBtn.addEventListener("click", (e) => {
                e.stopPropagation();
                jsonMenu.classList.remove("showJSONDropDown");
                pngMenu.classList.remove("showPNGDropDown");
                shareLinkMenu.classList.toggle("showShareLinkDropDown");
            });

            document.addEventListener("click", (e) => {
                if (e.target instanceof Node && !shareLinkArrowBtn.contains(e.target) && !shareLinkMenu.contains(e.target)) {
                    shareLinkMenu.classList.remove("showShareLinkDropDown");
                }
            });

            shareLinkItems.forEach((item) => {
                item.addEventListener("click", () => {
                    shareLinkMenu.classList.remove("showShareLinkDropDown");
                });
            });
        }


        let wsdArrowBtn = document.getElementById("drpDownBtnArrowWSD");
        let wsdMenu = document.getElementById("drpDownWSDContent");
        if (wsdArrowBtn && wsdMenu) {
            let wsdItems = wsdMenu.querySelectorAll(".dropDownMenuItem");

            wsdArrowBtn.addEventListener("click", function (e) {
                e.stopPropagation();
                jsonMenu.classList.remove("showJSONDropDown");
                pngMenu.classList.remove("showPNGDropDown");
                wsdMenu.classList.toggle("showJSONDropDown");
            });

            document.addEventListener("click", function (e) {
                if (e.target instanceof Node && !wsdArrowBtn.contains(e.target) && !wsdMenu.contains(e.target)) {
                    wsdMenu.classList.remove("showJSONDropDown");
                }
            });

            wsdItems.forEach(function (item) {
                item.addEventListener("click", function () {
                    wsdMenu.classList.remove("showJSONDropDown");
                });
            });
        }

        /* Initialise drag-bar mouse/touch events for the split view panel */
        splitViewInitDragBar();
    });
}
