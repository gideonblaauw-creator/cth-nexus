#!/usr/bin/env python3
"""Replace P3-22 snapshot rows in actors.raw.json without touching other ids."""
from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
RAW = ROOT / "static" / "ecosystem" / "data" / "actors.raw.json"
SNAP = ROOT / "ops" / "ecosystem" / "p3-22-new-actors.snapshot.json"
REPORT = ROOT / "ops" / "ecosystem" / "colombia-v1-merge-report.json"

LEGACY_P3_22 = [
    "co-fomin-iadb",
    "co-mi-banco-bbva-microcredito",
]


def main() -> None:
    new_rows = json.loads(SNAP.read_text(encoding="utf-8"))
    new_ids = [a["id"] for a in new_rows]
    drop_ids = set(new_ids) | set(LEGACY_P3_22)
    raw = json.loads(RAW.read_text(encoding="utf-8"))
    kept = [a for a in raw if a.get("id") not in drop_ids]
    co_indices = [i for i, x in enumerate(kept) if str(x.get("id", "")).startswith("co-")]
    insert_at = co_indices[-1] + 1 if co_indices else len(kept)
    out = kept[:insert_at] + new_rows + kept[insert_at:]
    RAW.write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")

    rep = json.loads(REPORT.read_text(encoding="utf-8")) if REPORT.is_file() else {}
    added = set(rep.get("added_ids") or [])
    added -= set(rep.get("p3_22_added") or [])
    added -= set(LEGACY_P3_22)
    added |= set(new_ids)
    rep["added_ids"] = sorted(added)
    rep["p3_22_added"] = new_ids
    rep["p3_22_added_count"] = len(new_ids)
    REPORT.write_text(json.dumps(rep, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Replaced P3-22 block: {len(new_rows)} rows; raw total {len(out)}")


if __name__ == "__main__":
    main()