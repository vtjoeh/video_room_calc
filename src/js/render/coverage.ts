/* Camera, display, microphone and speaker coverage overlays. */

type CoverageAttribute = 'hasMic' | 'hasCamera' | 'hasDisplay' | 'hasSpeaker';
interface CoverageMenuOption {
    value: string;
    text: string;
    isHidden: boolean;
}
type CoverageSelection = Pick<CoverageMenuOption, 'value'> & { checkBoxChecked?: boolean };

function displayDistanceCoverageVisible(state: boolean | 'buttonPress' = 'buttonPress') {
    closeTooltipTitleText();

    let button = document.getElementById('btnDisplayDistance')!;
    let saveToUndo = false;

    if (state === 'buttonPress') {
        saveToUndo = true;
        if (displayDistanceCoverage.visible() === true) {
            state = false;
        }
        else {
            state = true;
        }
    }

    if (state === true) {
        button.classList.toggle('active', true);
        // button.style["color"] = toggleButtonOnColor;
        displayDistanceCoverage.visible(true);
        // button.children[0].textContent = 'tv';
        currentCanvasRoomState().overlaysVisible.displayDistanceCoverage = true;

    } else {
        button.classList.toggle('active', false);
        // button.style["color"] = toggleButtonOffColor;
        displayDistanceCoverage.visible(false);
        // button.children[0].textContent = 'tv_off';
        currentCanvasRoomState().overlaysVisible.displayDistanceCoverage = false;
    }

    // updateFormatDetailsUpdate();

    if (saveToUndo) saveToUndoArray();
}

function overlayLabelsVisible(state: boolean | 'buttonPress' = 'buttonPress') {



    let saveToUndo = false;
    let button = document.getElementById('btnLabelsToggle')!;

    if (state === 'buttonPress') {
        saveToUndo = true;
        if (overlayLabels.visible() === true) {
            state = false;
        } else {
            state = true;
        }
    }

    if (state === true) {

        overlayLabels.visible(true);
        button.classList.toggle('active', true);
        currentCanvasRoomState().overlaysVisible.overlayLabels = true;
        /* When showing labels globally, hide the individual labels whose item is in a hidden VRC layer */
        applyLabelLayerVisibility();
    }
    else {
        overlayLabels.visible(false);
        button.classList.toggle('active', false);
        currentCanvasRoomState().overlaysVisible.overlayLabels = false;
    }



    if (saveToUndo) {
        saveToUndoArray();
    }
}

/* For each label in overlayLabels, hide it if the parent item belongs to a hidden VRC layer */
function applyLabelLayerVisibility() {
    if (typeof overlayLabels === 'undefined' || !overlayLabels.find) return;
    overlayLabels.find('Label').forEach(labelNode => {
        const labelId = labelNode.id();
        if (!labelId || !labelId.startsWith('label~')) return;
        const itemId = labelId.substring('label~'.length);
        const itemNode = stage.findOne('#' + itemId);
        if (itemNode) {
            const layerVisible = !isItemInHiddenLayer(itemNode);
            labelNode.visible(layerVisible);
        }
    });
    /* No batchDraw — Konva Groups have no batchDraw; v8+ auto-redraws. */
}

function gridLinesVisible(state: boolean | 'buttonPress' = 'buttonPress') {
    let saveToUndo = false;
    let button = document.getElementById('btnGridToggle')!;

    if (state === 'buttonPress') {
        saveToUndo = true;
        if (kGroupLines.visible() === true) {
            state = false;
        } else {
            state = true;
        }
    }

    if (state === true) {
        layerGrid.visible(true);

        titleGroup.visible(true);

        cameraCoverage.clip(clipShadingBorder);
        microphoneCoverage.clip(clipShadingBorder);
        kGroupLines.visible(true);
        button.classList.toggle('active', true);
        currentCanvasRoomState().overlaysVisible.gridLines = true;
    }
    else {
        button.classList.toggle('active', false);
        layerGrid.visible(true);
        kGroupLines.visible(false);
        titleGroup.visible(false);
        cameraCoverage.clip(clipShadingBorder);
        microphoneCoverage.clip(clipShadingBorder);
        gridToggleState = 'off';
        currentCanvasRoomState().overlaysVisible.gridLines = false;
    }



    if (saveToUndo) saveToUndoArray();
}

