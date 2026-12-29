---
title: LLM Evaluations
description: "Score LLM traces in OpenObserve with code scorers, LLM judges, or remote scorers, and run eval jobs with a daily judge-spend budget."
---

# LLM Evaluations

OpenObserve offers two evaluation modes: **Online Evaluations**, which score live traces and spans as they happen, and **Experiments**, which run scorers over a static dataset for offline testing and comparison. Both use code scorers (a short JavaScript function that runs inside OpenObserve, with no provider and no cost), LLM-as-a-judge scorers (your own AI provider), or external remote scoring endpoints. For a walk-through from first trace to a model decision, see [AI Observability Guide, Part 1](ai-observability-journey.md) and [Part 2](ai-observability-journey-evaluate.md).

## Overview

| Resource | What it does |
|---|---|
| **Provider** | An LLM API configuration (OpenAI, Anthropic, etc.) used by LLM Judge scorers. |
| **Score Config** | Defines a score's shape (numeric, categorical, or boolean) and its healthy/unhealthy threshold. |
| **Scorer** | The evaluation logic that produces one score config. Three types: **LLM Judge** (a prompt template), **Code** (a JavaScript function), and **Remote** (an HTTP endpoint). |
| **Eval Job** | Binds scorers to a stream, defines what to evaluate (span, trace, or session), how much to sample, and an optional daily budget for judge spend. |

Activating an eval job runs your scorers against incoming data. Scores land in the `_llm_scores` stream; evaluator telemetry lands in the `_evaluator` stream.

![the Quality page listing score configs with their health, typical score, and score counts](images/online-evaluations-1-v2.png)

## Enable Online Evaluations

Online Evaluations is available in the Enterprise edition and OpenObserve Cloud, and is enabled by default:

```env
O2_EVAL_ENABLED=true
```

:::note[Renamed setting]
`O2_EVAL_ENABLED` replaces `O2_ONLINE_EVALS_ENABLED`. The old name still works when the new one is not set, but OpenObserve logs a deprecation warning. If both are set, `O2_EVAL_ENABLED` wins.
:::

When disabled, these sections of the **AI Observability** menu are hidden: **Evaluations**, **Experiments** (and **Remote tasks**), **Scorers** (and **Score configs**), **Discovery**, **Annotation queues**, **Datasets**, **Playground**, **Configure > LLM providers**, and **Configure > Agent mapping**. **Prompts** stays, without its **Open in Playground** action. The evaluation API endpoints are not registered. Monitor pages, **LLM model pricing**, and cost alerts do not depend on this setting.

Other server settings:

| Variable | Default | Description |
|---|---|---|
| `O2_EVAL_SCHEDULER_POLL_INTERVAL_SECS` | `45` | How often the scheduler polls trace streams for trace- and session-scope jobs. |
| `O2_EVAL_TRACE_IDLE_TIMEOUT_SECS` | `30` | Default idle window for trace-scope jobs that don't set their own. Capped at 30 minutes. |
| `O2_EVAL_TRACE_MAX_AGE_SECS` | `1800` | Default max age for trace-scope jobs. |
| `O2_EVAL_SESSION_IDLE_TIMEOUT_SECS` | `1800` | Default idle window for session-scope jobs that don't set their own. Capped at 4 hours. |
| `O2_EVAL_SESSION_MAX_AGE_SECS` | `14400` | Default max age for session-scope jobs. |
| `O2_EVAL_WORKER_THREAD_NUM` | `0` | Worker threads that run scorers. `0` uses half of `ZO_CPU_NUM`. |
| `O2_EVAL_SCHEDULER_MAX_PENDING_MEMORY_MB` | `0` | Memory budget for targets waiting to complete. `0` uses 1% of system memory, between 32 and 512 MB. |

## Providers

A Provider stores the connection details for an LLM API. Providers live under **AI Observability > Configure > LLM providers**. Click **New Provider** to add one. Only LLM judge scorers use a provider. Code and Remote scorers do not need one.

![the LLM Providers list with two configured providers](images/online-evaluations-2-v2.png)

| Field | Description |
|---|---|
| **Name** | Display name. |
| **Provider type** | **OpenAI**, **DeepSeek**, **Anthropic**, **Ollama**, **vLLM**, **OpenAI-compatible**, or **System One (TypeSafe Jev)**. |
| **Default model** | Used when a scorer doesn't specify one. |
| **Available models** | Model IDs this provider offers, for scorer selection. |
| **Base URL** | Request URL. Leave empty to use the provider's default endpoint. Required for **OpenAI-compatible**. |
| **API Key** | Stored encrypted and never read back. Leave blank when editing to keep the existing key. Optional for keyless self-hosted providers. |

