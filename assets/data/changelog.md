# Version 3.4.0 - December 11, 2026

## Added

- Added an Occupancy tab with recorded peak occupancy, peak time, and hourly peak occupied seats, filtered by period and lab in Central Time.
- Included retained history and current seats, merged overlapping records for the same seat, and excluded reserved and broken seats from occupancy estimates.
- Added coverage notes for missing historical check-in and move details, and recorded check-in timestamps for new entries.
- Added Favorite Seat to Staff metrics, showing the most-used checked-in seat, usage count, and tied favorites for the selected period.
- Preserved seat check-in metrics independently of Action Log retention. Reservations count on check-in; edits, moves, and recovery restores do not count.
- Added fictional favorite-seat data to the isolated demonstration.
- Added a winter-only Snowfall amount setting in My Profile: Low (half density), Normal, High (2x), and Very High (5x). Normal retains the previous particle count.
- Saved snowfall preferences follow the signed-in employee into the timer pop-out and respect Reduced Motion.
- Added equivalent snowfall controls to the isolated demo.

## Fixed

- Treated invalid or inconsistent check-in timestamps as estimates rather than exact occupancy data.

- Prevented repeated reservation check-ins from inflating favorite-seat statistics for the same session.
- Kept demo theme controls synchronized with the selected theme and avoided restarting snowfall for unchanged preferences.
- Kept seasonal effects visible when the timer pop-out enters browser fullscreen, including on a second monitor, by attaching the effects canvas to the fullscreen element.
- Reattached effects on fullscreen exit and recalculated canvas resolution for viewport and monitor changes without adding another animation loop.

## Deployment

- Updated RTDB validation for snowfall preferences and durable seat check-in metrics. Publish the matching rules during release; production rules remain unchanged.

# Version 3.3.1 - December 5, 2026

## Fixed

- Start new-timer Hours and Minutes fields empty on page initialization and disable autocomplete, keeping example numbers as placeholders rather than restored input values.
- Applied the shared metallic primary-button appearance to Refresh Dashboard in the update notification.
- Matched the Actions menu interior to the dropdown styling, including compact option spacing and metallic hover/keyboard-focus highlights.
- Updated the isolated demo with the same fixes.

# Version 3.3.0 - December 5, 2026

## Added

- Added a Recovery tab for Managers and Developers with timer/session backup exports, validation results, and restoration of valid records.
- Added separate Clear All Timers and Clear All Sessions actions in Recovery. Both require a current backup and typed confirmation.
- Added a connection-status tooltip and an amber header warning while live connectivity is unavailable.

## Changed

- Updated dropdown interiors with compact neutral option rows and a single metallic hover/keyboard-focus highlight. The current selection has no separate background or checkmark in the open list. Closed fields retain their existing colors and dimensions; unsupported browsers retain native dropdown rendering.
- Improved seat-card Clear button readability with darker bold text and borders on light translucent buttons; dark session cards retain white text with muted borders. Session Edit buttons use matching backgrounds, borders, and icon contrast. Dimensions and behavior are unchanged.
- Added a static satin gradient with a lighter upper section and a broad diagonal highlight to colored timer cards, preserving status colors, text, borders, dimensions, and personal tint preferences.
- Standardized primary, secondary, and destructive buttons with consistent typography, spacing, heights, and metallic finishes. Compact header and seat controls retain their smaller dimensions.
- Updated modal headers, inputs, footers, and action buttons with a shared graphite appearance.
- Updated Calculator, ADS, and seat-status switches with muted metallic colors while retaining labels, dimensions, and interaction behavior.
- Updated lab navigation, activity tabs, timer/session selectors, and the Manual Entry bar. Selected activity and entry tabs use colors approximately 10% darker than their previous values.
- Applied matching blue and purple metallic seat badges to activity lists, history, and the timer pop-out.
- Updated announcement banners with severity indicators, compact action buttons, and clearer text hierarchy.
- Reorganized sidebar navigation with consistent icons, section labels, current-page indicators, and keyboard-focus styling.
- Grouped header navigation and account controls into one right-aligned toolbar across pages.
- Moved live connection status beside the footer's Online count and retained the real-time synchronization description.
- Replaced the current employee's parenthetical label in the connected-staff list with a bold name.
- Grouped footer identity and credit information and increased the dashboard version label to 14px. Footer padding and seasonal frames are unchanged.
- Added the selected seat to the Add from Seat modal title and removed redundant introductory text.
- Set seat-card test-type text to 11.5px without changing card dimensions.
- Retained Arial throughout the application and demo.
- Updated the isolated demo to include the interface and recovery changes.

## Fixed

- Avoided unnecessary rewrites of unchanged generated bundles during app and demo builds.
- Displayed the borrowed-calculator return reminder on a separate line in timer/session deletion confirmations.
- Preserved running timer deadlines, paused states, closing deadlines, and original creation details during restoration.
- Prevented restoration over occupied or selected seats and excluded invalid or duplicate backup entries.
- Prevented bulk clearing when records have changed since the backup was exported.
- Kept recovery actions separate from staff creation metrics and retained action logging and history.
- Displayed invalid timer records explicitly and prevented malformed endpoints from triggering completion audio. Individual clearing remains available.
- Reserved space for seat-availability status to prevent modal movement when confirmation finishes.
- Disabled transitions in Reduced Motion mode to prevent modal scrollbar compensation from shifting the dashboard.
- Aligned announcement priority options with the supported backend values.
- Labelled isolated-demo status as local sample data rather than a live connection.

## Deployment

- Updated local Spark RTDB rules for Manager/Developer recovery operations. Publish the matching rules during deployment; production rules have not been changed.

# Version 3.2.0 - December 4, 2026

Version 3.2.0 refreshes the lab map with metallic seat cards and introduces personal display preferences without changing timer or session workflows.

## Lab Map