function cameraCoverageVisible(state: boolean | 'buttonPress' = 'buttonPress') {

    closeTooltipTitleText();

    let button = document.getElementById('btnCamShadeToggle')!;
    let saveToUndo = false;

    if (state === 'buttonPress') {
        saveToUndo = true;
        if (cameraCoverage.visible() === true) {

            state = false;
        } else {
            state = true;
        }
    }

    if (state) {
        button.classList.toggle('active', true);
        cameraCoverage.visible(true);
        currentCanvasRoomState().overlaysVisible.cameraCoverage = true;
    } else {
        button.classList.toggle('active', false);
        cameraCoverage.visible(false);
        currentCanvasRoomState().overlaysVisible.cameraCoverage = false;
    }

    if (saveToUndo) saveToUndoArray();
}

function microphoneCoverageVisible(state: boolean | 'buttonPress' = 'buttonPress') {
    closeTooltipTitleText();

    let button = document.getElementById('btnMicShadeToggle')!;
    let saveToUndo = false;
    if (state === 'buttonPress') {
        saveToUndo = true;
        if (microphoneCoverage.visible() === true) {
            state = false;
        } else {
            state = true;
        }
    }

    if (state === true) {
        microphoneCoverage.visible(true);

        button.classList.toggle('active', true);
        currentCanvasRoomState().overlaysVisible.microphoneCoverage = true;
    } else {

        button.classList.toggle('active', false);
        microphoneCoverage.visible(false);
        currentCanvasRoomState().overlaysVisible.microphoneCoverage = false;
    }

    // updateFormatDetailsUpdate();

    if (saveToUndo) saveToUndoArray();
}

/* Gates the Speaker Reach editor only (?audio or ?test, both persisted in localStorage). Speaker coverage itself is always available. */
function isAudioTestMode() {
    return localStorage.getItem('audio') === 'true' || localStorage.getItem('test') === 'true';
}

function speakerCoverageVisible(state: boolean | 'buttonPress' = 'buttonPress') {
    closeTooltipTitleText();

    let button = document.getElementById('btnSpeakerShadeToggle')!;

    let saveToUndo = false;
    if (state === 'buttonPress') {
        saveToUndo = true;
        if (speakerCoverage.visible() === true) {
            state = false;
        } else {
            state = true;
        }
    }

    if (state === true) {
        speakerCoverage.visible(true);

        button.classList.toggle('active', true);
        currentCanvasRoomState().overlaysVisible.speakerCoverage = true;
    } else {

        button.classList.toggle('active', false);
        speakerCoverage.visible(false);
        currentCanvasRoomState().overlaysVisible.speakerCoverage = false;
    }

    if (saveToUndo) saveToUndoArray();
}

/* this needs to be updated */
function toggleLabels(button: HTMLElement) {
    if (button.children[0].textContent === 'label') {
        button.children[0].textContent = 'label_off';
        button.style["color"] = toggleButtonOffColor;
        currentCanvasRoomState().overlaysVisible.overlayLabels = false;
    } else {
        button.children[0].textContent = 'label'
        button.style["color"] = toggleButtonOnColor;
        currentCanvasRoomState().overlaysVisible.overlayLabels = true;
    }

}

