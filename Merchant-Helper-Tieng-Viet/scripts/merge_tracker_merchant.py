import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LOCAL = ROOT / "Merchant-Viet" / "ui" / "library" / "merchant.json"
TRACKER = ROOT / "tracker-merchant-catalog.json"


def jaccard(a, b):
    return len(a & b) / len(a | b) if a or b else 1.0


def main():
    tracker_path = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else TRACKER
    merchant = json.loads(LOCAL.read_text(encoding="utf-8-sig"))
    tracker = json.loads(tracker_path.read_text(encoding="utf-8-sig"))

    groups = {
        group["id"]: {
            "weightTotal": group["weightTotal"],
            "items": [(item["id"], item["weight"]) for item in group["items"]],
        }
        for group in tracker["itemGroups"]
    }

    type_labels = {}
    tracker_items = {item["id"]: item for item in tracker["items"]}

    for pool in tracker["pools"]:
        tracker_ids = {item_id for item_id, _ in groups[pool["itemGroup"]]["items"]}
        candidates = [
            local for local in merchant["pools"]
            if local["profile"] == pool["profile"] and local["price"] == pool["price"]
        ]
        best = max(
            candidates,
            key=lambda local: jaccard(tracker_ids, {item_id for item_id, _ in local["items"]}),
            default=None,
        )
        if best:
            type_labels.setdefault(pool["typeId"], set()).add(best["label"])

    label_for_type = {
        type_id: next(iter(labels))
        for type_id, labels in type_labels.items()
        if len(labels) == 1
    }

    merged_pools = []
    for index, pool in enumerate(tracker["pools"], start=1):
        group = groups[pool["itemGroup"]]
        tracker_ids = {item_id for item_id, _ in group["items"]}
        candidates = [
            local for local in merchant["pools"]
            if local["profile"] == pool["profile"] and local["price"] == pool["price"]
        ]
        best = max(
            candidates,
            key=lambda local: jaccard(tracker_ids, {item_id for item_id, _ in local["items"]}),
            default=None,
        )
        label = best["label"] if best else label_for_type.get(pool["typeId"])
        if not label:
            label = ""
        merged_pools.append({
            "id": 2000000 + index,
            "profile": pool["profile"],
            "price": pool["price"],
            "weight": pool["weight"],
            "label": label,
            "trackerTypeId": pool["typeId"],
            "trackerItemGroup": pool["itemGroup"],
            "items": [[item_id, item_weight] for item_id, item_weight in group["items"]],
        })

    item_ids = {item["id"] for item in merchant["items"]}
    for tracker_item in tracker["items"]:
        if tracker_item["id"] not in item_ids:
            merchant["items"].append({
                "id": tracker_item["id"],
                "en": str(tracker_item["id"]),
                "rarity": 3,
                "size": "",
                "ref": 0,
                "contact": 0,
                "category": str(tracker_item["category"]),
                "trackerCategory": tracker_item["category"],
                "trackerSoundId": tracker_item.get("soundId", 0),
            })
        else:
            local = next(item for item in merchant["items"] if item["id"] == tracker_item["id"])
            local["trackerCategory"] = tracker_item["category"]
            local["trackerSoundId"] = tracker_item.get("soundId", 0)

    merchant["pools"] = merged_pools
    merchant["source"] = "https://abibuilder.com/merchant + https://abi-tracker.azurewebsites.net/GameInfo/Merchant"
    merchant["trackerVersion"] = tracker.get("version", "")
    merchant["fetched"] = "2026-11-23"
    merchant["about"] = (
        "pools merged from ABI Tracker and abibuilder: pool weights/profile/item groups come from "
        "ABI Tracker; item names, sizes and prices come from abibuilder and shared purchase data"
    )

    LOCAL.write_text(json.dumps(merchant, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"Merged {len(merged_pools)} Tracker pools; Tracker version {tracker.get('version', '')}")


if __name__ == "__main__":
    main()