Seat cards now use brushed-metal gradients, subtle diagonal texture and thick colored status edges against the familiar light map surface. The physical seating arrangement, aisle spacing and original 5px gray map frame are preserved. Timer and empty-seat text remains dark; occupied, reserved and misconduct cards retain white text on deeper finishes. Card palettes are checked for readable text contrast.

Borrowed calculators are identified by a crisp calculator icon. Accommodation flags include a larger, heavier ADS label that remains readable in both display modes. Camera-coverage markers remain separate from timer status colors.

The original responsive student-name sizing is retained. Countdown text returns to 13.6px on desktop and can reduce to 12px in narrower windows. A moving dashed outline identifies seats being selected without changing their dimensions or intercepting mouse input.

## Personal Display Preferences

My Profile now includes Lab seat colors. Standard, the default, uses stronger metallic colors based on the 3.1.0 timer palette. Tinted uses softer versions for timer cards and any ADS-flagged card. Other sessions always retain their standard colors. The selection affects only the signed-in employee's view.

The new Motion preference defaults to System Default and follows the operating system/browser accessibility preference. Reduced Motion keeps selection outlines static, stops seasonal particles and minimizes decorative transitions. Timers and alarms continue to operate normally.

Both preferences are saved with the employee's profile. Updated RTDB validation permits only the supported values and retains existing account permissions.

## Timer Editing

Hours, Minutes and Seconds now appear in that order on one compact row in Edit Timer, with Calculator and ADS controls underneath. Duration validation and paused-timer behavior are unchanged.

# Version 3.1.1 - December 4, 2026

Fixed page scrolling becoming unresponsive when the pointer is over the activity list. Scrolling now passes through to the page when the list reaches its top or bottom, or when its contents fit without scrolling. Longer activity lists retain their independent scrolling behavior.

# Version 3.1.0 - December 4, 2026

Version 3.1.0 improves high-volume testing workflows with a reorganized activity panel, a dedicated History page, expanded profile customization and an isolated IT evaluation environment. This release also addresses input validation and interaction delays while preserving existing timer behavior and access permissions.

## Dashboard and Lab Maps

The activity panel now organizes records into Timers, Sessions, Reserved and All views, with Timers selected by default. Staff can filter by lab and sort by approaching completion, seat order or newest entry. View counts reflect the selected lab, and the list scrolls independently to make busy testing periods easier to manage.

Manual Entry is now a compact, collapsible Add Timer / Session section that remembers its expanded or collapsed state. The activity panel follows the lab map's natural height, preserving the original seat dimensions, aisle spacing and page padding without compressing the map. Both panels follow normal page scrolling.

Lab navigation is more compact, and the seat-color and camera-coverage legends are available through a themed Key popover. Single-digit seat badges use consistent three-character labels, such as C01 and B07, in activity lists, History and the timer monitor. Stored seat identifiers and map labels are unchanged.

The footer now displays a compact Online count. Hovering, focusing or clicking the count reveals connected staff, with duplicate connections consolidated and the current employee identified.

## Dedicated History Page

History is now accessible through Menu as a separate page, replacing the dashboard's Timers/History tabs. The page provides first-name and seat search, Chicago-local cleared-date filters, lab, test-type and instructor filters, sortable columns, and pagination with 10, 25, 50 or 100 records per page.

A record-details panel displays available test information, calculator and accommodation flags, and the employees who created and cleared the entry. Older records clearly identify information that was not recorded. Permanent deletion remains restricted to Elevated, Manager and Developer roles and requires confirmation. Timer alarms remain available while viewing History, and the menu styling matches the dashboard.

## Forms and Profile Settings

Timer creation and editing once again accept total-minute values such as 75 or 275, including seat-map Quick Add and extension requests. Hours and minutes are combined, seconds remain limited to 0 through 59, and the total duration remains limited to 24 hours. Closing-time trimming is unchanged.

Calculator and ADS labels have been simplified, with explanatory tooltips for Calculator borrowed and Accommodations. ADS controls are hidden for CLEP, TEAS, CNA and GED sessions. Hidden controls do not apply new ADS selections or remove existing flags. Quick Add now uses consistent placeholders, locked Lab and Seat fields, improved Calculator-switch spacing and matching confirmation and Cancel button heights.

Profile settings include twelve additional testing-center icons and an icon-preview dropdown. The Initials option has been replaced by Test Clipboard as the default, while existing non-initial selections are preserved. The backward-compatible RTDB validation update allows the new icons without changing other access permissions.

## Performance and Reliability

Confirmed timer and session actions no longer wait for secondary history and activity-log delivery before completing in the interface. Pending deliveries are retained for background retry, while operational transactions continue to require confirmation. Independent reads are performed concurrently, redundant seat-claim requests have been reduced, and icon updates are limited to affected interface regions.

The dashboard no longer subscribes to History records in the background. Guides open before their usage counters finish saving, and activity sorting responds to data or filter changes rather than every countdown tick. Release metadata and cache-safe production and demo builds are aligned at version 3.1.0.

## IT Evaluation Demo

A separate interactive demo is available through Ctrl+Alt+Shift+I and a dedicated review password. It uses fictional, in-memory records with no Firebase connection. Changes reset on navigation or reload, and audible alarms and extension integration are disabled. The review password is a convenience gate for sample data, not a security boundary for production records.

The demo includes the updated dashboard, History, reference pages, feedback and administrative review screens. Its unlock flow removes the password field after successful verification. Supporting IT review documentation has also been updated to describe the application's authentication, permissions, workflows and evaluation access.

# Version 3.0.3 - 12/3/26

- Fixed Refresh Dashboard reloading cached modules and leaving the update notice visible. Refresh now requests a unique page URL; production pages use content-hashed JavaScript entry points and shared chunks plus versioned stylesheet URLs.
- Version labels now use the loaded application version instead of a separately cached version.txt fetch. Release manifest, footer and package version are aligned at 3.0.3. Older tabs may need one final Ctrl+F5 to load this corrected refresh mechanism.
- Added a repeatable release build; local development continues to use editable source modules. Older hashed assets are retained so already-open tabs do not lose their dependencies.

