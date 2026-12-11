# Occupancy Metrics

## Data Coverage

- Retained history provides creation and clearing timestamps. The local review found 14 records with both timestamps and no explicit check-in timestamps.
- Legacy figures estimate seat occupancy from creation to clearing. Setup time, prior reservations, seat moves, late clearing, and deleted history limit historical accuracy.
- New timer and occupied-session creations record a check-in timestamp. Reserved sessions record it when first checked in. These timestamps survive archival and recovery.
- Current timer and occupied-session records extend to the current time. A timer reaching zero does not free its seat; clearing does.
- Reserved and broken seats are excluded. Overlapping records for the same physical seat are merged.

## Definitions

- Peak occupancy is the highest concurrent count of distinct occupied seats within the selected period, with the earliest recorded peak time.
- Occupancy by hour is the highest concurrent count observed within each Central Time hour, not a visit count or an average. Longer periods combine matching hours across dates.
- Periods use Central Time calendar boundaries, including daylight-saving transitions. Week starts Monday.
- Capacity is 48 seats for Lab C, 31 for Lab B, and 79 combined. It is physical map capacity, not adjusted operating capacity.
- These are operational estimates, not verified attendance or staffing measurements.
