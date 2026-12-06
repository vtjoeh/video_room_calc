
**Video Room Calculator for Cisco video devices by Joe Hughes** (beta)
https://collabexperience.com


**0.1.675**
- Holiday Theme switch returned from last year.
- Support for updated Stadium Seating stairs object from the Workspace Designer latest release.
- Tweaked Light / Dark mode CSS.

**0.1.674**
- Updated Dark/Light theme colors.
- Bug fixes.

**0.1.673**
- Refreshed the interface with Cisco Momentum design tokens.
- Added System, Light and Dark theme options, with improved theme controls and consistent appearance across the app and editors.
- Updated Cisco color labels and hid the color control for Board Pro.

**0.1.672**
- New **Ceiling Speaker Pro**!!!
- Support for **speaker coverage**, matching the new speaker coverage in the Workspace Designer, for video devices with speakers and the new Ceiling Speaker Pro.
- **Google Meet** as a new Software Experience.

**0.1.671**
- After entering a Room Part, there are updated the tolerances for item exports to the Workspace Designer. Whatever the room will not send to the Workspace Designer is grayed out (dimmed) on the Room Canvas, but still editable.
- Removed the designer.cisco.com (beta) option from the Workspace Designer site list. The designer.cisco.com site now redirects to designer.webex.com, so the option is no longer needed.
- Bug fixes.


**0.1.670** 
- Ceiling Grid is automatically added to the Ceiling Grid layer. If it does not exist, it is created. 
- Ceiiing Grid has an optional first grid width and length value. 
- Refracatoring of code 


**0.1.665**
- Added Custom Window Wall with Window Editor. Draw windows, open window space or open doorway space onto a wall. 

**0.1.664**
- Added a new Ceiling Pole. Put in the Z value (base elevation) and it will touch the ceiling. 
- bug fixes. 
- Updated tutorial videos. 

**v0.1.663**
- Edit irregular Room Part. 

**v0.1.661 Release Notes**
- moved aroud menus and added button for Wall Builder 

**v0.1.660 Release Notes**
- Bug fixes. 

**0.1.659 Release Notes**
- Added a Path Editor app to more easily edit custom Path Shapes. 

**v0.1.658** 
- Custom Display coverage based on AVIXA DISCAS BDM and ADM. This is only shown in the Video Room Calculator and not the Workspace Designer. 

**0.1.657 Release Notes**
- Room parts to support multi-room desings. 
- Export inventory to CSV. 
 
**v0.1.656 Release Notes**
- Progressive Web App (PWA). Added support as a Progressive Web App so the Video Room Calculator can be installed locally on a PC or Mac. Workspace Designer integration still requires an active internet connection.
- Moved the FAQ and Release Notes off of GitHub and onto the website. Look on the help menu for the links.

