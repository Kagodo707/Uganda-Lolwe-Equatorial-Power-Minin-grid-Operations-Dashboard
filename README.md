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
- `feeds/Lolwe Dashboard.json`: primary dashboard feed
- `feeds/Lolwe Dashboard.xlsx`: spreadsheet version of the dashboard feed
- `data/dashboard-data.json`: backup aggregated KPI snapshot
- `scripts/update_operations_data.py`: local automation entry point
- `scripts/download_kishenyi_thundercloud.js`: ThunderCloud browser helper for Kishenyi parquet downloads

## Publish

This folder can be pushed to a GitHub repository and served with GitHub Pages.

## Automation

Run a dry test:

```bash
python scripts/update_operations_data.py --dry-run --prepare-kishenyi --refresh-lolwe-feed
```

Run the local folder/feed refresh:

```bash
python scripts/update_operations_data.py --prepare-kishenyi --refresh-lolwe-feed
```

Kishenyi ThunderCloud downloads require working tenant credentials:

```bash
set SPARKMETER_EMAIL=...
set SPARKMETER_PASSWORD=...
python scripts/update_operations_data.py --download-kishenyi
```
