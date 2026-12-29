---
title: LLM Monitoring
metaTitle: LLM Monitoring with Insights and Sessions
description: "Track LLM cost, tokens, latency, and errors, find sessions and users, set cost alerts, and replay agent sessions turn by turn in OpenObserve."
---

# LLM Monitoring

The **Monitor** section of **AI Observability** gives you a live view of your LLM applications and agents. It turns the GenAI spans you already send to OpenObserve into cost and latency charts, conversation timelines, cost per user, spending limits, and an agent topology, with no extra instrumentation. For a hands-on walk-through with sample data, see [AI Observability Guide, Part 1](ai-observability-journey.md).

![the Insights page showing total traces, cost, latency by model, and cost by model](images/ai-obs-insights.png)

## Overview

| Page | What it shows | Edition |
|---|---|---|
| **Insights** | Cost, tokens, traces, latency, and errors across your LLM traffic, broken down by model and service. | All editions |
| **Sessions** | Conversations grouped by session, with a search box, sorting, and a turn-by-turn detail view. | All editions |
| **Cost & usage** > **Users** | Sessions, tokens, cost, and error rate per user. | All editions |
| **Cost & usage** > **Alerts** | Cost alerts: spending limits per agent, feature, user, model, or session. | All editions |
| **Agents** > **Agent graph** | The tools, models, services, and datastores each agent calls. | Enterprise and Cloud |
| **Agents** > **Agent behavior** | Agents stuck in tool-calling loops, and the errors that make them fail. | Enterprise and Cloud |

In the open-source edition, the **Agents** pages stay in the menu with a lock icon. Opening them shows what the feature does and how to upgrade.

## Prerequisites

