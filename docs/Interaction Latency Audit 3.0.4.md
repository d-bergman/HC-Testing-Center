# Interaction Latency Audit

Local candidate 3.0.4. December 3, 2026. No production changes or database-rule changes.

## Corrected

- Timer/session actions, clear-all, flags, play/pause, +5 and alarm acknowledgement waited for secondary history/activity delivery after the authoritative workspace transaction had already committed. These actions now return after confirmation; the committed outbox is delivered in the background. Failures retain the outbox for retry. Work added during an in-progress flush requests another drain.
- History deletion and shared display-setting saves had the same unnecessary secondary-delivery wait. Their primary writes remain awaited, but secondary logs no longer block completion.
- Operational actions fetched settings and connection markers sequentially. These independent reads now run concurrently; fresh profile authorization and server-side rules remain intact.
- Seat claiming fetched the employee profile a second time during disconnect registration. It now reuses the profile already validated for that action. Reconnection no longer registers the same disconnect marker twice.
- Every workspace seat update previously notified all derived collections, even when a collection's records were unchanged. Derived timers/sessions/claims now suppress identical payloads, avoiding unrelated list/map redraws.
- Each dashboard list/map render refreshed icons across the whole document, including potentially large history lists. Icon work is now restricted to the changed container.
- Opening a guide waited for a usage-count transaction. The content now opens immediately, with usage tracking in the background and its existing failure notice preserved.

## Other Paths Reviewed

- Directory, FAQ, resource, guide, feedback and quick-action form saves await their actual write acknowledgement; no artificial sleep was found. Resource links already navigate independently of the usage counter.
- Instructor lookup, form switches, local filtering, map navigation and edit-dialog population use local data rather than waiting for network responses.
- Seat Quick Add already opens before claim acquisition, but submission must wait for ownership confirmation. Cancellation/replacement waits prevent stale claims from changing another selection.
- History, Metrics, employee lists, feedback and filtered Action Log queries can become slower as retained data grows. The log is paginated; sparse text/employee searches can require multiple batches. History and metrics still consume whole collections. Server-query/data-retention redesign is a separate scaling task, not an invented instant result.
- Sign-in, password resets, persistence, presence cleanup, reference writes and seat transactions can wait on network/browser services. Offline writes can remain pending. No unsupported zero-latency guarantee is possible; do not bypass authorization or acknowledge a write before confirmation.
- Alarm checks/countdowns run every second; repeated alarm audio runs every five seconds. These are timer cadence, not deliberate action throttles. Audio playback can still depend on browser autoplay policy and device availability.
- Tooltips wait 300 ms, autocomplete blur waits 150 ms, the online popover allows 140 ms to cross its hover gap, and Action Log search debounces 250 ms. These prevent accidental UI churn and do not delay commands.
- Bootstrap modal fades and short hover/switch CSS transitions are presentation effects. They were not removed globally. The 400 ms startup sound reminder, 15-second outbox retry, 30-second announcement check, update polling and monitor pagination are intentional background schedules.
- The isolated IT demo has no production network writes, so it cannot demonstrate real Firebase response time. Performance conclusions here are from source review and controlled tests, not a claimed production latency measurement.

## Verification

- Regression test holds secondary delivery unresolved and verifies that deletion still completes, the outbox remains durable, and queued work eventually drains without duplicate history.
- Regression tests retain inactive-profile rejection, verify guide presentation precedes usage tracking, and verify unchanged collections do not redraw.
- Firebase emulator checks cover operational writes, simultaneous +5 actions, claims, session moves/check-in, archive delivery, roles and denied unauthorized operations.
- Existing timer deadlines, intentional extensions, alarm sequencing and migration coverage remain part of the full automated suite.

## Review Before Release

Test with two office workstations on the real network: clear a timer, confirm calculator return, create a session, claim the same seat concurrently, dismiss simultaneous alarms, and verify History/Action Log eventually receive each committed action. This local pass does not guarantee that every possible browser/network delay or future scaling issue has been eliminated.
