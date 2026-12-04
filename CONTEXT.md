# Video Room Calculator

Video Room Calculator lays out meeting rooms on a 2D canvas and exchanges
room designs with Workspace Designer.

## Language

### Design object

A built-in device, furniture type, shape, annotation, or Room Part defined
in the item catalog. Its ID and URL key identify it across saved designs.
Its catalog definition describes how it appears in VRC and how Workspace
Designer represents it.

### Design object type

The kind of object a definition describes, such as table, microphone, or
ceiling fixture. Equipment sections accept one or more types. Rendering and
export still route by the definition's legacy rendering group.

### Placed item

An instance of a design object in a room. It has its own ID and geometry and
references the definition by `data_deviceid`.

### Group

A bundle of placed items that the user can select and move together.

### Custom Item

A bundle of placed items that can be stored as a reusable library template.
The template family and each placed instance have separate identifiers.

### VRC layer

A named user grouping with visibility and lock settings. Konva layers belong
to canvas rendering.

### Room Part

A rectangular or irregular room within a floor plan. The user can zoom into
a Room Part to work on that room.