![the Create LLM Provider form with the provider type list open](images/llm-providers-new.png)

Use **OpenAI-compatible** for any service that implements the OpenAI chat completions API, and **vLLM** for a self-hosted vLLM server (defaults to `http://localhost:8000/v1/chat/completions`). **System One (TypeSafe Jev)** is available to scorers only; it does not appear in the Playground or Experiments.

Click **Test Connection** to check the endpoint and key before you save. To edit or delete a provider, use the actions on its row. Scorers that use a deleted provider fail until you reassign them.

## Score Configs

A Score Config defines what a score looks like and when it's healthy. Navigate to **AI Observability > Evaluate > Scorers > Score configs** and click **New score config**.

| Field | Description |
|---|---|
| **Name** | Lowercase letters, numbers, and underscores only, for example `faithfulness` or `answers_without_refusing`. The form rejects a name such as `Faithfulness` or `Answers without refusing` with **Use lowercase letters, numbers, and underscores only**. The API does not check the format, so a config created there can have any name. Keep to the same rule so the name works in the form. |
| **Data Type** | `numeric`, `categorical`, or `boolean`. |
| **Numeric Range** | For numeric scores: `{"min": 0.0, "max": 1.0}`. |
| **Categories** | For categorical scores: a list of valid labels. |
| **Healthy Threshold** | Optional. In the form it is **Healthy when value is**: for a numeric config **Greater than or equal to** or **Less than or equal to** a value (the API form is `{"direction": "gte", "value": 0.7}`, scores ≥ 0.7 are healthy), for a categorical config the **Healthy categories** you tick, and for a boolean config **true is healthy** or **false is healthy** (`{"healthy_value": true}`). Without a threshold the scores are recorded but never flagged as unhealthy, and an experiment **Compare** does not count them. |

![the Score Configs list with numeric, boolean, and categorical configs and their healthy thresholds](images/online-evaluations-4-v2.png)

Updating a score config creates a new version; scorers can pin to a specific version or always use the latest.

## Scorers

A Scorer is the evaluation unit: a prompt **template** with `{{variable}}` placeholders, execution parameters, and the score config it produces. Navigate to **AI Observability > Evaluate > Scorers** and click **New scorer**. Choose a type in **Create a new scorer**.

![Create a new scorer with LLM judge, Code, and Remote](images/ai-obs-scorer-types.png)

![the Scorers list with a Code and an LLM judge scorer and the score config each produces](images/ai-obs-scorers-list.png)

