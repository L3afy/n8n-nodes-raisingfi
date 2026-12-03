import type { INodeProperties } from 'n8n-workflow'

export const ROUND_TYPES = ['Pre-seed', 'Seed', 'Series A', 'Series B', 'Series C', 'Series D+', 'Debt', 'Grant']

/** Raise filters, named as in the Raising.fi API. */
export const filterProperties: INodeProperties[] = [
  { displayName: 'Industry', name: 'industry', type: 'string', default: '', placeholder: 'Fintech', description: 'Leave empty for all industries' },
  {
    displayName: 'Round Types',
    name: 'roundTypes',
    type: 'multiOptions',
    default: [],
    options: ROUND_TYPES.map((r) => ({ name: r, value: r })),
  },
  { displayName: 'Location', name: 'location', type: 'string', default: '', placeholder: 'London', description: 'City or country' },
  { displayName: 'Minimum Amount (USD)', name: 'minAmountUsd', type: 'number', default: 0 },
  { displayName: 'Maximum Amount (USD)', name: 'maxAmountUsd', type: 'number', default: 0, description: '0 means no maximum' },
  { displayName: 'Keyword', name: 'search', type: 'string', default: '', description: 'Matches company, domain, industry or investor' },
]

export function filtersToQuery(get: (name: string) => unknown): Record<string, string> {
  const out: Record<string, string> = {}
  for (const p of filterProperties) {
    const v = get(p.name)
    if (Array.isArray(v)) {
      if (v.length) out[p.name] = v.join(',')
    } else if (typeof v === 'number') {
      if (v > 0) out[p.name] = String(v)
    } else if (typeof v === 'string' && v.trim()) {
      out[p.name] = v.trim()
    }
  }
  return out
}
