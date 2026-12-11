# Overview

Open **Menu > History** for the dedicated archive page. The dashboard no longer has Timers/History navigation tabs. History supports first-name or seat search (including C08), Cleared From/To dates in Chicago time, lab/test-type/instructor filters, sortable columns, and 10/25/50/100-row pagination. Select a row to view record details and recorded creator/clearer names; missing legacy fields say Not recorded. Elevated, Manager and Developer roles can delete a record after confirmation. All staff can view history. Alarms remain available on the History page.

This dashboard is used to manage live testing activity across Lab B and Lab C. It tracks active timers, occupied seats, reserved seats, seat flags, projected end times, alarms, connected users, and seat history in real time.

Staff can add timers or sessions from the main form, or directly from an empty seat on the map using the seat Quick Add button. Active timers and sessions appear on the left side for quick management.

The left activity area has **Timers** (default), **Sessions**, **Reserved**, and **All** tabs. Sessions excludes reservations; All includes both along with timers. Use **All Labs**, **Lab B**, or **Lab C** to filter the list independently of the map, and choose **Ending Soon**, **Seat Order**, or **Newest First**. Tab counts follow the lab filter. On desktop the list scrolls independently while the map stays visible. Sorting updates with data/filter changes, not every countdown tick.

**Manual Entry** is collapsed by default because seat-map Quick Add is the primary entry method. Expand it to use the original timer/session forms; its open/closed state is remembered on this browser. Expanding or collapsing does not clear entered values.

## Actions Menu

## Sign-In and Administration

Use **Menu > Feedback** to send a Suggestion, Bug Report, or General Feedback. Enter a subject and description without student information, passwords or sensitive details. Your staff name, dashboard version, page filename and browser are included automatically. **My Submissions** shows only your own feedback, review status and administrator responses, ten per page.

Managers and Developers can review all submissions in **Administration > Feedback**, filter by type or status, search by employee or report text, and send responses. Statuses are New, Reviewing, Planned, Resolved and Not Planned. Original reports remain unchanged; feedback is not public to other staff. This works on Spark without Cloud Functions.

Sign in with your Harper email address or its shortform using the same password. Your login is saved for the browser session. Staff presence follows signed-in pages and reconnects automatically.

Regular staff manage timers, sessions, history and reference content. Elevated staff also manage announcements and can delete history. Managers and Developers can open Administration for employee viewing, Action Log and display settings. Employee account and role changes are temporarily handled in Firebase Console on the Spark release; their in-app controls are disabled. Personal Forgot Password still works. The primary Developer profile remains protected from in-app role changes.

History deletion requires Elevated, Manager or Developer access and a confirmation. Regular staff can view history but cannot delete it. The former shared deletion password is no longer used.

Use your profile button to select a theme. Winter includes frost frames and gentle falling snow; snowfall respects the operating system's reduced-motion setting. Managers can select the shared timer-display theme and configure Untimed instructor last names in Administration's Display tab.

When the selected theme resolves to Winter, My Profile includes **Snowfall amount**: Low (half the normal count), Normal (the original count), High (twice normal), and Very High (five times normal). The preference follows your signed-in profile into the timer pop-out. Reduced Motion still disables seasonal effects. Fullscreen keeps the same effect and density.

The clock icon shows the current time and date in its tooltip. Live connection status appears beside Online in the footer. Hover or focus Online to view connected staff; your name is bold. Hover or focus Synced for connection details. An amber Reconnecting warning appears in the header if the live connection drops.

## Workspace Recovery

Managers and Developers can open **Administration > Recovery** to export a JSON backup of all current timers and sessions, including invalid records for diagnosis. Backups contain student first names and test details, not accounts, credentials or history. Keep files secure and delete them when no longer needed.

Use **Validate Backup** to select a file and review valid records, invalid records and occupied-seat conflicts. **Restore Valid Records Only** preserves original running deadlines and paused states; it does not restart elapsed time or overwrite occupied seats. Closing deadlines remain in effect. Restored records do not add to staff creation metrics.

**Clear All Timers** and **Clear All Sessions** are separate actions. Export a current backup first, verify it was saved, and type **CONFIRM** in the confirmation dialog. A new export is required if records change. Individual timer/session clearing remains available on the dashboard, including invalid timers.

