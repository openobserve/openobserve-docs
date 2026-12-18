---
title: "AI Observability, Part 1: First Trace to a Cost Alert"
description: "Send your first LLM traces, price your models, read Insights, Sessions and Users, find pricing gaps, and cap spend with a cost alert. Works in every edition."
---

# AI Observability Guide, Part 1: From First Trace to a Cost Alert

This guide takes one LLM app from its first trace to a decision about which model to run. Part 1 (this page) covers the monitoring side and works in every edition: prices, traces, Insights, Sessions, Users, and a cost alert. [Part 2](ai-observability-journey-evaluate.md) covers quality scoring, an LLM judge with a daily budget, and a model comparison, and needs Enterprise or Cloud.

**Start here:** read [Before you start](#before-you-start), set the four variables, then do [Step 1](#step-1-set-prices-and-send-your-first-traces). **Steps in this part:** [1 Set prices and send traces](#step-1-set-prices-and-send-your-first-traces), [2 See what your app is doing](#step-2-see-what-your-app-is-doing), [3 Check prices and find gaps](#step-3-check-prices-and-find-gaps), [4 Cap spend with a cost alert](#step-4-cap-spend-with-a-cost-alert).

You can follow it two ways, and they meet at every step:

- **Demo track:** a script sends fake support-bot traces for three made-up models, so every number below reproduces exactly. No LLM and no API key are needed.
- **Own-app track:** instrument your real app. Each step has a **With your own app** block that says what to repeat and what numbers to expect.

| Step | You do | You see |
|---|---|---|
| 1 | Create two model prices, then send traces | LLM spans in a traces stream |
| 2 | Open Insights, Sessions, and Users | 23 traces, per-model cost, per-user cost |
| 3 | Check the prices, find pricing gaps | Cost on every priced span, one unpriced model flagged |
| 4 | Create a cost alert | A model limit that shows **Over** at 114% |

## Which edition you need

| Part | Edition |
|---|---|
| Insights, Sessions, Cost and usage (Users, Cost alerts), LLM model pricing | All editions |
| Agent mode in the scope bar, Agents, Evaluations, Scorers, Experiments, Datasets, Prompts, Playground, LLM providers, Agent mapping | Enterprise and OpenObserve Cloud (see [Part 2](ai-observability-journey-evaluate.md#before-you-start)) |

In the open-source edition use **Stream** mode in the scope bar and skip the **Agent** picker; Steps 1 to 4 need nothing else.

**Known limits of this guide:** it was checked on an Enterprise deployment. The open-source behavior of Steps 1 to 4 comes from the product's code, not from a run on an open-source build. If you are on open source, Steps 1 to 4 should work as written; tell us if they do not.

## Before you start

You need:

- An OpenObserve deployment that you can sign in to, and an organization to write to. Use a scratch organization if you want to keep the demo data apart.
- A traces stream with no other data. Every count in this guide (23 traces, 7.7K tokens) assumes the demo stream `support_bot` was empty before Step 1.
- The endpoint and `Authorization` header from **Data** > **Data sources** > **Custom** > **Traces** > **OpenTelemetry**. See [LLM Applications](llm-applications.md#configuration).
- Python 3.9 or later. The demo scripts use only the standard library.
- Permissions: in the open-source edition every signed-in user can do everything here. On Enterprise and Cloud, **Admin** and **Editor** can do all of it and **Viewer** can only read. For custom roles, see [AI Observability: who can do what](../../user-guide/account-administration/identity-and-access-management/role-based-access-control.md#ai-observability-who-can-do-what).

Set these variables once. The demo scripts, the own-app snippet (the OpenObserve Python SDK), and every `curl` command in the guide read the same four names. `OPENOBSERVE_URL` is the part of the endpoint before `/api/`. `OPENOBSERVE_AUTH_TOKEN` is the complete value of the `Authorization` header from the same page, including the word `Basic` and the space after it:

```shell
export OPENOBSERVE_URL="http://localhost:5080"
export OPENOBSERVE_ORG="default"
export OPENOBSERVE_AUTH_TOKEN="Basic dXNlcjpwYXNz"   # replace with the header value from the UI
export OPENOBSERVE_TRACES_STREAM_NAME="support_bot"
```

Save every script of this guide (`llm_demo.py` here, `compare_models.py` in Part 2) in the same folder: the second one imports the first.

:::note
The demo uses made-up models (`acme-small`, `acme-large`, `acme-preview`) and made-up prices, so no real provider is involved and the numbers are the same on every run.
:::

## Find the AI Observability menu

**AI Observability** is an item in the left navigation of the app, right after **Traces** (after **Profiles** when your deployment shows it), with a sparkle icon. It opens the `/ai` page. The menu has four groups and a **Playground** pinned at the bottom. The rail folds to icons with the **<<** button.

| Group | Pages |
|---|---|
| **Monitor** | **Insights**, **Sessions**, **Cost & usage** (tabs **Users** and **Alerts**), **Agents** |
| **Evaluate** | **Evaluations**, **Experiments**, **Scorers**, **Prompts** |
| **Annotate** | **Discovery**, **Annotation queues**, **Datasets** |
| **Configure** | **LLM providers**, **LLM model pricing**, **Agent mapping** |

## Step 1: Set prices and send your first traces

OpenObserve works out the cost of a span when the span arrives, from the model name and the token counts. A price created later does not change spans that are already stored, so the order matters: prices first, then traces. Models from the major providers are already covered by the built-in price catalog. The fake `acme-*` models are not, so the demo starts with two prices.

### With the demo script (no LLM key)

**1. Create the two prices.** Open **AI Observability** > **Configure** > **LLM model pricing** and click **New model**. Do this twice:

| Field | `acme-small` | `acme-large` |
|---|---|---|
| **Model name** | `Acme Small` | `Acme Large` |
| **Match pattern (regex)** | `(?i)^acme-small$` | `(?i)^acme-large$` |
| **Default** tier, `input` ($ per 1M tokens) | `0.15` | `2.5` |
| **Default** tier, `output` ($ per 1M tokens) | `0.60` | `10` |

Click **Save** each time. Anchor the pattern with `^` and `$` so one definition cannot price other models by accident.

![LLM model pricing list with two custom definitions followed by the built-in catalog](images/ai-obs-pricing-list.png)

**Expected result:** the list shows **Acme Large** and **Acme Small** as custom definitions above the built-in catalog. Do not create a price for `acme-preview`: it stays unpriced on purpose, so Step 3 has something to find.

**2. Save the script** as `llm_demo.py`:

:::accordion[llm_demo.py (click to expand)]

```python
#!/usr/bin/env python3
"""Send a small, fake support-bot workload to OpenObserve as OpenTelemetry spans."""
import argparse, json, os, time, urllib.request, uuid

PROMPTS = [
    "How do I reset my password?", "Where can I download my invoice?",
    "Why was my card declined?", "Can I change my billing email?",
    "How do I add a teammate?", "My export is stuck at 90 percent.",
    "Do you support single sign-on?", "How do I cancel my plan?",
    "Can I get a refund for last month?", "What are your support hours?",
]
IN_TOKENS = [100 + 20 * i for i in range(1, 11)]  # 120 ... 300, sum 2100
MODELS = {
    # output tokens, seconds per call, prompts refused (1-based), agent version
    "acme-small": ([80 + 5 * i for i in range(1, 11)], [0.8 + 0.1 * i for i in range(1, 11)], {3, 7, 9}, "1.0"),
    "acme-large": ([120 + 10 * i for i in range(1, 11)], [2.0 + 0.2 * i for i in range(1, 11)], set(), "2.0"),
    "acme-preview": ([100] * 10, [1.0] * 10, set(), "0.9-preview"),
}


def attr(key, value):
    if isinstance(value, bool):
        return {"key": key, "value": {"boolValue": value}}
    if isinstance(value, int):
        return {"key": key, "value": {"intValue": str(value)}}
    if isinstance(value, float):
        return {"key": key, "value": {"doubleValue": value}}
    return {"key": key, "value": {"stringValue": str(value)}}


def answer(model, i, refused):
    if refused:
        return "Sorry, I cannot help with that request."
    return f"[{model}] Here is how to handle: {PROMPTS[i]}"


def build_spans(model, count, run, tier, now_ns):
    out_tokens, seconds, refusals, version = MODELS[model]
    spans = []
    for n in range(count):
        i = n % 10
        start = now_ns - int((count - n) * 2e9)
        refused = (i + 1) in refusals
        user_msg = [{"role": "user", "parts": [{"type": "text", "content": PROMPTS[i]}]}]
        bot_msg = [{"role": "assistant", "parts": [{"type": "text", "content": answer(model, i, refused)}],
                    "finish_reason": "stop"}]
        spans.append({
            "traceId": uuid.uuid4().hex, "spanId": uuid.uuid4().hex[:16],
            "name": f"chat {model}", "kind": 3,
            "startTimeUnixNano": str(start),
            "endTimeUnixNano": str(start + int(seconds[i] * 1e9)),
            "attributes": [
                attr("gen_ai.operation.name", "chat"),
                attr("gen_ai.provider.name", "acme"),
                attr("gen_ai.request.model", model),
                attr("gen_ai.response.model", model),
                attr("gen_ai.usage.input_tokens", IN_TOKENS[i]),
                attr("gen_ai.usage.output_tokens", out_tokens[i]),
                attr("gen_ai.conversation.id", f"{run}-{model}-{i + 1:02d}"),
                attr("user.id", f"user-{(i % 4) + 1}"),
                attr("gen_ai.agent.name", "support-bot"),
                attr("gen_ai.agent.version", version),
                attr("acme.service_tier", tier),
                attr("gen_ai.input.messages", json.dumps(user_msg)),
                attr("gen_ai.output.messages", json.dumps(bot_msg)),
            ],
            "status": {"code": 1},
        })
    return spans


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--model", required=True, choices=sorted(MODELS))
    p.add_argument("--count", type=int, default=10)
    p.add_argument("--stream", default=os.environ.get("OPENOBSERVE_TRACES_STREAM_NAME", "support_bot"))
    p.add_argument("--run", default=time.strftime("%H%M%S"), help="prefix for session ids")
    p.add_argument("--tier", default="default", help="value of the acme.service_tier attribute")
    a = p.parse_args()
    body = {"resourceSpans": [{
        "resource": {"attributes": [attr("service.name", "support-bot")]},
        "scopeSpans": [{"scope": {"name": "docs-demo"},
                        "spans": build_spans(a.model, a.count, a.run, a.tier, time.time_ns())}],
    }]}
    req = urllib.request.Request(
        f"{os.environ['OPENOBSERVE_URL'].rstrip('/')}/api/{os.environ['OPENOBSERVE_ORG']}/v1/traces",
        data=json.dumps(body).encode(),
        headers={"Content-Type": "application/json", "Authorization": os.environ["OPENOBSERVE_AUTH_TOKEN"],
                 "stream-name": a.stream},
    )
    with urllib.request.urlopen(req) as r:
        print(r.status, r.read().decode() or "ok")


if __name__ == "__main__":
    main()
```

:::

**3. Run it once for each model:**

```shell
python3 llm_demo.py --model acme-small   --count 10 --run docs
python3 llm_demo.py --model acme-large   --count 10 --run docs
python3 llm_demo.py --model acme-preview --count 3  --run docs
```

**Expected result:** each command prints `200 {}`, and 23 traces reach the `support_bot` stream. Run each command once: running it again adds traces and changes every number below. To start again, see [Clean up](#clean-up-and-run-again).

`acme-small` refuses 3 of the 10 prompts (it answers "Sorry, I cannot help with that request."). `acme-large` answers all 10 but takes longer. `acme-preview` has no price, on purpose. Every span carries `acme.service_tier=default`, which Step 3 uses.

**4. Check that the spans arrived.** Open **Traces**, choose the `support_bot` stream, set the time range to **Past 24 hours**, and stay on the **Spans** tab.

![The Traces page for the support_bot stream with 23 spans named chat acme-small, chat acme-large, and chat acme-preview](images/ai-obs-traces-spans.png)

**Expected result:** **23 Spans Found**, named `chat acme-small`, `chat acme-large`, and `chat acme-preview`, with the service `support-bot`. The time column uses your browser's time zone. If the list is empty, wait a minute and click **Run query**.

**If this fails:**

- `HTTP Error 401: Unauthorized`: `OPENOBSERVE_AUTH_TOKEN` is not the complete header value (it must start with `Basic `) or belongs to another organization. Copy it again from **Data sources** and check `OPENOBSERVE_ORG`.
- The list stays empty: widen the time range, wait a minute, and check you chose the stream you sent to.

### With your own app

**1. Price your model first.** A price applies only to spans that arrive after it exists, so create it before you send anything. The snippet below calls a model named `my-model`, which no built-in price covers. Open **AI Observability** > **Configure** > **LLM model pricing**, click **New model**, and enter **Model name** `My Model`, **Match pattern (regex)** `(?i)^my-model$`, and for the **Default** tier `input` 1 and `output` 2 ($ per 1M tokens), then **Save**. If you use a real model that the built-in catalog already prices, skip this and check the price with **Test match** ([Step 3](#test-a-price-before-you-rely-on-it)). Without a price, Step 2 shows a `≥` in front of the cost, and the limit trick in Step 4 cannot show **Over**, because spans without a price are not counted.

**2. Install the SDK and the instrumentation for your LLM client.** For the OpenAI client install `opentelemetry-instrumentation-openai` next to the SDK (the snippet was checked with `openobserve-python-sdk` 0.2.0 and `opentelemetry-instrumentation-openai` 0.64.1), call `OpenAIInstrumentor().instrument()` before `openobserve_init(...)`, and use the client as normal. It creates one `openai.chat` span per call with `gen_ai.operation.name` (`chat`), `gen_ai.provider.name`, `gen_ai.request.model`, `gen_ai.response.model`, `gen_ai.usage.input_tokens`, `gen_ai.usage.output_tokens`, and the input and output messages. It does not set the user, the conversation, or the agent version: the snippet below adds those. [LLM Applications](llm-applications.md#option-b-integrate-into-your-own-project-using-the-openobserve-sdk) has the full OpenAI and Anthropic setup.

```shell
pip install openobserve-python-sdk opentelemetry-instrumentation-openai
```

**3. Stamp the user and the conversation.** The snippet does the part no instrumentation can do: it stamps each span with the user and the conversation of the request being served. It uses a `ContextVar`, so two requests running at the same time never see each other's values. The `handle_request` function stands in for your provider call with a manual span, so you can run the snippet without any provider:

```python
import contextvars
import json

from opentelemetry import trace
from opentelemetry.sdk.trace import SpanProcessor
from openobserve import openobserve_init

current_user = contextvars.ContextVar("current_user", default=None)
current_chat = contextvars.ContextVar("current_chat", default=None)


class StampProcessor(SpanProcessor):
    """Copy the user and conversation of the request being served onto each new span."""

    def on_start(self, span, parent_context=None):
        if current_user.get():
            span.set_attribute("user.id", current_user.get())
        if current_chat.get():
            span.set_attribute("gen_ai.conversation.id", current_chat.get())
        span.set_attribute("gen_ai.agent.version", "1.0")


openobserve_init(traces=True, agent_name="support-bot")
trace.get_tracer_provider().add_span_processor(StampProcessor())
tracer = trace.get_tracer("support-bot")


def ask_model(question):
    """Stand-in for your model call: returns (answer, input tokens, output tokens)."""
    return "Here is how to reset your password.", 120, 85


def handle_request(user, chat, question):
    current_user.set(user)
    current_chat.set(chat)
    with tracer.start_as_current_span("chat my-model", kind=trace.SpanKind.CLIENT) as span:
        answer, tokens_in, tokens_out = ask_model(question)
        span.set_attribute("gen_ai.operation.name", "chat")
        span.set_attribute("gen_ai.request.model", "my-model")
        span.set_attribute("gen_ai.usage.input_tokens", tokens_in)
        span.set_attribute("gen_ai.usage.output_tokens", tokens_out)
        span.set_attribute("gen_ai.input.messages", json.dumps(
            [{"role": "user", "parts": [{"type": "text", "content": question}]}]))
        span.set_attribute("gen_ai.output.messages", json.dumps(
            [{"role": "assistant", "parts": [{"type": "text", "content": answer}], "finish_reason": "stop"}]))
    return answer


handle_request("user-1", "chat-0001", "How do I reset my password?")
trace.get_tracer_provider().force_flush()
```

In your own app, call `current_user.set(...)` and `current_chat.set(...)` at the start of each request, in the code that serves it (in a thread pool, inside the worker thread), and drop the manual span if your instrumentation already creates the `chat` span. Run the snippet with a few different users and chat ids: it was run this way with `openobserve-python-sdk` 0.2.0, and each span arrived with the attributes in the table.

| Attribute | Who sets it | Powers | If missing |
|---|---|---|---|
| `gen_ai.operation.name` (`chat`) | Your instrumentation, or you | **Insights**: a span without it is not an LLM call | **No LLM activity yet** |
| `gen_ai.request.model` or `gen_ai.response.model`, `gen_ai.usage.input_tokens`, `gen_ai.usage.output_tokens` | Your instrumentation, or you | Insights, cost | No cost |
| `gen_ai.conversation.id` | You, with the processor | **Sessions** | The span is not part of any session |
| `user.id` | You, with the processor | **Users**, per-user cost alerts | **Users** shows **No spans with user.id in this window** |
| `gen_ai.agent.name` | `agent_name=` in `openobserve_init`, or `OPENOBSERVE_AGENT_NAME` | **Agent** mode, version compare | Use **Stream** mode, or map your own attribute under **Agent mapping** |
| `gen_ai.agent.version` | You, with the processor | Version compare | The **Version** picker stays empty |
| `gen_ai.input.messages`, `gen_ai.output.messages` | Your instrumentation, or you | Session text, the `input` and `output` of scorers in Part 2 | Sessions show no first message |

**Expected result:** **Traces** > your stream shows one span per model call. With the `My Model` price, the snippet's call (120 input tokens at $1 and 85 output tokens at $2 per 1M) is stored with a cost of $0.00029. After that, repeat Steps 2 to 4 on your stream.

## Step 2: See what your app is doing

Open **AI Observability** > **Monitor** and look at three views of the same data. Spans can take a minute to appear. Set the time range to **Past 24 hours**.

Every Monitor page starts with a scope bar. **Agent** mode (choose **Env**, **Agent**, **Version**) is the default where agent data exists. **Stream** mode (choose a traces stream) is for the open-source edition or spans with no agent name. If your spans have no agent identity, a banner offers **Open agent mapping**. See [How agents are identified](llm-monitoring.md#how-agents-are-identified).

A span's cost is its input tokens times the model's input price plus its output tokens times the model's output price, using the price that existed when the span arrived. A model with no price shows **cost unknown** instead of $0.

### Insights

Open **Insights** and pick **Stream** > `support_bot` (or **Agent** > `support-bot`).

![Insights for support_bot with total traces, cost, per-model latency and the cost by model table](images/ai-obs-insights.png)

| Tile or table | Expected value |
|---|---|
| **Total traces** | 23 |
| **Total tokens** | 7.7K (7,745) |
| **Total cost** | at least $0.02 (exactly $0.02371), with **720 tokens unpriced** underneath |
| **Data health** | **Unpriced models 1** |
| **Cost by** > **Model** | `acme-large` $0.02, 96%, 10 traces. `acme-small` $0.0010, 4%, 10 traces. `acme-preview` **cost unknown**, 3 traces. |

The `≥` in front of the total cost means part of the traffic could not be priced, so the real cost is at least that much. The unpriced `acme-preview` tokens (420 in, 300 out) are the 720 tokens flagged. [Step 3](#step-3-check-prices-and-find-gaps) finds them.

### Sessions

Open **Sessions**. Each row is one conversation: user, first message, turns, status, tokens, cost, duration, last activity.

![The Sessions list for the support-bot agent with one row per conversation](images/ai-obs-sessions.png)

The demo sends 23 single-turn conversations. The `acme-preview` rows show **—** for cost, because they have no price. To find one user's conversations, type a filter in the box above the list and press **Enter**:

```
user_id = 'user-1'
```

The box works on stored column names, not on the attribute names in your code. OpenObserve stores a span attribute with its dots turned into underscores: the attribute `user.id` is the column `user_id`, and `gen_ai.conversation.id` is `gen_ai_conversation_id`. Type a few letters and pick from the suggestions. The filter combines with the scope bar. Click a column header (except **First message** and **Session ID**) to sort the whole result, not only the current page.

![The Sessions list filtered to user_id = user-1, seven sessions](images/ai-obs-sessions-filter.png)

**Expected result:** `user-1` has 7 sessions. If the list says **No sessions match your search**, click **Clear filter**.

### Users

Open **Cost & usage**. The **Users** tab ranks users by cost.

![Users tab with sessions, tokens, cost, error rate, and last seen per user](images/ai-obs-users.png)

| User | Sessions | Cost |
|---|---|---|
| `user-2` | 7 | at least $0.0073 |
| `user-1` | 7 | at least $0.0069 |
| `user-4` | 4 | $0.0049 |
| `user-3` | 5 | at least $0.0046 |

The **Sessions** number is a link: click it to open Sessions for that user. A warning icon next to a cost means some of that user's calls had no price. **Search by user id** finds one user, and the column picker hides columns.

### With your own app

Pick your stream and **Past 24 hours**. **Total traces** is the number of traces with an LLM call. **Total tokens** is the sum of input and output tokens (the snippet's call is 205), and **Total cost** is the sum of the stored costs ($0.00029 for the snippet's call with the Step 1 price, with no `≥`). **Sessions** has one row per distinct `gen_ai.conversation.id`, and **Users** one row per distinct `user.id`. A model with no price makes the cost start with `≥`, as in the demo.

**If this fails:**

- **No LLM activity yet**: no span in the stream and range has `gen_ai.operation.name`. Choose **Past 24 hours** and the right stream, and check the attribute on a span.
- **Users** shows **No spans with user.id in this window**: add `user.id` to the LLM spans (Step 1 snippet).
- **Sessions** is empty: spans carry no `gen_ai.conversation.id`. See [Sessions](llm-monitoring.md#sessions).
- Total cost shows `≥` and **tokens unpriced**: a model has no price. Step 3 fixes it for new spans.

## Step 3: Check prices and find gaps

You created the two prices in Step 1. This step checks them, shows how to price by attribute, and finds the model that has no price.

### Price one model differently by attribute

Some providers charge less for a batch request or another service tier. For `acme-large`, open the definition, click **Add tier**, name it `Batch`, and set **Apply this tier when** to an attribute rule: click **Add attribute rule**, set the attribute to `acme.service_tier`, the operator to **is one of**, and the value to `batch`. Give the tier `input` 1.25 and `output` 5, then **Save**. The demo spans carry `acme.service_tier=default`, so they keep the Default tier and no number above changes.

![Acme Large with a Default tier and a Batch tier that applies when acme.service_tier is batch](images/ai-obs-pricing-tiers.png)

A tier can also be limited by a usage condition (for example, input above 200,000 tokens) or UTC time windows. A definition always needs one tier with no restriction as the fallback. When no tier has a rule or a priority, the first matching tier in list order wins. See [Model Pricing](model-pricing.md#attribute-rules).

### Test a price before you rely on it

Click **Test match** on the pricing page, enter `acme-large`, click **Add attribute**, and enter key `acme.service_tier` and value `batch`.

![Test model match showing that acme-large with acme.service_tier batch uses the Batch tier at $1.25 and $5.00](images/ai-obs-pricing-test-match.png)

**Expected result:** **Match found** with your definition, and the **Batch** tier. Without the attribute, the **Default** tier applies. For the guide's token counts (2,100 in, 1,750 out) the test returns:

| Tier | Input cost | Output cost | Total |
|---|---|---|---|
| Default | $0.00525 | $0.0175 | **$0.02275** |
| Batch | $0.002625 | $0.00875 | **$0.011375** |

From the API:

```shell
curl -s -X POST "$OPENOBSERVE_URL/api/$OPENOBSERVE_ORG/llm/models/test" \
  -H "Authorization: $OPENOBSERVE_AUTH_TOKEN" -H "Content-Type: application/json" \
  -d '{"model_name":"acme-large","usage":{"input":2100,"output":1750},"attributes":{"acme.service_tier":"batch"}}'
```

To see the tier work on real ingested spans, send ten `acme-large` spans that carry `batch` to a different stream, so the numbers of the other steps stay the same: `python3 llm_demo.py --model acme-large --count 10 --tier batch --stream support_bot_batch --run batch`. The stream's total cost is **$0.011375** (**Insights** shows it rounded, about $0.01), exactly half of the Default tier's $0.02275.

### With your own app

A real provider reports its service tier on the span, and the instrumentation writes it as an attribute whose name ends in `service_tier` (for example `gen_ai.request.service_tier`, or a provider-prefixed variant). Open one of your spans in **Traces**, find that attribute and its values, and use that exact name in the **Add attribute rule** field and in **Test match**. Models with tiers in the built-in catalog already read these names, so you rarely need your own rule: add one for a custom model or a tier the catalog lacks. A dated model name such as `acme-large-2025-06-01` matches a definition only in part when the definition's pattern is not anchored (Step 1 anchors with `^` and `$` for this reason). Its spans are then priced as **approximate**: fix that in **Pricing gaps** below.

### Find models with no price

Click **Pricing gaps** on the pricing page and choose the `support_bot` stream (your stream, if you use your own app).

![Pricing gaps listing acme-preview with no match, 720 tokens and 3 spans](images/ai-obs-pricing-gaps.png)

**Expected result:** one row, `acme-preview`, **Priced as** **No match**, 720 tokens, from agent `support-bot` (3 spans). The page covers the last 24 hours (or the range you came from). Each row offers:

| Action | What it does |
|---|---|
| **Create price** | Opens the editor with the model name filled in. |
| **Keep {name} prices** | For an approximate match, prices this exact model name with the matched definition's prices, so it stops showing as approximate. |
| **Mute** | Prices new spans of this model as free, so it stops being flagged. Older spans keep their recorded cost. |

:::note[Prices apply to new spans only]
Pricing happens when a span is ingested. Adding a price for `acme-preview` does not change the three spans already stored. They stay in the list as history, marked as priced for new spans. Send new traces to see costs on them. The later steps do not use `acme-preview`, so their numbers stay the same either way.
:::

### Check which built-in prices you are on

Hover the information icon next to the page title.

![The information tooltip: matching priority and the built-in seed list date with last online sync](images/ai-obs-pricing-sync-status.png)

It shows the matching priority (your organization, then global, then built-in), the date of the seed list shipped with your release, and the last time the prices were synced online. **Sync built-in prices** syncs now; a sync is refused when the last one, manual or automatic, ran less than a minute ago.

**If this fails:**

- A price exists but cost is still missing: the model name on the span does not match the pattern, or the span arrived before the price existed. Use **Test match** with the exact model name, and send new traces.
- A model shows **Approximate**: a definition matched only part of the model name. Use **Keep {name} prices** or **Create price** in **Pricing gaps**.

## Step 4: Cap spend with a cost alert

Open **Cost & usage** > **Alerts**. A cost alert reads one traces stream: choose `support_bot` in the **Stream** picker at the top first. Then click **New cost alert**.

![New cost alert dialog set to the acme-large model, 0.02 dollars a day](images/ai-obs-cost-alert-dialog.png)

| Field | Value |
|---|---|
| **Name** | `large-model-daily` |
| **What it limits** | **Model** |
| **Model** | `acme-large` (type it if it is not listed) |
| **Limit (USD)** | `0.02` |
| **Period** | **Day** |
| **Notify me on** | An alert destination, or leave empty and add one later |

The scope can also be an **Agent**, a **Feature**, one **User**, **Each user** (a cap per user), or **Session burn rate** (cost per session per hour). Click **Create cost alert**.

![Cost alerts list showing large-model-daily at 0.02 of 0.02 dollars, 114 percent, state Over](images/ai-obs-cost-alerts.png)

**Expected result:** `acme-large` has spent $0.02275 against a $0.02 limit, so the row shows **$0.02 / $0.02 · 114%** and the state **Over** as soon as the page loads. The page reads the spend live, so you do not wait for the alert to run.

The alert itself is a normal scheduled alert in the **AI budgets** alert folder. It is evaluated right after you save it (about 10 seconds), then every 15 minutes (every 5 minutes for the hourly session rate). It is a warning at 80% of the limit and critical at 100%. When it fires, it sends a notification to your destination and then stays quiet for 4 hours (1 hour for the session rate). To see it fire, open **Alerts**, folder **AI budgets**, and look for `large-model-daily` in the **firing** state. Spans without a price are not counted, and the page says so with an **Add a price** button.

### With your own app

Choose your stream, then create an alert on a model, an agent, or **Each user**. The spend of the last 24 hours shows in **Insights** (**Total cost**, with **Past 24 hours** selected) and per user on **Cost & usage** > **Users**; the alert's row then shows it against the limit. To see **Over** without waiting for real overspend, set the limit below that spend. With the Step 1 price, the snippet's one call costs $0.00029, so a **Model** alert on `my-model` with a limit of `0.0001` shows `$0.00029 / $0.0001 · 290%` and **Over**. Edit the alert and set the limit to `1`: the state returns to **Under**. A real model that has a price counts from the first span; spans without a price are not counted. How many cost alerts to run is covered in the [FAQ](#faq).

**If this fails:**

- A cost alert shows **Under** when you expect **Over**: it reads the stream picked in the **Stream** picker when you created it. Open the row and check the stream, the limit, and the period.
- It never notifies: it has no destination, or it already fired and is quiet for 4 hours. Edit the alert and pick a **Notify me on** destination. Without one it still changes state but notifies nobody.
- Creating it is refused: your role cannot create alerts or read the stream. See [Who can do what](../../user-guide/account-administration/identity-and-access-management/role-based-access-control.md#ai-observability-who-can-do-what).

## What you have now

After Step 4 you have:

- Traces from your app (or the demo) in a traces stream, priced when they arrived.
- Insights, Sessions, and Users showing cost, tokens, latency, and who spent what.
- Prices you can test, a list of models with no price, and a cost alert that shows **Over** or **Under** and notifies a destination.

**In the open-source edition this is the end of the guide.** Quality scoring, the LLM judge, and experiments need Enterprise or Cloud.

## Next

[Part 2: Score answers and choose a model](ai-observability-journey-evaluate.md) scores the same traces with a code scorer and an LLM judge, caps the judge's spend with a daily budget, and compares two models on the same prompts. It reuses the `support_bot` stream and the prices from this part.

## Clean up and run again

| What | How |
|---|---|
| Traces | **Data** > **Streams**, traces tab, delete `support_bot` (and `support_bot_batch`). Spans already scored stay in the scores stream. |
| Prices | Delete the definitions in **LLM model pricing**. |
| Cost alerts | Delete in **Cost & usage** > **Alerts**. |

To start over without deleting anything, send the demo to another stream and run id (`--stream support_bot_2 --run docs2`). The numbers stay the same on the new stream, but a cost alert reads one stream, so create a new one for it. Part 2 lists what you can remove there.

## Limits and notes

- Pricing applies at ingest. Existing spans are never repriced. The settings that turn pricing on, set the price source, and set the sync interval are in [Model Pricing](model-pricing.md#enabling-model-pricing).
- A pricing definition has at most 32 tiers, 8 attribute rules per tier, and 16 keys and 64 values per rule.
- Ingestion and the monitoring pages have no rate limit by default, and the AI pages add none. A request body is capped by `ZO_PAYLOAD_LIMIT` (200 MB by default). An Enterprise admin can add rate-limit rules by module and operation (see [Enterprise features](../../enterprise-setup/enterprise-features.md)).

## FAQ

**Is the cost the same as my provider's bill?**
No. It is the token counts times the prices in your price list, so it is as accurate as those prices. Use it to compare models and to set limits, and check invoices with your provider.

**How much load do cost alerts add, and how many should I run?**
Each cost alert is an ordinary scheduled SQL alert. It runs one query against its traces stream every 15 minutes (every 5 minutes for the hourly session rate), and the query scans a rolling window: the last 1,440 minutes for **Day**, 43,200 for **Month**, and 60 for **Hour**. The load grows with the stream's traffic in that window, not with the number of users. Agent, Feature, and one-User alerts read each matching trace twice (a subquery picks the traces first), so they cost more than a **Model** alert. Start with a handful of alerts, one for each thing you want to cap: for example the models you run and one **Each user** alert (one query that groups by user) instead of one alert per user. Prefer **Day** over **Month** on a busy stream, and delete alerts you no longer use. Cost alerts count among all your scheduled alerts.

**Can I keep demo data apart from real data?**
Yes. Send the demo to its own stream (`--stream`) or its own organization. Insights, Sessions, Users, Pricing gaps and cost alerts all take a stream, so the demo never mixes with yours.

## Related

- [AI Observability Guide, Part 2](ai-observability-journey-evaluate.md): scorers, the judge budget, and comparing models.
- [LLM Applications](llm-applications.md): instrument an app and see what each span contains.
- [LLM Monitoring](llm-monitoring.md): Insights, Sessions, Users, cost alerts, Agents.
- [Model Pricing](model-pricing.md): definitions, attribute rules, pricing gaps, sync status.