# Version 3.0.2 - 12/3/26

- Seat-map Quick Add opens immediately while confirming the seat lock. Submission stays disabled until confirmed; cancellation safely releases a claim that arrives late and unavailable seats show an error. Removed duplicate initial disconnect registration and unnecessary activity-delivery waits for claims/releases. The cross-workstation lock remains enforced.

# Version 3.0.1 - 12/3/26

- Added matching ADS? No/Yes switches to timer/session creation and editing, including seat-tile Quick Add. Defaults to No, remains available for non-calculator tests, and sets the existing ADS map flag directly. Clearing ADS preserves unrelated flags; older extension requests without an ADS value retain existing flags.

- Fixed browser-autofilled form fields appearing pale blue/white instead of matching the dark dashboard theme. Preserves readable text, caret and focus styling, including the Winter theme. Timer behavior is unchanged.
- Advanced the update manifest and frontend version together so open 3.0.0 dashboards can offer Refresh Dashboard. The unchanged Chrome extension remains at 3.0.0.

# Version 3.0.0 - 12/3/26

## Spark Release Preparation

- Final packaging also exposes the public version manifest on the local preview server, while keeping private profile imports and database backups outside public serving and Git.
- Completed the explicitly approved production cutover setup from a full database backup: added eight approved staff profiles and copied four timers plus 25 sessions into the atomic workspace. Verified legacy records, history and reference collections remain unchanged. Authentication passwords were not changed.

- With explicit interruption approval, published the tested 3.0.0 RTDB rules on December 3 and verified a full match after reloading Firebase Console. Backed up the prior rules; no production timer/account data was changed. Frontend deployment and production data migration remain separate pending steps.

- Final release checks: expanded emulator coverage across all four roles, unauthorized/inactive accounts, legacy-client rejection, and a real migration dry-run/apply/repeat rehearsal with backup verification.
- Hardened migration preflight to reject invalid records and conflicting creation events; apply now aborts if relevant data changed after its backup. Preserves existing creation metrics and documents a coordinated rollback without restoring stale seats.
- Fixed delayed alarm audio startup completing after dismissal/deletion; regression checks also cover simultaneous alarm handoff and single-audio ownership across tabs.
- Disabled context menus and dragging on the Harper header and sign-in logos. This deters casual image saving, not browser inspection or screenshots.

- Added Feedback to the Menu: staff can submit suggestions, bug reports, or general feedback and view their own submissions, status and replies. Automatically includes staff name, app version, page filename and browser only; warns against student or sensitive information.
- Added a Manager/Developer Feedback inbox in Administration with type/status/search filters, 10-item pagination, review statuses and employee-visible responses. Spark database rules keep submissions private to their author and administrators, protect original report details, and block unauthorized reviews and deletion.

- Added a fixed top-right update notice with no close button and a Refresh Dashboard button. Checks a cache-bypassing release manifest every minute and when returning to a tab or reconnecting. Never reloads automatically or blocks dashboard controls; timer alarms retain priority. Future releases must update version.json and the frontend APP_VERSION together.

- Preserved the entire Functions/Blaze implementation in a separately verified backup before adapting the release for Spark.
- Kept Firebase email/password authentication, email shortforms, session persistence, roles, themes, timers, sessions, seat claims, reference pages, alarms, pop-out, history, Action Log and Staff metrics without deployed Cloud Functions.
- Moved atomic seat operations into an authenticated RTDB workspace. Durable pending deliveries retain history and activity writes until acknowledged. Creation events also have a separate ledger so future detailed-log retention need not erase Staff metrics.
- Disabled in-app employee creation, account enable/disable, role editing, account deletion, admin password replacement and admin reset-email controls. These remain managed through Firebase Console for now. Personal forgot-password remains available.
- Added tested Spark database rules, a non-destructive seat migration, verified production staff profile mapping, and a separate Blaze restoration guide. No live accounts, rules or data were modified.
- The testing account always displays TC. Added a sharp full Harper logo to sign-in, a neutral username example, and an update notice that expires December 18, 2026 at midnight Chicago time. Restored loading-animation visibility during startup.
- Seat claims use connection markers that disappear on disconnect, allowing immediate reclaim without Functions. Fixed startup/alarm backdrop ownership so another modal cannot retain an invisible blocking overlay.

## Accounts and Administration

- History deletion now requires Elevated, Manager or Developer access instead of a shared password. Regular staff retain read-only history access; deletion remains confirmed and logged.
- Replaced the main header's decorative clock emblem with Harper College's complete official web logo in white. The separate time/date tooltip button remains available.
- Enlarged the header logo for readability while preserving its aspect ratio.
- Switched the header to the Harper symbol alone at the department owner's request, keeping the dashboard title beside it.
- Replaced the enlarged PNG crop with the exact symbol outlines from Harper's official EPS, saved as SVG for crisp rendering at all display scales.

- Added server-paginated Action Log navigation with 10 records per page, Previous/Next controls and filters that search older records beyond the current page. Page one refreshes live; older pages stay stable during review. No automatic log deletion is enabled.

- Replaced the shared password and hardcoded staff picker with Firebase email/password sign-in. Harper email addresses and their shortforms sign in to the same account. Login persists for the current browser session.
- Added Regular, Elevated, Manager and Developer roles, with the primary Developer protected by Firebase UID. Regular staff retain reference-directory editing; Elevated staff also manage announcements; Managers manage employees and roles within the admin panel.
- Added employee creation, disable/reactivate, permanent deletion, reset emails, password replacement and an Action Log. Passwords are never included in logs.
- Added server-enforced permissions, deployment-ready database rules and a fully isolated demo Firebase project for localhost review. No production accounts, data or rules were changed.

