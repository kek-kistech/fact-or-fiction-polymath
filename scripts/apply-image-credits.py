# Points each fact at its Wikimedia image (public/cards/<id>.webp) when a credit exists.
import json
facts = json.load(open("src/data/facts.json"))
credits = json.load(open("src/data/image-credits.json"))
n = 0
for f in facts:
    if f["id"] in credits and f.get("image") != f["id"]:
        f["image"] = f["id"]; n += 1
open("src/data/facts.json", "w").write("[\n" + ",\n".join("  " + json.dumps(f, ensure_ascii=False) for f in facts) + "\n]\n")
print(f"linked {n} images; {sum(1 for f in facts if f.get('image'))}/{len(facts)} cards have photos")
