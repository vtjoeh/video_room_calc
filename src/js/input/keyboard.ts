/* Keyboard shortcuts and their dispatch. */

/* key commands */
function onKeyDown(e: KeyboardEvent): void {
    const { key } = e;
    const targetElement = e.target instanceof HTMLElement ? e.target : document.body;
    const { tagName } = targetElement;
    const DELTA = 1; /* change in key movement in Canvas pixel */
    let isShortCutKeyUsed = false;

    if ((key === ',' || key === '.') && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
    }

    if (blockKeyActions) return;

    if ((key === 'r') && e.shiftKey && (e.ctrlKey || e.metaKey)) return; /* allow for a hard refresh. */

    if ((key === 'r') && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
    }

    /* Export Cisco xConfig .txt (checked before the Ctrl/Cmd+E branch, else Shift+E would also trigger the WD download). */
    if (key === 'e' && e.shiftKey && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        exportXConfigFile();
        return;
    }

    /* export to the Workspace Designer */
    if (key === 'e' && !e.shiftKey && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        downloadFileWorkspace();
    }

    /* Export CAD .dxf (checked before the plain Ctrl/Cmd+D duplicate branch, else Shift+D would duplicate the selection). */
    if (key === 'd' && e.shiftKey && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        exportDxfFile();
        return;
    }

    if ((key === ',' || key === '.') && (e.ctrlKey || e.metaKey)) {
        if (key === ',') {

            rotateRoom(-90);
        } else if (key === '.') {

            rotateRoom(90);
        }
    }

    /* save / download VRC JSON file */
    if (key === 's' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        downloadRoomObj();
    }

    if (key === 'm' && (e.ctrlKey)) {
        measuringToolOn(true);
    }


    if (((key === 'o') || (key === 'i')) && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        const fileUpload = document.getElementById('fileUpload');
        if (fileUpload instanceof HTMLInputElement) fileUpload.click();
    }


    /* ctrl-3 / ctrl-w toggle Split View. (ctrl-w is browser close-tab; preventDefault() works in Chromium/WebKit but may not in all browsers.) */
    if ((key === 'w' || key === '3') && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        splitViewToggle();
    }

    const inputElements = ['input', 'textarea']

    {
        if (key === ' ' && targetElement.tagName !== 'BUTTON'
            && !inputElements.includes(targetElement.tagName.toLowerCase())) {
            /* Space default-scrolls the nearest scrollable ancestor (#scroll-container has
             * overflow when zoomValue > 100), jumping the canvas as Quick Add opens.
             * Focused buttons keep their native Space activation. */
            e.preventDefault();
            quickAddMouse.x = mouseUnit.x;
            quickAddMouse.y = mouseUnit.y;
            toggleQuickAdd(true);
        }


        if (!inputElements.includes(targetElement.tagName.toLowerCase()) && (!(e.ctrlKey || e.metaKey))) {

            if (isWallBuilderOn) {
                if (key === 's') {
                    changeWallBuilderWall(key);
                } else if (key === 'g') {
                    changeWallBuilderWall(key);
                } else if (key === 'w') {
                    changeWallBuilderWall(key);
                } else if (key === 'c') {
                    changeWallBuilderWall(key);
                }
            }
            else if ((key === 'c')) { /* camera coverage toggle */
                cameraCoverageVisible();
                displayDistanceCoverageVisible(false);
                microphoneCoverageVisible(false);
            }
            else if ((key === 'd')) { /* display coverage toggle */
                cameraCoverageVisible(false);
                displayDistanceCoverageVisible();
                microphoneCoverageVisible(false);
            }
            else if ((key === 'm')) { /* display mic coverage toggle */
                cameraCoverageVisible(false);
                displayDistanceCoverageVisible(false);
                microphoneCoverageVisible();
            }
        }
    }



    if (['INPUT', 'TEXTAREA', 'BUTTON'].includes(tagName)) return;

    if (key === 'Shift') {
        isShiftKeyDown = true;
    }



    /* duplicate item takes time, so prevent default anytime the D key is pressed */
    if (key === 'd') {
        e.preventDefault();
    }

    if (key === 'Backspace' || key === 'Delete') {
        e.preventDefault();
        deleteTrNodes();
        isShortCutKeyUsed = true;
    }
    else if ((key === 'Escape' || key === 'Esc')) {
        if (isMeasuringToolOn) {
            hideMeasuringTool()

        } else if (isSelectingTwoPointsOn) {
            hideSelect2PointsShapes();
            const updateButton = document.getElementById('btnUpdateImageScale');
            if (updateButton instanceof HTMLButtonElement) updateButton.disabled = true;
        }

        closeAllDialogModals();

        if (isWallBuilderOn && wallBuilderWritingState !== 'none') {

            wallBuilderRestart();
        } else if (isWallBuilderOn) {
            wallBuilderOn(false);
        }

        if (isWallWriterOn2 && wallWriterConnectorLine2.isVisible()) {
            wallBuilderRestart2();
        } else if (isWallWriterOn2) {
            wallBuilderOn2(false);
        }


        if (!(simplePathEditorId === '' || simplePathEditorId === 'none')) {
            polyBuilderOn(false);
            updateItem();
        } else if (isPolyBuilderOn) {
            polyBuilderOn(false);
        }


        e.preventDefault();
        toggleQuickAdd(false);
        tr.nodes([]);
        enableCopyDelBtn();
    }
    else if ((key === 'z') && e.shiftKey && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        btnRedoClicked();
        isShortCutKeyUsed = true;
    }
    else if (e.ctrlKey || e.metaKey) {

        if (key === 'y' || key === 'z' || key === 'r') {
            e.preventDefault();
        }

        if (key === 'y' && redoArray.length > 0) {
            isShortCutKeyUsed = true;
        }
        else if (key === 'z' && isWallBuilderOn) {
            /* In Wall Builder, ctrl-z removes the last created wall instead of running the standard undo. */
            if (undoLastWallBuilderWall()) isShortCutKeyUsed = true;
        }
        else if (key === 'z' && undoArray.length > 1) {
            btnUndoClicked();
            isShortCutKeyUsed = true;
        }
        else if (key === 'd' && tr.nodes().length > 0) {
            e.preventDefault();
            duplicateItems();
            isShortCutKeyUsed = true;
        } else if (key === 'c') {
            copyItems();
            isShortCutKeyUsed = true;
        } else if (key === 'v') {
            pasteItems(false);
            isShortCutKeyUsed = true;
        } else if (key === 'x') {
            cutItems();
            isShortCutKeyUsed = true;
        } else if (key === 'r') {
            e.preventDefault();
            rotateTrNodeItems();
            isShortCutKeyUsed = true;
        } else if (key === 'g' && !e.shiftKey) {
            e.preventDefault();
            createGroup();
            isShortCutKeyUsed = true;
        } else if (key === 'g' && e.shiftKey) {
            e.preventDefault();
            ungroupSelectedItems();
            isShortCutKeyUsed = true;
        }
    }

    /* make a copy of the tr node for speed. After changes, restore tr.nodes([]) */
    const trNodesCopy = tr.nodes().slice();

    tr.nodes([]);
    hideAllCoverageGroups(true);

    trNodesCopy.forEach(shape => {

        if (e.ctrlKey || e.metaKey) {

            if (e.keyCode === 37) {
                // rotateNodeAroundCenter(shape, DELTA);
            } else if (e.keyCode === 38) {
                if (!shape.data_zPosition) {
                    shape.data_zPosition = 0;
                }
                const increment = DELTA * 0.01;
                const elevation = shape.data_zPosition;
                shape.data_zPosition = round(typeof elevation === 'string' ? Number(elevation + increment) : elevation + increment);

                isShortCutKeyUsed = true;
            } else if (e.keyCode === 39) {
                //
            } else if (e.keyCode === 40) {

                if (!shape.data_zPosition) {
                    shape.data_zPosition = 0;
                }
                shape.data_zPosition = round(Number(shape.data_zPosition) - DELTA * 0.01);

                isShortCutKeyUsed = true;
            }
        } else {

            if (e.keyCode === 37) {
                shape.x(shape.x() - DELTA);
                isShortCutKeyUsed = true;
            } else if (e.keyCode === 38) {
                shape.y(shape.y() - DELTA);
                isShortCutKeyUsed = true;
            } else if (e.keyCode === 39) {
                shape.x(shape.x() + DELTA);
                isShortCutKeyUsed = true;
            } else if (e.keyCode === 40) {
                shape.y(shape.y() + DELTA);
                isShortCutKeyUsed = true;
            }

        }


        if (isShortCutKeyUsed) {
            e.preventDefault();
            updateShading(shape);

            lastKeyDownMovement = true;
        }

        if (tr.nodes().length === 1 || trNodesCopy.length === 1) {
            updateFormatDetails(shape.id());
        }
    })

    /* Arrow-key nudge fires no dragend, so rebuild the room-part wall preview here the way the drag path does. */
    if (isShortCutKeyUsed && trNodesCopy.some(shape => shape.data_deviceid && isRoomPart(shape.data_deviceid))) {
        drawRoomPartDefaultWallsPreviews();
    }

    hideAllCoverageGroups(false);
    tr.nodes(trNodesCopy);
}

function onKeyUp(e: KeyboardEvent): void {
    if (lastKeyDownMovement) canvasToJson();
    lastKeyDownMovement = false;

    if (e.key === 'Shift') {
        isShiftKeyDown = false;
    }
}