Choose **Auto** to follow Harper's published semester starts, with Winter decorations beginning December 1. Dates use Chicago time and update without reopening the page. The included calendar covers published 2026 and Spring/Summer 2027 dates; later dates use seasonal month boundaries until the table is updated. A manual theme stays selected regardless of the date. Fall includes gently falling leaves.

Administration's **Action Log** includes employee-attributed timer and session actions, shown 10 per page. Use Previous/Next, employee filtering or search to browse older records. The first page updates live; older pages stay stable while you review them. Creation events are recorded separately from edits and controls, not as a count of unique students. No automatic record deletion is enabled.

The **Staff** tab on Metrics ranks recorded timer and session creations, with separate counts and period filters. Ties share a rank. Counts begin with recorded activity and do not reconstruct older untracked staff actions. Edits, controls, clearing and announcements do not add to the score. Announcement changes are not added to the administrator Action Log.

## Quick Add

Use **ADS?** beside Calculator when adding or editing a timer or session. Yes applies the ADS seat flag directly; No removes an ADS flag without clearing unrelated flags. The switch defaults to No for new entries. CLEP, TEAS, CNA and GED sessions do not show the ADS switch; other test types retain it even without a calculator option. Hiding it does not remove an existing seat flag. The Flag command remains available for other seat flags.

Use **Actions** beside Menu to add an instructor, resource, guide, or FAQ without leaving the dashboard. Each form uses the same fields as its directory page.

## Adding a Timer

1. Select Lab B or Lab C.
2. Enter the seat number. You can type **C16**, **B12**, or just **16** if the lab dropdown is correct.
3. Enter the student name.
4. Required: start typing an instructor's last name in **Instructor**. Use Up/Down to choose a directory suggestion, then Tab to fill it and move on. You can also type the full last name manually.
5. Enter hours and minutes.
6. Click **Add Timer**.
7. The timer will appear paused first. Press **Play** when the student is seated and ready to begin.

**Calculator?** defaults to No. Use the switch to select Yes when a calculator is issued.

## Adding From the Seat Map

1. Find an empty seat on the Lab B or Lab C map.
2. Click the **+** button on the seat.
3. The Add From Seat modal opens with the lab and seat filled in and locked to the selected tile.
4. Choose **Add Timer** or **Add Session**.
5. Complete the required fields and click **Add Timer** or **Add Session**.

## Closing Time Auto-Trim

When a new timer is added, the dashboard automatically trims the timer if it would go past closing time. Closing time is currently 7:00 PM Monday–Thursday and 4:30 PM on Friday.

While a timer is paused, its available time continues to shrink as closing approaches. Pressing Play cannot move its automatic end time beyond closing. The **+5** button and Edit Timer can intentionally extend that deadline.

## Editing a Timer

1. Pause the timer first.
2. Click **Edit** under the student name.
3. Update the lab, seat, student name, instructor, hours, or minutes.
4. Click **Save Timer**.
5. The timer stays paused after editing. Press **Play** to resume.

## Timer Controls

Click the arrow beside **Active Timers** to open a separate, read-only timer window. It opens at 200% text size each time. Move it to another monitor or use its full-screen button. Use the minus and plus controls to adjust text size from 80% to 200%. Timers are sorted by soonest completion and automatically rotate through pages, with up to 10 timers per page. Each page stays visible for 20 seconds when there are two pages, 15 seconds when there are three, and 10 seconds when there are four or more. Smaller windows or larger text show fewer per page so no row is cut off. The window shows each timer's end time in its own column and keeps Live Sync beside the text-size controls. It uses your current dashboard session and does not ask you to select a staff member again. Keep the main dashboard open for timer controls and alarms.

- **Play/Pause:** starts or pauses the timer.
- **+5:** adds five minutes to the timer.
- **Edit:** allows a paused timer to be updated.
- **Flag:** applies or removes ADS/Misconduct seat coloring.
- **Trash:** removes the timer after confirmation.
- **Clear:** clears the timer from the seating map and works the same as deleting the timer.

## Projected End Time

Each active timer shows an estimated end time under the countdown. This helps staff quickly see when a student is expected to finish.

## Adding a Session

1. Click **Sessions**.
2. Select the lab and enter the seat.
3. Student name is optional.
4. Use the **Seat Status** switch to choose **Reserved** or **Occupied**. It defaults to Occupied.
5. Select the test type: CNA, GED, TEAS, CLEP, Placement, HonorLock, Blackboard, or Other.
6. Click **Add Session**.

For Placement sessions, the **Calculator?** switch appears beside Seat Status and defaults to No.

