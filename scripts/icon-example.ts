/**
 * Small TypeScript example showing how to build Notion icon payloads
 * This file is a dry-run helper that prints the payloads to the console.
 */
import { toIcon } from '../src/lib/notion';

type IconInput = { type: 'emoji'; value: string } | { type: 'external'; value: string } | null | undefined;

const examples: IconInput[] = [
  { type: 'emoji', value: '🚀' },
  { type: 'emoji', value: '✨' },
  { type: 'external', value: 'https://example.com/my-icon.png' },
  null,
  undefined,
  { type: 'external', value: '' },
];

for (const e of examples) {
  console.log('input:', e);
  console.log('notion icon:', toIcon(e));
  console.log('---');
}
