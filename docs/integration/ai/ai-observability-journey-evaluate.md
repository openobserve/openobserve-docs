---
title: "AI Observability, Part 2: Score Answers, Pick a Model"
description: "Score LLM answers with a code scorer and an LLM judge, cap the judge's daily spend, and compare two models on the same prompts. Needs Enterprise or Cloud."
---

# AI Observability Guide, Part 2: Score Answers and Choose a Model

Part 1 told you what your app spends. This part tells you whether the answers are any good, what the scoring costs, and which model to run. It scores the traces you sent in [Part 1](ai-observability-journey.md), caps what an LLM judge may spend each day, and compares two models on the same ten prompts.

**Start here:** read [Before you start](#before-you-start), then do [Step 5](#step-5-score-answers-with-a-code-scorer). **Steps in this part:** [5 Score answers with a code scorer](#step-5-score-answers-with-a-code-scorer), [6 Add an LLM judge and cap its daily spend](#step-6-add-an-llm-judge-and-cap-its-daily-spend), [7 Compare two models on the same prompts](#step-7-compare-two-models-on-the-same-prompts). Step 7 is independent of Step 6.

| Step | You do | You see |
|---|---|---|
| 5 | Score answers with a code scorer | An eval job with $0 spend and a refusal rate |
| 6 | Add an LLM judge with a daily budget | A job that pauses itself at a dollar limit |
| 7 | Compare two models on the same prompts | Cost 23.7 times higher, quality up, latency worse |

## Before you start

- **Edition:** Enterprise or OpenObserve Cloud. These pages are not in the open-source build. They also need `O2_EVAL_ENABLED=true`, which is the default. With `false`, **Evaluations**, **Experiments**, **Scorers**, **Datasets**, **Discovery**, **Annotation queues**, **Playground**, **LLM providers**, and **Agent mapping** are hidden, and **Prompts** loses its **Open in Playground** action. The Monitor pages, **LLM model pricing**, and cost alerts do not depend on it.
- **Part 1 done**, or at least Step 1: the `support_bot` stream with the 23 demo traces, and the `acme-small` and `acme-large` prices. Every number below assumes that data. With your own app, use your stream: each step says what changes.
- **Permissions:** an Admin or Editor role can do everything here, and a Viewer can only read. For custom roles, see [AI Observability: who can do what](../../user-guide/account-administration/identity-and-access-management/role-based-access-control.md#ai-observability-who-can-do-what).
- The same four `OPENOBSERVE_*` variables as in Part 1, and `llm_demo.py` saved in the folder where you will save `compare_models.py`.
- For Step 6 only: an API key for an LLM provider that can act as a judge. Steps 5 and 7 need no LLM provider and no key, and Step 7 does not need Step 5 or Step 6.
- **Fresh traces for Step 5.** The first eval job on a stream scores only the traces that arrived in the previous hour (and the ones that arrive after it is active). If you sent the Part 1 demo more than an hour before you reach Step 5, send it again to a new stream and use that stream in Step 5. The prices from Part 1 apply to it, and the numbers stay the same:

  ```shell
  python3 llm_demo.py --model acme-small   --count 10 --run docs2 --stream support_bot_2
  python3 llm_demo.py --model acme-large   --count 10 --run docs2 --stream support_bot_2
  python3 llm_demo.py --model acme-preview --count 3  --run docs2 --stream support_bot_2
  ```

- **Step 7 uses simulated data.** Its script builds the answers, latencies, and token counts of the same three demo models itself and reports them to experiments. It does not read the traces from Part 1, so it works even if you skipped Part 1 (it only needs `llm_demo.py` in the same folder).

### Known limits of this guide

The LLM judge (Step 6) and the experiment route where OpenObserve calls the models itself (Step 7, **Inline prompt**) were not run end to end, because they need a model provider and key. Their field values come from the product's forms, and the cost figures are arithmetic from the stated assumptions. Steps 5 and 7 (the script) were run on an Enterprise deployment. If a judge step behaves differently on your deployment, tell us.

## Step 5: Score answers with a code scorer

Cost tells you what a model spends. Scorers tell you whether the answers are any good. A code scorer is a short JavaScript function that runs inside OpenObserve. It needs no LLM provider and no API key, and it costs $0 per run.

### Create the score config

A score config says what a score means. Open **AI Observability** > **Evaluate** > **Scorers** > **Score configs** and click **New score config**.

![New score config drawer with name answers_without_refusing, Boolean, true is healthy](images/ai-obs-score-config.png)

| Field | Value |
|---|---|
| **Name** | `answers_without_refusing` |
| **Description** | True when the assistant answers instead of refusing. |
| **Data type** | **Boolean** |
| **Healthy value** | `true is healthy` |

**Healthy value** says which result counts as good. A boolean config offers **true is healthy** and **false is healthy**. A numeric config has **Healthy when value is** greater than or equal to, or less than or equal to, a number. A categorical config has **Healthy categories** that you tick. Leave it empty and the scores are recorded but never flagged as unhealthy, and an experiment **Compare** does not count them.

The form accepts names with lowercase letters, numbers, and underscores only: `Answers without refusing` is rejected with **Use lowercase letters, numbers, and underscores only**. The API does not check the format, so use the same rule there. The rule is for score config names. The scorer and job names in this guide (`no_refusal_check`, `refusal-check`) are only required to be non-empty.

### Create the code scorer

Open the **Scorers** tab, click **New scorer**, and choose **Code**.

![Create a new scorer with LLM judge, Code, and Remote](images/ai-obs-scorer-types.png)

Set **Name** to `no_refusal_check`, **Score config** to `answers_without_refusing`, and **Start from** to **Matches regex**.

![The starter list: JSON is valid, Matches JSON schema, Matches regex, Cost at most, Latency at most, Exact match](images/ai-obs-code-starters.png)

Keep the function the starter gives you:

```javascript
// MUST_MATCH = true: the output must match PATTERN. false: it must not.
const PATTERN = /\b(sorry|I cannot|I can't)\b/i;
const MUST_MATCH = false;

function score(output) {
  return PATTERN.test(String(output)) === MUST_MATCH;
}
```

The function is called `score`. Its parameter names are the scorer's variables (here `output`), and the eval job maps each to a trace or span field. What it returns decides the score type: `true` or `false` for a Boolean config, a number inside the config's range for Numeric, a text label from the config's categories for Categorical. A return that does not fit the config is an error, not a score.

In **Test this scorer**, paste `Sorry, I cannot help with that request.` into the `{{ output }}` box and click **Run test**.

![Code scorer form with the regex function and a successful test returning false in 11 ms for 0 dollars](images/ai-obs-code-scorer.png)

**Expected result:** **Success**, **Score** `false`, a latency of a few milliseconds, **Cost** `$0`. A normal answer such as `Here is how to reset your password.` returns `true`. Click **Save**. Saving only checks that the source declares `function score(...)`: code that uses a forbidden call, such as `fetch(`, saves fine and fails in **Run test** and during scoring. See [Code scorers](llm-evaluations.md#code-scorers) for the list.

### Run it on live traffic with an eval job

Open **Evaluate** > **Evaluations** > **Eval jobs** and click **New job**:

| Section | Value |
|---|---|
| **Name** | `refusal-check` |
| **Evaluate each** | **Trace** |
| **Stream** | `support_bot` (your stream, with your own app) |
| **Sampling mode** | **All** |
| **Scorers** | `no_refusal_check` |

When you pick the scorer, **Scorer variables** lists `output`, already mapped to the trace's `output` (the answer of the trace's root chat span, read from `gen_ai.output.messages`). Do not change it. Click **Save & activate**.

**Which traces it scores.** A job scores the traces that arrive after you activate it, and the first job on a stream also picks up the traces ingested in the hour before. So it scores the 23 demo traces from Part 1, but not older ones: for those, use [manual evaluation](llm-evaluations.md#manual-evaluation). A trace is scored after it has been idle for 30 seconds, and the scheduler looks for finished traces every 45 seconds. Expect the 23 demo traces to be scored about a minute after activation, and allow a few minutes.

![Eval jobs list with refusal-check Active and Healthy, spend $0.00 of $5.00](images/ai-obs-jobs-list.png)

The job's **Health** is **Healthy** when its runs succeed, **No recent runs** when it has not run lately, and **Degraded** or **Waiting for credentials** when runs fail. **Spend today** reads `$0.00 / $5.00`: a code scorer has no judge cost.

### Read the result

Open **Evaluations** > **Quality**.

![Quality page: answers_without_refusing needs attention, 3 of 21 scores unhealthy, 14.3 percent](images/ai-obs-quality.png)

**Expected result:** `answers_without_refusing` shows **Needs attention**. Three scores are unhealthy: the three refusals from `acme-small`, which are `Why was my card declined?`, `Do you support single sign-on?`, and `Can I get a refund for last month?`. With all 23 traces scored, the rate is 3 of 23, or 13.0%. The screenshot was taken while 21 of 23 had been scored (14.3%). The page counts every score in the organization, so an organization that already holds other scores shows higher totals.

### With your own app

Create the job on your stream. Expect one score per finished trace from the last hour, and an unhealthy rate equal to the share of answers that match the refusal pattern. Change `PATTERN` to what a bad answer looks like for you. The `output` must exist: spans need `gen_ai.output.messages` (the Part 1 snippet sets it).

**If this fails:**

- The eval job scores nothing: it is still a draft (not **Active**), the traces are newer than 30 seconds, or they were ingested more than an hour before the first job on the stream was activated, or the stream, **Evaluate each**, or filter does not match. Check the status, wait two minutes, and check those fields.
- **No recent runs**: the job is not active or no new trace has finished. Send traces and wait a minute or two.
- **Run test** fails: the function must declare `function score(...)` with plain parameter names, finish within 100 ms, return a value that fits the score config's range or categories, and contain no forbidden pattern (a pattern in a comment or string counts too). Read the error under **Run test**.

## Step 6: Add an LLM judge and cap its daily spend

Some quality questions need a model to answer them, such as "how well does this reply resolve the customer's question?". An LLM judge sends each sampled trace to a model you control, and the model's tokens cost money. A daily budget stops that cost from growing without a limit.

This step needs an LLM provider and key. See [Known limits of this guide](#known-limits-of-this-guide).

### 1. Add a provider

Open **Configure** > **LLM providers** and click **New provider**:

| Field | Value |
|---|---|
| **Name** | `my-judge` |
| **Provider type** | For example **OpenAI**. The form lists **OpenAI**, **DeepSeek**, **Anthropic**, **Ollama**, **vLLM**, **OpenAI-compatible**, and **System One (TypeSafe Jev)** (see [Providers](llm-evaluations.md#providers)). Pick the one that matches your service. A service with a chat-completions style API that is not listed uses **OpenAI-compatible**, which needs a **Base URL**. |
| **Base URL** | Leave empty to use the type's default. |
| **Default model** | The judge model's id, for example a small, low-cost chat model that your provider lists. |
| **Available models** | The model ids the provider offers, comma separated. |
| **API key** | Your key. It is stored encrypted and never shown again. Required for **OpenAI**, **DeepSeek**, **Anthropic**, and **System One**; optional for **Ollama**, **vLLM**, and **OpenAI-compatible** servers that need none. |

Click **Test Connection**. **Expected result:** **Connected**. **Connection failed** means the base URL or key is wrong. Then **Save**.

### 2. Create the score config

On **Scorers** > **Score configs**, click **New score config**: **Name** `answer_quality`, **Data type** **Numeric**, **Min** 1, **Max** 5, **Healthy when value is** **Greater than or equal to** 4.

### 3. Create the judge scorer

On **Scorers**, click **New scorer** and choose **LLM judge**:

![The New LLM judge scorer form with the answer_quality score config, a provider, a model, and the judge prompt](images/ai-obs-judge-form.png)

| Field | Value |
|---|---|
| **Name** | `answer_quality_judge` |
| **Score config** | `answer_quality` |
| **Provider** | `my-judge` |
| **Model** | The judge model (leave empty to use the provider's default) |
| **Temperature** | Empty (judges at 0) |
| **Include reasoning** | On (the default): the judge explains each score and the text is stored with it |

The judge prompt, with `{{input}}` for the question and `{{output}}` for the reply:

```
You grade replies from a customer-support bot.
Question: {{input}}
Reply: {{output}}
Score from 1 (useless) to 5 (fully resolves the question).
```

In **Test this scorer**, type a sample question and a sample reply, then click **Run test**. **Expected result:** **Success**, a **Score** between 1 and 5, a **Reasoning** sentence, the **Model**, the **Tokens** used, and the latency. **Save** the scorer.

### 4. Price the judge model

A judge call is a traced LLM call, priced like any span when it arrives, and it is stored in the `_evaluator` traces stream. A built-in price covers common models. For a custom model, add a price as in [Part 1, Step 1](ai-observability-journey.md#step-1-set-prices-and-send-your-first-traces). Without a price the daily budget cannot count the call.

### 5. Create the eval job

On **Evaluate** > **Evaluations** > **Eval jobs**, click **New job**: **Name** `answer-quality-judge`, **Evaluate each** **Trace**, **Stream** `support_bot`, **Sampling mode** **Rate** with `0.1` (10% of traces), **Scorers** `answer_quality_judge`. `input` and `output` are mapped for you.

The job form's **Cost** section estimates what the judge will cost and sets the cap:

![Eval job form with Cost estimates, Limit daily judge spend turned on, a 5 dollar daily budget and Pause until 00:00 UTC](images/ai-obs-job-budget.png)

| Item | Meaning |
|---|---|
| **Scored a day** | Traces the job scores each day: your sampling share of the traces it matches (10% of 23 is about 2). |
| **Judge cost a day**, **Per trace** | Read **Cannot estimate** with **No judge calls yet to estimate from** until the judge has made one priced call. After the first run they show real numbers: **Per trace** is the average cost of that scorer's priced calls in the `_evaluator` stream over the last 7 days. |
| **Limit daily judge spend** | On by default for a new job. |
| **Daily budget, all regions** | In US dollars, 5 by default, 0.01 or more. It resets at 00:00 UTC. |
| **Pause until 00:00 UTC** or **Keep running** | What happens at the limit. |

**What it costs, in one line.** With example prices of $0.15 input and $0.60 output per 1M tokens, and about 600 tokens in and 60 out for each judge call, one call costs about **$0.000126**. At 10% sampling of 1,000 traces a day, that is about **$0.0126 a day**, far below the $5 default budget. Your numbers depend on your judge model's price: after the first run, the **Cost** section shows the real **Per trace**. The calculation is in [Daily judge budget](llm-evaluations.md#worked-example-what-a-judge-costs).

**Daily budget, all regions** adds up the judge spend of every region, so one budget covers a multi-region deployment. On a single-region deployment the label is the same and the budget is simply your deployment's spend. Click **Save & activate**.

**What you see after the first run:** the **Cost** section shows **Per trace** and **Judge cost a day** as real numbers (the estimates stop saying **Cannot estimate**), and the jobs list shows **Spend today** as `$x / $5.00`. Each judge call also appears as a span in the `_evaluator` stream, with tokens and cost.

### What the budget does

- About once a minute, OpenObserve adds up the cost of the job's judge calls since 00:00 UTC, across all regions.
- With **Pause until 00:00 UTC**, the job pauses when the spend reaches the budget and resumes by itself in the first check after 00:00 UTC. A job you paused yourself never resumes by itself. With **Keep running**, it continues and only reports the spend.
- Scores already queued still finish, so the spend can land slightly above the limit.
- The jobs list shows **Spend today**, a **Paused · budget** chip, and a banner. A paused job has **Resume until 00:00 UTC**, **Keep paused**, and **Edit budget** actions.
- A judge call on a model with no price has no cost, so it cannot count against the budget. The list shows **≥ $x** with the number of unpriced calls.

For a cost-per-trace worked example, how to trigger a pause on purpose with a tiny budget, and the API fields (including `"budget": null`), see [Daily judge budget](llm-evaluations.md#daily-judge-budget).

**If this fails:**

- The job shows **Paused · budget**: the spend reached the budget. Wait for 00:00 UTC, or use **Edit budget** or **Resume until 00:00 UTC**.
- The budget never pauses the job: the judge model has no price (the list shows `≥ $x` with unpriced calls), **Keep running** is on, **Limit daily judge spend** is off, the spend has not reached the budget, or you clicked **Resume until 00:00 UTC** (the budget is lifted until then). Add a price, check the settings, and allow a minute.

## Step 7: Compare two models on the same prompts

You now have the pieces to answer "should I move from `acme-small` to `acme-large`?". Use production traffic for a first look, then an experiment for a fair test.

### First look: production traffic

In **Insights**, the **P95 latency by model** chart and the **Cost by** > **Model** table put the models next to each other. In this demo `acme-large` costs 96% of the spend and has a P95 latency of about 4 seconds, while `acme-small` is at about 1.8 seconds. Production traffic mixes different prompts, so this only tells you where to look.

:::note
The **Compare** button on Insights compares two versions of one agent as they roll out (for example `1.0` against `2.0`). It needs traffic from each version over time and reports **Too little data to judge** when it has too little. It is not a same-prompt test.
:::

### Fair test: one dataset, two experiments

This part compares simulated data: the script builds the answers, latencies, and costs from the demo models, not from the traces of Part 1, and it needs no LLM key. An experiment runs the same dataset through each model, then lines up the results row by row. In an SDK experiment your own code produces the answers and reports each one with its latency, tokens, cost, and the scores your code computes. The script below does all of this for the demo data, from nothing:

1. It creates two Boolean score configs where `true` is healthy: `answers_without_refusing` (skipped if you made it in Step 5) and `within_3s`.
2. It creates the dataset `support-prompts` with the ten prompts.
3. For each model it creates one experiment, reports ten records and two client scores per record (`no_refusal` and `within_3s`), and finalizes it.
4. It waits for the comparison and prints the totals.

Save it as `compare_models.py` next to `llm_demo.py` (it imports the prompts and token counts from there):

:::accordion[compare_models.py (click to expand)]

```python
#!/usr/bin/env python3
"""Step 7: compare two models on the same ten prompts with OpenObserve experiments."""
import argparse, json, os, sys, time, urllib.error, urllib.request

from llm_demo import IN_TOKENS, MODELS, PROMPTS, answer  # saved in Part 1, same folder

BASE = f"{os.environ['OPENOBSERVE_URL'].rstrip('/')}/api/{os.environ['OPENOBSERVE_ORG']}"
HEADERS = {"Authorization": os.environ["OPENOBSERVE_AUTH_TOKEN"], "Content-Type": "application/json"}
# Dollars per token, the prices you set in Part 1 ($ per 1M tokens divided by 1,000,000).
PRICES = {"acme-small": (0.15e-6, 0.60e-6), "acme-large": (2.5e-6, 10e-6)}


def call(method, path, body=None):
    data = None if body is None else json.dumps(body).encode()
    req = urllib.request.Request(BASE + path, method=method, headers=HEADERS, data=data)
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            text = r.read().decode()
            return json.loads(text) if text else {}
    except urllib.error.HTTPError as e:
        sys.exit(f"HTTP {e.code} on {method} {path}: {e.read().decode()[:400]}")


def ensure_score_config(name, description):
    """Create a Boolean score config where `true` is healthy, unless it exists."""
    for c in call("GET", "/score_configs")["list"]:
        if c["name"] == name:
            return
    call("POST", "/score_configs", {
        "name": name, "dataType": "boolean", "description": description,
        "healthyThreshold": {"healthy_value": True},
    })
    print("created score config", name)


def ensure_dataset(name):
    """Create the dataset with the ten prompts, unless it exists. Return (id, version)."""
    found = next((d for d in call("GET", "/datasets")["list"] if d["name"] == name), None)
    dataset = found or call("POST", "/datasets", {"name": name, "description": "Ten support questions."})
    items = [{"logicalId": f"p{i + 1:02d}", "input": {"question": q}, "expectedOutput": f"Answer: {q}"}
             for i, q in enumerate(PROMPTS)]
    done = call("PUT", f"/datasets/{dataset['id']}/items", {"idempotencyKey": f"{name}-v1", "items": items})
    return dataset["id"], done["datasetVersion"]


def run_model(model, dataset_id, version, suffix):
    """Create one experiment, report ten records and their scores, and finalize it."""
    out_tokens, seconds, refusals, agent_version = MODELS[model]
    fingerprint = f"support-bot@{agent_version}"
    experiment = call("POST", "/experiments", {
        "name": f"{model} run{suffix}", "description": f"Same ten prompts, answered by {model}.",
        "datasetId": dataset_id, "datasetVersion": version,
        "task": {"type": "sdk", "taskFingerprint": fingerprint, "config": {"model": model}},
        "scorers": [], "trialCount": 1, "idempotencyKey": f"exp-{model}{suffix}",
    })
    experiment_id = experiment.get("id") or experiment["experiment"]["id"]
    rows = {r["logicalId"]: r["rowId"] for r in call("GET", f"/datasets/{dataset_id}/rows?size=100")["rows"]}
    price_in, price_out = PRICES[model]
    records, scores = [], []
    for i in range(10):
        row_id = rows[f"p{i + 1:02d}"]
        refused = (i + 1) in refusals
        text = answer(model, i, refused)
        records.append({
            "rowId": row_id, "trialIndex": 0, "status": "ok", "output": text,
            "latencyMs": round(seconds[i] * 1000), "tokensIn": IN_TOKENS[i], "tokensOut": out_tokens[i],
            "cost": round(IN_TOKENS[i] * price_in + out_tokens[i] * price_out, 9),
            "taskFingerprint": fingerprint,
        })
        scores.append({"rowId": row_id, "trialIndex": 0, "clientScorerKey": "no_refusal",
                       "scoreConfig": "answers_without_refusing", "value": not refused,
                       "reasoning": "refused" if refused else "answered"})
        scores.append({"rowId": row_id, "trialIndex": 0, "clientScorerKey": "within_3s",
                       "scoreConfig": "within_3s", "value": seconds[i] <= 3.0,
                       "reasoning": f"latency {seconds[i]:.1f}s"})
    result = call("POST", f"/experiments/{experiment_id}/records", {"records": records, "scores": scores})
    accepted = lambda items: sum(1 for item in items if item.get("accepted"))
    print(f"{model}: {accepted(result['records'])} records and {accepted(result['scores'])} scores accepted")
    call("POST", f"/experiments/{experiment_id}/finalize")
    return experiment_id


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--tag", default="", help="added to names and keys, to run the flow again")
    tag = p.parse_args().tag
    suffix = f"-{tag}" if tag else ""
    ensure_score_config("answers_without_refusing", "True when the assistant answers instead of refusing.")
    ensure_score_config("within_3s", "True when the answer takes at most 3 seconds.")
    dataset_id, version = ensure_dataset(f"support-prompts{suffix}")
    baseline = run_model("acme-small", dataset_id, version, suffix)
    candidate = run_model("acme-large", dataset_id, version, suffix)
    for _ in range(60):
        cmp = call("GET", f"/experiments/compare?baselineId={baseline}&candidateId={candidate}")
        if not cmp["partial"]:
            break
        time.sleep(5)
    print("rows:", {k: v for k, v in cmp["counts"].items() if v})
    for d in cmp["dimensions"]:
        print(f"{d['name']:32} {d.get('baseline')!s:24} {d.get('candidate')!s}")
    print("Open AI Observability > Evaluate > Experiments and compare the two runs.")


if __name__ == "__main__":
    main()
```

:::

Run it:

```shell
python3 compare_models.py
```

**Expected result:**

```
acme-small: 10 records and 20 scores accepted
acme-large: 10 records and 20 scores accepted
rows: {'baselineRows': 10, 'candidateRows': 10, 'commonRows': 10, 'regressed': 5, 'improved': 1, 'unchanged': 4}
cost                             9.599999999999999e-05    0.002275
latency_ms                       1350.0                   3100.0
no_refusal · client              0.7                      1.0
within_3s · client               1.0                      0.5
Open AI Observability > Evaluate > Experiments and compare the two runs.
```

The columns are the baseline (`acme-small`) and the candidate (`acme-large`): average cost per request in dollars, average latency in milliseconds, and the share of rows that were healthy. To run the script again, add `--tag second`, which puts the tag in every name and key. Nothing to look up by hand: the script reads the dataset's row ids and passes the dataset version itself.

What the script shows:

- A client score points at a score config by name. The `clientScorerKey` (`no_refusal`, `within_3s`) is a stable key for your scorer. With the row and the trial it identifies the score, so sending it again is a no-op. Two keys on one score config become two columns in Compare.
- A batch takes up to 500 records and 500 scores. They are validated separately, and the response lists every item as accepted, duplicate, or error, so retrying a failed batch is safe.
- A score counts toward the Compare outcome only if its score config has a healthy value. That is why `within_3s` is created with `true is healthy`. See [LLM Experiments](llm-experiments.md#client-reported-scores).
- To score on the server instead, list a scorer in `scorers` when you create the experiment, for example the code scorer from Step 5. The comparison stays partial until server-side scoring is `completed`.

### With your own models

Replace these parts of `compare_models.py`, then run it the same way:

- `from llm_demo import ...`: use your own list of prompts instead of `PROMPTS`. Keep one `logicalId` per prompt.
- `PRICES`: your two models' prices in dollars per token, the same as the prices in **LLM model pricing**.
- In `run_model`, the line `out_tokens, seconds, refusals, agent_version = MODELS[model]` and the line `text = answer(model, i, refused)`: call your model for each prompt instead, and measure the answer, its latency in milliseconds, and the input and output tokens it used. Put those in `output`, `latencyMs`, `tokensIn`, `tokensOut`, and compute `cost` from them.
- The two `scores.append(...)` calls: replace the refusal and latency checks with your own, keeping `clientScorerKey` and `scoreConfig` consistent.
- The two `run_model("acme-small", ...)` and `run_model("acme-large", ...)` calls: your baseline and candidate model names.

To let OpenObserve call the models instead, no code is needed. Open **Evaluate** > **Experiments**, click **New experiment**, choose the dataset (create it in **Annotate** > **Datasets**), set **Task type** to **Inline prompt**, pick a provider and model, write a message such as `Answer briefly: {{question}}` (each top-level key of a dataset item's input is a template variable), choose scorers such as `no_refusal_check`, and click **Create & run**. Make a second experiment for the other model, then compare. See [Task types](llm-experiments.md#task-types). This route needs a model provider; see [Known limits of this guide](#known-limits-of-this-guide).

### Compare

In **Evaluate** > **Experiments**, tick the two experiments and click **Compare**, or pin one as the **Baseline**. Set the baseline to `acme-small run` and the candidate to `acme-large run`.

![Compare view of the two experiments: 5 regressed, 1 improved, 4 unchanged rows, with cost and latency per row](images/ai-obs-compare.png)

The results for the demo data, over the same ten prompts:

| Measure | `acme-small` | `acme-large` | Change |
|---|---|---|---|
| Cost for 10 prompts | $0.00096 | $0.02275 | 23.7 times higher |
| Cost per request | $0.000096 | $0.002275 | +$0.002179 |
| Average latency | 1.35 s (0.9 to 1.8 s) | 3.1 s (2.2 to 4.0 s) | +1.75 s |
| `answers_without_refusing` | 7 of 10 (70%) | 10 of 10 (100%) | 3 refusals fixed |
| `within_3s` | 10 of 10 | 5 of 10 | 5 rows slower than 3 s |
| Compare outcome | | | 1 improved, 4 unchanged, 5 regressed |

How to read the page:

- **Outcome criteria** says which columns decide each row's outcome. Here it is the two score columns. **Cost** and **latency_ms** are labelled **Not counted**, so they never change an outcome. You can choose to count them.
- A row is **Regressed** if any counted column got worse beyond the **Threshold** (5% by default), even when another column improved. The two rows where `acme-large` fixed a refusal but took more than 3 seconds (`Do you support single sign-on?` and `Can I get a refund for last month?`) are Regressed for that reason.
- Only `Why was my card declined?` is **Improved**: the refusal went away and the reply stayed within 3 seconds.
- With server-side scorers attached, the page is partial while they run and the number of compared rows can be below 10. Reload when the experiments show **Completed**.

### Decide

The two models fail in different ways, so neither wins outright:

| Option | Cost per 10 requests | Answers all 10 | Within 3 s |
|---|---|---|---|
| `acme-small` only | $0.00096 | 7 | 10 |
| `acme-large` only | $0.02275 | 10 | 5 |
| `acme-large` with batch pricing | $0.011375 | 10 | 5 |
| `acme-small`, then `acme-large` for the 3 refusals | about $0.00816 | 10 | 7 |

The last row is arithmetic, not a measured run: the three refused prompts cost $0.0072 on `acme-large` (680 input and 550 output tokens), added to the $0.00096 spent on `acme-small`. It answers every prompt for 36% of the `acme-large` cost. The three fallback answers take a failed `acme-small` attempt plus an `acme-large` call: 1.1 + 2.6, 1.5 + 3.4, and 1.7 + 3.8 seconds, which is 3.7 to 5.5 seconds.

A reasonable decision from these numbers:

- If every question must be answered and a delay on a few answers is acceptable, route to `acme-small` first and fall back to `acme-large` on a refusal. Cap `acme-large` with the cost alert from Part 1.
- If latency is the hard limit, stay on `acme-small` and work on its refusals, for example with a prompt change. Re-run the experiment against a new baseline.
- If answer quality is all that matters and cost is secondary, move to `acme-large`, and use the `Batch` tier for offline work.

**If this fails:**

- `finalize` returns `409`: a row or trial has no final record. Post the missing records, then finalize again.
- A client score shows **Not counted**: its score config has no healthy value. Edit the score config and set one.
- The Compare page says it is partial: server-side scoring has not finished. Wait for **Completed**, then reload.

## Next steps

- Score real traffic continuously: add the judge from Step 6 to your own stream, with a low sampling rate and a daily budget.
- Turn failures into regression tests: send traces to an annotation queue and promote them to a dataset ([Annotations and datasets](llm-annotations-and-datasets.md)).
- Version and test prompts: [Prompts](llm-prompts.md) and the [Playground](llm-playground.md).
- Run a model you host yourself as an experiment task: [Remote Tasks](llm-experiments.md#remote-tasks).

## Clean up

| What | How |
|---|---|
| Eval jobs | Pause the job, then delete it in **Eval jobs**. |
| Scorers | Delete in **Scorers**, after the jobs that use them. A scorer that a job uses cannot be deleted. |
| Score configs | Delete in **Score configs**. The config is deactivated, not erased, and its history stays. |
| Datasets and experiments | **They cannot be removed for now.** A dataset that has ever held items is refused with `409` (**Dataset is not empty**), and deleting an experiment returned a server error (`500`) when we tried it. Keep them, and run the flow again with `--tag`. On Cloud you can put the whole demo in its own organization and delete the organization when you finish (see [Organization Deletion](../../user-guide/account-administration/identity-and-access-management/organization-deletion.md)). |

For traces, prices, and cost alerts, see [Part 1](ai-observability-journey.md#clean-up-and-run-again).

## Limits and notes

- A code scorer runs for at most 100 ms with 10 MB of memory and has no network or file access.
- One records batch holds at most 500 records and 500 scores.
- Judge spend is checked about once a minute, so a job can overshoot the budget by the calls already queued. Unpriced judge calls are not counted.
- The first eval job on a stream scores traces ingested in the previous hour, not older ones. The polling and idle timings are settings: see [Enable Online Evaluations](llm-evaluations.md#enable-online-evaluations).
- The scoring, dataset, and experiment APIs have no rate limit by default. An Enterprise admin can add rate-limit rules (see [Part 1](ai-observability-journey.md#limits-and-notes)). The 500-item batch cap above always applies.

## FAQ

**Where is the judge's API key stored?**
On the provider, encrypted. It is never shown again after you save it, and you can leave the field empty when you edit the provider to keep the stored key.

**How much load do scorers and cost alerts add?**
A code scorer costs no money and each call is limited to 100 ms. A judge costs tokens, so sample (for example 10%) and set a daily budget. For the load of cost alerts and how many to run, see the [Part 1 FAQ](ai-observability-journey.md#faq). Scoring workers default to half of `ZO_CPU_NUM` (`O2_EVAL_WORKER_THREAD_NUM`).

**Can I compare more than two models?**
Compare is pairwise. Run one experiment per model on the same dataset version and compare each against the same baseline.

## Related

- [AI Observability Guide, Part 1](ai-observability-journey.md): prices, traces, Insights, Sessions, Users, cost alerts.
- [LLM Evaluations](llm-evaluations.md): providers, score configs, scorers, eval jobs, daily budget.
- [LLM Experiments](llm-experiments.md): datasets, experiments, client-reported scores, Compare.
- [LLM Annotations and Datasets](llm-annotations-and-datasets.md): annotation queues and golden datasets.