function removeShadingTrNodes() {

    if (mobileDevice === 'iOS' || mobileDevice === 'Android') return;

    let copyTrNodes = tr.nodes().slice();

    lastTrNodesWithShading.forEach(node => {
        if (node.data_deviceid) {

            /* Group/customItem rects: opacity-only deselect; skip device-type lookups. */
            if (node.data_deviceid === 'group' || node.data_deviceid === 'customItem') {
                node.opacity(0);
                return;
            }

            /* wdText/vrcText/dimensionLine/wallChairs/roomKitEqx are Groups without Shape stroke methods, so restore the multi-select highlight on the inner rect (Tag / .dim-rect / bg rect) using the originals stashed by updateTrNodesShading(). The 'data_origFill' guard makes it a no-op if never painted. CRITICAL: never call strokeEnabled() on the top-level node (throws and aborts the restore). */
            if (isTextItem(node.data_deviceid) || isDimensionLine(node.data_deviceid) || isWallChairs(node.data_deviceid) || isRoomKitEqx(node.data_deviceid)) {
                const inner = getCompositeHighlightRect(node);
                if (inner && 'data_origFill' in inner) {
                    inner.fill(inner.data_origFill);
                    inner.stroke(inner.data_origStroke);
                    if (inner.data_origStrokeWidth !== undefined) inner.strokeWidth(inner.data_origStrokeWidth);
                    delete inner.data_origFill;
                    delete inner.data_origStroke;
                    delete inner.data_origStrokeWidth;
                    /* Restore the temporary opacity bump (presence of data_origOpacity is the signal). */
                    if (inner.data_origOpacity !== undefined) {
                        inner.opacity(inner.data_origOpacity);
                        delete inner.data_origOpacity;
                    }
                }
                return;
            }

            if ('image' in node.attrs) {
                node.strokeEnabled(false);
                node.stroke();
            } else {

                node.strokeEnabled(true);
                node.stroke('#000000');
                node.strokeWidth(1);

                if (node.data_deviceid.startsWith('wallChairs')) {
                    node.stroke('#aaaaaa');
                }
                if ('stroke' in allDeviceTypes[node.data_deviceid]) {
                    node.stroke(String(allDeviceTypes[node.data_deviceid].stroke));
                }

                if ('strokeWidth' in allDeviceTypes[node.data_deviceid]) {
                    node.strokeWidth(Number(allDeviceTypes[node.data_deviceid].strokeWidth));
                }

                if ('dash' in allDeviceTypes[node.data_deviceid]) {
                    const dash = allDeviceTypes[node.data_deviceid].dash;
                    node.dash(node.data_lineType === 'solid' || !Array.isArray(dash) ? [] : dash.map(Number));
                }

            }
        }
    });

    lastTrNodesWithShading = [];
    tr.nodes(copyTrNodes);
}

/* Expand tr.nodes() to include group/customItem rect + all members. */
function expandSelectionForGroups() {
    const current = tr.nodes().slice();
    let expanded = false;

    const groupIds = new Set<string>();
    const customItemIds = new Set<string>();
    current.forEach(node => {
        if (node.data_groupId) groupIds.add(node.data_groupId);
        if (node.data_customItemId) customItemIds.add(node.data_customItemId);
    });

    groupIds.forEach(id => {
        if (groupGroupRects) {
            const rectNode = groupGroupRects.find(n => n.data_groupId === id)[0];
            if (rectNode && !current.includes(rectNode)) {
                current.push(rectNode);
                expanded = true;
            }
        }
        getGroupMemberNodes(id).forEach(member => {
            if (!current.includes(member)) {
                current.push(member); expanded = true;
                if (member.data_customItemId) customItemIds.add(member.data_customItemId);
            }
        });
    });

    customItemIds.forEach(id => {
        if (groupCustomItemRects) {
            const rectNode = groupCustomItemRects.find(n => n.data_customItemId === id)[0];
            if (rectNode && !current.includes(rectNode)) {
                current.push(rectNode);
                expanded = true;
            }
        }
        getCustomItemMemberNodes(id).forEach(member => {
            if (!current.includes(member)) { current.push(member); expanded = true; }
        });
    });

    if (expanded) tr.nodes(current);

    /* Bundles: rotation only, no resize. */
    if (current.some(n => n.data_deviceid === 'group' || n.data_deviceid === 'customItem')) {
        tr.enabledAnchors([]);
        tr.resizeEnabled(false);
    }
}

function updateTrNodesShadingTimer() {

    setTimeout(updateTrNodesShading, 40);


}