## Seating and Timers

- Added shared, expiring seat-selection claims while a map modal is open. Claims renew while in use and release on cancellation or disconnect. Every creation and move rechecks occupancy atomically.
- Added Edit / Move Session from session rows and map tiles, preserving the original session record and rejecting stale edits.
- Added Untimed sessions with a configurable instructor list, initially Thoele and Shryock. The chosen last name appears on the seat tile.
- Replacements now use one confirmation and commit removal, history and the new assignment together. Clear All archives only the confirmed set, preserving subsequently added timers.
- Concurrent +5 operations now accumulate correctly. Editing details preserves exact remaining seconds unless the duration is explicitly changed.
- Closing calculations use America/Chicago consistently on server and browser. Paused-time closing protection and intentional +5/Edit extensions remain supported.
- Fixed cancelled calculator selections carrying into another seat and validated lab/seat combinations against the actual room layout.

## Alarms, Monitor and Extension

- Unified alarms across the dashboard and reference pages. Removed overlapping loops and stale alarms; timers rearm after extension or editing, and deleted/extended timers stop their old alarms.
- Coordinated audio between browser tabs and added matching duck/restore messages across alarm pages.
- Fixed pop-out rotation being postponed by routine data updates. Timer completion still shows page 1 for five seconds before resuming normal rotation, and single-page lists skip the hold.
- Reworked Chrome audio ducking to lower the original volume proportionally, track active alarm sources independently, recover from media changes and service-worker suspension, and restore only when all requesting alarms have stopped.
- Fixed extension Reserved submissions, dashboard-tab discovery, stale mini-map availability and premature success messages. Rebuilt the downloadable extension from version-matched source.

## Appearance and Reliability

- Added a Cat Face profile icon. Timer-completion dialogs now take visual and keyboard priority above profile settings while preserving unsaved settings and returning focus after dismissal.
- Fixed simultaneous alarm dismissal racing with realtime updates: acknowledging one timer no longer stops the next alarm. Queued completion dialogs reopen after Bootstrap's hide transition instead of leaving audio running behind a hidden popup.

- Added a Staff tab after All Time metrics: a creation-only leaderboard with medal ranks, score bars, timer/session totals, shared ranks for ties, and All Time/This Month/Today filters in Chicago time. Approved staff can see summary counts without access to the administrator Action Log.
- Centered the Staff leaderboard with an 820px maximum width and tighter rows rather than stretching scores across the full Metrics page.
- Styled calculator-borrowed tooltips consistently with other dashboard tooltips. Changed the Winter ornament to crystalline frost and stopped adding announcement save/delete events to the Action Log.
- Softened Winter frost into a thinner, feathered edge, fading sharp inward-projecting crystals on headers, panels and footers.

- Added Auto theme selection using published Harper semester starts in Chicago time, a December winter override and a documented seasonal fallback after published dates. Manual selections remain fixed. Added seasonal frames and falling leaves for Fall.
- Seasonal frame edges now tile at a consistent scale rather than stretching across tall panels; corner artwork is enlarged so frost, blossoms and leaves remain recognizable.
- Expanded the Action Log to include employee-attributed timer/session creation, edits, controls, check-in, flags and clearing. Operational logs commit atomically with their actions and retain stable employee IDs and creation-event markers for future metrics. Added employee filtering.

- Added selectable Default, Winter, Spring, Summer and Fall themes. Winter uses the existing dark layout with a restrained frost border; timer and seat-status colors remain consistent. Managers can set the shared timer-display theme.
- Added personal appearance/profile-icon preferences. Restored compact timer controls and integrated account controls with the existing header toolbar.
- Replaced browser-native button title boxes with theme-matched tooltips, including keyboard focus support and viewport-aware positioning.
- Moved live connection status beside the header subtitle and replaced the visible clock/date with a compact clock icon and time/date tooltip.
- Standardized header button heights, placed the clock before announcements, and added Menu and Back to Dashboard controls to Administration.
- Strengthened winter frost along all four panel edges and added gentle randomized snowfall that pauses in hidden tabs and respects reduced-motion preferences. Seat-selection indicators no longer add an extra row to map tiles.
- Removed redundant Running and Active columns from the main lists, retained Occupied/Reserved for sessions and appended "• Paused" to the Ends line for paused timers. The countdown remains unchanged. Session editing links now read Edit.
- Escaped saved text, sanitized Markdown and restricted resource links to HTTP/HTTPS. Bundled browser dependencies locally.
- Awaited database writes, retained unsaved input on failure and added clear error feedback. Presence reconnects correctly, usage counters increment transactionally, Metrics refreshes at date boundaries, and announcement expiry no longer leaks between edits.
- Added regression coverage for transaction conflicts, concurrent timer extensions, alarm cleanup and database permissions. Transaction validation failures now abort cleanly instead of leaving requests waiting. Administration also retains shared timer alarms.

---

# Version 2.7.3 - 10/16/26

## Fixes

- The Active Timers window now checks completion when timer data changes as well as on its display tick, including timers cleared immediately after expiry. The page-1 jump still holds for five seconds before normal rotation resumes, and is skipped when there is only one page.
- If page 1 is already showing, timer completion starts the five-second hold there. The hold is cancelled if the list shrinks to one page.

---

# Version 2.7.2 - 10/16/26

## Improvements

- The dedicated Active Timers window now opens at 200% text size each time; the on-window controls can still adjust it.
- When a running timer reaches zero, the Active Timers window jumps to page 1 for five seconds, then advances and resumes its normal page rotation. A timer already at zero does not restart the hold.
- Removed the unrelated Spot the Cheater page and its script from the repository.

---

# Version 2.7.1 - 10/13/26

## Improvements