- **LLM Judge**: sends the rendered template to an LLM via a provider. Configure provider, model, temperature, max tokens, timeout, and optional reasoning.
- **Code**: runs a JavaScript function inside OpenObserve. No provider, no token cost. See [Code scorers](#code-scorers).
- **Remote**: sends the rendered template as an HTTP request to an external service. Configure endpoint, method, auth (`none`/`bearer`/`basic`/`api_key`), headers, timeout, and retries.

![the New LLM Judge Scorer form with a score config, provider, model, judge prompt, and the Test this scorer panel](images/online-evaluations-6-v2.png)

### Code scorers

A code scorer is a short JavaScript function that checks a trace, span, or session without calling a model. It is the cheapest way to score format and policy rules: valid JSON, a regex match or miss, a cost or latency limit, or an exact match with an expected output. It runs in the same pipeline as other scorers and costs $0 per run.

Choose **Code** in **Create a new scorer**, then fill in:

| Field | Description |
|---|---|
| **Name** | The scorer's name. |
| **Score config** | The score config the scorer produces. Its data type decides what the function must return. |
| **Start from** | A starter function. Picking one replaces the function after a confirmation. |
| **Function** | Your JavaScript. Declare `function score(...)` with plain parameter names, for example `function score(output)`. |

Each parameter name is a **scorer variable**. In an eval job you map it to a value, exactly like a `{{variable}}` in an LLM judge template: `output`, `input`, `duration`, a span attribute, and so on. The **Variables in this function** line under the editor lists them.

![A code scorer with the Matches regex starter, and a test that returns false in 11 ms at $0](images/ai-obs-code-scorer.png)

What the function returns depends on the score config. The value must fit the config, not only its type:

| Score config type | Return |
|---|---|
| Boolean | `true` or `false` |
| Numeric | A number inside the config's range. `NaN` and `Infinity` are rejected, and so is a value outside the range, for example `score() returned 9: value must be at most 5` for a 1 to 5 config. |
| Categorical | A string that is one of the categories |

A value of the wrong type is rejected too, for example `score() returned 7: expected a boolean value`.

The starters:

![The Start from list: JSON is valid, Matches JSON schema, Matches regex, Cost at most, Latency at most, Exact match](images/ai-obs-code-starters.png)

| Starter | Checks |
|---|---|
| **JSON is valid** | The output parses as JSON. |
| **Matches JSON schema** | The output fits a schema you paste. |
| **Matches regex** | The output matches, or must not match, a pattern. |
| **Cost at most** | Trace cost stays under a limit, $0.05 by default. |
| **Latency at most** | Trace duration stays under a limit, 10 s by default. The `duration` variable is in microseconds. |
| **Exact match** | The output equals the expected output. For experiments, where a dataset case has an `expected_output`. |

Use **Test this scorer** to run the function on sample values before you save. The result shows **Score**, **Latency**, and **Cost** (always `$0`).

**Sandbox limits.** Each call runs in a fresh JavaScript sandbox with no network or file access, 100 ms of run time, and 10 MB of memory. State does not carry over between calls. A function that throws an error or goes over a limit returns an error instead of a score.

**Forbidden code.** Saving a scorer only checks that the source declares `function score(...)` with plain parameter names. The forbidden-code check runs when the function runs, so a scorer with forbidden code saves fine and then fails in **Run test** and on every scored trace, with `JavaScript function contains forbidden pattern: <pattern>`. The check is a plain text match, so it also finds a pattern inside a comment or a string. The forbidden patterns are:

| Group | Patterns |
|---|---|
| Dynamic code and modules | `eval(`, `Function(`, `import(`, `require(` |
| Global objects | `globalThis`, `window.`, `self.`, `global.`, `process.`, `module.`, `exports.`, `__dirname`, `__filename` |
| Prototype access | `__proto__`, `constructor.prototype`, `constructor.constructor` |
| Timers | `setTimeout`, `setInterval`, `setImmediate` |
| Network | `fetch(`, `XMLHttpRequest`, `WebSocket` |
| Reflection | `Reflect.`, `Proxy(` |

Create one through the API:

```shell
curl -X POST "$OPENOBSERVE_URL/api/$OPENOBSERVE_ORG/scorers" \
  -H "Authorization: $OPENOBSERVE_AUTH_TOKEN" -H "Content-Type: application/json" \
  -d '{
    "name": "no_refusal_check",
    "description": "Fails when the answer contains a refusal phrase.",
    "scorer": {
      "type": "code",
      "producesScoreConfigId": "<score config entity id>",
      "template": "const PATTERN = /\\b(sorry|I cannot)\\b/i;\nfunction score(output) { return !PATTERN.test(String(output)); }"
    }
  }'
```

The scorer's runs appear in the `_evaluator` stream as `code_scorer.evaluate` spans, with no model and no cost.

Use the **Test** button on the scorer detail page to try it with sample variable values; you'll see the score, reasoning, model, latency, and token usage.

![the Scorer Test dialog showing results](images/online-evaluations-7.png)

Like score configs, scorers are versioned. Eval jobs can reference a scorer by entity ID (always latest) or pin a specific version. The **Versions** tab in the scorer drawer lists every version, newest first, and tags the active one. Select two versions to compare them: you see a split or unified diff of the template and a table of the fields that changed.

## Eval Jobs

An Eval Job runs scorers against incoming traces at the level you choose in **Evaluate each**: span, trace, or session (the target scope). Navigate to **AI Observability > Evaluate > Evaluations > Eval jobs** and click **New job**. Saving a job checks that you can read the selected stream.

![the Eval Jobs list with one active and one paused job](images/online-evaluations-8-v2.png)

| Field | Description |
|---|---|
| **Stream** | The traces stream to evaluate. |
| **Evaluate each** | The target scope: **Span** (score each matching span), **Trace** (score a whole trace once complete), or **Session** (score an entire conversation). The API calls it `target_scope` with the values `span`, `trace`, and `session`. |
| **Filter Condition** | Which spans/traces/sessions are eligible. Besides comparison operators, conditions support `is_null`, `is_not_null`, `is_empty`, and `is_not_empty`. |
| **Scorers** | One or more scorers to run against each target. |
| **Input Mapping** | Maps each scorer's `{{variables}}` to a value source: a system-provided value (like `input`, `output`, `statistics`) or a span attribute. |
| **Sampling Mode** | `all` or `rate` (evaluate a percentage, e.g., `0.1` for 10%). |

![the New Eval Job form with a filter condition, sampling rate, a scorer, and its prompt variable mapping](images/online-evaluations-9-v2.png)

### Target scope

| Scope | What is evaluated | When it runs |
|---|---|---|
| **Span** | Each matching span | Immediately, in real time. |
| **Trace** | A whole trace assembled from its spans | Once the trace is judged complete (see below). |
| **Session** | A full conversation across multiple traces, grouped by session ID | Once the session is judged complete. |

### Trace and session completion

For trace- and session-scope jobs, configure how OpenObserve decides a target is "done":

| Field | Default | Description |
|---|---|---|
| **Idle Window** | 30 sec (trace) / 1800 sec (session) | Time with no new spans before the target is considered complete. |
| **Max Age** | 1800 sec (trace) / 14400 sec (session) | Score the target after this long even if spans are still arriving. |
| **End Signal** | none | An optional filter; when a matching span arrives, evaluate immediately instead of waiting. |

Example end signal (evaluate as soon as a span with `status = "complete"` arrives):

```json
{
  "version": 2,
  "conditions": {
    "filterType": "group",
    "logicalOperator": "AND",
    "conditions": [{
      "filterType": "condition",
      "column": "status",
      "operator": "=",
      "value": "complete",
      "logicalOperator": "AND"
    }]
  }
}
```

![trace config with end signal](images/trace-session-evaluations-2.png)

### Which traces a new job scores

A job scores the traces that arrive after you activate it. The first job on a stream also picks up the traces ingested in the hour before it started, so a job you create a few minutes after sending your first traces still scores them. It does not go back further. A job created about 5 minutes after 23 traces were ingested scored all 23 within about a minute of activation. To score an older trace, use [manual evaluation](#manual-evaluation).

### Span selectors (trace scope)

For trace-scope jobs, a scorer may only need a subset of a trace's spans. A **Span Selector** filters, picks, and limits which spans (and fields) get sent to a given scorer; bind one to any scorer whose template uses `{{ spans }}`.

![span selector configuration](images/trace-session-evaluations-3.png)

### Input mapping and template variables

Each scorer's `{{variables}}` are mapped to a source in the job form's **Scorers and mapping** section, either a system-provided value or a span attribute. When you pick a scorer, a variable whose name matches a system-provided value is mapped to it for you: for a trace job, a code scorer `function score(output)` or a judge prompt that uses `{{input}}` and `{{output}}` needs no further mapping. Change a mapping with its **Select a value** list.

For trace/session scope, OpenObserve auto-supplies these as ready-to-use template variables:

| Variable | Scopes | Description |
|---|---|---|
| `input` / `output` | trace, session | For a trace, the LLM input/output messages from the root span. For a session, the user and assistant chat turns. |
| `tool_calls` | trace, session | The tool calls made in the target, for scorers that need tool evidence. |
| `spans` | trace | A compact list of spans (up to 5 by default, or per a bound span selector). |
| `steps` | trace, session | An ordered sequence of LLM calls, tool calls, and other spans. |
| `statistics` | trace, session | Aggregate counts: spans, LLM calls, tool calls, errors, duration, tokens, cost. |

For span-scope jobs, every variable maps to a span attribute instead (e.g. `input` → `{{gen_ai_input_messages}}`).

### Manual evaluation

Trigger an evaluation on demand for a specific trace, span, or session. This is useful for re-testing after changing scorers. From the trace, span, or session detail page, click **Evaluate trace** / **Evaluate span** / **Evaluate session**, then pick which Eval Job to run.

### Job lifecycle

```
draft → active ⇄ paused
          ↓
       degraded → active
          ↓
       archived
```

- **Activate**: starts scoring.
- **Pause**: stops it temporarily. A job also pauses itself when it reaches its [daily judge budget](#daily-judge-budget).
- **Resume**: restarts it.
- **Archive**: stops it permanently.

Editing an active job's config (filters, sampling, scorers, scope) takes effect immediately. No need to pause first.

### Daily judge budget

An LLM judge sends every scored target to a model, and the model's tokens cost money. A **daily budget** caps what one eval job's judge may spend per UTC day. Code and Remote scorers have no judge cost, so a job that only uses them stays at $0.

The **Cost** section of the job form estimates the cost before you save:

![The Cost section with Scored a day, Judge cost a day, Per trace, and the daily budget settings](images/ai-obs-job-budget.png)

| Item | Description |
|---|---|
| **Scored a day** | How many targets the job scores a day: the sampling share of the targets it matches. |
| **Judge cost a day**, **Per trace** | **Per trace** is the average cost of the priced calls of the chosen judge scorers over the last 7 days, taken from the `_evaluator` stream. **Judge cost a day** is that cost times the traces scored a day, where the traffic is the average of the last 7 days that had matching traffic. They read **Cannot estimate** until the judge has made a priced call, with the note **No judge calls yet to estimate from** or a link to set a price when its calls had none. |
| **Limit daily judge spend** | On by default for a new job. Turn it off for no limit. |
| **Daily budget, all regions** | The limit in US dollars. New jobs start at 5. The form's minimum is 0.01, and the API accepts any amount above 0. It resets at 00:00 UTC. |
| **Pause until 00:00 UTC** | At the limit, pause the job. It resumes on its own at the first check after 00:00 UTC. |
| **Keep running** | At the limit, keep scoring and show the job as over budget. |

How it is enforced:

- About once a minute, OpenObserve adds up the cost of the job's judge calls since 00:00 UTC, across all regions. The cost comes from the `gen_ai_usage_cost` of the judge calls in the `_evaluator` stream.
- With **Pause until 00:00 UTC**, the job pauses within about a minute of reaching the budget. Scores already queued still finish, so the final spend can be a little above the limit.
- A budget pause lifts itself at the first check after 00:00 UTC. A job you paused yourself is never resumed automatically.
- If the spend cannot be read, OpenObserve counts it as no spend and does not pause the job.
- A judge call on a model with no price has no cost and is not counted, so the budget cannot stop it. The list shows `≥ $x · n unpriced calls` and a link to set a price. See [Model Pricing](model-pricing.md).

The **Eval jobs** list shows the result:

![The Eval jobs list with the Status, Health, and Spend today columns](images/ai-obs-jobs-list.png)

| Where | What you see |
|---|---|
| **Spend today** | Today's judge spend and the budget, for example `$0.00 / $5.00`. It reads **Unknown** if the spend cannot be read, and **No access** if you cannot read the `_evaluator` stream. |
| **Paused · budget** chip and a banner | The job paused when today's spend reached the budget, and when it resumes. |
| **Resume until 00:00 UTC** | Lift the pause for the rest of the UTC day. The job shows **Budget lifted until 00:00 UTC**. |
| **Keep paused** | Stay paused until you resume the job, instead of resuming at 00:00 UTC. |
| **Edit budget** | Change the budget. Raising it above today's spend resumes the job. |

Through the API, an eval job has a `budget` object:

| Field | Description |
|---|---|
| `dailyUsd` | The daily limit in US dollars. |
| `onReach` | `pause` or `keep_running`. |
| `pausedAt`, `pausedSpendUsd`, `liftedUntil` | Set by OpenObserve when a budget pause or a lift happens. |

When you update a job, leaving `budget` out keeps the current budget, and sending `"budget": null` removes it. Removing the budget of a job that a budget paused also resumes it. A job you paused yourself stays paused.

#### Worked example: what a judge costs

Assume each judge call sends about 600 tokens (the prompt, the question, the reply, and the instructions that ask for a score) and gets about 60 tokens back, and you price the judge model at $0.15 per 1M input tokens and $0.60 per 1M output tokens:

- One call: 600 × $0.15 / 1,000,000 + 60 × $0.60 / 1,000,000 = $0.00009 + $0.000036 = **$0.000126**. That is the **Per trace** estimate.
- At 10% sampling of 1,000 traces a day, 100 traces are judged: 100 × $0.000126 = **$0.0126 a day**. A $5 budget is far above that.

The **Cost** section shows these numbers as soon as the judge has made one priced call.

#### See a pause happen

To see a pause on purpose, make each judge call expensive and the budget small. Price the judge model at $2.50 and $10 per 1M tokens: the same call costs 600 × $2.50 / 1,000,000 + 60 × $10 / 1,000,000 = **$0.0021**. Set **Sampling mode** to **All**, **Daily budget** to `0.01`, and **When the budget is reached** to **Pause until 00:00 UTC**. The budget is reached on the fifth judged trace (5 × $0.0021 = $0.0105), so the job should pause within about a minute after that, with scores already queued still finishing. Look for **Paused · budget** on the jobs list and the banner, for example "answer-quality-judge paused at 09:41 UTC when today's judge spend reached $0.01. It resumes at 00:00 UTC, in 14 h 19 m." Click **Resume until 00:00 UTC** to continue, or raise the budget with **Edit budget**. The API's `"budget": null` removes the budget, which also resumes a job that a budget paused.

:::note[Not run end to end]
These examples need an LLM provider, and the judge was not run with one. The figures are arithmetic from the stated assumptions, and the field names come from the product's forms.
:::

### Where scores go

Scores land in the `_llm_scores` stream; evaluator telemetry (latency, tokens, status) lands in the `_evaluator` traces stream. Query both directly for debugging or dashboards.

## Quality Dashboard

**AI Observability > Evaluate > Evaluations > Quality** gives a real-time overview of evaluation health across your score configs, agents, and streams. The table lists each score config with **Health**, **Typical score**, **Unhealthy**, **Scores**, and **Updated**. Click a score config to see its trend and distribution charts and the scores behind them, filterable by scope (All/Span/Trace/Session).

![the Quality page with a Boolean score config that needs attention, 3 of 21 scores unhealthy](images/ai-obs-quality.png)

A score config with a healthy value shows **Needs attention** when scores fall on the other side of it. A config that nothing has scored yet shows **No score data**. The **Scores** column counts scores by scope, for example `Trace 21`.

![quality page KPI cards with scope breakdown](images/trace-session-evaluations-4.png)

To see scorer runs that failed, open the eval job and select its **Failures** tab.

### Evaluation scores

The **Evaluation scores** list in a score config's detail shows individual score records: value, health, target identity, agent, and reasoning. Switch between **All** and **Unhealthy**.

![evaluation runs table in quality detail](images/trace-session-evaluations-6.png)

## Gen-AI Agents

OpenObserve auto-discovers **agents** from your trace telemetry (via `gen_ai.agent.name`/`id`, or your own configured attribute fields), so you can scope the Quality, Insights, and Sessions views to a single agent or **All Agents**.

If your telemetry uses non-standard attribute names, map them under **AI Observability > Configure > Agent mapping**. Scorer templates can also reference `{{agent_name}}`, `{{agent_id}}`, and `{{pipeline_source_stream_type}}`. See [LLM Monitoring](llm-monitoring.md#how-agents-are-identified) for the attributes OpenObserve checks.

## Experiments

For offline, batch evaluation against a versioned dataset (pinned scorers, trial counts, cost estimates, baseline comparisons), see [LLM Experiments](llm-experiments.md).

## RBAC

Providers, Score Configs, Scorers, and Eval Jobs each have their own permissions (GET, LIST, POST, PUT, DELETE). Assign roles in **IAM > Roles** to control access. See [AI Observability: who can do what](../../user-guide/account-administration/identity-and-access-management/role-based-access-control.md#ai-observability-who-can-do-what) for the permission each action needs.

## API Reference

All endpoints are prefixed with `/api/{org_id}`.

| Resource | Key endpoints |
|---|---|
| **Providers** | `GET/POST /providers`, `GET/PUT/DELETE /providers/{id}`, `POST /providers/test` |
| **Score Configs** | `GET/POST /score_configs`, `GET/PUT/DELETE /score_configs/{id}`, `GET /score_configs/{id}/versions` |
| **Scorers** | `GET/POST /scorers`, `GET/PUT/DELETE /scorers/{id}`, `POST /scorers/test`, `POST /scorers/llm_judge/output_schema`, `GET /scorers/{id}/versions` |
| **Eval Jobs** | `GET/POST /eval_jobs`, `GET/PUT/DELETE /eval_jobs/{id}`, `POST /eval_jobs/{id}/activate\|pause\|resume\|archive`, `POST /eval_jobs/{id}/manual_eval` |
| **Gen-AI Agents** | `GET /gen_ai/agents`, `GET/PUT /settings/gen_ai/agent_mapping`, `DELETE /settings/gen_ai/agent_registry` |
| **Experiments** | See the [LLM Experiments API Reference](llm-experiments.md#api-reference). |