/* Show items as outlined in blue and shadded when selected */
function updateTrNodesShading() {
    if (mobileDevice === 'iOS' || mobileDevice === 'Android') return;

    let copyTrNodes = tr.nodes().slice();

    removeShadingTrNodes();

    if (tr.nodes().length > 400) {
        return;
    }

    tr.nodes([]);

    if (copyTrNodes.length === 1) {
        lastSelectedNodePosition = copyTrNodes[0].clone();
    }


    tr.shouldOverdrawWholeArea(false);


    copyTrNodes.forEach(node => {

        /* Bundle members skip blue outline; only rect gets opacity highlight. */
        if ((node.data_groupId || node.data_customItemId) &&
            node.data_deviceid !== 'group' && node.data_deviceid !== 'customItem') return;

        if (node.data_deviceid === 'group' || node.data_deviceid === 'customItem') {
            node.opacity(0.2);
            lastTrNodesWithShading.push(node);
            return;
        }

        /* wdText/vrcText/dimensionLine/wallChairs/roomKitEqx are Groups without Shape stroke methods. Single-select relies on the Transformer anchors, but multi-select collapses to one bbox, so paint the inner rect (Tag / .dim-rect / bg rect) blue and stash its original fill/stroke/strokeWidth for removeShadingTrNodes(). CRITICAL: never call stroke methods on the top-level node — it throws and the tail tr.nodes(copyTrNodes) restore never runs, wiping the selection. */
        const deviceId = node.data_deviceid ?? '';
        if (isTextItem(deviceId) || isDimensionLine(deviceId) || isWallChairs(deviceId) || isRoomKitEqx(deviceId)) {
            if (copyTrNodes.length > 1) {
                const inner = getCompositeHighlightRect(node);
                if (inner) {
                    inner.data_origFill = inner.fill();
                    inner.data_origStroke = inner.stroke();
                    inner.data_origStrokeWidth = inner.strokeWidth();
                    inner.fill('rgba(0, 161, 255, 0.2)');
                    inner.stroke('rgb(0, 161, 255)');
                    inner.strokeWidth(2);
                    /* Bump any inner rect below 0.7 opacity (e.g. vrcText's 0.1 Tag) up to 0.7 so the blue highlight is visible; restored by removeShadingTrNodes(). */
                    if (inner.opacity() < 0.7) {
                        inner.data_origOpacity = inner.opacity();
                        inner.opacity(0.7);
                    }
                    lastTrNodesWithShading.push(node);
                }
            }
            return;
        }

        node.strokeEnabled(true);
        node.strokeWidth(2);


        if (node.data_deviceid === 'pathShape') {
            node.strokeWidth(Number(allDeviceTypes['pathShape'].strokeWidth));
        }

        if ('image' in node.attrs) {
            node.stroke("rgb(0, 161, 255)");

            if (node.data_deviceid === 'chair') {
                node.strokeWidth(3);

            }
        } else {
            node.stroke("rgb(0, 161, 255)");
        }


        if (node.data_deviceid === 'backgroundImageFloor') {
            node.strokeEnabled(false);
            node.stroke();
            node.shadowEnabled(false);
        } else {
            lastTrNodesWithShading.push(node);
        }
    })

    tr.nodes(copyTrNodes);

}

/* Coverage is a per-room overlay, so the four buttons are greyed on the floor plan. They stay clickable on purpose:
 * a greyed button that does nothing reads as broken, so the press says where the overlays actually live. Announce on
 * the release only, or the pointerdown and the pointerup would each raise a dialog for one click. */
function coverageBlockedInFloorPlanMode(announce: boolean) {
    if (!isMultiRoomOverviewMode()) return false;
    if (announce) {
        alertDialog('Coverage Overlays',
            'Camera, microphone, display and speaker coverage are shown one room at a time, and you are in Multi-Room Floor Plan mode.<br><br>Double click a Room Part to open it, then switch the coverage on in there.');
    }
    return true;
}

function addButtonListeners() {
    const parentButtonAttributes: [string, CoverageAttribute][] = [
        ['btnMicShadeToggle', 'hasMic'],
        ['btnCamShadeToggle', 'hasCamera'],
        ['btnDisplayDistance', 'hasDisplay'],
        ['btnSpeakerShadeToggle', 'hasSpeaker']
    ];

    parentButtonAttributes.forEach(parentButtonAttribute => {
        let parentButton = document.getElementById(parentButtonAttribute[0]);
        if (!parentButton) return;
        let attributeType = parentButtonAttribute[1];
        parentButton.title = '';

        parentButton.addEventListener('pointerup', () => {
            if (coverageBlockedInFloorPlanMode(true)) return;
            clearTimeout(timerMenuHoverButton);
            buttonMouseUp(attributeType);
        });

        parentButton.addEventListener('pointerdown', (event) => {
            /* Returning here also means the hold-to-multi-select timer never starts, so no device menu opens either. */
            if (coverageBlockedInFloorPlanMode(false)) return;

            buttonMouseDown(attributeType);

            closeAllMenus();

            timerMenuHoverButton = setTimeout(() => {

                createDeviceMenu(parentButton, attributeType);
                buttonTurnOn(attributeType);
            }, hoverTimeMenuButtons);

            document.addEventListener('pointerdown', event => {

                const menu = document.getElementById(`deviceMenu-${attributeType}`);
                if (menu && event.target instanceof Node && !menu.contains(event.target) && event.target !== parentButton) {
                    checkForAllUnchecked();
                    closeDeviceMenu(attributeType);
                    saveToUndoArray();
                }

            });

        });


    })
}

