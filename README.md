# Uganda (Lolwe) Equatorial Power Mini Grid Operations Dashboard

Static dashboard for Lolwe mini-grid operations reporting from January 2026 onward.

## Current Data Scope

- May 2026 SparkMeter readings were downloaded from Koios and merged with existing Week 1-3 files.
- Revenue uses the Lolwe Weekly Revenue Tracker, column H.
- SAIDI and SAIFI are inferred from customer-meter heartbeat gaps, not confirmed outage logs.
- Butanira has no May 2026 Koios report rows. Kamwanga and Labolo Resort have partial May coverage.

## Files

- `index.html`: dashboard shell
- `styles.css`: dashboard styling
- `app.js`: charting and KPI rendering
- `data/dashboard-data.json`: aggregated KPI data

## Publish

This folder can be pushed to a GitHub repository and served with GitHub Pages.
