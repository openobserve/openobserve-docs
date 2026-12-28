---
title: Scheduled Alerts
description: "Create scheduled and SQL alerts in OpenObserve. Covers the condition builder, SQL mode, Compare with Past, suppress repeats, and advanced configuration."
---

## Create a scheduled alert

Scheduled alerts evaluate your data at regular intervals and trigger when conditions are met. This is the most common alert type.

### Prerequisites

- At least one data stream (logs, metrics, or traces) with ingested data
- At least one notification [destination](../../account-administration/management/alert-destinations.md) configured
- Appropriate permissions to create alerts

---

### Step 1: Open the alert form

1. In the left navigation, go to **Reliability > All Alerts**.
2. Click **New alert** in the top-right corner.

The form has an **Alert Rules** tab and an **Advanced** tab. **Alert Rules** is split into three sections that unlock in order: **What should we watch?**, **When should we alert you?** and **Who should hear about it?**.

![New alert form with the What should we watch section open and the When and Who sections locked](images/add-alert-empty-sections-v1.png)

:::note[Walkthrough with sample data]
[Create your first alert](create-your-first-alert.md) takes you through the whole form with sample data, expected numbers at each step, and a test of the alert before you save. This page is the reference for each setting.
:::

### Step 2: Name the alert and choose the stream

- **Alert name**: Click **Add a name** and type your own (e.g., `high_error_rate_production`). Alert names cannot contain spaces or the characters `: # ? ' " % & /`. Use underscores (`_`) instead.
- **Folder**: Use the folder selector (**Add alert in default**) to choose a folder, or create a **New Folder**
- **Alert Type**: Leave as **Scheduled** (default)
- **Stream Type**: Select **logs**, **metrics**, or **traces**
- **Stream Name**: Select the data stream to monitor

### Step 3: Define the condition

Under **What to know**, pick a starter. **Count events** is the common one; **Percentile** suits latency and other measured values, **Unusual volume** and **Compare with last week** compare against normal, and **Build It Myself** gives you the full editor. Metrics streams add **Write PromQL**.

The starter fills the rows underneath:

- **Watch**: what is measured, for example `Count of events`, or a function such as an average or percentile of a field (**total events**, **avg**, **min**, **max**, **sum**, **median**, **p50** to **p99**)
- **Where**: the filter, for example `level` is `error`. Type `field=value` and press Enter in the full editor
- **Per**: group by a field to alert separately for each value (for example per host)
- **Over**: how far back each check reads (default: 10 minutes)
- **Alert when**: the operator (`at least`, `more than`, `at most`, `fewer than`, `exactly`, `not exactly`) and the threshold

Under the rows, a summary line restates the condition, for example `Count of error events · Sends to pager_critical (Webhook) · checks every 10 min · repeats every 10 min`, and **Show Generated SQL** opens the query behind it. A hint tells you how the recent data compares with the threshold, for example `Recent checks counted 1, so at least 20 would not have fired.`

![What should we watch with Count events, level is error, over the last 10 minutes, alert when at least 20](images/add-alert-what-to-watch-v1.png)

> **Tip**: See [Alert Conditions and Filters](alert-conditions.md) for a detailed explanation of count mode vs. measure mode and all available functions.

### Step 4: Set the evaluation schedule

In **When should we alert you?**:

- **Check Every**: Enter the frequency in minutes (default: 10). You can switch to a cron expression for precise scheduling using the dropdown next to the minutes input.
- **Would Have Fired**: The form replays your condition against the last 24 hours and tells you how many checks would have fired, for example `Would have alerted 5 times in the last 24 h, last at 08:30. Highest value 60, threshold 20.` The strip underneath shows the 24 hours in hourly cells. If the line says `Likely too noisy`, raise the threshold or tighten the filter.

If **Over** is shorter than **Check Every**, the form warns that the minutes between checks are never read.

:::note[Note]
When a scheduled alert uses a cron expression, its first (and every subsequent) run is the next time that matches the cron schedule in the configured timezone. It no longer fires immediately when you create, update, or enable the alert. With a non-cron **Check Every N minutes** schedule, the alert still starts at the next interval boundary.
:::

### Step 5: Tune when it fires (optional)

Expand **Optional Settings** in **When should we alert you?**:

- **Must Last**: Fires only if the condition holds on every check for this long. See [Pending period](advanced-alert-configuration.md#pending-period-hold-before-firing).
- **Warning Level**: A second threshold that fires at warning level. See [Multi-level thresholds](advanced-alert-configuration.md#multi-level-thresholds).
- **Notify At Most Every**: Minimum time between repeated notifications while the alert stays firing (default: 10 minutes).
- **Keep Firing For**: Keeps the alert firing for this long after the condition clears. Off recovers at once.
- **Suppress Repeats**: Notify once when the alert starts firing or changes level, instead of on every evaluation. Enterprise and Cloud only. See [Suppress repeats](#suppress-repeats).

![When should we alert you with Check Every, Would Have Fired and the Optional Settings](images/add-alert-when-to-alert-v1.png)

### Step 6: Choose who to tell

In **Who should hear about it?**:

- **Destination**: Select one or more notification destinations. Click the refresh icon to reload, **New destination** to create one, or **New workflow** (Enterprise) to start a workflow.
- **Runbook URL**: Optional link shown as a **Runbook** button on the alert and on the on-call pages it creates. It must start with `http://` or `https://`.
- **Optional Settings > Open an incident**: Toggle on to automatically create an incident when the alert triggers; the incident notifies people and this alert stops sending its own messages. Shown only when [incidents](../incidents/index.md) are enabled.
- **Optional Settings > Recovery message**: Send one message to the destinations when the alert stops firing.
- **Optional Settings > Warning destinations**: Where warning-level firings go. Empty means they go to **Destination**.

![Who should hear about it with a destination, a Runbook URL and Warning destinations](images/add-alert-who-hears-v1.png)

### Step 7: Test and save

Click **Test it** in the **Preview** panel to replay the alert (condition, warning level, **Must Last**, **Keep Firing For** and **Notify At Most Every**) over the last 24 hours without sending anything. It does not use your destinations. Click **Send Real Test Message** to post one `[TEST]` message to the destination. Then click **Save** at the bottom. OpenObserve validates all fields before saving. If validation fails, a red error indicator appears on the tab that contains the issue. See [Create your first alert](create-your-first-alert.md#step-4-check-it-against-the-last-24-hours).

---

## Create a SQL alert

For complex queries that go beyond the visual builder, use SQL mode.

### Step 1: Switch to SQL mode

After choosing the stream, click **Build It Myself**. A **Define With** switch appears with **Filters** and **SQL**. Choose **SQL**.

![Define With set to SQL with the SQL editor, the Function switch, Over and Alert when in rows](images/add-alert-sql-define-with-v1.png)

### Step 2: Write the query

Enter a SQL query in the inline editor, or click **Open full editor** for a full-screen editing experience with:

- A field browser on the left for reference
- AI assistance for query suggestions
- Query results preview on the right

The **Function** switch above the editor adds a VRL function that post-processes the rows.

:::warning[Warning]
Queries using `SELECT *` are not allowed for scheduled alerts. Specify the columns you need.
:::

### Step 3: Set the threshold

Below the SQL editor, configure:

- **Over**: `The query reads the last N Minutes`, the window each check covers
- **Alert when**: the operator and the number of rows the query returns, for example `at least 3 rows`. Each returned row counts once, so filter with `HAVING` to alert on a value.
- **Check Every**: Evaluation interval in the **When should we alert you?** section
- **How Many Alerts**: **One alert** for the whole result, or **One per row** for a per-group alert

### Step 4: Complete settings and save

Complete **Check Every**, **Destination** and the optional settings as above, run **Test it**, and click **Save**.

---

## Configure advanced settings

The **Advanced** tab provides additional options for scheduled alerts. Click **Advanced** next to the **Alert Rules** tab.

![Advanced tab with Message (template, row template, variables, description), Organize (tags, priority, on-call team) and AutoResolve](images/add-alert-advanced-tab-v1.png)

The **Advanced** tab has **Message**, **Organize** and **AutoResolve** groups. In SQL mode it also has a **Condition** group with **Compare With**, described next.

### Compare with past

Compare current evaluations against historical data to detect relative changes rather than absolute thresholds.

The Multi-window Selector lets you compare current data with historical data in scheduled alerts. Instead of alerting on absolute thresholds, you can detect relative changes — like a 5% increase in errors compared to the same time yesterday.

#### Why use multi-window comparison

A single data point rarely tells you if something is wrong. If your system sees 200 checkout retries in the last 30 minutes, that could be normal or a serious spike — it depends on what the same period usually looks like.

The Multi-window Selector automates this comparison by:

- Defining the time window to monitor (e.g., last 30 minutes)
- Selecting one or more past windows to compare against (e.g., 1 day ago)
- Writing VRL logic that compares windows and detects meaningful changes

You can apply this to logs, metrics, or traces.

#### Key concepts

**Period**: The length of each window. If the period is 30 minutes, the alert evaluates 30 minutes of data each run.

**Window**: Applies the period at different points in time:

- **Current window**: The last 30 minutes
- **Past window (1 day ago)**: The same 30-minute range from yesterday

**Frequency**: How often the alert runs. If frequency is 30 minutes with a 30-minute period and a 1-day-ago past window:

| Run time | Current window | Past window |
|----------|---------------|-------------|
| 10:30 AM | 10:00–10:30 AM today | 10:00–10:30 AM yesterday |
| 11:00 AM | 10:30–11:00 AM today | 10:30–11:00 AM yesterday |

#### How it works

When a scheduled alert with Multi-window Selector runs:

1. The scheduler executes your SQL query for each window (current + past windows)
2. Results are passed to your VRL function for comparison
3. The VRL output is checked against your threshold condition
4. If the condition is met, a notification is sent

#### Step-by-step setup

##### Access the Multi-window Selector

For new alerts:

1. Go to **Reliability > All Alerts** and click **New alert**
2. Choose the stream type and stream name, with **Alert Type** set to **Scheduled**
3. Click **Build It Myself**, then choose **SQL** under **Define With**
4. Click the **Advanced** tab. The **Condition** group holds **Compare With**, with a **+ Past window** button

![Compare with Past section with the current window and a reference window set to 1 day ago](../../../images/multi-window-period-v2.png)

For existing alerts, click **Edit** (pencil icon) in the alert's **Actions** column, then go to the **Advanced** tab.

![Editing an existing SQL alert on the Advanced tab, with the Compare with Past section](../../../images/multi-window-in-existing-alerts-v2.png)

##### Step 1: Write the SQL query

Write a SQL query that returns the data you want to compare. Use the Logs page to test your query first.

```sql
SELECT 
  histogram(_timestamp, '15 minutes') AS time_s,
  COUNT(_timestamp) AS cnt
FROM 
  "openobserve_app_analytics_log_stream"
WHERE 
  pdata_dr_level1_level2_level3_level4_level5_level6_level7_retry > 0
  AND eventtype = 'purchase'
GROUP BY 
  time_s
```

![SQL editor with a 15-minute histogram count query](../../../images/multi-window-sql-editor-v2.png)

##### Step 2: Define the period

Set the time range to evaluate per run (e.g., last 30 minutes) in the **Compare With** card on the Advanced tab.

![Compare with Past section with a reference window of 1 day ago](../../../images/multi-window-period-v2.png)

##### Step 3: Add a comparison window

Click **+ Past window** and select the historical window to compare against (e.g., 1 day ago).

The scheduler will run two queries at runtime:

1. Current window (e.g., 9:30–10:00 AM today)
2. Past window (e.g., 9:30–10:00 AM yesterday)

##### Step 4: Write the VRL function

Click the function toggle in the SQL editor to write VRL logic that compares the windows.

:::warning[Warning]
Always start your VRL function with `#ResultArray#` when using Multi-window Selector. This ensures your function receives a multi-dimensional array where `result[0]` = current window and `result[1]` = past window.
:::

**VRL function example** — alert if purchase retries increased by more than 5%:

```
#ResultArray#

prev_data = []
curr_data = []
res = []
result = array!(.)

if length(result) >= 2 {
    today_data = result[0]
    yesterday_data = result[1]

    cnt_yesterday = 0.0
    cnt_today = 0.0

    for_each(array!(yesterday_data)) -> |index, p_value| {
        cnt_yesterday, err = cnt_yesterday + p_value.cnt
    }

    for_each(array!(today_data)) -> |index, p_value| {
        cnt_today, err = cnt_today + p_value.cnt
    }

    if cnt_yesterday > 0.0 {
        diff = cnt_today - cnt_yesterday
        diff_percentage, err = (diff) * 100.0 / cnt_yesterday

        if diff_percentage > 5.0 {
            diff_data = { 
                "diff": diff,
                "diff_percentage": diff_percentage
            }
            temp = []
            temp = push(temp, diff_data)
            res = push(res, temp)
        }
    }
}

. = res
.
```

![SQL editor next to the VRL editor holding a function that starts with #ResultArray#](../../../images/multi-window-vrl-editor-v2.png)

The VRL function outputs an empty array if the increase is 5% or less, or a non-empty array with the diff data if it exceeds 5%.

##### Step 5: Set the threshold

Set **Alert when** to `at least` `1` `rows`. In SQL mode this row counts the rows the query (after the function) returns, so it triggers when the VRL output is non-empty (meaning the condition was met).

##### Step 6: Set the frequency

Define how often the alert runs (e.g., every 30 minutes).

![Check every set to 30 minutes with the threshold of one returned row (screenshot from the earlier form, where the row was labelled Alert if No. of events >= 1)](../../../images/multi-window-frequency-v2.png)

##### Step 7: Configure destination and save

Select a destination, optionally add a row template with fields from your VRL output (e.g., `{{ diff_percentage }}`), and click **Save**.

![Destination picker with a webhook destination selected (screenshot from the earlier form; in the current form the picker is in the Who should hear about it? section)](../../../images/multi-window-add-destination-v2.png)

#### FAQ

**Does the period control the window length?**

Yes. Every window — current and past — uses the same duration defined by the period.

**Does the scheduler run multiple queries within one window?**

No. It runs one query per window. Frequency controls *when* the queries run; period controls *what time range* each query covers.

**What happens without `#ResultArray#` in the VRL function?**

The VRL function receives a flat array with all results mixed together. You cannot distinguish current from past window data.

### Additional settings

- **Message Template**: Select a custom notification template to override the destination's template
- **Variables**: Add key-value pairs available in notification templates with **Add a variable**
- **Description**: Free-text description for the alert
- **Row Template**: Customize the format of individual data rows in notifications. Toggle between **String** and **JSON** template types
- **Priority**, **Tags**, and **On-call team**: Triage metadata. See [Advanced Alert Configuration](advanced-alert-configuration.md#alert-priority). **On-call team** appears only when on-call is enabled.

---

## Suppress repeats

By default, an alert that keeps firing notifies again after each **Notify At Most Every** interval. To notify once per state change instead, turn on **Suppress Repeats** in the **Optional Settings** of **When should we alert you?** on the **Alert Rules** tab. Its help text reads: "Notifies only when it starts firing or changes level; no repeats while it stays firing."

With the switch on:

- The alert notifies when it starts firing and when its level changes, for example from warning to critical.
- Repeat notifications at the same level are withheld. After the alert recovers, the next firing notifies again.
- An alert that fires separately per group applies the same rule to each group.
- Withheld notifications show **Suppressed as a repeat** in the **Suppression** column of the alert history.

:::note[Note]
**Suppress Repeats** is available only in OpenObserve Enterprise and Cloud, and only for scheduled alerts. It is off by default.
:::

---

## Edit an existing alert

1. Go to **Reliability > All Alerts**.
2. Click **Edit** (pencil icon) in the alert's **Actions** column. Clicking the row instead opens the alert's detail page, which also has an **Edit** button.
3. Modify any fields. Note that **Stream Type**, **Stream Name**, and **Alert Type** are read-only for existing alerts.
4. Click **Save** to apply changes.

---

## Best practices

- Start with a generous threshold and tune it down once you understand your data patterns. This prevents alert fatigue from overly sensitive conditions.
- Use **Group by** fields in measure mode to create per-dimension alerts (e.g., per host) instead of creating separate alerts for each dimension.
- Set **Notify At Most Every** to at least 10 minutes to avoid notification storms during sustained incidents.
- Turn on **Suppress Repeats** for alerts that stay firing for long periods, so each state change notifies only once.
- Add a meaningful **Description** so on-call engineers understand the alert's purpose without investigating the configuration.
- Use **Compare with Past** for alerts where relative change matters more than absolute values.

---

## Troubleshooting

### Alert not triggering

**Problem**: The alert does not fire when expected.

**Solution**:

1. Run **Test it** in the **Preview** panel. It shows how often the alert would have fired in the last 24 hours, and why not (`no_data`, below threshold, held by **Must Last**).
2. Verify the **Stream Name** has recent data within the look back window.
3. Confirm **Over** covers enough data.
4. Check that the **Threshold** value is appropriate for your data volume.
5. Ensure the alert is not paused: the **Status** column shows its state, and the pause/start button in the **Actions** column resumes it.

### Too many notifications

**Problem**: The alert fires too frequently, causing notification fatigue.

**Solution**:

1. Increase **Notify At Most Every** to reduce notification frequency.
2. Raise the **Threshold** value to only alert on more significant conditions.
3. Turn on **Suppress Repeats** in **Optional Settings** (Enterprise and Cloud).
4. Add more specific **Filters** to narrow the data the alert evaluates.

### Validation errors when saving

**Problem**: Clicking **Save** shows errors or red indicators on tabs.

**Solution**:

1. Check the tab with the red error indicator.
2. Ensure all required fields are filled: alert name, stream type, stream name, and a complete condition.
3. For SQL mode, verify the query does not use `SELECT *`.
4. Ensure the threshold value is greater than 0.

### Destination not appearing

**Problem**: A configured destination does not show in the dropdown.

**Solution**:

1. Click the **refresh** icon next to the destination dropdown.
2. Verify the destination exists on the **Notification Destinations** tab of the Alerts page.
3. Click **New destination** to create one directly from the alert form.