/* turn off the buttons not pressed */
function buttonMouseDown(attributeType: CoverageAttribute) {

    if (attributeType === 'hasMic') {
        displayDistanceCoverageVisible(false);
        cameraCoverageVisible(false);
        speakerCoverageVisible(false);
    }
    else if (attributeType === 'hasCamera') {
        displayDistanceCoverageVisible(false);
        microphoneCoverageVisible(false);
        speakerCoverageVisible(false);
    }
    else if (attributeType === 'hasDisplay') {
        cameraCoverageVisible(false);
        microphoneCoverageVisible(false);
        speakerCoverageVisible(false);
    } else if (attributeType === 'hasSpeaker') {
        displayDistanceCoverageVisible(false);
        cameraCoverageVisible(false);
        microphoneCoverageVisible(false);

    }

}

/* on mouseUp over button, if there is no menu, toggle the button */
function buttonMouseUp(attributeType: CoverageAttribute) {
    const menu = document.getElementById(`deviceMenu-${attributeType}`);

    if (menu) return;

    if (attributeType === 'hasMic') {
        microphoneCoverageVisible();
    }
    else if (attributeType === 'hasCamera') {
        cameraCoverageVisible();
    }
    else if (attributeType === 'hasDisplay') {
        displayDistanceCoverageVisible();
    } else if (attributeType === 'hasSpeaker') {
        speakerCoverageVisible();
    }

}

function buttonTurnOn(attributeType: CoverageAttribute) {

    if (attributeType === 'hasMic') {
        microphoneCoverageVisible(true);
    }
    else if (attributeType === 'hasCamera') {
        cameraCoverageVisible(true);
    }
    else if (attributeType === 'hasDisplay') {
        displayDistanceCoverageVisible(true);
    }
    else if (attributeType === 'hasSpeaker') {
        speakerCoverageVisible(true);
    }
}

function checkForAllUnchecked() {
    const attributeTypeArray: CoverageAttribute[] = ['hasMic', 'hasCamera', 'hasDisplay', 'hasSpeaker'];
    attributeTypeArray.forEach((attributeType) => {
        let menu = document.getElementById(`deviceMenu-${attributeType}`);
        if (menu) {
            let checkedboxes = document.querySelectorAll<HTMLInputElement>('input[name=menuReachItemCheckBox]:checked');
            let allUnchecked = true;

            checkedboxes.forEach(checkbox => {
                if (checkbox.checked === true) {
                    allUnchecked = false;
                }
            });

            const opt = { value: 'none' };
            if (allUnchecked) {

                previewCheckedDevices(opt, attributeType);
            }

        }
    });

}

