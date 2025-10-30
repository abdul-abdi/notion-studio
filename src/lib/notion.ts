/**
 * Simple Notion API client using raw fetch - no SDK dependencies
 */
export class SimpleNotionClient {
  constructor(private token: string) {
    if (!token) throw new Error("Notion token is required");
  }

  private async request(path: string, options: RequestInit = {}) {
    const response = await fetch(`https://api.notion.com/v1/${path}`, {
      headers: {
        'Authorization': `Bearer ${this.token}`,
        'Content-Type': 'application/json',
        'Notion-Version': '2022-06-28',
        ...options.headers,
      },
      ...options,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Unknown error' }));
      throw new Error(`Notion API error: ${error.message || error.error || response.statusText} (${response.status})`);
    }

    return response.json();
  }

  async getDatabase(databaseId: string) {
    const id = normalizeNotionId(databaseId);
    return this.request(`databases/${id}`);
  }

  async createPage(payload: any) {
    return this.request('pages', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }
}

/**
 * Accepts a Notion ID, 32-char hex, dashed UUID, or a Notion URL and returns a dashed UUID.
 */
export function normalizeNotionId(input?: string): string {
  if (!input) return "";
  const trimmed = input.trim();
  
  // Already dashed UUID
  if (/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(trimmed)) {
    return trimmed;
  }
  
  // Extract 32-hex from anywhere (IDs in URLs)
  const match = trimmed.match(/([a-f0-9]{32})/i);
  if (match) {
    const raw = match[1].toLowerCase();
    return `${raw.slice(0, 8)}-${raw.slice(8, 12)}-${raw.slice(12, 16)}-${raw.slice(16, 20)}-${raw.slice(20)}`;
  }
  
  return trimmed;
}

export type IconInput =
  | { type: "emoji"; value: string }
  | { type: "external"; value: string }
  | null
  | undefined;

export function toIcon(icon?: IconInput) {
  if (!icon) return undefined;
  if (icon.type === "emoji" && icon.value) {
    return { type: "emoji", emoji: icon.value } as const;
  }
  if (icon.type === "external" && icon.value) {
    return { type: "external", external: { url: icon.value } } as const;
  }
  return undefined;
}

type Parent =
  | { type: "workspace"; workspace: true }
  | { type: "page_id"; page_id: string };

export async function createBasicPage(args: {
  token: string;
  title: string;
  workspace?: boolean;
  parentPageId?: string;
  icon?: IconInput;
}) {
  const { token, title, workspace, parentPageId, icon } = args;
  const notion = new SimpleNotionClient(token);

  const parent: Parent = workspace
    ? { type: "workspace", workspace: true }
    : parentPageId
  ? { type: "page_id", page_id: normalizeNotionId(parentPageId) }
    : { type: "workspace", workspace: true };

  const payload = {
    parent,
    icon: toIcon(icon),
    properties: {
      title: {
        title: [
          {
            type: "text",
            text: { content: title },
          },
        ],
      },
    },
    children: [
      {
        object: "block",
        type: "heading_2",
        heading_2: { rich_text: [{ type: "text", text: { content: "Hello from Notion Studio" } }] },
      },
      {
        object: "block",
        type: "paragraph",
        paragraph: {
          rich_text: [
            {
              type: "text",
              text: { content: "This page was created by the Next.js app." },
            },
          ],
        },
      },
    ],
  };

  return notion.createPage(payload);
}

type DatabaseProperty = any; // narrowed at runtime

export async function getDatabaseSchema(token: string, databaseId: string) {
  const notion = new SimpleNotionClient(token);
  const database = await notion.getDatabase(databaseId);
  
  if (database && database.properties) {
    return database.properties as Record<string, DatabaseProperty>;
  }
  
  throw new Error("Unable to load database properties. Ensure the token has access.");
}

export type SimplePropertyValues = Record<string, any>;

export function buildNotionProperties(
  schema: Record<string, DatabaseProperty>,
  values: SimplePropertyValues
) {
  const props: Record<string, any> = {};

  for (const [name, prop] of Object.entries(schema)) {
    if (!(name in values)) continue;
    const value = values[name];
    switch (prop.type) {
      case "title": {
        const content = String(value ?? "");
        props[name] = { title: [{ type: "text", text: { content } }] };
        break;
      }
      case "rich_text": {
        const content = String(value ?? "");
        props[name] = { rich_text: [{ type: "text", text: { content } }] };
        break;
      }
      case "number": {
        const num = value === "" || value == null ? null : Number(value);
        props[name] = { number: isFinite(num as number) ? num : null };
        break;
      }
      case "select": {
        const optionName = value ? String(value) : null;
        props[name] = { select: optionName ? { name: optionName } : null };
        break;
      }
      case "multi_select": {
        const arr = Array.isArray(value) ? value : String(value ?? "").split(",").map((s) => s.trim()).filter(Boolean);
        props[name] = { multi_select: arr.map((name: string) => ({ name })) };
        break;
      }
      case "status": {
        const optionName = value ? String(value) : null;
        // Status behaves like select for input; must be existing option
        props[name] = { status: optionName ? { name: optionName } : null };
        break;
      }
      case "checkbox": {
        const bool = typeof value === "boolean" ? value : String(value).toLowerCase() === "true";
        props[name] = { checkbox: !!bool };
        break;
      }
      case "date": {
        if (typeof value === "object" && value && (value.start || value.end)) {
          props[name] = { date: { start: value.start ?? null, end: value.end ?? null } };
        } else if (value) {
          const start = new Date(value).toISOString();
          props[name] = { date: { start } };
        } else {
          props[name] = { date: null };
        }
        break;
      }
      case "url": {
        props[name] = { url: value ? String(value) : null };
        break;
      }
      case "email": {
        props[name] = { email: value ? String(value) : null };
        break;
      }
      case "phone_number": {
        props[name] = { phone_number: value ? String(value) : null };
        break;
      }
      default: {
        // Unsupported types are ignored to keep things simple.
        break;
      }
    }
  }
  return props;
}

/**
 * Simplified database entry creation - focuses on the essentials
 */
export async function createDatabaseEntry(args: {
  token: string;
  databaseId: string;
  values: Record<string, any>;
  title?: string;
  icon?: IconInput;
}) {
  const { token, databaseId, values, title, icon } = args;
  
  // Step 1: Get database schema
  const schema = await getDatabaseSchema(token, databaseId);
  
  // Step 2: Build properties from values
  const properties = buildSimpleProperties(schema, values, title);
  
  // Step 3: Create the page
  const notion = new SimpleNotionClient(token);
  const payload = {
    parent: {
      type: "database_id",
      database_id: normalizeNotionId(databaseId)
    },
    properties,
    icon: toIcon(icon)
  };
  
  return notion.createPage(payload);
}

/**
 * Simplified property builder - handles only the most common types
 */
function buildSimpleProperties(schema: Record<string, any>, values: Record<string, any>, fallbackTitle?: string) {
  const properties: Record<string, any> = {};
  
  for (const [name, prop] of Object.entries(schema)) {
    const value = values[name];
    
    // Skip if no value provided
    if (value === undefined || value === null || value === '') continue;
    
    switch (prop.type) {
      case 'title':
        properties[name] = {
          title: [{ type: 'text', text: { content: String(value || fallbackTitle || 'Untitled') } }]
        };
        break;
        
      case 'rich_text':
        properties[name] = {
          rich_text: [{ type: 'text', text: { content: String(value) } }]
        };
        break;
        
      case 'number':
        const num = Number(value);
        if (!isNaN(num)) {
          properties[name] = { number: num };
        }
        break;
        
      case 'select':
        properties[name] = {
          select: { name: String(value) }
        };
        break;
        
      case 'checkbox':
        properties[name] = {
          checkbox: Boolean(value)
        };
        break;
        
      case 'date':
        try {
          const date = new Date(value);
          if (!isNaN(date.getTime())) {
            properties[name] = {
              date: { start: date.toISOString().split('T')[0] }
            };
          }
        } catch (e) {
          // Skip invalid dates
        }
        break;
    }
  }
  
  // Ensure we have a title property
  const titleProp = Object.keys(schema).find(key => schema[key].type === 'title');
  if (titleProp && !properties[titleProp]) {
    properties[titleProp] = {
      title: [{ type: 'text', text: { content: fallbackTitle || 'Untitled' } }]
    };
  }
  
  return properties;
}