- Adjusted automatic page rotation by page count: 20 seconds for two pages, 15 seconds for three, and 10 seconds for four or more.
- Raised the monitor's text-size limit to 200% and gave the window wider margins for second-monitor overscan.
- Replaced the status column with a larger, bold End Time column. Removed the five-minute alert strip, page footer, and page indicator to give the timer list more room.
- Moved the active count and Live Sync indicator into the header controls. Kept the full-screen button square and corrected its icon sizing and connection-dot alignment.
- Updated Help to match the monitor layout and rotation behavior.

---

# Version 2.7.0 - 10/13/26

## New Features

- Added a separate, read-only Active Timers window that opens from the arrow beside the dashboard heading. It reuses the current browser session without another staff check-in or duplicate presence or alarms.
- Added adjustable text size and a full-screen control for a dedicated second-monitor display.
- Timers appear in soonest-completion order and rotate automatically every 12 seconds. Each page shows up to 10 timers; the page size adjusts to the window height and text size so rows remain visible without manual scrolling.
- Timers with five minutes or less remaining stay in an alert strip while pages rotate. A page indicator shows the current page and total.

## Documentation

- Updated Help with the monitor window and automatic rotation workflow.

---

# Version 2.6.0 - 9/23/26

## Improvements

- New timers store a closing deadline and trim to it at second precision. Time spent paused reduces the available time, and pressing Play cannot push the automatic end past closing. Paused timers do not sound the completion alarm at closing.
- **+5** and Edit can deliberately extend that deadline. The extension mini-map also reflects the shrinking time while a timer is paused. Existing timers without a stored deadline keep their previous timing behavior.
- Replaced the calculator Yes/No and Occupied/Reserved selectors with compact, rounded-rectangle switches. The Placement calculator switch sits beside Seat Status, and rapid clicks no longer select switch text.
- Renamed the main mode buttons to **Timers** and **Sessions**, the session form and submit button to **Add Session**, and the list to **Active Sessions**. The Add From Seat modal retains **Add Timer** and uses **Add Session** for its mode and submit button.
- Locked Lab and Seat to the selected tile in the Add From Seat modal and added spacing before its Seat Status fields.
- The one-second countdown refresh now updates timer text and seat colors in place instead of rebuilding tile and timer action buttons, preventing hover flashes.

---

# Version 2.5.0 - 9/22/26

## Improvements

- Instructor is required for new and edited timers, including seat quick-add and the Chrome extension.
- Tab now fills the highlighted instructor suggestion and moves to the next field. Matching last names are prioritized by their beginning and word boundaries.
- Replaced calculator Yes/No radios with a responsive segmented control that expands on hover and keeps the selected value.
- Added subtle hover and keyboard-focus feedback to lab tabs, timer actions, and seat-map actions.

---

# Version 2.4.1 - 9/22/26

## Fixes

- Restored the full-width Add Timer and Add Seat Status mode buttons while keeping the final submit buttons compact.
- Replaced the browser-native instructor suggestions with a themed, keyboard-accessible list that still allows free typing.
- Replaced the reserved-seat checkbox with a checkmark check-in button.

---

# Version 2.4.0 - 9/22/26

## New Features

- Added instructor last-name suggestions from the Instructor Directory to the dashboard and extension timer forms. Staff can still type a last name manually.
- Added a check-in checkbox to reserved seat tiles. Checking in changes the existing seat status to Occupied without clearing its details.
- Added an Actions menu beside Menu for adding instructors, resources, guides, and FAQs from the dashboard.
- Added Blackboard to the seat-status Test Type menus in the dashboard and extension.

## Improvements

- Renamed Test Optional to Instructor across timer entry and editing forms.
- Made Add Timer and Add Seat Status controls more compact.
- Reduced the seat-tile test-type label size by one point.
- Refreshed active counts when seat statuses change.

---

# Version 2.3.1 - 6/30/26 - 11:21 PM

### Calculator Workflow & Timer Editing Improvements

## New Features

### Calculator Borrow Tracking

- Added calculator borrowing support for timed exams.
- Staff can now indicate whether a Harper calculator has been issued to a student.
- Calculator indicator is displayed directly on the seating map for improved visibility.
- Supports both standard timer creation and Quick Add workflows.

### Timer Editing Improvements

- Added calculator borrowing controls to the Edit Timer workflow.
- Staff can now update calculator status while a timer is active without recreating the timer.
- Timer edits continue to preserve the paused state until manually resumed.
- Calculator status updates immediately across all connected dashboards.

---

## Improvements

- Improved mid-exam workflow for calculator replacements.
- Reduced need to delete and recreate timers for simple equipment changes.
- Improved operational flexibility when students request a calculator after testing has begun.
- Improved consistency between timer creation and timer editing workflows.

---

## Fixes

- Fixed calculator field visibility when switching between Add Timer and Add Seat Status modes.
- Prevented duplicate calculator controls from appearing outside their intended workflows.
- Minor UI consistency improvements.

# Version 2.3.0 - 6/2/26 - 1:58 AM

### Dashboard Expansion, Analytics & Knowledge Management Update

## New Features

### Guide Image Support

* Added Markdown image support to Guides.
* Guide screenshots can now be embedded directly within guide content.
* Added image viewer modal.
* Clicking a guide image now opens a full-size preview.
* Images remain inside the dashboard experience without opening new browser tabs.

---

### Dashboard Loader

* Replaced startup video system with a custom dashboard loader.
* Added lightweight animated loading screen.
* Loader now matches dashboard styling and branding.
* Improved startup performance and reduced loading complexity.

---

### Global Timer Alarm System

* Added Global Alarm support across all dashboard pages.
* Timer completion alerts now appear on:
  * Dashboard
  * Resources
  * Guides
  * Metrics
  * Instructor Directory
  * FAQ
* Added Dismiss and Open Dashboard actions.
* Dismissing an alarm now syncs across all connected users.
* Added automatic alarm monitoring outside the dashboard page.
* Added sound support for global alarm notifications.

