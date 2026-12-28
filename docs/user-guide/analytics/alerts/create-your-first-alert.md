---
title: Create Your First Alert
metaTitle: Create, Test and Route Your First Alert | OpenObserve
description: "Create an alert end to end with the sectioned Add Alert form. Load sample data, build the condition, backtest it with Would Have Fired and Test it, route warning and critical firings to different destinations, add a runbook link, save, and check the result in the alert list."
---

# Create your first alert

This page takes you from an empty organization to a saved alert that you have already tested against 24 hours of data. You will load sample logs, create two destinations, build a scheduled alert in the sectioned **Add Alert** form, prove it with **Would Have Fired** and **Test it**, send a real test message, and then find the alert in the list.

Time needed: about 20 minutes. Everything you type is fake sample data, and you can delete it afterwards ([Clean up](#clean-up)).

:::note[What is different from the old form]
- **One question at a time.** The old Add Alert form was one long page. The new form asks three questions in order, **What should we watch?**, **When should we alert you?** and **Who should hear about it?**, and unlocks each section only when the previous one is complete, so you cannot pick a destination for a condition you have not defined.
- **Check before you save.** **Would Have Fired** and **Test it** replay your alert against the last 24 hours. The old form could only plot recent data.
- **Renamed settings.** Cooldown period is **Notify At Most Every**, Hold for is **Must Last**, and the Critical if and Warning if rows are **Alert when** and **Warning Level**. The full list is in [Configure the settings you will tune most](#configure-the-settings-you-will-tune-most).
:::

## What you will build

An alert named `shop_error_spike` that:

- watches the `error` logs of a sample `shop_logs` stream,
- counts them over the last 10 minutes, every 10 minutes,
- sends a **warning** to `chat_warnings` when the count reaches 10 and a **critical** page to `pager_critical` when it reaches 20,
- carries a runbook link, two tags and a priority.

## Edition and permissions

The sectioned form, **Would Have Fired**, **Test it**, **Send Real Test Message**, the in-form **Alert Library** and the alert list work in all editions. **Test it** works for scheduled and real-time alerts. The server does not test anomaly, composite or SLO alerts.

| Capability | Open source | Enterprise and Cloud |
| ---------- | ----------- | -------------------- |
| Sectioned form, **Would Have Fired**, **Test it**, **Send Real Test Message** | Available. Role-based access control is not available, so there are no role checks. | Available. **Test it** needs the right to create alerts: Admin and Editor have it, a Viewer does not. |
| Library suggestions and the **Browse Alert Library** drawer | Available. | Available. Admin and Editor can always use it. A custom role needs permission to search the stream and to list alerts in at least one alert folder. A Viewer can list alerts, so the **You have N like this** markers load; a Viewer can browse the drawer and use **Apply to Form**, but saving the alert is refused. When the suggestions call is denied for any role, the drawer still lists and details the alerts, only the **You have N like this** markers are missing, and no error message appears. |
| **Unusual volume** starter chip (creates an anomaly alert) | Not offered. | Offered when anomaly detection is turned on. See [Anomaly Detection](anomaly-detection.md). |
| **Suppress Repeats** | Not available. | Available for scheduled alerts. |
| What a Viewer can do | Not applicable. | Open alerts and read the list. Saving an alert is refused, and so is **Test it**: the server answers `403 Unauthorized Access` and the **Dry Run** panel shows `Couldn't test the alert` with the reason. |

Items that exist only in Enterprise and Cloud are marked **(Enterprise and Cloud)** on this page; everything else works in every edition.

You need permission to create alerts in the folder you save into. If **Test it** reports an access error, ask an administrator for the **Alert Folders** permission on that folder (see [Role-Based Access Control](../../account-administration/identity-and-access-management/role-based-access-control.md)).

## Prerequisites

1. An organization where you can write test data. Use a scratch organization if you have one.
2. `python3` and `curl` on your machine, an ingestion user, and the URL of your OpenObserve instance. In the commands below, replace `<URL>`, `<ORG>`, `<USER>` and `<PASSWORD>`. Any user who can ingest into the organization works.
3. A webhook URL that accepts a `POST`. It is needed only for the **Send Real Test Message** step. The examples use `https://hooks.example.com/oo-test`, which does not exist: replace it with your own. **Easiest path:** open any free webhook-inspector web page, copy the unique URL it shows you (about one minute, no account on your side), and use it everywhere the examples show `hooks.example.com`; if your OpenObserve server cannot reach the internet, skip the receiver and take the last option. Pick one of these:
   - **A public test URL.** Create a temporary URL with any free webhook-inspector web page that shows the requests it receives, and paste that URL wherever the examples show `hooks.example.com`.
   - **A receiver on your own machine** (self-hosted only). OpenObserve refuses webhook URLs that point at loopback or private-network addresses unless you set `ZO_SSRF_ALLOW_LOOPBACK=true` and restart the server. With that set, run this receiver and use `http://127.0.0.1:9999/` as the URL:

     ```python
     from http.server import BaseHTTPRequestHandler, HTTPServer
     class H(BaseHTTPRequestHandler):
         def do_POST(self):
             print(self.rfile.read(int(self.headers.get("Content-Length", 0))).decode(), flush=True)
             self.send_response(200); self.end_headers()
     HTTPServer(("127.0.0.1", 9999), H).serve_forever()
     ```
   - **No receiver at all.** Keep the example URL. Everything works except **Send Real Test Message**, which will report that the endpoint could not be reached. A saved alert with an unreachable destination shows **Delivery failed** in the list when it fires. [Delete it](#clean-up) when you finish.

## Step 1: Load the sample data

Create a file named `make_shop_logs.py` with this content. It writes the last 24 hours of fake shop traffic as a JSON array: three `info` rows per minute, an occasional stray `error`, one 30-minute error spike and one smaller bump.

```python
#!/usr/bin/env python3
import json, time

now = int(time.time())
base = now - now % 600           # the latest 10-minute boundary
rows = []

def row(ts, level, service, status, latency, endpoint, message):
    rows.append({"_timestamp": ts * 1_000_000, "level": level, "service": service,
                 "status": status, "latency_ms": latency, "endpoint": endpoint, "message": message})

SPIKE = (base - 210 * 60, base - 180 * 60)   # 30 minutes, 6 errors a minute
BUMP = (base - 540 * 60, base - 520 * 60)    # 20 minutes, 15 errors per 10 minutes

for minute in range(23 * 60 + 50, 0, -1):
    ts = now - minute * 60
    for i, service in enumerate(["checkout", "payments", "cart"]):
        row(ts + i, "info", service, 200, 80 + (minute * 7 + i * 31) % 120, f"/api/{service}", "request completed")
    quiet = not (SPIKE[0] <= ts < SPIKE[1] or BUMP[0] <= ts < BUMP[1])
    if quiet and (ts // 60) % 30 == 5:       # about one stray error every 30 minutes
        row(ts + 5, "error", "cart", 500, 900, "/api/cart", "upstream timeout")

for ts in range(SPIKE[0], SPIKE[1], 60):
    for k in range(6):
        row(ts + 10 + k, "error", "payments", 500, 1500 + k * 100, "/api/pay", "card processor unavailable")
for n, ts in enumerate(range(BUMP[0], BUMP[1], 60)):
    for k in range(2 if n % 2 == 0 else 1):
        row(ts + 20 + k, "error", "payments", 500, 1200, "/api/pay", "card processor slow")

print(json.dumps(rows))
```

Run it and send the output to a new stream called `shop_logs`:

```bash
python3 make_shop_logs.py > shop_logs.json
curl -u "<USER>:<PASSWORD>" -H "Content-Type: application/json" \
  -d @shop_logs.json "<URL>/api/<ORG>/shop_logs/_json"
```

**Expected result:** the response contains `"successful":4545` or a close count (about 4,500 rows), and `"failed":0`. In **Logs**, choose the `shop_logs` stream and a 24-hour range to see about 4,500 events, of which about 255 have `level = error`.

:::note[Load it once, and use it within a day]
The generator places the spike and bump relative to the moment you run it. They sit between about 3 and 9 hours in the past, so every number on this page holds for about 15 hours after you load the data. After that the smaller bump leaves the 24-hour window and the counts drop (3 instead of 5 in Step 5); after about 20 hours the spike goes too and nothing fires. Load it only once: running the generator twice adds a second spike and doubles every count. To start over, delete the `shop_logs` stream and load the data again.
:::

If your numbers no longer match, recover in four steps:

1. Delete the stream: on **Data > Streams**, delete `shop_logs`, or `DELETE /api/<ORG>/streams/shop_logs?type=logs`. **Expected result:** `shop_logs` disappears from the stream list (reload the list if it still shows).
2. Regenerate the file so the spike is placed relative to now: `python3 make_shop_logs.py > shop_logs.json`.
3. Send it again with the `curl` command above. **Expected result:** `"successful":4545` or a close count, and `"failed":0`.
4. Open the alert form (or click **Run again** in **Dry Run**) and read **Would Have Fired** again: it reports 3 firings with a critical threshold of 20, and 5 once the warning level of 10 is set.

Alerts you already saved keep working, because they read the stream by name.

## Step 2: Create the two destinations

Create the destinations first so you can pick them in the form. If you forget, you can also create them from the form with **New destination**.

1. Go to **Reliability > Notification Destinations** and click **New destination**.
2. Choose **Custom Destination**, then **Web Hook**.
3. Enter these values, then click **Save**:

| Field | `pager_critical` | `chat_warnings` |
| ----- | ---------------- | --------------- |
| **Name** | `pager_critical` | `chat_warnings` |
| **Template** | `prebuilt_default` | `prebuilt_default` |
| **URL** | `https://hooks.example.com/oo-test` (your endpoint) | `https://hooks.example.com/oo-test` (your endpoint) |
| **Method** | `POST` | `POST` |

**Expected result:** both names appear on the **Notification Destinations** tab. Use different URLs in a real setup, for example a pager endpoint and a chat channel. See [Alert Destinations](../../account-administration/management/alert-destinations.md) for email, Slack and other types.

## Step 3: Open the form and tell it what to watch

1. Go to **Reliability > All Alerts** and click **New alert**.

   The form has two tabs, **Alert Rules** and **Advanced**. **Alert Rules** is made of three sections that unlock in order. Until you pick a stream, the second and third sections show **Pick a stream first** and **Set when to alert first**.

   ![The empty Add Alert form with the What should we watch section open and the When and Who sections locked until a stream is picked](images/add-alert-empty-sections-v1.png)

2. Click the name at the top (**Add a name**, or a name the form suggests once you pick a starter, such as `error_log_count`), replace it with `shop_error_spike`, and press Enter. Alert names cannot contain spaces or the characters `: # ? ' " % & /`.
3. Open the folder selector under the name (**Add alert in default**) and pick a folder, or choose **New Folder** and create one called `shop`.
4. In **What should we watch?**, leave **Alert Type** on **Scheduled**.
5. Set **Stream Type** to **Logs** and **Stream Name** to `shop_logs`.

**Expected result:** a line under the stream shows `Last event N min ago · about 4,500 in 24 h · Show Sample` (the exact count falls slowly as old events leave the 24-hour window). **Show Sample** opens a few recent events so you can see the field names and values you can filter on. The **What to know** chips appear, and so do rows named **Watch**, **Where**, **Per**, **Over** and **Alert when**. The **Preview** panel on the right plots the stream, with range buttons for the latest checks (here `2 h`), `12 h` and `24 h`.

6. Click the **Count events** chip.

   The form reads a sample of recent events and suggests a field and value. After a few seconds **Where** reads `level` **is** `error`. If it does not, pick `level` in the first dropdown and `error` in the second.

7. Leave **Per** on **No grouping**. Leave **Over** at `the last 10 Minutes`.
8. In **Alert when**, choose **at least** and type `20`.

![What should we watch with Count events, level is error, over the last 10 minutes, alert when at least 20](images/add-alert-what-to-watch-v1.png)

**Expected result:** the hint under **Alert when** reads `Recent checks counted 1, so at least 20 would not have fired`, and the summary line reads `Count of error events · Tells no one yet · Pick a destination · checks every 10 min · repeats every 10 min`. The **Preview** panel says `Quiet now: 0 events in the last 10 minutes (threshold 20).` **Show Generated SQL** opens the query the form builds. The number in the hint changes with the clock: right now the stream is quiet, which is the point.

:::note[Why the hint says 1 but Step 4 says 3]
The hint under **Alert when** and the **Would Have Fired** line look at different spans. The hint reads only the **latest checks** plotted in the **Preview** panel (the first range button, `2 h` here), where the stream is quiet and the highest count is a stray error or two, so `at least 20 would not have fired` is true for that span. **Would Have Fired** replays the whole **24 hours**, which includes the spike hours ago, so it reports 3 firings. Both are right. The sample data is loaded to make this difference visible.
:::

:::note[What the chips do]
Each chip pre-fills the rows for a common pattern: **Count events** (a number of events crosses a value), **Percentile** (a value such as latency crosses a limit), **Each event** (real-time style, one notification per matching event), **Unusual volume** (Enterprise and Cloud), and **Compare with last week**. **Unusual volume** creates an anomaly alert, which exists only in Enterprise and Cloud and only when anomaly detection is turned on; the chip is not offered otherwise. **Compare with last week** builds a scheduled SQL alert that compares each window with the same window a week earlier. **Build It Myself** removes the starter so you define the condition yourself and switches on the **Define With** toggle described in [Write the condition as SQL](#write-the-condition-as-sql). For a metrics stream the starter list adds **Write PromQL**.
:::

## Step 4: Check it against the last 24 hours

The **When should we alert you?** and **Who should hear about it?** sections open as soon as the condition in the first section is complete.

1. Leave **Check Every** at `10` minutes.
2. Read the **Would Have Fired** line. It replays your condition against the last 24 hours in your browser, one check per **Check Every**, and shows the result as a strip of 24 hourly cells, from **24 h ago** to **Last hour**.

**Expected result:** `Would have alerted 3 times in the last 24 h, last at HH:MM. Highest value 60, threshold 20.` The 3 checks are the three 10-minute windows of the error spike (60 errors in each). The bump (15 per window) and the stray errors stay below 20, so they do not count. The strip highlights the hour that holds the spike.

:::warning[Sample data ages]
The spike and the bump move out of the 24-hour window as time passes. If you load the data and come back the next day, **Would Have Fired** reads `Would not have alerted in the last 24 h.` Follow the four recovery steps in [Step 1](#step-1-load-the-sample-data) (delete the `shop_logs` stream, regenerate, load again) rather than lowering the threshold.
:::

If you see `Would alert on 144 of 144 checks. Likely too noisy.`, your **Where** filter is empty and the condition counts every event. Fix the filter first. See [Judge whether it is too noisy](#judge-whether-it-is-too-noisy) for what a good number looks like.

### Run Test it

**Would Have Fired** is a quick estimate made in your browser. **Test it** asks the server to evaluate the alert definition: the condition, the warning level, **Must Last**, **Keep Firing For** and **Notify At Most Every**. It does not use your destinations: the destination only changes the wording in the panel and is the target of **Send Real Test Message**. A busy stream can take a minute or more, with a running counter in the panel.

1. In the **Preview** panel, click **Test it**.

You will do this again after Step 5, when the warning level and the destination are set. With only the critical threshold set and no destination yet, the result is:

`Over the last 24 hours this would have fired 3 times (the latest at HH:MM); no destination chosen.`

**Expected result:** once the result arrives, **Would Have Fired** in the section above carries the tag `From Test it`, which means it now shows the server's answer instead of the browser's estimate.

See [Read the results](#read-the-results) for what each number and message means.

:::note[The first run can time out]
**Test it** stops after 60 seconds. On a cold stream the first run can end with `Over the last 7 hours this would have fired 3 times (...)` and `The test reached its time limit, so the 17 hours before that were not tested.` The numbers are still right for the part that ran. Click **Run again**: the second run reads from a warm cache and normally finishes within a minute, often much sooner.
:::

:::note[First run returns nothing]
If the first run reports `Your filters matched nothing in 24 hours. Check the filter values.` while the stream plainly has errors, click **Run again**. A cold stream can answer empty once.
:::

## Step 5: Add a warning level, a destination and a runbook

### Warning level

1. In **When should we alert you?**, expand **Optional Settings**. It lists **Must Last**, **Warning Level**, **Notify At Most Every**, **Keep Firing For** and, in Enterprise and Cloud, **Suppress Repeats**.
2. In the **Warning Level** row, click the empty box next to `at least` (it shows `No warning`) and type `10`. The row reads `when at least 10`. The comparison is shared with **Alert when**, so the warning value must be lower than the critical value for `at least`.

   You now have two levels: **Warning** at 10 or more errors and **Critical** at 20 or more.

3. Leave **Must Last** off, **Notify At Most Every** at `10 minutes`, **Keep Firing For** off, and **Suppress Repeats** (Enterprise and Cloud) off.

![When should we alert you with Check Every 10 minutes, Would Have Fired reporting 5 alerts, and the Optional Settings for Warning Level, Notify At Most Every and Suppress Repeats](images/add-alert-when-to-alert-v1.png)

**Expected result:** **Would Have Fired** now reads `Would have alerted 5 times in the last 24 h, last at HH:MM. Highest value 60, threshold 20.` It counts the two warning windows (15 errors each) as well as the three critical ones. The `From Test it` tag is gone, because the alert changed after the last **Test it** run. This is the screen after typing the warning value, before the second **Test it** run.

If the sample data is more than about 15 hours old this reads 3, not 5: the warning windows have left the 24-hour range.

### Destinations, runbook and warning destinations

In **Who should hear about it?**:

1. Open **Destination** and select `pager_critical`. The line under it reads `Sends to pager_critical when the alert fires.` Use the refresh icon if a destination you just created is missing. Until you choose one, the footer next to **Save** warns `Nobody will be told: firings only show in Alert history`, and the summary line under **Alert when** reads `Tells no one yet`.
2. In **Runbook URL**, type `https://wiki.example.com/runbooks/shop-errors`. The URL must start with `http://` or `https://`, have a host, contain no spaces, and be at most 2,048 characters. The link is shown as a **Runbook** button on the alert's detail page and is copied onto the on-call page when the alert pages a team (an on-call page is the notification sent to the people on call when an alert pages a team; [on-call escalation](../incidents/on-call-escalation.md) is available in Enterprise and Cloud only, so in the tutorial the **Runbook** button on the detail page is the only place the link appears). It is not added to the message a destination sends.
3. Expand **Optional Settings**. Under **Warning destinations**, select `chat_warnings`.

![Who should hear about it with the pager_critical destination, a Runbook URL, and chat_warnings under Warning destinations](images/add-alert-who-hears-v1.png)

**How routing works:** a warning-level firing goes to **Warning destinations** when you list any, and to **Destination** when you list none. A critical firing always goes to **Destination**. An alert that escalates from warning to critical reaches both lists. **Warning destinations** is shown for scheduled alerts only; a real-time alert has no warning level.

### Run Test it again

Click **Run again** in the **Dry Run** panel.

**Expected result:** `Over the last 24 hours this would have fired in 5 of 144 checks and sent 5 notifications (the latest at HH:MM).` The 144 is 24 hours divided by 10 minutes. The 5 is 3 critical windows plus 2 warning windows. **Would Have Fired** carries the tag `From Test it` again, which means the strip is showing the server result. The destinations are not part of this count: it shows how often **Notify At Most Every** lets a firing notify.

### Send a real test message

1. In the **Dry Run** panel, click **Send Real Test Message**.
2. Confirm. The dialog reads `This posts a real message, marked [TEST], to pager_critical.`

![The Dry Run panel after Step 5: fired in 5 of 144 checks, sent 5 notifications, Test message sent to pager_critical, with the Send Real Test Message and Run again buttons](images/add-alert-dry-run-v1.png)

**Expected result:** `Test message sent to pager_critical`, and your endpoint receives one request whose message is marked `[TEST]`. The button posts only to **Destination**; it never uses **Warning destinations**. If the endpoint rejects it, the panel shows `Couldn't send the test message to pager_critical` followed by the reason, for example `the server answered 404`. With no destination selected the button says `Pick a destination to send a test message`.

## Step 6: Add tags, a priority and a description

1. Click the **Advanced** tab.
2. In **Description**, type `Checkout errors are spiking. Check the payments service first.`
3. Under **Organize > Tags**, type `prod` and press Enter, then type `service:shop` and press Enter.
4. Open **Priority** and select **P2**. Priority is for sorting and routing, and does not change when the alert fires. **Not set** pages as P2.

![The Advanced tab with Message, Organize (Tags prod and service:shop, Priority list P1 to P5) and AutoResolve](images/add-alert-advanced-tab-v1.png)

Tags are lowercased, must start with a letter, may contain letters, digits and `_ - . / :`, and are limited to 200 characters each and 64 per alert. A tag such as `service:shop` has a key and a value.

## Step 7: Save and verify

1. Click **Save**.
2. You return to the alert list, in the folder you chose.

**Expected result:** `shop_error_spike` appears with **Last Outcome** `Normal` once the first scheduled check has run (the stream is quiet right now), **Priority** `P2` and the tags `prod` and `service:shop`. Click the row to open the alert: the header shows a **Runbook** button next to **Mute** and **Edit**, and **Alert History** gets one row per check, every 10 minutes, each reading `0 → Ok` with the status **Normal**.

![The detail page header of shop_error_spike with the Runbook, Mute and Edit buttons](images/add-alert-saved-detail-v1.png)

The alert stays quiet because the sample spike is hours old. A firing alert shows a level chip such as `Critical` and an **Acknowledge** button; see [The alerts list](alerts-list.md), which also shows how to make an alert fire from the sample data.

## Read the results

| What you see | What it means |
| ------------ | ------------- |
| `Would have alerted N times in the last 24 h` | N checks in the last 24 hours had a value at or beyond a threshold. It is a quick estimate made in your browser. |
| `Highest value V, threshold T` | The largest count seen in any check, next to your critical threshold. If V is far below T, the threshold is too high for this data. |
| `fired in N of M checks and sent K notifications` | **Test it**: M checks were replayed (24 h / **Check Every**), N fired, and K of them were allowed to notify. |
| `held` count | Firings suppressed because **Notify At Most Every** had not elapsed. For example `2 more firings were held by Notify at most every`; the API reports it as `held_by`. |
| `…matched in 1 check, but not for as long as Must last` | The condition held, but for fewer consecutive checks than **Must Last** needs. |
| `Tested the latest N checks only` | A very long range was cut to the 1,440 latest checks. |
| `The test reached its time limit, so the N hours before that were not tested.` | **Test it** stops after 60 seconds. The result covers the latest part only. Click **Run again**. |
| `N checks failed: reason` | The server could not search some windows. The reason follows the colon. |
| `The alert changed after this test. Run again for the new answer.` | You edited the alert after the last run. |

Three previews exist and they answer different questions:

- **Preview chart** (right): the recent counts with your threshold line. The first button shows the latest checks (12 checks of **Over** for a count alert, so `2 h` for 10 minutes; 3 checks for a real-time alert, `30 min`), and `12 h` and `24 h` show longer ranges. An organization setting can replace the first range. It uses the current form values.
- **Would Have Fired** (in the section): your condition replayed against 24 hours, in the browser. Instant, an estimate.
- **Test it** (**Dry Run**): the server replays the alert definition, including the warning level, **Must Last**, **Keep Firing For** and **Notify At Most Every**. Destinations are not part of it. Nothing is sent or saved. It is the closest answer to what saving will do.

### Judge whether it is too noisy

Compare two numbers from **Test it**: how many checks fired and how many notifications were sent, out of 144.

| Result over 24 hours | Reading |
| -------------------- | ------- |
| `fired in 0 of 144` | It never fires on this data. If you expected a firing, lower the threshold or fix the filter. |
| `fired in 3 of 144`, `sent 3 notifications` | A handful of notifications for a real problem. This is the shape you want. |
| `fired in 144 of 144`, or the form says `Likely too noisy` | The condition is always true. Fix the filter or raise the threshold. |
| `fired in 60 of 144`, `sent 6 notifications` | It fires a lot but **Notify At Most Every** keeps the messages down. Check whether people can act on 6 messages a day. |

Rule of thumb: ask how many notifications a person can act on in a day, and treat anything above that as noise to remove. A check that fires on more than about 1 in 10 checks usually means the threshold sits inside normal behaviour. To quieten an alert, in this order: raise the threshold, add **Must Last** to skip short spikes, add **Keep Firing For** to stop flapping, lengthen **Notify At Most Every**.

## Write the condition as SQL

Click **Build It Myself**, then in **Define With** choose **SQL**. The **Watch** row becomes a SQL editor with a **Function** switch for a VRL function, and **Open full editor**. **Over** reads `The query reads the last N Minutes`. **Alert when** counts the rows the query returns, for example `Critical when at least 3 rows`. **How Many Alerts** chooses **One alert** or **One per row**. Use a `HAVING` clause to alert on a value, because each returned row counts as one.

![Define With switched to SQL with the editor, the Function switch, Over and Alert when set in rows](images/add-alert-sql-define-with-v1.png)

`SELECT *` is not allowed in alerts. In SQL mode the **Advanced** tab has a **Condition** card with **Compare With > Past window**. See [Scheduled Alerts](scheduled-alerts.md#compare-with-past).

For an end-to-end SQL alert, write the same count as SQL:

```sql
SELECT count(*) AS event_count FROM "shop_logs" WHERE level = 'error' HAVING count(*) >= 20
```

Set **Over** to 10 minutes, **Alert when** to at least 1 row, and run **Test it**. You get the same 3 firings for the critical level.

## Start from the alert library

Click **Browse Alert Library** in the first section, or **Start another way** in the header and pick **Library**, to open a drawer of ready-made alerts. See [Alert Library](alert-library.md#in-form-library-drawer) for how matching works and how to apply one.

## Real-time alerts

Choose **Realtime** under **Alert Type**. The form drops the **When should we alert you?** section, so there is no **Check Every**, **Over** or **Warning Level**, and **Notify At Most Every** moves into **Who should hear about it?**. The **What to know** chip is **Each event**, and **Where** is empty until you pick a field and value.

![A real-time alert form: Each event, Where empty, Notify At Most Every, Would Have Fired and an estimate of notifications per day](images/add-realtime-alert-v1.png)

Before you add a filter, **Would Have Fired** (shown inside **Who should hear about it?**, under **Notify At Most Every**, not under the stream) reads `Would have alerted 144 times in the last 24 h`, and a line below its strip explains the estimate: `About 4,500 matching events a day. The first notifies at once, then it waits 10 minutes before the next: at most 144 notifications a day.` The **Preview** panel, which plots the last 30 minutes for a real-time alert, warns `Fires on each matching event: 73 in the last 30 minutes. Add a filter to narrow it.` Add a filter in **Where** (for example `level` is `error`) before you save, or every event notifies. The **Notify At Most Every** value is what keeps a busy stream down to 144 notifications a day. See [Real-time Alerts](real-time-alerts.md).

## Test an alert from the API

`POST /api/v2/<ORG>/alerts/evaluate` runs the same replay. Send the alert you would create inside an `alert` object. The destinations in the body are ignored, so nothing is sent.

```bash
curl -u "<USER>:<PASSWORD>" -H "Content-Type: application/json" \
  "<URL>/api/v2/<ORG>/alerts/evaluate" -d '{
  "alert": {
    "name": "shop_error_spike",
    "stream_type": "logs",
    "stream_name": "shop_logs",
    "is_real_time": false,
    "query_condition": {
      "type": "custom",
      "conditions": {
        "version": 2,
        "conditions": {
          "filterType": "group",
          "logicalOperator": "AND",
          "conditions": [
            {"filterType": "condition", "column": "level", "operator": "=", "value": "error", "logicalOperator": "AND"}
          ]
        }
      }
    },
    "trigger_condition": {
      "period": 10, "operator": ">=", "threshold": 20, "warning_threshold": 10,
      "frequency": 10, "frequency_type": "minutes", "silence": 10
    },
    "destinations": []
  }
}'
```

**Expected result:** HTTP `200` with a JSON document that has a `checks` array of 144 entries and a `summary`. Fields of a check: `time`, `window_start`, `window_end`, `state` (`quiet`, `pending` or `firing`), `fired`, `value`, `matched`, `reason` (`no_data`, `below_threshold`, `pending` or `error` on a check that did not fire), `level` (`warning` or `critical` on a firing check), `notified`, `held_by` (`notify_at_most_every`, `suppress_repeats` or `notify_on_warning_off`), `groups`, `groups_total` and `error`.

The `summary` is abbreviated here to the counts; the real object also carries `pending`, `notified_at`, `first_fired_at`, `last_fired_at`, `groups_fired` and `groups_fired_total`:

```json
{"checks": 144, "fired": 5, "notifications": 5, "held": 0, "errors": 0}
```

Errors: `400` for an invalid alert or schedule, and for an anomaly, composite or SLO alert; `403` when the caller cannot search a stream the alert reads, or lacks the right to create alerts (Enterprise); `404` when the stream does not exist. A request for more than 1,440 checks is cut to the latest 1,440 and the response says `"truncated": true`.

To replay a different range, add `times` (a list of microsecond timestamps) or `start`, `end` and `step` (microseconds) next to `alert`. A request is limited to 1,440 checks. The caller needs the right to create alerts (an Admin or Editor in an Enterprise organization with role-based access control), and the searches run with the caller's own search permissions.

To use it in a script or CI job, run the request, then check `summary.fired` against what you expect, for example fail the job when a new threshold would have fired more than a set number of times; the endpoint answers `200` whenever it could run the checks, so test the numbers, not the status code.

## Configure the settings you will tune most

| Setting (UI name) | Where | What it does | Default |
| ----------------- | ----- | ------------ | ------- |
| **Check Every** | When | How often the alert is evaluated. Minutes, or a cron expression. | 10 minutes |
| **Over** | What | How far back each check reads. | 10 minutes |
| **Must Last** | When, Optional | Fires only if the condition holds on every check for this long. | Off |
| **Warning Level** | When, Optional | A second, lower threshold that fires at warning level. | Off |
| **Notify At Most Every** | When, Optional | After it fires, how long before it notifies again while it stays firing. | 10 minutes |
| **Keep Firing For** | When, Optional | Stays firing this long after the condition clears. | Off |
| **Suppress Repeats** | When, Optional (Enterprise and Cloud) | Notifies when it starts firing or changes level, not on every check. | Off |
| **Open an incident** | Who, Optional (Enterprise and Cloud) | Opens an incident; the incident notifies people and this alert stops sending its own messages. Shown when incidents are enabled. | Off |
| **Recovery message** | Who, Optional | Sends one message when it stops firing. | Off |
| **Warning destinations** | Who, Optional | Where warning-level firings go. Falls back to **Destination** if empty. | Empty |
| **Runbook URL** | Who | Link shown on the alert and on the on-call pages it creates. | Empty |

The older labels map to the new ones as follows: **Cooldown period** is now **Notify At Most Every**, **Hold for** is **Must Last**, **Creates Incident** is **Open an incident**, **Notify on recovery** is **Recovery message**, and the critical-and-warning rows are **Alert when** and **Warning Level**.

## Troubleshoot

| Symptom | Cause and fix |
| ------- | ------------- |
| The second and third sections are locked | The form asks for a stream, then a complete condition, before it unlocks the next section. |
| `Your filters matched nothing in 24 hours. Check the filter values.` | The **Where** values match no event in the last 24 hours. Check the field and value, or click **Run again** on a cold stream. |
| `Couldn't test the alert: …` | The server could not run the test. The reason follows. If the reason is an access error, you lack permission to create alerts in the folder. Anomaly, composite and SLO alerts cannot be tested. |
| `Could not load the values. Close and open this list to try again, or type a value and press Enter to add it.` | The value list for **Where** could not be read, often because the stream search timed out. Close and reopen the list, or type the value yourself and press Enter. |
| Every check is `no_data` on the first run | A cold query cache. Click **Run again**. |
| `N checks failed: …` | Search errors on some windows, for example a timeout on a busy cluster. Run again, or shorten **Over**. |
| `Test message sent` but nothing arrives | The destination accepted the request but your endpoint dropped it. Check the destination URL, method and template. |
| `Couldn't send the test message to pager_critical` with a reason that names the SSRF guard | The URL points at a loopback or private address. Use a public URL, or on a self-hosted server set `ZO_SSRF_ALLOW_LOOPBACK=true`. |
| The result ends with `The test reached its time limit` | **Test it** stops after 60 seconds. Click **Run again**; the second run is faster. |
| The **Browse Alert Library** drawer says `None of the N ready-made alerts match your data yet` | No ready-made alert reads the fields of your streams. The button shows a count only when at least one alert matches. See [Alert Library](alert-library.md). |
| The Preview chart shows a different count than **Would Have Fired** | The chart briefly plots all events right after you enter a filter value. Wait a few seconds. |
| `Unsaved draft` on opening the form | The form kept your last unsaved draft. **Continue draft** restores it, **Start fresh** discards it. Leaving a changed form asks **Discard**, **Keep draft** or **Save**. |
| `runbook_url must start with http:// or https://` and similar | The Runbook URL is invalid. See the rules in Step 5. |

## Limits

- **Test it** replays at most 1,440 checks per run, returns at most 100 groups per check (`groups_total` keeps the real count), and stops after 60 seconds. Anomaly, composite and SLO alerts cannot be tested.
- **Test it** never sends anything and never saves anything. **Send Real Test Message** posts one real, `[TEST]`-marked message.
- **Runbook URL** is available on scheduled and real-time alerts only, 2,048 characters at most.
- Tags: 64 per alert, 200 characters each.
- **Warning Level** is available on scheduled alerts only.

## FAQ

**Does Would Have Fired send anything or change my data?** No. It reads data only.

**Why does Test it say 144 checks?** It aligns checks to the **Check Every** boundaries: 24 hours of 10-minute checks is 144. A 5-minute check gives 288.

**Does Test it honour Notify At Most Every?** Yes. That is the difference between `fired` and `sent notifications`: firings inside the quiet period are counted as held, not sent. It does not look at your destinations.

**Can I test an alert I have already saved?** Yes. Open it, click **Edit**, and use **Test it** in the **Preview** panel. The **More actions** menu of a saved alert also offers **Fire now** (runs the alert once, right now, and sends its notifications as if it had fired, so use a destination you can spare), **Clone**, **Export** and **Edit as JSON**.

**Can I test from a script?** Yes. See [Test an alert from the API](#test-an-alert-from-the-api).

## Use your own stream

Swap the sample for real data in six steps:

1. Open **New alert** and pick your own stream. Click **Show Sample** to see its field names and recent values.
2. Choose **Count events** for how many, or **Percentile** for how slow, and set **Where** to the field and value that mean trouble.
3. Set **Over** and **Check Every** to the shortest period in which a problem matters to you, usually 5 to 15 minutes.
4. Choose a threshold from your own history, not a guess. Set **Alert when** very low, read `Highest value` in **Would Have Fired**, and raise the threshold until it would have fired on the incidents you remember and on little else. Add a **Warning Level** at roughly half the critical value.
5. Run **Test it**, read [Judge whether it is too noisy](#judge-whether-it-is-too-noisy), and send a real test message to the destination you will use.
6. Save, then check **Alert History** after the first few checks.

## Clean up

Delete the objects in this order, because a destination that an alert still uses cannot be deleted:

1. **Alert.** On **Reliability > All Alerts**, open the `shop` folder, tick the checkbox of `shop_error_spike` and click **Delete** in the bar that appears (the row's **More actions** menu works too), or `DELETE /api/v2/<ORG>/alerts/<ALERT_ID>`. Also delete `shop_incident_watch` and `shop_errors_24h` if you created them from the other pages.
2. **Destinations.** On **Notification Destinations**, delete `pager_critical` and `chat_warnings`, or `DELETE /api/<ORG>/alerts/destinations/<NAME>`. While an alert still uses one, the server answers `409` with `'<name>' is used by 1 alert (<alert name>)`.
3. **Stream.** On **Data > Streams**, delete `shop_logs`, or `DELETE /api/<ORG>/streams/shop_logs?type=logs`. The server deletes a stream even when an alert still reads it, so delete the alerts first.
4. **Folder.** Delete the `shop` folder from the folder list, or `DELETE /api/v2/<ORG>/folders/alerts/<FOLDER_ID>`.

## Related

- [Scheduled Alerts](scheduled-alerts.md) and [Real-time Alerts](real-time-alerts.md)
- [The alerts list](alerts-list.md): firing counters, tag filter and list states
- [Temporary alerts](temporary-alerts.md): alerts with an end time
- [Alert Library](alert-library.md): ready-made alerts
- [Advanced Alert Configuration](advanced-alert-configuration.md): tags, priority, pending period and more
- [Alert Destinations](../../account-administration/management/alert-destinations.md)

**Need some help?**

- Join our [Community Slack](https://short.openobserve.ai/community)
- Or [Contact support](https://openobserve.ai/contact-us/)
