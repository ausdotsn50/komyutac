# A fare guide can be a blank copy with no plate

Status: accepted, 2026-12-28

LTFRB makes each fare guide for one unit, and prints its plate and its case number. The traditional guide of route 19 prints neither: the fields are empty. It has the same landmarks, km and layout as the others, and its printed fares all agree with its printed rate. The non-aircon modern guide of route 19 has a plate, and prints the same landmarks at the same km.

The route builder refused a guide with no plate, so that a missing plate is never a mistake in the transcription.

## Rules

- A guide with no plate counts only when `GUIDE_ROUTES` in `scripts/guide-routes.mts` marks it with `noPlate`, after a person or an agent looked at the PDF. Any other guide with no plate still stops the builder.
- The builder also stops when a guide marked `noPlate` does print a plate or a case number.
- `data/` leaves out `plate`, `case_no` and `matrix_plate` for it. Nothing stands in for them.

## Why it is safe

The landmarks and km set the fare, not the plate. No screen shows a plate.

## Considered options

- Take the plate of the non-aircon modern guide. Rejected: it belongs to another vehicle type.
- Leave the traditional guide out. Rejected: non-aircon modern has no current rate, so the route then has no fare.