function createDeviceMenu(parentButton: HTMLElement, attributeType: CoverageAttribute) {

    /* Create the menu container and position it below the button. */

    const rect = parentButton.getBoundingClientRect();
    const unavailableTextColor = 'var(--mds-color-theme-control-indicator-inactive-normal)';
    menuExisted = true;
    const menuReach = document.createElement('div');
    menuReach.id = `deviceMenu-${attributeType}`;
    menuReach.classList.add('menuReach');
    menuReach.style.cssText = `
            top: ${rect.bottom + window.scrollY}px;
            left: ${rect.left + window.scrollX}px;
        `;




    const devices = menuReachItemList(attributeType);
    if (devices.length < 1) menuReach.style.color = unavailableTextColor;

    const options = devices;
    options.forEach(opt => {
        const menuReachItem = document.createElement('div');
        menuReachItem.className = 'menuReach-item';
        menuReachItem.setAttribute('data-device-id', opt.value);

        const checkbox = document.createElement('input');
        // For non-default options, add a checkbox.
        if (opt.value !== 'all' && opt.value !== 'none') {

            checkbox.type = 'checkbox';
            checkbox.setAttribute('data-device-id', opt.value);
            checkbox.name = 'menuReachItemCheckBox';
            checkbox.className = 'menuReachItem-checkbox';
            checkbox.checked = !opt.isHidden;
            checkbox.addEventListener('click', event => {
                event.stopPropagation();
                previewCheckedDevices(opt, attributeType);
            });
            menuReachItem.appendChild(checkbox);
        }

        // Create label.
        const menuReachlabel = document.createElement('label');
        menuReachlabel.textContent = opt.text;
        menuReachlabel.style.cursor = 'pointer';
        menuReachItem.appendChild(menuReachlabel);

        // Click event for menu items.
        menuReachItem.addEventListener('click', () => {
            checkbox.checked = !checkbox.checked;
            previewCheckedDevices(opt, attributeType);
        });

        menuReachItem.style.marginLeft = '4px';
        menuReachItem.style.marginRight = '4px';
        menuReachItem.addEventListener('mouseover', () => {
            if (devices.length < 1) return;

            hightlightOverlayForDevice(opt, attributeType, true, checkbox);

            clearTimeout(highlightedSelectNodeTimer);

            highlightedSelectNodeTimer = setTimeout(() => {
                hightlightOverlayForDevice(opt, attributeType, false, checkbox);
            }, 2000);
        });

        menuReachItem.addEventListener('mouseout', () => {
            hightlightOverlayForDevice(opt, attributeType, false, checkbox);
        });


        menuReach.appendChild(menuReachItem);
    });


    const firstRow = document.createElement('div');
    menuReach.prepend(firstRow);
    const clearButton = document.createElement('div');
    clearButton.id = `clearButton-${attributeType}`;
    clearButton.textContent = (devices.length < 1) ? 'No items' : 'Uncheck All';

    clearButton.classList.add('menuReachClearButton');

    if (devices.length < 1) clearButton.style.color = unavailableTextColor;
    clearButton.addEventListener('click', () => {

        let checkedBoxes = document.querySelectorAll<HTMLInputElement>('input[name=menuReachItemCheckBox]');
        let checkBoxChecked = false;
        if (clearButton.textContent === 'Uncheck All') {
            clearButton.textContent = 'Check All';
            checkBoxChecked = false;
        }
        else if (clearButton.textContent === 'Check All') {
            clearButton.textContent = 'Uncheck All';
            checkBoxChecked = true;
        }


        checkedBoxes.forEach(checkBox => {
            checkBox.checked = checkBoxChecked;
            const value = checkBox.getAttribute('data-device-id');
            if (value) previewCheckedDevices({ value, checkBoxChecked }, attributeType);

        });
    });

    firstRow.appendChild(clearButton);

    const dragButton = document.createElement('i');
    dragButton.id = menuReach.id + '-dragger';
    dragButton.classList.add('icon');
    dragButton.classList.add('icon-dragger-vertical-bold');
    dragButton.style.cssText = "position: absolute; right: 3px; top: 5px; cursor: all-scroll;"

    firstRow.appendChild(dragButton);


    document.body.appendChild(menuReach);

    dragElement(menuReach);
}

function menuReachItemList(attributeType: CoverageAttribute) {
    let attributeItemArray = getDevicesWithAttribute(attributeType);
    let menuItems = getMenuItems(attributeItemArray, attributeType);

    return menuItems;
}

function getMenuItems(itemArray: PlacedItemRecord[], attributeType: CoverageAttribute) {
    const menuItemArray: CoverageMenuOption[] = [];
    let data_field = '';

    data_field = (attributeType === 'hasMic') ? 'data_audioHidden' : (attributeType === 'hasSpeaker') ? 'data_speakerHidden' : (attributeType === 'hasCamera') ? 'data_fovHidden' : (attributeType === 'hasDisplay') ? 'data_dispDistHidden' : 'unknown';

    itemArray.forEach(item => {
        const menuItem = { value: item.id, text: String(item.name ?? ''), isHidden: false };

        if (typeof item.data_labelField === 'string') {
            let nonJsonPart = item.data_labelField.replaceAll(/{.*?}/g, '').trim();
            if (nonJsonPart != '') {
                menuItem.text = nonJsonPart;
            }
        }

        if (data_field in item) {
            menuItem.isHidden = Boolean(item[data_field]);
        } else {
            menuItem.isHidden = false;
        }
        menuItemArray.push(menuItem);
    });

    return menuItemArray;
}