---

### Metrics Dashboard

* Added dedicated Metrics page.
* Added Day metrics.
* Added Week metrics.
* Added Month metrics.
* Added Last Month metrics.
* Added All-Time statistics section.

### Testing Analytics

* Students Processed
* Placement Tests
* Make-Up Tests
* CLEP
* GED
* CNA
* Additional testing categories tracked automatically

### All-Time Analytics

* All-time totals by test type
* Most Popular Test
* Top Seats (all-time)
* Historical activity statistics

### Seat Usage Analytics

* Added Lab C Seat Usage Heat Map.
* Added Lab B Seat Usage Heat Map.
* Displays all-time workstation utilization.
* Color-coded usage intensity levels.
* Identifies most frequently used workstations.

---

### Announcement Banner System

* Added dashboard-wide Announcement Banner system.
* Staff can create announcements.
* Staff can edit announcements.
* Staff can delete announcements.
* Added announcement priority levels:
  * Information
  * Success
  * Warning
  * Critical
* Added optional expiration date and time.
* Expired announcements automatically remove themselves.
* Added maximum active announcement limit to prevent clutter.
* Announcement banners automatically hide when no active announcements exist.

---

### Instructor Directory

* Added dedicated Instructor Directory page.
* Added searchable instructor database.

### Instructor Records Include

* Instructor Name
* Department
* Department Code
* Extension
* Alternate Phone Number

### Directory Features

* Add Instructor
* Edit Instructor
* Delete Instructor
* Pin Instructor
* Search Instructors
* Recently Added badge
* Last Updated tracking

---

### FAQ Knowledge Base

* Added dedicated FAQ page.
* Added searchable staff knowledge base.
* Designed for storing commonly asked student questions and answers.

### FAQ Features

* Add FAQ
* Edit FAQ
* Delete FAQ
* Pin FAQ
* Search FAQs
* Category Filtering
* Recently Added badge
* Last Updated tracking
* Full FAQ viewing modal
* Condensed FAQ summaries for improved browsing

---

### Navigation Improvements

* Added dashboard sidebar navigation.
* Added collapsible Menu system.
* Reduced header clutter by moving secondary tools into the sidebar.
* Sidebar now provides access to:

  * Resources
  * Guides
  * FAQ
  * Metrics
  * Instructor Directory
  * Help
  * Sound Controls

---

### Sound Management

* Startup sound confirmation now enables dashboard audio directly.
* Reduced sound setup from two clicks to one.
* Added backup sound control inside sidebar navigation.
* Improved overall sound workflow for staff.

---

## Improvements

* Improved dashboard organization.
* Improved page navigation.
* Improved analytics visibility.
* Improved staff knowledge sharing.
* Improved instructor lookup workflow.
* Improved timer awareness across all dashboard pages.
* Improved startup experience and load performance.
* Reduced header button clutter.
* Improved long-term maintainability of operational information.

---

## Notes

* Global alarms now function across all major dashboard pages.
* Seat utilization analytics are based on historical timer data.
* Metrics automatically reset by period (daily, weekly, monthly) while preserving all-time statistics.
* Instructor Directory is intended to replace paper-based instructor lookup sheets.
* FAQ page serves as a shared knowledge repository for Testing Center staff.
* Firebase Authentication and enhanced security controls remain planned for Version 2.4.0.


# Version 2.2.0 - 6/1/26 - 1:04 PM
### Guides, Resources & Staff Workflow Update

## New Features

### Markdown Content System

- Converted Help/Overview content to Markdown (`help.md`).
- Converted Changelog content to Markdown (`changelog.md`).
- Content can now be updated using Notepad++ without editing HTML.
- Improved maintainability for documentation and future updates.

---

### Resource Enhancements

- Added Resource Pinning.
- Pinned resources now remain at the top of the list.
- Added Recently Added badge.
- Recently Added badge automatically expires after 48 hours.
- Added Resource Usage Counter.
- Tracks how many times each resource has been opened.
- Resource titles are now clickable.

---

### Guides System

- Added dedicated Guides page.
- Added guide cards with condensed summaries.
- Added guide viewing modal.
- Added guide editing modal.
- Added guide deletion.
- Added guide pinning.
- Added guide open tracking.
- Added guide Last Edited timestamp.
- Added New badge support for recently created guides.

---

### Seat Management

- Added Broken PC seat status.
- Broken seats display with a dark gray indicator.
- Helps staff quickly identify unavailable workstations.

---

### Help & Documentation

- Added Back to Top button in Help modal.
- Button only appears while scrolling.
- Smooth scroll behavior when returning to the top.

---

### Staff Presence Tracking

- Added Staff Check-In workflow after dashboard unlock.
- Staff members select their name when starting a session.
- Connected Users now displays names instead of only a user count.
- Active staff names are automatically disabled to prevent duplicates.
- Staff selections persist during the current session.
- Connected Users display now uses: `Connected Users: 3 • Darren • Yuliia • Jae`

---

### Startup Experience

- Added optional startup video support.
- Video plays before the dashboard password screen.
- Full-screen startup presentation support.

---

## Improvements

- Improved onboarding support for new staff.
- Improved documentation management.
- Improved resource organization.
- Improved visibility of active staff workstations.
- Improved maintainability of dashboard content.

---

## Notes

- Staff presence tracking is session-based and does not require user accounts.
- Firebase Authentication and enhanced security controls are planned for a future update.

# Version 2.1.0 — 5/29/26 — 8:35 AM

### Resources Management Update

#### New Features

### Resources Page

- Added dedicated Resources page for storing useful Testing Center links.
- Resources are stored in Firebase and synced live across all users.
- Resources can be accessed from the new Resources button on the dashboard.

### Resource Management

