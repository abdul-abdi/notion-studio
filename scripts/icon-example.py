"""
Python example to reproduce Notion icon payloads used in the project.
Run with: `python3 scripts/icon-example.py`
"""
import json
from typing import Optional, Dict, Any

IconEntry = Optional[Dict[str, str]]

def to_icon(icon: IconEntry) -> Optional[Dict[str, Any]]:
    if not icon:
        return None
    t = icon.get('type')
    v = icon.get('value')
    if t == 'emoji' and v:
        return {'type': 'emoji', 'emoji': v}
    if t == 'external' and v:
        return {'type': 'external', 'external': {'url': v}}
    return None


examples = [
    {'type': 'emoji', 'value': '🚀'},
    {'type': 'emoji', 'value': '✨'},
    {'type': 'external', 'value': 'https://example.com/my-icon.png'},
    None,
    {'type': 'external', 'value': ''},
]

for e in examples:
    print('input:', e)
    print('notion icon:', json.dumps(to_icon(e), ensure_ascii=False))
    print('---')
