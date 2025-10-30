## Notion Studio — Icon entries (format & examples)

This document explains how icon entries work in this project, how the code converts them to Notion's API format, and includes TypeScript and Python examples so other developers can recreate or generate these icons.

### Purpose

The app accepts a small, simple icon description (an "icon entry") and converts it to the JSON shape expected by the Notion REST API when creating pages. Icons can be:

- emoji (e.g. "🚀")
- external image URLs (hosted images)

The conversion helper is `toIcon` in `src/lib/notion.ts`.

### IconEntry shape (used in the UI and server calls)

TypeScript shape (informal):

- { type: "emoji", value: string }
- { type: "external", value: string }
- null | undefined

Examples:

- Emoji: `{ type: "emoji", value: "🚀" }`
- External: `{ type: "external", value: "https://example.com/my-icon.png" }`

### What `toIcon` produces

Given an IconEntry the project uses `toIcon(icon)` to produce the Notion API icon object:

- Emoji input -> `{ type: 'emoji', emoji: '<emoji>' }`
- External URL -> `{ type: 'external', external: { url: '<url>' } }`
- Nullish or invalid -> `undefined`

This output is placed on the page payload as the `icon` property when creating pages.

### TypeScript example (how to use in this repo)

In `src/lib/notion.ts` you already have:

```ts
// import or reuse the types defined in the repo
type IconInput = { type: 'emoji'; value: string } | { type: 'external'; value: string } | null | undefined;

// Example usage
const emojiIcon: IconInput = { type: 'emoji', value: '✨' };
const externalIcon: IconInput = { type: 'external', value: 'https://example.com/icon.png' };

// The library provides `toIcon(icon)` which returns the Notion API shape.
const notionEmoji = toIcon(emojiIcon); // { type: 'emoji', emoji: '✨' }
const notionExternal = toIcon(externalIcon); // { type: 'external', external: { url: 'https://example.com/icon.png' } }

// When creating a page payload:
const payload = {
  parent: { type: 'workspace', workspace: true },
  icon: toIcon(emojiIcon),
  properties: { /* ... */ }
};

// send payload to Notion

```

### Python recreation

If you'd like to generate the same icon entries from Python (for scripts, migrations, or back-end services), follow this minimal pattern.

Python contract (inputs/outputs):

- Input: None / dict with keys `type` and `value` (or None)
- Output: dict matching Notion API icon shape or None

Python sample (pure functions):

```py
from typing import Optional, Dict, Any

IconEntry = Optional[Dict[str, str]]

def to_icon(icon: IconEntry) -> Optional[Dict[str, Any]]:
    """Convert a simple icon entry to Notion API icon dict.

    Examples:
    - {'type': 'emoji', 'value': '🚀'} -> {'type': 'emoji', 'emoji': '🚀'}
    - {'type': 'external', 'value': 'https://...'} -> {'type': 'external', 'external': {'url': 'https://...'}}
    - None -> None
    """
    if not icon:
        return None
    t = icon.get('type')
    v = icon.get('value')
    if t == 'emoji' and v:
        return {'type': 'emoji', 'emoji': v}
    if t == 'external' and v:
        return {'type': 'external', 'external': {'url': v}}
    return None


# Example usage
emoji = {'type': 'emoji', 'value': '✨'}
external = {'type': 'external', 'value': 'https://example.com/icon.png'}

print(to_icon(emoji))      # -> {'type': 'emoji', 'emoji': '✨'}
print(to_icon(external))   # -> {'type': 'external', 'external': {'url': 'https://example.com/icon.png'}}

# To send this to Notion via requests, include it on the page payload JSON under the `icon` key.

```

### Edge cases and notes

- The Notion API only accepts emoji or external image URLs for the page icon. File uploads or other types require a different flow.
- External URLs must be reachable by Notion (public or accessible from Notion's servers). If Notion can't fetch the image it may fail.
- The `toIcon` helper returns `undefined` / `None` for invalid input; callers should omit the `icon` field when creating/patching pages if there's no valid icon.

### Troubleshooting

- If the page ends up with no icon, check that the object passed to Notion matches the API shapes above.
- For external icons, verify the URL returns a valid image and is public.

### Next steps (suggested)

- Add a small validation helper in the UI so contributors can't enter invalid icon entries.
- If you want to support uploading local files, add a server-side uploader and pass the public URL as an `external` icon.

---

File created from project context. If you'd like, I can also add a tiny test script in `scripts/` (TS/JS or Python) that performs a round-trip creation payload dry-run.