- Added ability to create new resources.
- Added ability to edit existing resources.
- Added ability to delete resources.
- Added resource categories for organization.

### Search & Filtering

- Added resource search functionality.
- Added category filtering.
- Resource counts now update automatically based on filters.

### User Interface Improvements

- Resource titles are now clickable links.
- Added Open button for quick access to resources.
- Improved resource card layout and action button styling.
- Added confirmation modal for resource deletion.
- Resource management now follows the same modal design standards used throughout the dashboard.

### System Improvements

- Added centralized version management using `version.txt`.
- Version number now updates across all pages from a single file.

---

# Version 2.0.0 — 5/28/26 — 5:24 PM

## Major Dashboard & Seat Management Update

### New Features

### Seat Quick Add System

- Added seat-map Quick Add buttons for empty seats.
- Clicking a seat now opens a modal with the selected seat automatically prefilled.
- Quick Add modal supports:
  - Add Timer
  - Add Seat Status
- Quick Add modal now follows the same closing-time auto-trim logic as the main timer form.

### Live Alarm Sync

- Alarm dismissals are now synced across all open dashboards.
- Dismissing an alarm on one workstation dismisses it for everyone.

### Seat Status Management

- Added dedicated Seat Statuses section below Active Timers.
- Seat statuses now display in a live list with:
  - Seat badge
  - Student/Test label
  - Flag controls
  - Clear button
  - Trash shortcut
- Seat statuses now update live alongside timers.

### Seat Flags System

- Added independent seat flag system:
  - ADS
  - Misconduct
- Flags are no longer tied to the Test Optional field.
- Flags override seat color visually without overwriting testing data.
- Flags now work for:
  - Active timers
  - Occupied seats
  - Reserved seats

### Map Improvements

- Empty seats now show Quick Add buttons.
- Occupied seats now support faster clearing workflows.
- Added support for live map-based workflow management.

### Sound Reminder System

- Added startup reminder modal after dashboard unlock.
- Reminds staff to click Enable Sound before using the workstation.
- Reminder only appears once per browser session.

### Improvements

- Improved operational workflow for live seat management.
- Improved visibility for occupied and reserved seats.
- Improved dashboard synchronization behavior.
- Improved modal consistency and styling.
- Improved active seat handling and seat replacement workflows.

### Fixes

- Fixed alarm dismissal syncing issues.
- Fixed Quick Add modal field handling.
- Fixed seat conflict replacement handling.
- Fixed timer rendering and seat color priority behavior.
- Fixed multiple UI alignment and spacing inconsistencies.

### Internal Changes

- Added separate `flag` data support for timers and seat statuses.
- Added centralized seat flag rendering logic.
- Added session-based startup reminder tracking.
- Refactored Quick Add modal logic for multiple modes.

---

# Version 1.9.0 — 5/16/26 — 12:08 PM

## New Chrome Extension

- Added TC Dash Controller Chrome extension.
- Added automatic YouTube audio ducking when dashboard alarms trigger.
- Added smooth fade down to 10% volume.
- Added smooth restore back to original YouTube volume.
- Added manual Duck and Restore controls.
- Added extension badge indicator when alarm audio is active.
- Added keyboard shortcut popup support.
- Added styled extension popup matching dashboard theme.
- Added custom extension icon support.

### Quick Workflow Tools

- Added Quick Add Timer from extension popup.
- Added timer presets:
  - 30m
  - 1h
  - 1h 30m
  - 2h
- Added Quick Seat Status from extension popup.
- Added Lab B / Lab C support in extension controls.
- Added dashboard focus after extension actions.

### Mini Map

- Added mini live seat map inside extension.
- Added Lab B / Lab C mini-map toggle.
- Added clickable seats that autofill the Quick Add seat field.
- Added mini-map color states for:
  - Timed
  - Warning
  - Danger
  - Occupied
  - Reserved
  - Empty
- Increased mini-map refresh speed to 1 second.

### UI / Polish

- Added tabbed extension layout:
  - Quick Add
  - Seat Status
  - Audio
- Added custom popup title bar.
- Added extension version footer.
- Added success/error messaging for extension actions.
- Improved extension popup styling to match the main dashboard.

### Notes

- Extension runs unpacked through Chrome Developer Mode.
- Dashboard tab must be refreshed after reloading/updating the extension.
- Chrome notification support was skipped because workstation policy may block notifications.

---

# Version 1.8.0 — 5/16/26 — 1:57 AM

## New Features

- Added Edit Timer functionality for paused timers.
- Added projected end times under active timer countdowns.
- Added automatic closing-time timer trimming.
- Added special seat flag colors for ADS and Misconduct.
- Added active test-type breakdown to Active Timers counter.
- Added styled in-app modals replacing browser alert/confirm popups.
- Added colored operational action buttons for Pause/Resume, +5, and Delete.
- Added paused timer color state.
- Added custom favicon support.

### Timer Improvements

- Timers now create in a paused state by default.
- Staff can resume timers when students are seated and ready.
- Edit Timer now allows changing:
  - Lab
  - Seat
  - Student Name
  - Test Label
  - Hours
  - Minutes
- Edited timers remain paused until manually resumed.
- +5 minute button bypasses closing-time auto-trim.
- Edit Timer also bypasses auto-trim logic.
- Added projected "Ends At" display beneath countdown timers.
- Added duplicate seat protection to Edit Timer workflow.

### Auto-Trim System

- New timers automatically trim if they would exceed closing time.
- Monday–Thursday closing time: 7:00 PM.
- Friday closing time: 4:30 PM.
- Prevents accidental timers extending beyond operating hours.

### UI / UX Improvements

- Moved Edit Timer action beneath student name for cleaner timer rows.
- Reduced clutter in Active Timers section.
- Updated History layout and compact timestamp formatting.
- Removed seconds from history timestamps.
- Shortened year formatting in History tab.
- Improved spacing and readability across timer/history rows.
- Added custom dashboard-styled modals.
- Added color-coded action buttons:
  - Blue = Pause/Resume
  - Gold = +5 Minutes
  - Red = Delete