function getDevicesWithAttribute(attributeType: CoverageAttribute) {
    const itemArray: PlacedItemRecord[] = [];

    /* Zoomed into a Room Part: the coverage menus (and their all/none actions) only
     * concern devices in THIS room — refresh the off-stage list and skip the rest. */
    if (isActiveRoomPart) listItemsOffStage();

    roomObj.items.forEach(item => {
        if (isActiveRoomPart && itemsOffStageId?.includes(item.id)) return;
        const device = item.data_deviceid ? allDeviceTypes[item.data_deviceid] : undefined;

        if (attributeType === 'hasMic' && device && 'micRadius' in device) {
            itemArray.push(item);
        }

        if (attributeType === 'hasSpeaker' && device && 'speakerRadius' in device) {
            itemArray.push(item);
        }


        if (attributeType === 'hasDisplay' && 'data_diagonalInches' in item) {
            itemArray.push(item);
        }

        if (attributeType === 'hasCamera' && device && 'wideHorizontalFOV' in device) {
            itemArray.push(item);
        }
    });

    return itemArray;
}

function previewCheckedDevices(opt: CoverageSelection, attributeType: CoverageAttribute) {

    let attributeString = (attributeType === 'hasMic') ? 'audio' : (attributeType === 'hasSpeaker') ? 'speaker' : (attributeType === 'hasCamera') ? 'fov' : (attributeType === 'hasDisplay') ? 'dispDist' : 'unknown';

    let attributeHidden = (attributeType === 'hasMic') ? 'data_audioHidden' : (attributeType === 'hasSpeaker') ? 'data_speakerHidden' : (attributeType === 'hasCamera') ? 'data_fovHidden' : (attributeType === 'hasDisplay') ? 'data_dispDistHidden' : 'unknown';

    let roomObjItems = getDevicesWithAttribute(attributeType);







    roomObjItems.forEach((item) => {

        let parentNode = stage.findOne('#' + item.id);
        let reachNode = stage.findOne(`#${attributeString}~${item.id}`);
        if (!parentNode || !reachNode) return;


        if ('checkBoxChecked' in opt) {
            if ((opt.checkBoxChecked === true)) {
                reachNode.visible(true);
                /* insert value direct to canvas */
                delete parentNode[attributeHidden]; /* delete .data_fovHidden etc. value direct in the Konva canvas */
                delete item[attributeHidden]; /* delete .data_fovHidden ect. direct to roomObj */
            } else if (opt.checkBoxChecked === false) {
                reachNode.visible(false);
                parentNode[attributeHidden] = true;
                item[attributeHidden] = true;
            }

        } else if (item.id === opt.value) {
            if ((attributeHidden in item && item[attributeHidden] === true)) {
                reachNode.visible(true);
                /* insert value direct to canvas */
                delete parentNode[attributeHidden]; /* delete .data_fovHidden etc. value direct in the Konva canvas */
                delete item[attributeHidden]; /* delete .data_fovHidden ect. direct to roomObj */
            } else {
                reachNode.visible(false);
                parentNode[attributeHidden] = true;
                item[attributeHidden] = true;
            }

        }
        else if (opt.value === 'all') {
            reachNode.visible(true);
            /* insert value direct to canvas */
            delete parentNode[attributeHidden]; /* delete .data_fovHidden etc. value direct in the Konva canvas */
            delete item[attributeHidden]; /* delete .data_fovHidden etc. direct to roomObj */
            closeAllMenus();
        }

        if (opt.value === 'none') {
            reachNode.visible(true);
            /* insert value direct to canvas */
            delete parentNode[attributeHidden]; /* delete .data_fovHidden value direct in the Konva canvas */
            delete item[attributeHidden]; /* delete .data_fovHidden direct to roomObj */
            closeAllMenus();
            displayDistanceCoverageVisible(false);
            microphoneCoverageVisible(false);
            cameraCoverageVisible(false);
            speakerCoverageVisible(false);
        }

    });


}

function hightlightOverlayForDevice(opt: CoverageSelection, attributeType: CoverageAttribute, highlight: boolean, checkbox: HTMLInputElement) {

    let overlayType = (attributeType === 'hasMic') ? 'audio' : (attributeType === 'hasSpeaker') ? 'speaker' : (attributeType === 'hasCamera') ? 'fov' : (attributeType === 'hasDisplay') ? 'dispDist' : 'unknown';

    let blurColor = (attributeType === 'hasMic') ? 'blue' : (attributeType === 'hasSpeaker') ? 'blue' : (attributeType === 'hasCamera') ? 'green' : (attributeType === 'hasDisplay') ? 'blue' : 'unknown';


    const targetId = '#' + overlayType + "~" + opt.value;

    const overlayGroup = stage.findOne(targetId);

    const node = stage.findOne('#' + opt.value);
    if (!overlayGroup || !node) return;
    overlayGroup.visible(true);
    overlayGroup.getChildren().forEach(child => {

        if (highlight) {
            child.shadowColor(blurColor);
            node.shadowColor('blue');

            child.shadowBlur(5);
            node.shadowBlur(10);
            child.shadowEnabled(true);
            node.shadowEnabled(true);

        } else {
            child.shadowEnabled(false);
            node.shadowEnabled(false);
        }
    });

    if (!highlight) {

        overlayGroup.visible(checkbox.checked);
    }

}