Reserved seats show a check-in checkmark in the upper-left corner of their map tile. Select it when the student arrives to change the seat to **Occupied** without clearing the reservation's student or test type.

## Active Sessions

Occupied and reserved seats also appear in **Active Sessions** under Active Timers. Use **Edit** to change details or move a session to another available seat without deleting it. Use the check-in icon on a Reserved tile to mark it Occupied. Untimed sessions show the selected instructor's last name. A seat being assigned by another workstation is temporarily marked Selecting until the assignment is saved, cancelled or expires.

## Active Count

The Active Timers count includes active timers as **Make-Up** tests and also includes occupied sessions by test type.

Example: **9 active - 3 Make-Up • 3 CNA • 2 GED • 1 CLEP**

## Seat Colors

- **Green:** Timer has more than 15 minutes left.
- **Orange:** Timer has 5–15 minutes left.
- **Red:** Timer has under 5 minutes left or is complete.
- **Blue:** Seat is occupied without a timer.
- **Purple:** Seat is reserved.
- **Yellow:** ADS flag.
- **Pink:** Misconduct flag.
- **Gray:** Seat is empty.
- **Dark Gray:** Seat is broken.

## Seat Flags

Seat flags are managed separately from the Instructor field. Applying a flag changes the seat color without overwriting the instructor name.

- **ADS:** turns the seat yellow.
- **Misconduct:** turns the seat pink.
- **Broken:** turns the seat dark gray.
- **None:** removes the flag and returns the seat to its normal timer or session color.

## Camera Dots

- **Green dot:** Full camera view.
- **Orange dot:** Partial or harder-to-see camera view.
- **Red dot:** Camera blind spot.

## Alarm Sound

Click **Enable Sound** after opening the dashboard. Browsers usually require one click before they allow alarm audio.

A startup reminder appears after unlocking the dashboard to remind staff to enable sound on the workstation.

## Alarm Dismissal

When an alarm is dismissed on one dashboard, the dismissal syncs across all open dashboards.

## History

The History tab can search past timers and cleared occupied sessions by student, seat, lab, test, or date. Reserved seats are not logged unless a student name was entered.

## Duplicate Seat Protection

The dashboard prevents two active items from using the same seat. If a seat already has a timer or session, a confirmation popup will ask before replacing it.

### Important Notes

- Do not close the dashboard tab if you need alarm sounds on that workstation.
- Use **Enable Sound** once per workstation session.
- Use **Clear** when a student leaves a seat.
- The app updates live for all open staff dashboards.

## TC Dash Controller Chrome Extension Optional

The TC Dash Controller extension adds workstation audio ducking, Quick Add tools, Quick Seat Status controls, and a live mini-map directly inside Chrome.

- Automatic YouTube audio ducking during alarms
- Quick Add Timer popup
- Quick Seat Status controls
- Live Lab B / Lab C mini-map
- Keyboard shortcut support: **Ctrl + Shift + V**

## Installing the Extension

1. Download the extension ZIP below.
2. Extract the ZIP file.
3. Open Chrome and go to: `chrome://extensions`
4. Enable **Developer Mode** located at the top right.
5. Click **Load unpacked**.
6. Select the extracted extension folder.

The extension is optional. The dashboard works normally without it.

[Download TC Dash Controller Extension](assets/downloads/tc-dash-controller-v3.0.0.zip)

# Motion Preferences

## Staff and Occupancy Metrics

Metrics > Staff shows Favorite Seat with tied favorites and check-in counts for the selected period. New occupied entries and reservation check-ins contribute; edits, moves and recovery restores do not. Older entries without seat attribution show Not recorded.

Metrics > Occupancy shows recorded peak occupied seats and hourly peak occupancy, with period and lab filters in Central Time. Figures combine retained history with current occupied seats and are estimates, not verified attendance. Legacy reservation times and moves cannot be fully reconstructed. Uncleared seats continue to count; reserved and broken seats do not. Capacity is the map's physical capacity, not adjusted operating capacity.

My Profile also includes Lab seat colors. Standard uses stronger metallic colors; Tinted softens timers and any ADS-flagged card. Other sessions always retain their standard colors. This preference affects only your view and does not change seat status or other employees' preferences.

My Profile includes a Motion setting. System Default follows the operating system/browser accessibility preference. Reduced Motion keeps selection outlines static, stops falling snow and leaves, and minimizes decorative transitions. It does not pause timers or disable alarms.
