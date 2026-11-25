/* Template selection and restore last design. */

function requiredTemplateSelect(id: string): HTMLSelectElement {
    const element = document.getElementById(id);
    if (!(element instanceof HTMLSelectElement)) throw new Error(`Expected select element #${id}`);
    return element;
}

function requiredTemplateDialog(id: string): HTMLDialogElement {
    const element = document.getElementById(id);
    if (!(element instanceof HTMLDialogElement)) throw new Error(`Expected dialog element #${id}`);
    return element;
}

function requiredTemplateButton(id: string): HTMLButtonElement {
    const element = document.getElementById(id);
    if (!(element instanceof HTMLButtonElement)) throw new Error(`Expected button element #${id}`);
    return element;
}

function createTemplateButton(template: RoomTemplate): HTMLDivElement {
    const { name, url, note, noteUrl, image } = template;
    const box = document.createElement('div');
    box.className = 'room-template';
    const button = document.createElement('button');
    const label = document.createElement('span');
    label.innerText = name;
    button.type = 'button';
    button.className = 'templateLinks';
    button.onclick = () => loadTemplate(url);
    box.appendChild(button);

    const img = document.createElement('img');
    img.src = `./assets/images/templates/${image}`;
    img.alt = '';
    img.inert = true; /* used to remove the Edge image search */
    button.appendChild(img);

    button.appendChild(label);

    if (note) {
        const a = document.createElement('a');
        a.innerText = note;
        if (noteUrl) a.href = noteUrl;
        a.target = '_blank';
        a.className = 'infoText';
        box.appendChild(a);
    }

    return box;
}

function populateTemplates() {
    const parent = document.querySelector('#room-templates');
    if (!parent) return;
    const placeholders = Array.from(parent.querySelectorAll('.room-template-placeholder'));
    templates.forEach((template, idx) => {
        const tile = createTemplateButton(template);
        const ph = placeholders[idx];
        if (ph) {
            parent.replaceChild(tile, ph);
        } else {
            parent.appendChild(tile);
        }
    });
    for (let i = templates.length; i < placeholders.length; i++) {
        placeholders[i].remove();
    }
    parent.classList.remove('templates-loading');
}

function ensureTemplatesPopulated() {
    if (_templatesPopulationPromise) return _templatesPopulationPromise;
    try {
        populateTemplates();
        _templatesPopulationPromise = Promise.resolve();
    } catch (err) {
        console.error('populateTemplates() failed', err);
        _templatesPopulationPromise = Promise.reject(err);
    }
    return _templatesPopulationPromise;
}

/* "Reload last design" tile: first dialog open + prior undo data + not ?x= link. */
function syncReloadLastDesignButton() {
    const parent = document.querySelector('#room-templates');
    if (!parent) return;
    const existing = document.getElementById('btnReloadLastDesign');

    const shouldShow = (newRoomDialogOpenCount <= 1)
        && priorUndoArrayHasData
        && !roomLoadedFromXQuery;
    if (!shouldShow) {
        if (existing) existing.remove();
        return;
    }
    if (existing) {
        if (parent.firstChild !== existing) {
            parent.insertBefore(existing, parent.firstChild);
        }
        return;
    }

    const box = document.createElement('div');
    box.id = 'btnReloadLastDesign';
    box.className = 'room-template';

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'templateLinks';
    button.title = 'Reload last design';
    button.onclick = () => {
        closeNewRoomDialog();
        reloadLastNonEmptyDesign();
    };

    const iconWrap = document.createElement('div');
    iconWrap.className = 'reloadLastDesignIconWrap';
    const i = document.createElement('i');
    i.className = 'icon icon-undo-regular reloadLastDesignIcon';
    i.setAttribute('aria-hidden', 'true');
    iconWrap.appendChild(i);
    button.appendChild(iconWrap);

    const label = document.createElement('span');
    label.innerText = 'Reload last design';
    button.appendChild(label);

    box.appendChild(button);
    parent.insertBefore(box, parent.firstChild);
}

/* keep the unit as the last selected value of the end user */
function keepDefaultUnit() {

    if (localStorage.getItem('useDefaultUnitCheckBox') === 'true') return;  /* exit if 'useDefaultUnitCheckBox' was selected */

    let defaultUnit = localStorage.getItem('defaultUnit');

    if (!(defaultUnit === 'none')) {
        if (defaultUnit === 'feet' && roomObj.unit === 'meters') {
            requiredTemplateSelect('drpMetersFeet').value = 'feet';
            convertMetersFeet('noDraw');

        }
        else if (defaultUnit === 'meters' && roomObj.unit === 'feet') {
            requiredTemplateSelect('drpMetersFeet').value = 'meters';
            convertMetersFeet('noDraw');
        }
    }
}

function loadTemplate(x: string): void {
    if (isLoadingTemplate) return;

    zoomInOut('reset');
    isLoadingTemplate = true;

    requiredTemplateDialog('dialogLoadingTemplate').showModal();

    if (mobileDevice === 'RoomOS') {

        loadTemplateTime = 1500;
    }




    resetRoomObj();
    x = x.replaceAll('+', ' ');
    x = x.replace(/(.*\d)v[0-9.]+(.*)/, `$1v${version}$2`); /* regardless of original template verion update to latest version in URL */
    x = decodeURIComponent(x);
    parseShortenedXYUrl(x);

    keepDefaultUnit();

    roomObj.roomId = createRoomId();

    const roomItems = VRC.state.roomItems;
    if (!roomItems) throw new Error('Room item state is unavailable');
    roomItems.dedupe(roomObj);
    roomObj.items = reorderItemsForSharing(roomObj.items); /* pre-optimize URL order on load, same as the template-link click */
    drawRoom(true, true);
    requiredTemplateButton('defaultOpenTab').click();
    requiredTemplateButton('subTabRoomSetup').click();
    setTimeout(() => {
        zoomInOut('reset');
        drawRoom();
        canvasToJson();
        setTimeout(() => {
            createShareableLink();
            zoomInOut('reset');
        }, 500);


    }, 500);

    setTimeout(() => {
        isLoadingTemplate = false;
        requiredTemplateDialog('dialogLoadingTemplate').close();
    }, loadTemplateTime)

    closeNewRoomDialog();
}