- LLM traces in a traces stream, with GenAI attributes such as `gen_ai.request.model` and `gen_ai.usage.*`. See [LLM Applications](llm-applications.md) to instrument your app.
- For **Sessions**, a session or conversation ID on your spans (see [Sessions](#sessions)).
- For **Users** and per-user cost alerts, a `user.id` attribute on your spans (see [Users](#users)).
- For agent views, an agent name on your spans (see [How agents are identified](#how-agents-are-identified)).

## Choose what to look at

Insights and Sessions start with the same scope bar. Pick one of two modes:

- **Stream**: pick a traces stream and see all LLM traffic in it. This is the default in the open-source edition.
- **Agent**: pick an **Env**, then an **Agent**, then a **Version**. The page shows only that agent's traffic. This is the default in the Enterprise edition and Cloud. Agent Graph has no **Version** picker, because an agent's topology is the same across versions.

If no agents are found in the selected time range, the page shows **No Agents In This Range** with a **View by Stream** button.

The pages share one time range, which persists as you move between them. Insights and Sessions also write the range into the URL, so a link you share opens the same view.

:::note[Agent mode is Enterprise and Cloud only]
In the open-source edition, the **Agent** option is visible but locked. Use **Stream** mode.
:::

### How agents are identified

OpenObserve reads agent identity from your span attributes. It checks the standard OpenTelemetry attribute first, then falls back to common alternatives:

| Dimension | Standard attribute (checked first) | Built-in fallbacks |
|---|---|---|
| Agent name | `gen_ai.agent.name` | `agent.name`, `llm.agent.name`, `gcp.vertex.agent.name`, `crewai.task.agent` |
| Agent ID | `gen_ai.agent.id` | `agent.id`, `agent_id`, `llm.agent.id`, `llm.agent_id` |
| Environment | `deployment.environment.name` | `deployment.environment`, `env`, `environment`, `k8s.namespace.name` |
| Version | `gen_ai.agent.version` | `service.version`, `app.version`, `git.commit.sha` |

If your telemetry uses different attribute names, add them under **AI Observability > Configure > Agent mapping**. Enter one attribute per line in **Agent name fallback fields**, **Agent ID fallback fields**, **Environment fallback fields**, and **Version fallback fields**, then click **Save**. **Apply defaults** restores the built-in lists. **Clear registry** removes every discovered agent; new matching traces repopulate it during ingestion.

## Insights

Navigate to **AI Observability > Monitor > Insights**. The page answers "what is my LLM traffic costing, and is it healthy?"

A **Data health** strip at the top flags problems in the data itself, such as models with no price (**Unpriced models**), missing agent names, zero-duration spans, and spans without a session id. The five tiles below it are **Total traces**, **Error rate**, **P95 latency**, **Total cost**, and **Total tokens**. When some spans have no price, **Total cost** reads `≥` and a **tokens unpriced** link opens [Pricing gaps](model-pricing.md#pricing-gaps). Below the tiles are these panels:

| Panel | What it shows |
|---|---|
| **Traces over time** | Trace count over time, split into OK and errored. |
| **P95 latency by model** | The 95th-percentile latency of each model. |
| **Top errors** | The most common errors, where they happen, how many traces, and when last seen. |
| **Failing tools** | Tools with failed calls, the failure rate, and the last failure. |
| **Cost by model** | Cost in USD over time, by model. |
| **Input and output tokens** | Input and output tokens over time. |
| **Cost by** | A share-of-cost table you can switch between **Model**, **User**, **Tenant**, and **Feature**, with cost, share, tokens, and traces. A model without a price reads **cost unknown**. |

Cost comes from the `gen_ai_usage_cost` field on each span, which [Model Pricing](model-pricing.md) calculates at ingestion.

The filter box under the scope bar narrows every panel with a field filter, for example `user_id = 'u_1'`.

In **Agent** mode, when the selected agent has at least two versions, click **Compare** to see two versions side by side. The comparison follows a rollout, so it needs traffic from each version over time. Use **Align** (**Since each rollout**, **Same wall-clock**, or **Manual**) to line the two up. When there is too little traffic it says **Too little data to judge**. To compare models on the same prompts, use an [experiment](llm-experiments.md#comparing-experiments).

## Sessions

A session is one conversation: every trace that shares the same session ID. OpenObserve reads the ID from `gen_ai.conversation.id`, `session.id`, `ai.telemetry.metadata.sessionId`, or Langfuse session metadata.

Navigate to **AI Observability > Monitor > Sessions**.

![the Sessions list with user, first message, turns, status, tokens, cost, duration, and last activity](images/ai-obs-sessions.png)

| Column | Description |
|---|---|
| **User** | The user ID on the session. |
| **First message** | The opening user message. |
| **Turns** | The number of traces in the session. |
| **Duration** | Time from the first to the last turn. |
| **Tokens** | Total tokens. Hover to see the input and output split. |
| **Cost** | Total cost. |
| **Status** | **Ok**, or **Error** if any turn failed. |
| **Last activity** | When the session last received a turn. The list is sorted by this column, newest first. |
| **Session ID** | The session or conversation ID. |

Type a filter in the search box above the list and press **Enter** to find sessions by any field on the traces stream, for example `user_id = 'user-1'`. The box suggests field names and builds the condition for you. The filter combines with the scope bar (agent, environment, version). Click any column header except **First message** and **Session ID** to sort the full list, not just the current page.

![the Sessions list filtered to user_id = user-1](images/ai-obs-sessions-filter.png)

If nothing matches, the page shows **No sessions match your search** with a **Clear filter** button.

### Session detail

Click a session to open **Session Detail**.

![the Session Detail page with KPI tiles, session ribbon, and the conversation](images/ai-session-detail.png)

- **Tiles**: **Turns**, **Errors**, **Duration**, **Cost**, **Tokens** (with the share that was cached), and **Cache Impact**. Hover **Cache Impact** to see the actual cost, the estimated cost without caching, and the net saving.
- **Session Ribbon**: one bar per turn. Switch it between cost, latency, and tokens, and click a bar to jump to that turn.
- **Conversation**: every turn, with the user message and the assistant reply. **Collapsed** view lets you expand a turn to see its LLM calls, tool calls, and a **View Trace** link. **Pretty** view shows the full conversation. Filter turns with **Search traces in this session…**, **Status**, and **Model**.
- **Side rail**: **Tool Hotspots**, **Cost Hotspots**, and **Slowest Turns** point you to the turns worth a closer look.

In the Enterprise edition and Cloud, the header also has **Add to annotation queue**, to send the session to an [annotation queue](llm-annotations-and-datasets.md), and **Evaluate session**, to score it with an [eval job](llm-evaluations.md#manual-evaluation).

## Users

Navigate to **AI Observability > Monitor > Cost & usage**. The **Users** tab shows who is using your agents and what they cost.

![the Users tab with sessions, tokens, cost, error rate, and last seen per user](images/ai-obs-users.png)

| Column | Description |
|---|---|
| **User** | The value of the `user.id` span attribute. |
| **Tenant** | The tenant on the user's spans, when you send one. |
| **Sessions** | Number of sessions. Click it to open **Sessions** filtered to that user. |
| **Tokens** | Total tokens. |
| **Cost** | Total cost. `≥` and a warning icon mean some of the user's calls have no price. |
| **Error rate** | Share of the user's traces with an error. |
| **Last seen** | The last time the user had a span. |

The page has its own **Stream**, **Agent**, and **Env** pickers (plus **Tenant**, when the stream has tenant data) and no **Agent**/**Stream** toggle. **Search by user id** finds one user. Use the column picker to hide columns. If the page says **No spans with user.id in this window**, your spans carry no `user.id` in the selected range.

## Cost alerts

A cost alert limits how much a part of your LLM traffic may spend in a period. Navigate to **AI Observability > Monitor > Cost & usage** and open the **Alerts** tab, then click **New cost alert**.

![the New cost alert dialog set to the acme-large model, 0.02 dollars a day](images/ai-obs-cost-alert-dialog.png)

| Field | Description |
|---|---|
| **Name** | A name for the alert. Names that differ only by spaces or punctuation count as the same name. |
| **What it limits** | **Agent**, **Feature**, **User** (one named user), **Each user** (a limit per user), **Model**, or **Session burn rate** (cost per session per hour). |
| **Value** (Agent, Feature, User, Model) | The agent, feature, user, or model to limit. You can type a value that has not appeared yet. |
| **Limit (USD)** | The spending limit. |
| **Period** | **Day** or **Month**. Session burn rate uses one hour. |
| **Notify me on** | An alert destination. Choose **No destination** and add one later if you like. |

The alert measures spend over a rolling window: 1,440 minutes for a day, 43,200 for a month, and 60 for an hour. It is a scheduled SQL alert saved in the **AI budgets** alert folder, checked every 15 minutes (5 for the hourly session rate). It warns at 80% of the limit and is critical at 100%, then stays quiet for 4 hours (1 hour for sessions). Because it is an ordinary alert, you can also open it under **Alerts**, and the permissions for alerts apply.

![the Cost alerts list with a model alert at 0.02 of 0.02 dollars, 114 percent, state Over](images/ai-obs-cost-alerts.png)

The list shows each alert's **Spent / limit** with a progress bar, and its **State**: **Under**, **Warning**, or **Over**. The page reads the spend live each time you open it, so the state does not wait for the alert's next run. The scheduled run is what notifies your destination: it is evaluated right after you save the alert (about 10 seconds) and then every 15 minutes, and a firing alert shows in **Alerts** in the **AI budgets** folder. Spans without a price are not counted. A banner such as **3 calls have no price this month. They are not counted in any cost alert** links to **Add a price**. A scope can only be used when the stream has the matching field: `gen_ai_agent_name` (Agent), `feature_name` (Feature), `user_id` (User and Each user), `gen_ai_response_model` (Model), or `gen_ai_conversation_id` (Session). To change a cost alert created by an older version of OpenObserve, delete it and create it again.

## Agent Graph

Navigate to **AI Observability > Monitor > Agents > Agent graph** to see what each agent interacts with: tools, models, services, and datastores.

![the Agent Graph in tree view showing agents and the model they call](images/ai-agent-graph.png)

- **Tree View** (the default) lays the graph out **Horizontal** or **Vertical**. **Graph View** uses a force layout.
- Node size shows request count. The border color shows error rate: **Healthy** (under 1%), **Degraded** (1–5%), **Warning** (5–10%), or **Critical** (over 10%).
- **Show types** filters node types: Services, Datastores, Queues, External, RPC, Agents, Tools, and Models.
- **Search Services** finds a node by name.

The graph is built from pre-aggregated service-graph data, which a background job refreshes. A new agent can take a few minutes to appear.

| Variable | Default | Description |
|---|---|---|
| `O2_SERVICE_GRAPH_ENABLED` | `true` | Builds the service-graph data the Agent Graph uses. |
| `O2_SERVICE_GRAPH_INTERVAL_SECS` | `60` | How often new edges are aggregated. |

## Agent Behavior

Navigate to **AI Observability > Monitor > Agents > Agent behavior** to find agents that misbehave.

![the Agent Behavior page with Looping agents and Failure taxonomy tables](images/ai-agent-behavior.png)

- **Looping agents** lists each agent and tool pair with **Calls / trace**, **Calls**, and **Traces**, sorted so agents that call the same tool over and over come first. It is built from `execute_tool` spans.
- **Failure taxonomy** groups errors per agent into classes such as `wrong_tool_call`, `malformed_tool_call`, `context_window_exceeded`, `validation_error`, `rate_limited`, `auth_error`, `tool_timeout`, `incomplete_response`, `mcp_error`, `provider_error`, and `tool_error`. Errors that match no class are `unclassified`.
- The tiles at the top count looping rows, total failures, and **Agents affected**.

Click a row to open **Signal details**, which lists the worst traces and summarizes what the errors say.

:::note[Data is processed hourly]
Agent Behavior is built by a background job that runs every hour by default (`O2_AGENT_SIGNALS_PROCESSING_INTERVAL_SECS=3600`), so the most recent hour may not appear yet.
:::

## Troubleshooting

**Insights or Sessions is empty**

- Widen the time range. The default is the last 15 minutes.
- In **Agent** mode, the selected agent may have no traffic in the range. Click **View by Stream**.
- For Sessions, check that your spans carry a session or conversation ID such as `gen_ai.conversation.id`.

**My agent doesn't appear in the Agent picker**

Check that your spans carry `gen_ai.agent.name` or one of the fallback attributes. If you use a custom attribute, add it under **AI Observability > Configure > Agent mapping**.

**Cost is missing or shown as `≥`**

Cost is calculated from the model name and token counts at ingestion. A model with no price has no cost, and the total shows `≥` with **tokens unpriced**. Open [Pricing gaps](model-pricing.md#pricing-gaps) to find the model and add a price. New prices apply to new spans only.

**Users is empty**

Spans need a `user.id` attribute. The page says **No spans with user.id in this window** when none carry it.

**A cost alert shows no spend**

The stream must carry the field the scope uses (for example `user_id` for per-user limits), and the model needs a price.
