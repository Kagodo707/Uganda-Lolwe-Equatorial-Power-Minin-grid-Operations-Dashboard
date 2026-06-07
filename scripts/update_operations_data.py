"""
Operations data updater for Equatorial Power mini-grid dashboards.

This script is designed to be run from a local machine with access to the
canonical Desktop data folders. It keeps the workflow low-touch:

- Creates missing month folders for Kishenyi/Bugarula-style DRC sites.
- Verifies ThunderCloud access before attempting parquet downloads.
- Rebuilds the Lolwe dashboard feed workbook from aggregated dashboard JSON.
- Leaves Google Sheets/Drive updates as explicit connector/API integration
  points because OAuth credentials are environment-specific.

Usage:
  python scripts/update_operations_data.py --dry-run
  python scripts/update_operations_data.py --refresh-lolwe-feed
  python scripts/update_operations_data.py --prepare-kishenyi --download-kishenyi

Credentials:
  Set SPARKMETER_EMAIL and SPARKMETER_PASSWORD in the environment.
"""

from __future__ import annotations

import argparse
import calendar
import json
import os
import subprocess
import sys
from dataclasses import dataclass
from pathlib import Path


MONTHS_2026 = ["Jan", "Feb", "Mar", "Apr", "May", "June"]
DEFAULT_DRC_ROOT = Path(r"C:\Users\Daudi\Desktop\DRC Data")
DEFAULT_LOLWE_DASHBOARD = Path(__file__).resolve().parents[1]


@dataclass
class UpdateConfig:
    drc_root: Path
    lolwe_dashboard: Path
    dry_run: bool = False


def log(message: str) -> None:
    print(message, flush=True)


def ensure_dir(path: Path, dry_run: bool) -> None:
    if path.exists():
        log(f"exists: {path}")
        return
    if dry_run:
        log(f"would create: {path}")
        return
    path.mkdir(parents=True, exist_ok=True)
    log(f"created: {path}")


def prepare_kishenyi_folders(config: UpdateConfig, year: int = 2026) -> None:
    root = config.drc_root / "Kishenyi" / str(year)
    for month in MONTHS_2026:
        ensure_dir(root / month, config.dry_run)
        note = root / month / "monthly_readings_workflow.md"
        if note.exists():
            continue
        text = (
            "# Kishenyi Monthly Readings Workflow\n\n"
            "- Drop SparkMeter daily parquet readings for the month into this folder.\n"
            "- Raw SparkMeter downloads should stay untouched.\n"
            "- Derived files should use the standard naming pattern: "
            "`Kishenyi readings - <Month YYYY>.csv`, "
            "`Kishenyi weekly consumption - <Month YYYY>.csv`, and "
            "`Kishenyi individual consumption <Month YYYY>.csv`.\n"
            "- ThunderCloud site key: `equ_kishenyi`.\n"
        )
        if config.dry_run:
            log(f"would write: {note}")
        else:
            note.write_text(text, encoding="utf-8")
            log(f"wrote: {note}")


def run_node_script(script_name: str, env: dict[str, str]) -> int:
    node = os.environ.get("NODE_EXE") or "node"
    script = Path(__file__).resolve().parents[1] / "scripts" / script_name
    return subprocess.call([node, str(script)], env=env)


def download_kishenyi_parquet(config: UpdateConfig) -> None:
    email = os.environ.get("SPARKMETER_EMAIL")
    password = os.environ.get("SPARKMETER_PASSWORD")
    if not email or not password:
        raise RuntimeError("Set SPARKMETER_EMAIL and SPARKMETER_PASSWORD before downloading Kishenyi files.")
    if config.dry_run:
        log("would log in to ThunderCloud and download equ_kishenyi parquet files for Jan-Jun 2026")
        return
    env = os.environ.copy()
    env["DRC_ROOT"] = str(config.drc_root)
    exit_code = run_node_script("download_kishenyi_thundercloud.js", env)
    if exit_code != 0:
        raise RuntimeError("Kishenyi ThunderCloud download failed. Check credentials and tenant access.")


def refresh_lolwe_feed(config: UpdateConfig) -> None:
    data_path = config.lolwe_dashboard / "data" / "dashboard-data.json"
    feed_path = config.lolwe_dashboard / "feeds" / "Lolwe Dashboard.json"
    if not data_path.exists():
        raise FileNotFoundError(data_path)
    data = json.loads(data_path.read_text(encoding="utf-8"))
    if config.dry_run:
        log(f"would write feed JSON: {feed_path}")
        return
    feed_path.parent.mkdir(parents=True, exist_ok=True)
    feed_path.write_text(json.dumps(data, indent=2), encoding="utf-8")
    log(f"wrote: {feed_path}")


def validate_config(config: UpdateConfig) -> None:
    log(f"DRC root: {config.drc_root}")
    log(f"Lolwe dashboard: {config.lolwe_dashboard}")
    log(f"Dry run: {config.dry_run}")
    if not config.drc_root.exists():
        raise FileNotFoundError(config.drc_root)
    if not config.lolwe_dashboard.exists():
        raise FileNotFoundError(config.lolwe_dashboard)


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--drc-root", default=str(DEFAULT_DRC_ROOT))
    parser.add_argument("--lolwe-dashboard", default=str(DEFAULT_LOLWE_DASHBOARD))
    parser.add_argument("--dry-run", action="store_true")
    parser.add_argument("--prepare-kishenyi", action="store_true")
    parser.add_argument("--download-kishenyi", action="store_true")
    parser.add_argument("--refresh-lolwe-feed", action="store_true")
    args = parser.parse_args()

    config = UpdateConfig(Path(args.drc_root), Path(args.lolwe_dashboard), args.dry_run)
    validate_config(config)

    if args.prepare_kishenyi:
        prepare_kishenyi_folders(config)
    if args.download_kishenyi:
        download_kishenyi_parquet(config)
    if args.refresh_lolwe_feed:
        refresh_lolwe_feed(config)
    if not (args.prepare_kishenyi or args.download_kishenyi or args.refresh_lolwe_feed):
        log("No action selected. Use --prepare-kishenyi, --download-kishenyi, or --refresh-lolwe-feed.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
