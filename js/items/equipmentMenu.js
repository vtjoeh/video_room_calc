(function () {
    const sections = [
        ['camera', ['videoDevice']],
        ['boardPro', []],
        ['personalDevices', []],
        ['cameraDevices', ['camera']],
        ['cameraLegacy', []],
        ['microphone', ['microphone', 'speaker']],
        ['displays', ['display', 'projector']],
        ['navigators', ['navigator']],
        ['tables', ['table', 'cabinet']],
        ['walls', ['wall', 'column', 'shape', 'annotation', 'ceilingFixture']],
        ['chairs', ['chair', 'door', 'person', 'plant', 'sofa']],
        ['accessibility', ['accessibility']],
        ['stageFloor', ['floorSurface']],
        ['cableLid', ['cable']],
        ['ciscoDesktop', ['phone', 'headset']],
        ['desktop', ['desktopEquipment', 'unknownObject']],
        ['codecSwitch', ['switch', 'codec']],
    ];
    const sectionByType = new Map(sections.flatMap(([section, types]) =>
        types.map(type => [type, section])
    ));

    function equipmentSections(includeLegacy, byId) {
        const itemsBySection = new Map(sections.map(([section]) => [section, []]));

        for (const item of Object.values(byId)) {
            const placement = item.equipment;
            if (item.retired || placement === false || (placement?.legacyOnly && !includeLegacy)) continue;

            const section = placement?.section ?? sectionByType.get(item.type);
            itemsBySection.get(section)?.push(item);
        }

        const position = item => item.equipment?.order ?? Number.MAX_SAFE_INTEGER;
        return sections.map(([section]) => ({
            container: section + 'MenuContainer',
            ids: itemsBySection.get(section)
                .sort((a, b) => position(a) - position(b))
                .map(item => item.id),
        }));
    }

    window.VRC.items.equipmentSections = equipmentSections;
})();
