#!/usr/bin/env python3
"""Bundle src/* into a single zero-dependency standalone index.html."""
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "src"

template = (SRC / "template.html").read_text(encoding="utf-8")
css = (SRC / "styles.css").read_text(encoding="utf-8")
js_order = ["presets.js", "audio.js", "qr.js", "backgrounds.js", "engine.js", "ui.js"]
js_bundle = "\n\n".join((SRC / name).read_text(encoding="utf-8") for name in js_order)

out = template.replace("/*__INLINE_CSS__*/", css).replace("/*__INLINE_JS__*/", js_bundle)
target = ROOT / "index.html"
target.write_text(out, encoding="utf-8")
print(f"Built {target} ({len(out):,} bytes)")