- Added visual paused-state timer color.
- Improved map seat readability on green/orange/red timer seats.
- Added favicon to browser tab.

### Special Test Flags

- "ADS" keyword anywhere in Test Optional field turns seat yellow.
- "Misconduct" keyword anywhere in Test Optional field turns seat pink.
- Flags apply dynamically regardless of text formatting or placement.

### Active Counter Improvements

The Active counter now includes:

- Make-Up timers
- CNA
- GED
- CLEP
- Placement
- HonorLock
- Other occupied seat statuses

**Example:**  
`9 active - 3 Make-Up • 3 CNA • 2 GED • 1 CLEP`

### Modal / Confirmation System

- Replaced browser alert popup for Edit Timer warnings.
- Replaced browser confirm popup for Clear All Timers.
- Added unified modal styling consistent with dashboard design.

### Help / Guide Updates

Added instructions for:

- Paused timer workflow
- Edit Timer
- Auto-trim behavior
- Projected end times
- ADS / Misconduct flags
- Updated Active Count system

### Stability / Operations

- Improved operational clarity during stress testing.
- Improved accessibility through color differentiation.
- Maintained real-time Firebase synchronization across workstations.
- Continued optimization for Testing Center staff workflow.

---

# Version 1.7.5

- Added Clear button support for active timers.
- Timer Clear button now mirrors seat status workflow behavior.
- Clear button and Trash button now perform the same timer removal action.
- Improved operational consistency between timers and seat statuses.
- Improved usability and staff workflow clarity during live testing operations.
- General timer action and workflow polish improvements.

# Version 1.7.4

- Improved special seat flag keyword detection.
- ADS seat highlighting now activates when "ADS" appears anywhere in the Test Optional field.
  - Example: `ADS Shryock`
- Added Misconduct seat highlighting support.
- Misconduct keyword detection is now case-insensitive.
- Improved operational flexibility for instructor and testing annotations.
- General seat flagging and keyword detection improvements.

# Version 1.7.3

- Changed timer workflow from immediate-start to staged-start operation.
- New timers are now created in a paused state by default.
- Staff can now seat and prepare students before starting countdowns.
- Added improved operational flexibility during student intake and check-in.
- Changed primary timer button text:
  - From: **Start Timer**
  - To: **Add Timer**
- Improved real-world testing center workflow handling during high-volume periods.
- Reduced risk of timers losing active testing time before students are fully seated.
- Stress testing and operational workflow refinement improvements.

# Version 1.7.2

- Added priority seat color flags for special testing conditions.
- Added ADS seat highlighting.
- Added AM seat highlighting.
- Added dedicated ADS and AM indicators to map legend.
- Added priority seat color override system.
- Improved operational visibility and staff communication through visual seating indicators.
- General seating map and timer visualization improvements.

# Version 1.7.1

- Added full timer form reset behavior after successful timer creation.
- Hours and Minutes fields now clear automatically after starting a timer.
- Improved form consistency between timer creation workflows.
- Added reset support for:
  - Standard timer creation
  - Seat replacement timer creation after conflict confirmation
- Improved overall timer entry workflow speed for repeated use.
- Minor UI and workflow polish improvements.

# Version 1.7.0

- Redesigned History tab for improved readability and cleaner visual hierarchy.
- Simplified history timestamp formatting.
- Added reusable history date formatting function.
- Improved history metadata styling and spacing.
- Improved history row readability for long-term operational use.
- Reduced visual clutter and timestamp dominance in history rows.
- Improved spacing and alignment for history action buttons.
- Added custom dashboard favicon.
- General UI polish and history layout cleanup.

# Version 1.6.0

- Added admin-protected history management system.
- Added Admin Unlock modal for restricted history actions.
- Added session-based admin unlock.
- Added styled confirmation modal for deleting individual history records.
- Added delete button for individual history entries.
- Improved history deletion reliability.
- Preserved regular staff access while restricting deletion actions.
- Maintained consistent modal styling across dashboard actions.
- General history cleanup and admin workflow improvements.

# Version 1.5.0

- Added integrated Help and Documentation modal.
- Added dynamic changelog system loaded from external text file.
- Added in-app version tracking display.
- Added styled delete confirmation modal for timers.
- Added maxlength protections for inputs.
- Improved timer and seat layout stability.
- Fixed NaN timer corruption issue.
- Improved synchronization reliability.
- Added automatic test type display for seat status history.
- Added conditional history logging.
- Improved internal documentation.
- General bug fixes and UI cleanup.

# Version 1.4.0

- Added Seat Status system for non-timed testers and reserved workstations.
- Added support for Reserved and Occupied seat states.
- Added support for multiple test categories.
- Added optional student assignment.
- Added Firebase-powered real-time synchronization.
- Added live seat coloring on Lab B and Lab C maps.
- Added seat clear functionality.
- Added duplicate seat protection.
- Added camera visibility indicators:
  - Green = Full Visibility
  - Orange = Partial Visibility
  - Red = Blind Spot
- Added searchable history system.
- Added history pagination.
- Added live timer alarm modal.
- Added repeating timer alarm improvements.
- Added +5 minute extension button.
- Added pause and resume support.
- Added password protection screen.
- Added Help documentation modal.
- Added version tracking system.
- Added changelog system.
- Improved responsive Bootstrap layout.
- Fixed synchronization and alarm edge cases.
- Improved multi-staff operational workflows.

# Version 1.0.0

## Initial Internal Release

- Firebase realtime timer synchronization.
- Lab B and Lab C interactive seating maps.
- Active timer dashboard.
- Timer alarm audio system.
- Live countdown timers.
- Seat map visual timer indicators.
- Realtime multi-user dashboard updates.
