# n8n-nodes-raisingfi

[Raising.fi](https://raising.fi) nodes for [n8n](https://n8n.io). Raising.fi tracks newly funded startups, the investors behind each round and the people who run the company.

- **Raising.fi Trigger** starts a workflow when a startup matching your filters announces a funding round.
- **Raising.fi** looks up a company's funding or its decision makers by domain, or lists recent raises.

## Installation

In n8n, open **Settings → Community Nodes → Install**, enter `n8n-nodes-raisingfi` and confirm. See the [n8n community nodes guide](https://docs.n8n.io/integrations/community-nodes/installation/) for self-hosted setups.

## Credentials

You need a Raising.fi API key from a Growth or Enterprise plan.

1. Sign in at [raising.fi](https://raising.fi) and open **Settings → API Keys**.
2. Create a key and copy it.
3. In n8n, create a **Raising.fi API** credential and paste the key. n8n tests it against `GET /api/v1/me`, which is free.

## Operations

### Raising.fi Trigger

Fires once per new funding round that matches the filters you set: industry, round types, minimum and maximum amount (USD), location and keyword. It registers a webhook subscription with Raising.fi when the workflow is activated and removes it when the workflow is deactivated. New raises are checked hourly.

Each raise delivered costs 1 API token. Nothing is charged while no raises match.

### Raising.fi

| Operation | Input | Returns | Cost |
| --- | --- | --- | --- |
| Get Company Funding | Domain or URL | Latest round, every round, investors, total raised, open roles | 1 token when found, free when not |
| Get Decision Makers | Domain or URL | Founders through VP, with title, work email and LinkedIn | 1 token when found, free when not |
| List Recent Raises | Filters and a limit | Newest raises matching the filters | 1 token per raise |

## Example workflows

- **New raises to Slack**: Raising.fi Trigger (industry "Fintech", rounds "Seed, Series A") → Slack, post the company name, amount, lead investor and profile link.
- **Funded-account outreach**: Raising.fi Trigger → Raising.fi *Get Decision Makers* on `{{$json.domain}}` → HubSpot or Google Sheets, add each founder as a contact.
- **Enrich inbound leads**: Webhook or form trigger → Raising.fi *Get Company Funding* on the lead's email domain → IF `found` is true → CRM update.

## Resources

- [Raising.fi API docs](https://raising.fi/data-api)
- [n8n community nodes documentation](https://docs.n8n.io/integrations/#community-nodes)

## License

[MIT](LICENSE)