/* used to hide temporarily hide all coverage groups and labels on large moves */
function hideAllCoverageGroups(hide = true, minimumNodeCount = 150) {


    isAllCoverageGroupHidden = hide;

    /* if show coverage groups, first update the locations */
    if (!hide) {
        [groupDisplays, groupMicrophones, groupSpeakers, groupVideoDevices].forEach(group => {
            group.getChildren().forEach(child => {

                updateShading(child);
            });
        });
    }

    /* MultiRoom overview keeps coverage hidden regardless of saved settings (per-room concern); the drag/transform show-cycle must not leak it back. */
    const overviewForcesHidden = isMultiRoomOverviewMode();

    allCoverageGroups.forEach(group => {
        if (hide) {
            group.hide();
        } else {
            if (currentCanvasRoomState().overlaysVisible[group.name() as keyof CanvasRoomOverlayState] === true && !overviewForcesHidden) {
                group.show();
            }
        }
    });



}

function updateShading(node: KonvaDrawNode) {

    if (isAllCoverageGroupHidden) return;

    let uuid = node.id();
    /* O(1) Map lookup vs stage.find()'s O(N) tree walk (dominated bulk-import at 4500+ items). Coverage/label nodes are registered in canvasNodesMap under composite IDs; the `.parent` guard drops stale entries from any unsynced destroy. */
    const fovShading = findCoverageNode('fov~' + uuid);
    const audioShading = findCoverageNode('audio~' + uuid);
    const dispDistShading = findCoverageNode('dispDist~' + uuid);
    const speakerShading = findCoverageNode('speaker~' + uuid);
    const textLabel = findCoverageNode('label~' + uuid);

    function findCoverageNode(key: string): KonvaDrawNode | undefined {
        const value = canvasNodesMap.get(key);
        if (isLayerPanelNode(value) && value.parent) return value;
        if (value) canvasNodesMap.delete(key);
    }

    if (fovShading) {
        moveShading(node, fovShading);
    }

    if (audioShading) {
        moveShading(node, audioShading);
    }

    if (dispDistShading) {
        moveShading(node, dispDistShading);
    }

    if (speakerShading) {
        moveShading(node, speakerShading);
    }

    if (textLabel) {
        moveLabel(node, textLabel)
    }





    function moveShading(imageItem: KonvaDrawNode, shadingItem: KonvaDrawNode) {

        let center = getNodeCenter(imageItem);
        let centerY = center.y;
        let centerX = center.x;

        /* determine the imageItemHeight ignoring the Highlight image created */
        const deviceId = imageItem.data_deviceid;
        if (!deviceId) return;
        const device = allDeviceTypes[deviceId];
        let imageItemHeight = Number(device.depth) / 1000 * scale * ((roomObj.unit === 'feet') ? 3.28084 : 1)

        if (imageItem.data_deviceid === 'ceilingMic') {
            centerX = (imageItemHeight / 2) * (Math.sin(imageItem.rotation() * Math.PI / 180)) + center.x;
            centerY = (imageItemHeight / 2) * -(Math.cos(imageItem.rotation() * Math.PI / 180)) + center.y;
        }

        if ('cameraShadeOffSet' in device) {

            let cameraShadeOffset = Number(device.cameraShadeOffSet) / 1000 * scale;

            if (unit === 'feet') {
                cameraShadeOffset = cameraShadeOffset * 3.28084;
            }

            centerX = ((imageItemHeight / 2) - cameraShadeOffset) * -(Math.sin(imageItem.rotation() * Math.PI / 180)) + center.x;
            centerY = ((imageItemHeight / 2) - cameraShadeOffset) * (Math.cos(imageItem.rotation() * Math.PI / 180)) + center.y;

        }

        shadingItem.rotation(imageItem.rotation());

        shadingItem.x(centerX);
        shadingItem.y(centerY);

    }

}
