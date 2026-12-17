---
title: Model Pricing
description: "Define LLM model prices in OpenObserve to compute token costs on traces: custom prices, attribute rules, pricing gaps, and built-in price sync status."
---

# Model Pricing

Model Pricing lets you define per-organization LLM pricing so OpenObserve can compute token costs directly on your traces. With it enabled, every LLM span is enriched with cost fields derived from the model name and token usage.

## Overview

When you ingest LLM traces, each span carries token usage and a model name. Model Pricing maps that model name to a pricing definition and calculates the cost of the call, writing the result into the cost fields stored on the span.

This feature is for teams running LLM observability who want accurate, up-to-date cost attribution per model, per organization. You can rely on the built-in pricing catalog that OpenObserve maintains, or define your own pricing to match negotiated rates, custom models, or providers not covered by the catalog.

OpenObserve populates the following cost fields on each LLM span when Model Pricing is enabled:

| Field | Type | Description |
|-------|------|-------------|
| `gen_ai_usage_cost_input` | Float64 | Cost of input (prompt) tokens |
| `gen_ai_usage_cost_output` | Float64 | Cost of output (completion) tokens |
| `gen_ai_usage_cost` | Float64 | Total cost of the LLM call |

Spans that use prompt caching also get `gen_ai_usage_cost_cache_read_input`, `gen_ai_usage_cost_cache_creation_input`, `gen_ai_usage_cost_estimated_without_cache`, `gen_ai_usage_cost_cache_read_savings`, and `gen_ai_usage_cost_net_cache_impact`.

OpenObserve only calculates a cost for spans that do not already report one. If your instrumentation sends its own cost attributes, those values are kept.

> **Note**: When Model Pricing is disabled, no cost is calculated: spans keep only the costs they report themselves. The pricing lookup, the periodic sync job, and the **LLM model pricing** page are all gated behind the enable flag.

### Priced, unpriced, approximate, and free spans

A span that is not priced exactly also gets a `gen_ai_usage_cost_status` field. Pages read it to tell a real zero from a missing price. A span priced by an exact match has no status field:

| Status | When | Cost fields |
|---|---|---|
| (no status) | The model matched a definition exactly. | Filled. |
| `approximate` | A definition matched only part of the model name, so its price may belong to a different model. | Filled. Flagged on **Pricing gaps**. |
| `unpriced` | No definition matched, or the span has tokens but no model name. | **Not written.** The span keeps its token counts, and shows no cost rather than $0. |
| `free` | You muted the model, or priced it at zero. | Written as zero. |

Insights marks a total that contains unpriced spans with `≥` and a **tokens unpriced** link. If a span reports a prompt but no token counts, OpenObserve estimates the tokens from the message text before it prices the span.

## Key features

### Built-in pricing catalog

OpenObserve ships with a built-in catalog of model pricing that is synced periodically from an upstream source. Built-in definitions are read-only.

- View the full built-in catalog without any setup
- Clone a built-in definition to customize it for your organization
- Refresh the catalog on demand from the upstream source

### Custom pricing definitions

Define your own pricing per organization. User-defined pricing takes priority over built-in pricing when both match a model.

- Match incoming model names with a regex pattern (for example, `(?i)^gpt-4o`)
- Define one or more pricing tiers with per-token rates keyed by usage type (`input`, `output`, and others)
- Optionally set a validity start time so historical traces keep their original cost calculations

### Test model match

Before relying on a definition, test how a given model name resolves against your configured pricing, and preview the computed cost for a sample token count.

## Getting started

### Prerequisites

- A running OpenObserve instance. Model Pricing is on by default (`ZO_MODEL_PRICING_ENABLED`) and its page, **AI Observability > Configure > LLM model pricing**, is available in all editions.
- LLM traces being ingested (see [LLM Observability](llm-applications.md))

### Enabling Model Pricing

Model Pricing is controlled by environment variables. The feature is enabled by default.

To turn it off, set:

```shell
ZO_MODEL_PRICING_ENABLED=false
```