**v0.1.655 Release Notes**
- Support for Cisco Devices for Zoom Roomss. For more information see [InfoComm 2026: Extending the Agentic Workplace to Every Meeting Platform](https://blog.webex.com/collaboration/infocomm-2026-extending-agentic-workplace-every-meeting-platform/).

**v0.1.654 Release Notes**
- Option to have Shareable Template Hyperlink open Workspace Designer automatically. Use dropdown to select the percentage.
- Wall Builder improvements for snapping to walls.

**v0.1.653 Release Notes**
- Shortened the Shareable Template Hyperlink for repeated items. Larger rooms could see a 20-40% reduction in URL length.
- Bug fixes 🐞 and optimization 🐇.

**v0.1.652 Release Notes** 🚀
- New product **Board Pro G3** 🎉
- Added new item Bar (table) 🍻
- Switches and Codecs are now on the menu. Both switches and codecs are primarily used for the cable map in the Workspace Designer.
- Improved menu flow and popup guidance for certain tricky items like switches and codecs. ➡️
- New **Getting Started and Tips & Tricks** video on the Help menu. 🎥
- Added Ceiling Grid for ceiling surveys. It is best to place the Ceiling Grid on its own layer "Ceiling Grid" and lock it or make it invisible. 🏗️
- Squashed some more bugs! 🐞

**v0.1.651 Release Notes** 🎉
- Performance issues have been addressed, especially in large rooms with zoom 🚀
- Certified Displays are now supported! 🖥️
- New "build on export" items: Security Camera (generic), Ceiling Fan.
- Snap to Objects has been improved to work smoothly when resizing items like walls. 🛠️
- Bug fixes 🐞

**v0.1.650 Release Notes**
- New Items: 🆕 Workspace Designer Text, VRC Text (visible only in the VRC), Dimension Lines, Cones, Row of Swivel Chairs, Row of Stool Chairs
- The Row of Chairs now includes a **Distance Between Center of Chairs** setting and a **Number of Chairs** option. 🪑✨

**v0.1.649 Release Notes** 🚀
- ⚡ Refactored undo/redo for speed, undo no longer forces 100% zoom.
- 💾 New **Storage and Local Data** viewer (Details → Settings) — see browser storage usage and clear undo/redo history or all local data.
- 🏃 Templates tab in the New Room dialog now populates instantly.
- 🐞 Bug fixes, CSS fixes and internal refactoring.
- Underlying JSON format for vrc.json items array and coverage toggles have changed. Old files are backwards compatible on upload.

**v0.1.648 Release Notes**
- New badge to show when Layers are locked or hidden, and the current mode. 🏷️
- Refactoring and Workspace Designer import improvements. 🛠️

**0.1.647 Release Notes**
- Group and ungroup items.
- Create a Custom Item. Custom Items are a special group.
-- Add optional **Author** and **Description** fields when creating a Custom Item.
-- Save a single **Custom Path Shape** as a Custom Item.
-- Store in your local library. 📚
-- Library Custom Items appear as tiles in the **Quick Add** menu (press space bar). 🌟
-- Export Custom Item library files to back up or share with others. 🔄
-- Import Custom Item library files. 📥
- **Add a little Color**: Color and opacity for items like Walls, Boxes, and Columns. 🎨
- **Equipment Menu**: Improved menu and search for items. 🔍
- Select all items on a layer. 🗂️
- xConfig import now accepts bare config dumps (no `xConfiguration` prefix required). 🛠️
- Bug fixes. 🐞

**v0.1.646**
Bug fixes.

**v0.1.645 Release Notes**
- Added **Reload Last Design** button on the start template. 🖼️
- Previously updated background images are now selected under **Details → Room Floor Plan**. 🌄
- Moved undoArray from localStorage to IndexedDB for improved performance. 🔄
- Export DXF files. Exported as simple objects. Use **Save → Download File drop down**. 😀
- Import video devices using xconfig.txt files with Cinematic Meeting features to display cameras and microphones for troubleshooting. 🛠️
- Updated the Workspace Designer test site, enabling end users to easily switch to designer.cisco.com (beta). **Details → Settings → Workspace Designer Site.** 🖥️

**v0.1.644 Release Notes**
- Added feature Layers to show/hide or lock/umlock layers. Feature is considered experimental and might change.
- Fixed bug with multiple large pathShapes (SVG path) not exporting to Workspace Designer consistently.
- Now using Claude to help manage product.

**v0.1.643 Release Notes**
- Added new object Ceiling Speaker (objecType: 'loudspeaker').

**v0.1.642 Release Notes**
- Added a close (x) and pop-out button ⛶↗ to the split-view for the Workspace Designer.
- The toggle **Rototatin Snap Off** has been changed to **Rotation Snap** as the wording was confusing. The toggle is now reversed.
- Fixed an issue where selecting only 1 point for the Room Floor Plan wizard and clicking the update button caused the room floor plan to appear deleted.

**v0.1.641 Pre-Release Notes** 🎉 🎉 🎉
- The **Split View** feature in Workspace Designer is finally here! 🎉 You can still open the WD in a new tab as well!
- We are now using designer.webex.com as the main site for Workspace Designer instead of the longer URL 🌐
- The **Preview** button has been renamed to **3D View** 👀
- Fixed those pesky scaling issues during browser resizing for trapezoid and U-shaped tables 🔧✨

**v0.1.640 release notes**
- **New Products:** 🎉 **Desk Pro G2** & **Room Kit Pro G2** are now supported. 🎉
- **New Item:** Huddle Table (bullet) - Table for huddle rooms.
- **Display Coverage Update:** Updated display coverage now better align with the visuals in the Workspace Designer.
- The Room Kit Pro (G1) and Desk Pro (G1) have been removed from the main menu but remain accessible in the Quick Add search menu.
**Known issues:**
-- Workspace Designer (WD) custom rooms API inadvertently changed how Tilt works for displays. Tilted displays in the WD might appear with "Lean" depending on Rotation. For definitions of Tilt, Lean, and Rotation, see [Workspace Designer: Custom Rooms](https://www.webex.com/us/en/workspaces/workspace-designer.html?#/article/CustomRooms) This will be fixed in a later release.
-- Half Round (bullet) Table does not fully support "Rectangular Corners" in the Workspace Designer custom rooms API.
-- Dual PTZ is not yet supported in the Workspace Designer custom rooms API. Imported designs imported from the WD will show cameras, but there are no camera button views in the WD.

**v0.1.639**
- fixed bug on import of webcams from Workspace Designer file introduced in v0.1.638.
- Optimization for larger files.

**v0.1.638 release**
- **Auto Z-Position:** Automatically places cameras and selected video devices on top of displays after dragging the camera onto the display by adjusting the z-position to align with the top of the display. The default value is On, but it can be turned off by clicking the Ellipse [...] and toggling **Auto Z Position** to off. 📸🖥️
- **Rotate Room:** Rotate the entire room either clockwise or counter-clockwise. 🔄
- Updated the default **Snap to Objects** setting to on if no saved setting is found. 📏
- New **Credenza / Cabinet** item added. 🪑
- Disabled the Christmas theme. 🎄
- Bug fixes and optimization. 🐞✨

**v0.1.637**
- 🛠️ A new Wall Builder tool is now available under Equipment ➔ Furniture ➔ Walls or use the Quick Add menu. The Wall Builder allows you to quickly draw multiple walls, which are positioned at "miter" angles to one another when exported to the Workspace Designer.
- ✏️ Update multiple selected items for the attributes: item label, x, y, z, width, length, height, or item rotation.
- Quick Add button (search icon) added under Equipment tab. 🔎

**v0.1.636**
- Added **Draw Simple Path** feature to Custom Path Shapes.
- Enabled copying items between tabs of different units.
- Improved help icon for tooltips.
- Refactored code.

**v0.1.635**
- scale updates

**v0.1.634**
- Configurable default walls are now supported on the production Workspace Designer site. 🎨
- Christmas theme support is now available on the production Workspace Designer site. 🎄
- A new Measuring Tool has been added, found under the ellipses (…) 📏
- Room Bar BYOD and Web Cam 1080p now supported.
- Display 21:9 improvements to Workspace Designer.

**v0.1.633**
- Improvements to configuraable default walls.

**v0.1.632**
- Improvements to the configurable walls.
- On touch devices open right click menu by holding down for 2 seconds.
- Added data.vrc object on export to Workspace Designer JSON file.
- Support to turn on/off holiday theme when exporting to the Workspace Designer.

***v0.1.631**
- Support for designer.cisco.com configurable walls. The Video Room Calculator refers to these walls as Default Walls.

**v0.1.630**
- Setting **Rotation Snap Off** added.
- Update on room canvas refresh on window resize.

**v0.1.629**
- Background **Room Floor Plan** is now saved in the vrc.json file.  The Room Floor Plan is not saved in the Shareable Hyperlink Template.
- **Room Floor Plan** now has a delete button.
- Added field **Path Shape** for the **Path Shape** object.  The `<path>` is parsed from the `{"path":"<path>"}`.

**v0.1.628**
- New object **Path Shape**. The Path Shape is a new object currently being tested. To add a Path Shape, use the **Quick Add** menu by pressing the space bar and then searching for `** custom path shape`. The Path Shape has an **Item Label** of:
`{"path":"<path>"}`
for example:
`{"path": "M -1.4 0 Q 0 1.4 1.4 0 L 1 -0.4 Q 0 0.6 -1 -0.4 Z"}`
  - The path format is in SVG path format. Units are in meters regardless of whether you are using feet or meters for the design.
  - The path will draw the same shape in both the Video Room Calculator and the Workspace Designer.
  - The Workspace Designer `thickness` parameter is translated to `height` in the VRC.
  - For more details, see the beta [Workspace Designer: Custom Rooms](https://designer.cisco.com/#/article/CustomRooms) article.


**0.1.627**
- New **Quick Add Menu**: Type `space bar` to access the Quick Add menu and search for objects. 🌟
 - Objects are added at the location of the arrow as long as the cursor is within the room. If the cursor is outside the room, the new object is placed in the center of the room. 🏠
 - Objects with names ending in a single star (*) are only found if **Workspace Designer partially or non-supported items:** is toggled on. ⚙️
 - Objects with names starting with an underline (_) or ending in double stars (**) are excluded from the Quick Add Menu. ❌
       - Names starting with an underline (_) are typically deprecated objects maintained for backward compatibility. 🔄
      - Names ending with ** are typically only available on import from the Workspace Designer. 📥
      - Type ** in the search to find all items except those that start with _.
  - Quick Add has been added to the right-click menu. 🖱️

- Shortcut keys `c`, `m`, & `d` toggle camera coverage, microphone coverage, & display coverage. 🎥 🎤 🖥️
- Added new objects: Column/Cylinder and Sphere. 🔵🔳
- updated reach of Room Vision camera coverage to match changes in Workspace Designer
- Video Room Calculator will open the Workspace Designer in unit feet or meters as set in the VRC.


**v0.1.626**
- Objects for the Ceiling Projector and Projector Screen have been added. 🎥🖥️
- A bug fix has been implemented for the Workspace Designer import concerning HDMI, USB-C, and Multi-Head. 🛠️
- When testing against the beta version of Workspace Designer, use ctrl-3 to open an iFrame of the Workspace Designer (on Mac, ctrl-w still works). See the bottom of the help section. 📚

**v0.1.625**
- Added support for HDMI, USB-C and Multi-Head cable objects.  Switch or combine under Item Type.
- Added Stool Chair. To use a Stool Chair first insert a chair then change the Item Type.

**v0.1.624**
- Support for 21:9 display in Workspace Designer, MTR only.
- Changed name of **Equipment->Microphones** to **Equipment->Peripherals**. Moved items on equipment menu.
- Added to **Equipment->Peripherals** objects headset, web cam, monitor, keyboard & phone. Phone and headset models can be changed after being added to room canvas under **Item Type**.
- bug fixes.

**v0.1.623**
- A UUID roomId is now added to the Workspace Designer export and VRC JSON files.  The roomId will allow for tracking a room between the Workspace Designer and Video Room Calculator on export and import.
A new roomId is created when:
  - Video Room Calculator web page refresh
  - Opening a new template or creating a blank canvas
  - Using Quick Setup
  - Opening a file that does not contain a roomId object

**v0.1.622**
- Template update.

**v0.1.621**
- Cisco Desk and Desk Mini are now fully supported in the Video Room Calculator and Workspace Designer.
- Flipped Room Vision PTZ and PTZ 4K now display the lowest point of the camera when exported to the Workspace Designer, aligning more closely with Cisco documentation recommendations. This change only affects new designs moving forward, as new Video Room Calculator objects have been created. Previous designs with the PTZ cameras will operate as they did before when exported to the Workspace Designer.
- RoomOS mode now opens the Workspace Designer in the expanded mode of the room using https://<wd site>?preview=1
- Added a swivel chair. Access by changing the Item Type of a chair.

**v0.1.620**
- Changed the **Background Image** name to **Room Floor Plan.** Located at **Details --> Room Floor Plan.**
- Bug fix: Export of the analog Ceiling Mic now properly shows 180-degree coverage in the Workspace Designer.

**v0.1.619**
- fixed import of Video Room Calculator JSON correctly setting the "Remove Default Walls" and "Add Ceiling" options.
- added attribute {"ceilingHeight": x } to export of the Ceiling Microphone. This attribute works with designer.cisco.com when a room does not have default walls.

**v0.1.618**
- fixed multi-selection issue for boxes and stage floors.
- fixed bug on RoomOS devices as web app

**v0.1.617**
- Audio coverage has been added to Desk Pro, Desk, and Desk Mini.
- Improvements made to Workspace Designer import and added items on import: display monitor, webcam, share cables, and share cable lid.
- An option to disable auto-conversion of Workspace Designer default walls on import is now available under Details --> Settings.
- Template updates.
- A bug has been fixed on import of Workspace Designer. The VRC does not accept spaces in the item ID; a Workspace Designer ID containing a space is replaced with an underscore (_).


**v0.1.616**
Small improvements:
- Box objects are now positioned on a separate level from the table/wall level. The Box level is situated above the table/wall level. The Stage Floor object is also a box, but it is placed on the lowest room object level. 📦
- **Person Standing (man)** has been added. The default remains **Person Standing (woman)**. After adding **Person Standing**, switch to **Person Standing (man)**. 🚶‍♂️
- Drag .json files onto the room canvas to upload. The .json files used can be exported from Workspace Designer or the Video Room Calculator. 📁
- For testing, if https://collabexperience.com/ is not the location origin & pathname, the VRC automatically opens the beta Workspace Designer site at https://designer.cisco.com
  - ?wd=<https://domain> overrides the above.
  - ?wd=1 will force the use of the default production site https://www.webex.com/us/en/workspaces/workspace-designer.html#/room/custom
  - ?wd=0 or clicking Details-->Settings-->Disable will disable the forced WD site.
- Board Pro and Desk Pro now opens up the Workspace Designer when used as a web app. RoomOS only supports one web browser window, therefore the Workspace Designer opens in a floating iFrame.
- Import 9800 phone (Workspace Designer beta only). 📞

**v0.1.615**
Improvements for importing Workspace Designer files:
- The cable map switch, cable map codec, and carpet are now visible upon import.
- Unknown objects during import will be displayed on the room canvas. If an object lacks width and length, it will show up as a square with a single purple question mark. If width and length are provided, the item will be represented as a resizable rectangle with a purple dashed perimeter. The unknown objectType and additional attributes will be shown in the Label field.
- Minor fixes.

**0.1.614**
- An Open File button has been added to the +New modal, allowing users to open either Video Room Calculator or Workspace Designer JSON formats. 📁
- Button to download Video Room Calculator JSON file format. 📁
- Drop down option to download Workspace Designer JSON format. 📥
- The Shareable Link has been renamed to Shareable Template Link. 🔗

**v0.1.613**
- Experimental feature: Save files locally in JSON format.
  - ctrl+S to **S**ave/download configuration JSON file.
  - ctrl-I to **I**mport file.
- Experimental feature: Import a file from the Workspace Designer. **E**xport a file from while in the Workspace Designer using ctrl-E. **I**mport into the Video Room Calculator using ctrl-I.
- Small fixes.

**v0.1.612**
- Require end user to choose a role for the Room Vision camera or PTZ 4K camera on insert (e.g. Cross-View, Extended Speaker View, et.). "Manual Camera" = PresenterTrack on Workspace Designer export.
- The simulated Display 21:9 slant and tilt orientation now fixed to be similar to other displays when exported to the Workspace Designer.

**v0.1.611** 🥳
- **Workspace Designer Customs Rooms** integration is now publicly available! 🎉🎉🎉🎉
  - Workspace Designer opens in a separate tab.
  - Workspace Designer is a Cisco owned site with its own terms and conditions.
  - Learn more about the [Workspace Designer Custom Rooms API](https://www.webex.com/us/en/workspaces/workspace-designer.html#/article/CustomRooms)
- **New Devices**: Room Vision camera, wall stand for Room Kit EQX, wall & wheel stands for Board Pros.
- **Labels**: Labels now appear on the room canvas by using the Labels toggle button. Cisco devices use the device name by default. 🏷️
- **Swappable Objects**: Added the ability to swap out similar type objects while maintaining attributes like X, Y, Z from the individual items page. 📸 🔄 📷
  - For example, swap a Room Bar for a Room Bar Pro to see the coverage differences. Swap a Board Pro 75 Floor Stand for a Board Pro 75 Wall Stand.
  - Swappable objects will have the same Z value. The center X, Y value is maintained, but length and width dimensions can change upon swap.
- **Camera coverage** has been updated to more closely reflect the Workspace Designer and/or incorporate the Virtual Lens settings. 📸
- **Virtual Lens** is shown on the Room Bar Pro & Board Pros. Lens 1 coverage shows the wide lens, Lens 2 coverage shows the tele-lens, and Lens 3 shows the virtual lens.
- **PTZ 4K Camera + Mount**: The `PTZ 4K camera` object has been updated to `PTZ 4K Camera + Mount` to better match the Workspace Designer object. The older PTZ 4K camera (non-mount) can be found under Workspace Designer's partially/non-supported items. Previous designs won't be affected.
- **Thicker Doors**: Door renderings in the Workspace Designer are now double thickness by default to show on both sides of a wall. Previous designs won't be affected. Left, right, and skinny doors are swappable. 🚪🚪
- Quick Setup automatically adds chairs around the table. 🪑 + 🪑 + 🪑 + 🪑
- Bug fixes, template updates, and other minor changes.

**v0.1.610**
- Fixed Edge browser added an image search button to certain images.
- Added Room Name to quick setup.
- Added extra delay to tooltips.

**v0.1.609**
- Title removed from room canvas to make more space for the actual room.

**v0.1.608**
- Minor bug fixes including update of Ceiling Mic Pro ceiling mount.
- updated templates.

**v0.1.607**

* **Default Wall:** A default wall is now shown on the main room canvas. This can be removed with the **Remove Default Walls** toggle and is reflected in the Workspace Designer.
* **PTZ mount options:** Added mount options for PTZ cameras: Standard, Flipped, and Flipped & Ceiling Pole, which are rendered in Workspace Designer. 📸💈
* **Ceiling Mic Pro Ceiling mount options:** Show the ceiling wire mount.
* **Tilt & Slant:** Introduced Tilt and Slant options for Workspace Designer (public integration release in June). These features are disabled by default; enable them under Details → Settings. If a Shareable Link has Tilt or Slant configured on an item, the fields will be applied regardless of the **Workspace Designer Tilt and Slant** settings. Since the Video Room Calc does not reflect the changes made by Tilt or Slant, these settings remain disabled by default. 🙂🙃
* **New Devices:**
  * **Row of Chairs:** Added a resizable Row of Chairs shape for quickly creating multiple chairs. 🪑🪑🪑
  * **Couch:** Resizable couch. 🛋️
  * **Curved Table:** New Curved Table designed for use with Campfire setups. Enable this under Details → Settings: **Workspace Designer non-supported items**. ⛺️🔥
* Minor bug fixes: Improved multi-select functionality with shortcut keys. 🔧

**v0.1.606**
- 	**🟨Highlight Small Devices🟨** You can now highlight and move any device smaller than 0.5m/1.6ft! Resizable objects like walls remain unaffected. Please note that the highlight small device setting is not saved in the shareable link.
- **Ellipsis Menu Added to Toolbar:** A new three-dot (…) ellipsis menu has been added to the toolbar. The drawing features Snap to Objects and Snap Center to Increment have been moved to this menu. Highlight Small Devices can now be found there. 🔵🔵🔵
-	**🔽Minimize Menu🔼** You now have the ability to open and close the menu, which helps optimize screen real estate on both desktop and mobile. 📱💻
- **Draggable Coverage Menu:** Mic, Display, and Camera coverage menus (activated by holding down the perspective button) can be dragged if needed to temporarily see more of the room canvas. 🖼️ 🎥🎤
- Small bug fixes. 🐞
- For an overview of features, see the Vidcast [Video Room Calc v0.1.606 feature overview](https://app.vidcast.io/share/619c0bd1-7b9e-487c-be5a-afd7c3454ad3)

**v0.1.605**
- Quick Fix: Google search occasionally displayed a legacy URL query string format that, when clicked, resulted in a redirect to version v0.0 of the Video Room Calculator. This issue occurred because, when the Video Room Calculator site is unable to parse a legacy version, it redirects users to a backup site to ensure that your data is not lost.

**v0.1.604**
- shift+ctrl+z/shift+cmd-z now works as an Undo shortcut. The previous shortcut of ctrl-y/cmd-y still works. ↪️
- A blank default room size will no longer appear as a URL queryString parameter, as it is unnecessary.
- Maximum width for control button group above the room canvas has been set to 850px for better support with wide displays.
- A bug has been resolved where the undo function did not update the Shareable Link URL until another action was performed.
- Additional minor changes have been implemented. 😊✨

**v0.1.601, v0.1.602, v0.1.603**
- Duplicating chairs [ctrl-d] spaces them evenly for quicker chair setup 🪑✨
- Fixed tooltip overlaps & other minor issues 🔧

**v0.1.600**
New Features:
- Major UI/reskin changes 🌟🌟🌟
- Moved templates and Quick Setup menu to New dialog window 🆕
- Visiting https://collabexperience.com/ (no shareable link querystring parameters) automatically opens the New dialog window.
- Added right-click menu for copy, paste, delete, etc. 📋✂️🗑️
- Ctrl-R/Cmd-R to rotate 🔄.
- Update/Down/Left/Right arrows now move multiple items ⬆️⬇️⬅️➡️.
- Ability to see individually selected and unselected items highlighted in blue when using shift+clicking on items 🔵.
- `Esc` key to unselect all items ❌.
- To get details on an object, now use single click and instead of double click. 🎯
- Cam, mic, and display reach buttons now discreetly toggle their perspective settings to keep the canvas cleaner (Power user's - click and hold for 1 sec on the cam, mic, or display buttons to turn the shading on/off for individual devices) 🎥🎤🖥️.
- Removed items from the default Equipment list that are not supported in the Workspace Designer 🧊. They can be added back in by the power user Details —> Settings —> Workspace ⚙️.  Workspace Designer integration still requires a Cisco VPN

**v0.1.515, v0.1.516**
- Items off stage no longer show up in the URL, Shareable Link or Workspace Designer Custom Room. Items off stage are still there during multi-item drag & drop or room resizes.
- Code optimization.

**v0.1.514**
- Added warning when a 2nd video device (not camera) is added to the room canvas.  The **PTZ 4K** camera on the below picture is actually a **Room Kit EQ: PTZ 4K Camera**
- Reduced Quick Setup items in the video devices menu.
- Bug fixes.
<img width="275" alt="image" src="https://github.com/user-attachments/assets/def64fdf-e553-482f-92b9-5452e5444cbc" />

**v0.1.513**
- It is now possible to disable the camera FOV, audio reach, or display reach for a single object. Simply double-click on the object on the Video Room Calc canvas and three new buttons will appear next to the Update Item button.
<img width="312" alt="image" src="https://github.com/user-attachments/assets/4ddda88d-891b-4873-bb88-0fbc38581ae1" />

- **Stage Floor:** A new object called Stage Floor has been added. It can be found under **Equipment** -> **Furniture** -> **Stage Floor.** The Stage Floor is similar to the Box object, but stage floor always remains at the lowest level on the room canvas. This is useful when creating a custom room with a stage, as Box objects are typically on the same level as Tables and Walls.
- The **Software Experience: MTR or Webex** is now supported for Workspace Designer Custom Rooms. Under **Details** -> **Room** -> **Software Experience:** **MTR** or **Webex**.
- Orphaned objects that are not on the VRC canvas will not be visible in the Workspace Designer export. They will be marked as {"hidden": true} in the JSON.
- The Displays and Cameras now have a read-only **Top Elevation field** making it easier to determine what the base elevation of a camera sitting on top of display should be when working with the Workspace Designer Custom Rooms. Double-click on the object to see this information in the **Details** -> **Item** menu.
- An issue has been fixed where the displays base elevation on export to the Workspace Designer Custom Rooms were too high.  Displays will now be accurately placed. Existing Video Room Calculator designs will need displays's base elevation updated to work properly with the Workspace Designer.
- Bug fixes.

**v0.1.512 (not published)**
- Bug fixes.

**v0.1.511**
- Provide user warning if the URL file size exceeds 8190 characters, which is about 500 objects on the canvas.
- Fixed some bugs related to local storage.

**v0.1.510**
- Added help button directing users to the new [Video Room Calculator discussion (Webex Space)](https://eurl.io/#4d-kKP6l1) .
- Optimized for use on Cisco Desk Pro and Board Pro as a web app by adding in timers/delays.
- Fixed bugs.
- Increased URL size from 4094 characters to 8190.  To date only one person has reported hitting the limit of 4094 characters.

**v0.1.509**
- **Experimental Feature: Custom Rooms** Added support for experimental [Workspace Designer](https://www.webex.com/us/en/workspaces/workspace-designer.html) **Custom Rooms** cross-launch.
  - Steps:
    - Requires Cisco network/VPN to reach Workspace Designer internal test site.
    - Draw your room in the Video Room Calc.
    - Click on the upper right corner cube icon.
    - Internal Workspace Designer opens in a pop-up tab.
  - https://collabexperience.com checks to see if the internal Cisco site is accessible before opening:
      - If not accessible, ** **Requires a Cisco network connection.** ** label is shown in red.
      - If not accessible, the cube icon will be grayed out but still enabled.
      - All buttons work regardless of messages since the user could make a VPN connection at any moment without the browser knowing.
  - Not all devices in the Video Room Calc are supported by the Work Space Designer.
- Color and Role added to **Details** --> **Items**
  - Feature mostly applicable to experimental **Custom Rooms** feature.
  - Color changes the color in the Workspace Designer only and not the Video Room Calc.
  - Role changes the screen role or camera role value on the Workspace Designer.
  - PTZ 4K camera roles include Cross-view, Extended Reach or PresenterTrack. The FOV on the VRC canvas will change based on these roles.
    - **Caution: **  It is possible to create combinations of **roles** for the display and/or cameras that are not supported by the actual video devices.
- Added Board Pro G2 55 & 70 model Floor Stand models.
- Change display width between 65" to 85" for the Room Kit EQX and Room Kit EQX Floor Stand Model
    - Please be aware that not all 85" displays will fit in the Room Kit EQX.  75" is a safer size if displays are untested.
- Removed device type _Room Kit EQ: Quad Cam + PTZ 4K Extended_. The Room Kit EQ: Quad Cam and the PTZ 4K camera can be added separately and work better if used with Workspace Designer.
- New objects: Laptop, Plant, Wheelchair, accessibility block, accessibility wheelchair
- Created a [Video Room Calculator discussion (Webex Space)](https://eurl.io/#4d-kKP6l1)
- In support of the **Custom Rooms**, the Label field with JSON is inserted direct into the Workspace Designer.  See the FAQ for more info.
- Not published to GitHub.
- Fixed some bugs, added some bugs.

**0.1.508**
- Major improvements to **Details** --> **Settings:** **Background Image**
- Added informational tabs: **Legend, Templates, Resources** and **Disclaimer**. Coding work done by Mark Baker.
- Not published on GitHub.

**v0.1.507**
- **Maintain unit feet/meters** If you load a Shareable Link, the Video Room Calculator will automatically convert it to your last unit used, meters or feet.  To turn off go to **Details** --> **Settings:**
- Added support for **Details** --> **Settings:** **Snap to Objects**.
- Added support for **Details** --> **Settings:** **Snap Center to Increment**.
- Added support for **Details** --> **Settings:** **Background Image**
- Added a Box object.
- Added a Label field to **Details** --> **Item**
  - Label field will be used for future label feature.
- Narrow width field added to tapered/trapezoid tables.
- Not published on GitHub.


**v0.1.506**
- Added Table Navigator & Wall Navigator.
- Added field Item Height to Tables, Walls and Columns.
- Added tool tips/info bubbles. Hover over underlined text.
- Fixed a major bug.  On first load, if a Video Room Calculator URL was refreshed 2x without doing any changes, there was a chance objects would delete.
- Cleaned up some old code, mostly related to SVG which is no longer used in favor of Konva.js & canvas.

**v0.1.505 (not published)**
- Added new sub-tabs under Details —> Items, Room, Settings
- Added new fields: **Room Height**, **Software Experience** and **Version / Author** on the **Details —> Room** tab.  These fields are informational and don't change the Video Room Calc drawing.
- Added Door Left, Door Right, Double Door objects.
- Added Corner Radius / Corner Radius Front Half for Rectangle Tables.
- Added Position Z (to base of object)
- **Shortcut keys:**
  - ctrl-d / cmd-d = duplicate
  - ctrl-z / cmd-z = undo
  - ctrl-y / cmd-y = redo
  - Delete / Backspace = delete items
  - up, down, left, right arrows = moves a _**single**_ item (does not move multiple selected items).

**v0.1.504**
- Added Walls, Glass Walls, Column rectangle, Standing Person objects.
- Added Height to each item. Height does not show up on the canvas rendering but is used for reference.  The assumption is that height is the bottom of most items to the ground (e.g. Quad Camera). For Walls, Glass Walls and Columns, it is assumed the item is touching the ground when height is measured.
- Updated the rotator anchor from a rectangle to a circular arrow.
- Fixed a major bug that could cause items to delete when zoomed in and clicking an update button. Undo button was your friend before this issue was fixed.

**v0.1.503**
- Added [Cisco Ceiling Microphone Pro](https://www.cisco.com/c/en/us/products/collateral/collaboration-endpoints/collaboration-peripherals/ceiling-microphone-pro-ds.html).
- Updated license from MIT to MIT NON-AI.
- Added extra links to resources.

**v0.1.502**
- Full URL query string in address bar now updated dynamically with changes. Copying address bar is similar to clicking on Shareable Link.
- Shareable Link now copies a hyperlink that is name of the room.  If the room does not have a name, then "Video Room Calculator" is used.
- RoomOS QR code now automatically updates with changes. Updates are delayed 2-5 second for performance reasons.  QR code blurs during updates.  The QR code is designed for RoomOS web apps on the Board Pro or Desk Pro. QR Code is also accessible in any browser by adding '&qr' to query string parameter.
- Improvements to Quick Setup menu to keep confusing things from happening.

**v0.1.501**
- Added template examples.
- Added QR Code for Shareable Link. Only visible on RoomOS.
- Slightly more complex video devices supported where camera and microphone are not located in x/y center of device. Added Room Kit EQX Floor Stand.

**v0.1.5**-
Huge update:
- Switched from HTML SVG to HTML canvas. Using Konva.js to select and transform images.
- Drag and drop.
- Multiple Microphones.
- Multiple Cameras.
- Multiple video devices.
- Multiple Tables. Resizable.
- Chairs.
- Undo / Redo. Zoom. Pan. Delete.
- Toggle "guidances" on/off.
- Replaced SVG file download with ability to download a transparent PNG.
- Backwards compatible with v0.1, except for custom cameras.  Shareable Link URLs created in v0.1 with a custom camera or v0.0 redirect to an archive of the previous version.

**v0.1**
(10/2023) Updated table / camera FOV based on more accurate data. Picture  SVG based.

**v0.0**
(9/2023) First release.  Table / camera FOV and distances only. Picture SVG based.

### License/Attribution
- Konva.js: MIT license can be found at https://github.com/konvajs/konva/blob/master/LICENSE
- DOMPurify: https://github.com/cure53/DOMPurify license can be found at https://github.com/cure53/DOMPurify/blob/main/LICENSE
- kazuhikoarase QR Code Generator: https://github.com/kazuhikoarase/qrcode-generator


### Special thanks to those who have tested, gave feedback or were just really patient.
<sub>* Workspace Designer team </sub> \
<sub>* Bobby McGonigle. </sub> \
<sub>* Julie, Anna, Paul & Joshua</sub> \
<sub>* The Famous One</sub>

_Spelling errors, typos, unused functions, incomplete commenting are all purposly inserted as proof of parts of the project written pre-AI._