The flag controls three behaviors: it shows the **LLM Model Pricing** page in the UI, starts the background sync job that pulls built-in pricing, and enables the pricing lookup during ingestion. When the flag is `false`, OpenObserve calculates no cost for spans that do not report one.

| Setting | Description | Default |
|---------|-------------|---------|
| `ZO_MODEL_PRICING_ENABLED` | Enable model pricing. When `true`, uses pricing definitions and syncs built-in pricing from the source URL. When `false`, no cost is computed for spans that do not report one. | `true` |
| `ZO_MODEL_PRICING_SOURCE_URL` | URL of the built-in LLM model pricing JSON source. | `https://raw.githubusercontent.com/openobserve/sdr_patterns/refs/heads/main/llm_pricing.json` |
| `ZO_MODEL_PRICING_SYNC_INTERVAL_SECS` | Interval in seconds for syncing built-in model pricing from the source URL. | `21600` (6 hours) |

> **Tip**: Restart your OpenObserve instance after changing these variables so the configuration takes effect.

## Managing pricing in the UI

Manage pricing from **AI Observability** > **Configure** > **LLM model pricing**. The page is hidden when `ZO_MODEL_PRICING_ENABLED` is `false`.

![LLM model pricing list with two custom definitions followed by the built-in catalog](images/ai-obs-pricing-list.png)

From this tab you can:

- **List**: Review all pricing definitions, including the read-only built-in catalog, and search by model name. The tabs **All**, **Custom**, and **System** filter the list.
- **Pricing gaps**: Find models that were not priced. See [Pricing gaps](#pricing-gaps).
- **Sync built-in prices**: Trigger an on-demand sync from the configured source URL. See [Built-in price status](#built-in-price-status).
- **Import**: Bring in pricing definitions from a file, JSON, or a URL.
- **New model**: Create custom pricing definitions in the editor, including the match pattern and pricing tiers. Use **Clone to this org** to start from a built-in or global definition.
- **Test match**: Enter a model name, an optional UTC time, and optional span attributes to see which definition and tier it matches.

### How matching works

For each LLM span, OpenObserve evaluates pricing definitions by their regex `match_pattern` against the model name. The priority is: your organization's definitions, then global definitions, then built-in ones. Within a matched definition, the first tier is the default; additional tiers apply when their usage condition, UTC time window, and attribute rules are all met. Once any tier uses an attribute rule or a priority, the matching tier with the highest priority wins, then the most specific; otherwise the first matching tier in list order wins.

Per-token rates are keyed by usage type, for example `input` and `output`, and are expressed as the price for a single token (for example, `0.000003` equals $3 per 1M tokens).

### Attribute rules

A tier can apply only when a span's attributes say so, for example a provider's batch or priority service tier, a speed mode, or a region. In the tier's **Apply this tier when** box, click **Add attribute rule** and choose an attribute, an operator, and values. All rules of a tier must hold. The operators are **is one of**, **is not one of**, **is set**, **is not set**, and for token counts the comparisons `>`, `≥`, `<`, and `≤`.

![Acme Large with a Default tier and a Batch tier that applies when acme.service_tier is batch](images/ai-obs-pricing-tiers.png)

| Part | Description |
|---|---|
| `keys` | One or more attribute names. They are tried in order and the first one the span carries is used. Names match without regard to case, `_`, `-`, and `.`. A key that starts with `usage.` reads a token count, for example `usage.input`. |
| `op` | `in`, `not_in`, `exists`, `not_exists`, `gt`, `gte`, `lt`, or `lte`. `exists` and `not_exists` cannot test a `usage.` key, because a missing count reads as 0. |
| `values` or `value` | The values to compare. Numeric operators take one number. |

When tiers use attribute rules or a **Priority**, the matching tier with the highest priority wins, then the one with the most restrictions. When no tier has a rule or a priority, the first matching tier in list order wins, so put the more specific tier above the default. A definition still needs one tier with no condition, window, or rule as the fallback. Limits: 32 tiers per definition, 8 rules per tier, 16 keys and 64 values per rule, and a priority between -1000 and 1000.

An example rule in the API, for a tier named `Batch`:

```json
{
  "name": "Batch",
  "prices": { "input": 0.00000125, "output": 0.000005 },
  "rules": [ { "keys": ["acme.service_tier"], "op": "in", "values": ["batch"] } ]
}
```

Use **Test match** to check a rule. Enter the model name, click **Add attribute**, and enter the key and value:

![Test model match showing acme-large with acme.service_tier batch resolved to the Batch tier at $1.25 and $5.00](images/ai-obs-pricing-test-match.png)

The same check through the API returns the matched tier and the cost for a usage you give it:

```shell
curl -s -X POST "$OPENOBSERVE_URL/api/$OPENOBSERVE_ORG/llm/models/test" \
  -H "Authorization: $OPENOBSERVE_AUTH_TOKEN" -H "Content-Type: application/json" \
  -d '{"model_name":"acme-large","usage":{"input":2100,"output":1750},"attributes":{"acme.service_tier":"batch"}}'
```

With the example prices ($2.50 and $10 per 1M tokens by default, $1.25 and $5 for `Batch`), 2,100 input and 1,750 output tokens cost $0.02275 on the default tier and $0.011375 on the `Batch` tier.

### Pricing gaps

**Pricing gaps** lists the models in a traces stream that had no price, or only an approximate one, when their spans were ingested. Click **Pricing gaps** on the pricing page, or **Add a price** on the cost alerts page.

![Pricing gaps listing acme-preview with no match, 720 tokens and 3 spans](images/ai-obs-pricing-gaps.png)

| Column | Description |
|---|---|
| **Model seen in traces** | The model name, with the agent and the span count. A span with tokens but no model name is listed as **(no model name)**. |
| **Priced as** | **No match**, or **Approximate** with the definition that matched part of the name. A model that has a price now reads **Priced for new spans**. |
| **Tokens**, **Cost recorded** | Tokens and the cost stored on those spans. |
| **Actions** | **Create price** opens the editor with the model name filled in. **Keep prices** prices this exact name with the matched definition's prices. **Mute** prices new spans of the model as free. |

Choose the stream at the top. The window is the last 24 hours, or the range you came from. Adding a price fixes new spans only. The rows for the old window stay as history, and the page says so. The page is also available through `GET /api/{org_id}/llm/models/unpriced`.

### Built-in price status

Hover the information icon next to the page title to see where the built-in prices come from.

![The information tooltip with the matching priority, the seed list date and the last online sync](images/ai-obs-pricing-sync-status.png)

It shows the matching priority, the date of the seed list that shipped with your release, and the time of the last online sync. If the server has not synced since it started, it says **Online sync has not run since the server started**. Click **Sync built-in prices** to sync now. A sync is refused if the last sync, manual or automatic, ran less than 60 seconds ago. The API answers HTTP 429 with `Rate limit: wait 60s between refreshes`.

### Time-based pricing

For providers that bill peak and off-peak rates, restrict a tier to recurring UTC hours. In the editor, open a non-default tier, click **Add time window**, and set **From** and **To** in 24-hour UTC. A tier can have several windows, and a window whose start is later than its end wraps past midnight (for example, `22:00` to `02:00`). A tier with both a condition and windows applies only when both match.

![An Off-peak pricing tier with two UTC time windows, 22:00 to 02:00 and 12:00 to 13:00, shown on a 24-hour bar](images/model-pricing-time-windows.png)

Windows are resolved against the span's start time; a span without one uses the default tier. Every definition still needs one tier with no condition, time window, or attribute rule as the fallback. To check which rate applies at a given hour, set **Test at UTC time** in the test model match dialog.

![The Test model match dialog with Test at UTC time set to 23:00, resolving acme-batch-v2 to the Off-peak tier](images/model-pricing-test-at-utc-time.png)

## API reference

All endpoints are scoped to an organization (`{org_id}`) and use the `model_pricing` resource for authorization.

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/{org_id}/llm/models` | List pricing definitions for the organization |
| `POST` | `/api/{org_id}/llm/models` | Create a pricing definition |
| `GET` | `/api/{org_id}/llm/models/{model_id}` | Get a pricing definition by ID |
| `PUT` | `/api/{org_id}/llm/models/{model_id}` | Update a pricing definition |
| `DELETE` | `/api/{org_id}/llm/models/{model_id}` | Delete a pricing definition |
| `GET` | `/api/{org_id}/llm/models/built-in` | Get the read-only built-in pricing catalog |
| `POST` | `/api/{org_id}/llm/models/refresh-built-in` | Refresh built-in pricing from the source URL |
| `POST` | `/api/{org_id}/llm/models/test` | Test how a model name matches and preview its cost |
| `GET` | `/api/{org_id}/llm/models/unpriced` | List the models in a stream that were unpriced or approximately priced (the Pricing gaps page) |

A pricing definition includes a display `name`, a regex `match_pattern` used to match incoming model names, an `enabled` flag, and a list of pricing `tiers`. A tier restricted to time windows lists them in `utc_windows`, each with a `start_minute` and an `end_minute` in minutes past UTC midnight (`0` to `1440`); the end is exclusive. The test endpoint accepts a `model_name`, an optional `usage` map of token counts (for example, `{"input": 1000, "output": 500}`), an optional `attributes` map of span attributes for attribute rules, and an optional `timestamp` so only definitions valid at that time are considered. The timestamp also selects the time-based tier that applies.

> **Note**: Built-in definitions are read-only. They cannot be created, edited, or deleted directly. Use the refresh endpoint to sync them from the upstream source, and clone a built-in definition if you need to customize it.

## Best practices

- Use anchored, case-insensitive regex patterns (for example, `(?i)^gpt-4o`) to avoid unintended matches across model families.
- Set a validity start time on definitions when rates change, so historical traces retain their original computed costs.
- Use the test model match tool to confirm a new definition resolves as expected before depending on its cost output.

## Troubleshooting

### Cost fields are empty on LLM traces

**Problem**: Traces show token usage but `gen_ai_usage_cost*` fields are missing. Insights shows `≥` and **tokens unpriced** for the total.

**Solution**:
1. Confirm `ZO_MODEL_PRICING_ENABLED` is not set to `false`.
   Open **Pricing gaps** to see which models had no price.
2. Verify the model name on the span matches a definition's `match_pattern` using the test model match tool.
3. Check that the matched tier defines a per-token price for the usage keys present on the span (for example, `input` and `output`).

### A span is marked approximate

**Problem**: Insights or **Pricing gaps** lists a model as **Approximate**, and the span has `gen_ai_usage_cost_status` set to `approximate`.

**Solution**: A definition matched only part of the model name, for example a dated name such as `acme-large-2025-06-01` that matches the price of `acme-large`. The span is priced, but the price may belong to another model. Open **Pricing gaps** and click **Keep {name} prices** to price that exact name with the matched prices, or **Create price** to set your own. Both fix new spans only.

### The LLM Model Pricing page is not visible

**Problem**: **LLM model pricing** does not appear under **AI Observability** > **Configure**.

**Solution**:
1. Ensure `ZO_MODEL_PRICING_ENABLED` is not `false`, and restart the instance after changing it.

### Built-in catalog is out of date

**Problem**: Built-in pricing does not reflect the latest upstream values.

**Solution**:
1. Hover the information icon next to the page title to see the seed date and last sync time, then click **Sync built-in prices** on the **LLM model pricing** page, or call `POST /api/{org_id}/llm/models/refresh-built-in`.
2. Confirm `ZO_MODEL_PRICING_SOURCE_URL` points to a reachable source.
3. Review `ZO_MODEL_PRICING_SYNC_INTERVAL_SECS` if you expect more frequent automatic syncs.

## Related

For instrumenting and shipping LLM traces to OpenObserve, see [LLM Observability](llm-applications.md). The cost fields documented there (`gen_ai_usage_cost_input`, `gen_ai_usage_cost_output`, `gen_ai_usage_cost`) are populated by the Model Pricing feature described on this page.
