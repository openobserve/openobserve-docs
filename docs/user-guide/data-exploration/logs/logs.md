---
title: Logs in OpenObserve
metaTitle: Run Your First Log Search in OpenObserve
description: "Run your first log search in OpenObserve: search one stream or several at once, use non-SQL and SQL mode, VRL, and saved views."
---

# Logs in OpenObserve

This page explains how to run your first log search in OpenObserve, set a time range, execute a query, apply VRL transformations, adjust display settings, and save or export the results. It also explains how to search several streams at once, which merges their records into one list ordered by time, and how to find a stream by one of its fields when you do not know which stream holds your data (Search by field, not in a release yet).

:::note[Before you begin]
Make sure you have the required access to use the **Logs** page. Ensure that at least one stream with data is available in your organization. Learn more about [streams](../../data-processing/streams/streams-in-openobserve.md).
:::

**Editions and versions for the multi-stream features**

| Feature | Editions | First version |
|---|---|---|
| Ticking several streams, the `_stream_name` column and filtering on it | Open Source, Enterprise, Cloud | 1.1.0 |
| Search Around from a multi-stream list | Open Source, Enterprise, Cloud | 1.1.0 |
| Full search-term highlighting (functions beyond `match_all`) | Open Source, Enterprise, Cloud | 1.1.0 |
| **Internal streams** group and **Hide** in the stream selector | Open Source, Enterprise, Cloud | 1.2.0 |
| [Search by field](#search-by-field-without-choosing-a-stream) | Open Source, Enterprise, Cloud | Not in a release yet |
| Matching fields through a [semantic field group](../../account-administration/management/correlation-settings.md#custom-semantic-field-groups) | Enterprise, Cloud | 0.91.0 |

No edition check applies to these features except the semantic field group. These docs do not say which version OpenObserve Cloud runs, so check **Help** > **About** for your version.

:::note[Start here for multi-stream]
**Search by field is not in a release yet.** On a released build, skip step 3 and the sections about it.

**SQL Mode off** means the editor holds only a filter such as `level = 'error'`, not a full `SELECT`. Check it under **More** > **Set Once** > **SQL Mode** (see [Use the Query Editor](#use-the-query-editor)).

1. [Tick the streams](#tick-several-streams) first. Ticking or unticking a stream resets the query editor and loses any filter you typed, so type your filter after you tick.
2. Leave **SQL Mode** off, type one filter and click **Run query**. You should see a `_stream_name` column and, in the field list, a **Common fields** group (the fields that two or more of the ticked streams share).
3. To find a stream by a field instead (not in a release yet), untick every stream. The **Logs** page may already have ticked one for you when it opens, and the [Search by field](#search-by-field-without-choosing-a-stream) card stays hidden until you untick it.

To see the numbers you should get, follow the [worked example](#worked-example-follow-one-request-across-three-streams). If something looks wrong, go to [Troubleshoot Multi-Stream Search](#troubleshoot-multi-stream-search). To check your version, click the **Help** icon in the top bar and choose **About**.
:::

**In this page, the multi-stream sections:** [Choose Streams](#choose-streams) | [Search Several Streams at Once](#search-several-streams-at-once) | [Search by Field](#search-by-field-without-choosing-a-stream) (not in a release yet) | [Worked Example](#worked-example-follow-one-request-across-three-streams) | [Highlighted Search Terms](#highlighted-search-terms) | [Keep Multi-Stream Searches Fast](#keep-multi-stream-searches-fast) | [Troubleshoot](#troubleshoot-multi-stream-search) | [Limits and Notes](#multi-stream-limits-and-notes) | [FAQ](#faq)

## Get Started with Logs
To start using the **Logs** page:

1. Select the **organization** from the dropdown at the top.
2. In the **Logs** page, choose a log stream using the stream selector. A stream may already be ticked when the page opens; keep it, tick another, or untick it. To search several streams at once, or to find a stream by one of its fields, see [Choose Streams](#choose-streams), [Search Several Streams at Once](#search-several-streams-at-once) and [Search by Field Without Choosing a Stream](#search-by-field-without-choosing-a-stream) (not in a release yet). Tick the streams before you type a filter, because changing the ticked streams resets the query editor.
3. Set the time range using the time range selector.
4. Click **Run query** to view the logs for the selected time range.

![Logs page with search results for the past hour](../../../images/log-search-basic-v2.png)

This is the minimum setup required to explore log data for the selected time range. 


## Choose Streams

:::note[Availability]
Choosing streams, multi-stream search, search by field (not in a release yet) and term highlighting work in Open Source, Enterprise and Cloud editions. The one exception is matching fields through a [semantic field group](../../account-administration/management/correlation-settings.md#custom-semantic-field-groups) (a named set of field names that mean the same thing in different streams, such as `deployment` and `k8s.deployment.name`), which needs Enterprise or Cloud (see [Filters on fields that not every stream has](#filters-on-fields-that-not-every-stream-has)).

An older version may lack some of these features. The editions and versions table near the top of this page lists the first version of each feature. Search by field is not in a release yet.
:::

Pick one stream to search it on its own. Tick two or more to search them together: OpenObserve runs your filter on each ticked stream and returns one list, newest first, so you can follow a request across services with one filter instead of repeating the search stream by stream. If you do not know which stream holds your data, tick the streams you care about and [type the value as plain text](#find-a-value-when-you-do-not-know-the-stream-or-field), or use [Search by field](#search-by-field-without-choosing-a-stream) (not in a release yet).

| You know | Use |
|---|---|
| The one stream | Pick it in the stream selector and search it. |
| Several streams, for example `app_logs` and `nginx`, and you want one time-ordered list with one filter | [Tick the streams](#tick-several-streams) and run a [multi-stream search](#search-several-streams-at-once). |
| A field name or a value, but not the stream | [Tick streams and type the value as plain text](#find-a-value-when-you-do-not-know-the-stream-or-field), or use [Search by field](#search-by-field-without-choosing-a-stream) (not in a release yet). Plain text is searched in each stream's full-text fields (the fields indexed for free-text search, such as `message`). |

### Tick several streams
The stream selector lists a checkbox for every stream. Click a stream's checkbox to tick it together with the streams already selected. Click the rest of the row to select only that stream. The bar at the bottom of the selector shows these two ways to click (**Multi select** and **Single select**); it is a hint, not a switch.

![Stream selector with three streams ticked by checkbox, showing a +2 more chip and the Multi select and Single select hint bar](images/logs-stream-picker-internal-streams.png)

:::warning
Changing the ticked streams resets the query editor, even if it already holds a query. Tick the streams first, then type your filter.
:::

After you tick a second stream:

- The selector shows as many stream chips as fit its width, followed by a **+N more** chip for the rest. With two streams ticked in a narrow selector you may see one chip and **+1 more**. Hover over the chip to see every ticked stream.
- The field list on the left shows fields found in two or more of the ticked streams under **Common fields**, and the other fields under the name of the stream that holds them.
- Click **Run query**. With **SQL Mode** off, the results gain a `_stream_name` column that names the stream of each record. See [Search Several Streams at Once](#search-several-streams-at-once).

You should now see a **+N more** chip (or all stream names, if they fit), a **Common fields** group in the field list (fields that two or more of the ticked streams share), and, after you run the query, a `_stream_name` column.

To clear the selection, untick every ticked stream. The selector has no clear button and no select-all. When nothing is ticked, the selector shows the placeholder **Select Stream** and the page shows the **Search by field** card. To tick many streams in one step, use **Select all** in [Search by field](#search-by-field-without-choosing-a-stream) (not in a release yet). Until then, tick each stream one at a time. Every ticked stream adds work to the search, so tick only what you need; see [Keep multi-stream searches fast](#keep-multi-stream-searches-fast) and [Multi-Stream Limits and Notes](#multi-stream-limits-and-notes).

### Internal streams
The stream selector lists your own streams first. Streams that OpenObserve itself creates for its own features, such as `triggers`, `usage` and any stream whose name starts with `_o2_`, are listed last under an **Internal streams** header that shows how many there are. A few of them, such as `_rumdata`, `_rumlog` and `synthetics_*`, hold data from your own monitored apps and synthetic checks; they are grouped as internal by name only.

![Stream selector with user streams first and the Internal streams group last, with a Hide action](images/logs-stream-picker-internal-streams.png)

Internal streams are shown by default. Click **Hide** on the **Internal streams** header to remove those streams from the list. The header stays and shows how many streams are hidden, with a **Show** action to bring them back. To check it worked, compare the number on the header before and after: if the header read **Internal streams · 4** before you clicked **Hide**, it reads **Internal streams · 4 hidden** after, and none of those four names is in the list.

![Stream selector with the Internal streams group collapsed to a hidden count and a Show action](images/logs-stream-picker-internal-streams-hidden.png)

- The setting is saved in your browser for your user and organization, so it survives a reload and is shared by your open tabs. The same setting is used by the stream selector on the [**Drill down**](insights.md) view and by the stream pickers on the Traces page, including its Drill down and metrics views, so hiding internal streams in one place hides them in the others. There is no organization-wide setting, so every user starts with internal streams shown.
- An internal stream that is already selected stays in the list while internal streams are hidden.
- When you type in the selector's search box while internal streams are hidden, the header shows how many hidden streams match, for example **1 hidden match**. Click **Show** to list them.
- Hiding only changes the list. It does not change which streams exist or who can read them. A hidden stream is still on the **Streams** page, and you can still query it by typing its name in a SQL query, for example `SELECT * FROM "_rumdata"`. A few internal streams that belong to other features, such as alert calibration records and AutoResolve runs, refuse a search from the **Logs** page and show a message such as **Alert calibration records can't be searched here**.

**Which streams are internal.** OpenObserve decides by stream name, never by who created the stream. A stream is internal when its name starts with `_o2_`, or when its name is on this list:

| Internal in | Stream names |
|---|---|
| Every organization | `usage`, `triggers`, `_agent_signals`, `_redaction_evidence`, `_evaluator`, `_llm_scores`, `_llm_experiment`, `_anomalies`, `_rumdata`, `_rumlog`, `_sessionreplay`, `synthetics_results`, `synthetics_step_results`, `slo_slices` |
| The `_meta` organization only | `audit`, `stats`, `errors`, `data_retention_usage`, `cloud_events`, `self_profiles`, `auto_investigate_decisions` |

In every other organization a stream of yours named `errors` or `audit` is an ordinary stream, and a stream with any other name, including one that starts with an underscore such as `_myapp`, is never marked internal.

To search `audit`, switch to the `_meta` organization (if your user can open it), click **Show** on the **Internal streams** header and tick `audit` in the selector. Audit records exist only where [Audit Trail](../../account-administration/management/audit-trail.md) is available (Enterprise).

## Use the Query Editor
The **Query Editor** allows you to define filters, expressions, and transformations on your log data.

The editor has two modes, non-SQL mode and SQL mode. Switch between them with **SQL Mode** in the **More** menu, under **Set Once**. Select **Pin to toolbar** next to it to keep the switch on the toolbar. The editor also turns SQL mode on by itself when you type a `SELECT` statement for an existing stream, and turns it off when you remove the `SELECT`.

SQL mode is off by default. To tell which mode is active, open **More** and look at the **SQL Mode** switch under **Set Once** (or at the toolbar switch if you pinned it), or look at the editor: in SQL mode it holds a full `SELECT` statement, and in non-SQL mode it holds only a filter such as `level = 'error'`.

![More menu with the SQL Mode switch under Set Once](../../../images/logs-query-mode-toggle-v2.png)

**Non-SQL mode**: When SQL mode is off. Use this mode to apply filters, functions such as `match_all`, or other field-based conditions without writing full SQL. Learn more about [SQL functions](../../../reference/sql-functions/index.md).

![Logs query non-SQL mode](../../../images/logs-query-non-sql-mode-v2.png)

**SQL mode**: When SQL mode is on. It enables full SQL syntax. You can write complete SQL queries to control the selection, filtering, and ordering of log records.

For example,

```sql
SELECT * FROM "default" where k8s_namespace_name = 'openobserve'
```

![Logs query SQL mode](../../../images/logs-query-sql-mode-v2.png)

Switching between these modes updates the behavior and syntax of the query editor. With several streams ticked, the two modes behave differently; see [SQL mode with several streams](#sql-mode-with-several-streams).

### Query error handling
If a query references a field that does not exist in the stream, the results area shows a **Field not found** error state. If a query calls a function that is not defined, the error state shows **Function not defined**. In both cases the editor underlines the unknown name. Select **Show details** to view additional information from the server, such as the list of valid field names, and use **Copy error details** to copy the full error. When AI features are enabled, use **Ask AI to fix my query** to send the query and the error to Autobot for a correction.


## Set Time Range
Click the time range selector to define a time window for your query:

1. Choose a relative range such as **Past 1 Hour** or **Past 7 Days**, or open the **Absolute** tab and pick a range in the calendar.
2. The Logs page applies the new range as soon as you select it.

Use the arrow buttons on either side of the picker to move the range one step back or forward.

**Relative:**

![Logs time-range selector relative](../../../images/logs-time-range-selector-relative-v2.png)

**Absolute:**

![Logs time-range selector absolute](../../../images/logs-time-range-selector-absolute-v2.png)

This setting limits the query to logs that fall within the selected time range, which helps reduce the amount of data scanned and improves query speed.

### Copy and Paste Time Ranges

The time range picker includes **Copy** and **Paste** buttons so you can transfer a time range between browser tabs, share it with a teammate, or reuse a saved time window.

<kbd>
![date time picker with copy and paste buttons](images/date-time-picker-copy-paste-1.png)
</kbd>

**Copy a time range**

Click the **Copy** (content-copy) icon in the time range picker toolbar. The selected range is copied to your clipboard as a JSON object containing start and end epoch timestamps in microseconds, which avoids any timezone ambiguity when pasted.

**Paste a time range**

Click the **Paste** (content-paste) icon. If your clipboard contains a valid date range, the picker switches to the **Absolute** tab and applies it. Supported paste formats include:

| Format | Example |
|--------|---------|
| **Copy-emitted JSON** | `{"start_date":1721557986000000,"end_date":1721565186000000}` |
| **ISO 8601 range** | `2026-07-21T13:33:06Z - 2026-07-21T15:33:06Z` |
| **Human log format** | `Jul 21, 2026 13:33:06.000 +0000 - Jul 21, 2026 15:33:06.000 +0000` |
| **Absolute date range** | `2026/07/21 13:33:06 - 2026/07/21 15:33:06` |
| **Epoch timestamps** | `1721557986000000 - 1721565186000000` (µs, ms, or seconds) |

You can also paste a **single date-time value** (any of the above formats without the ` - second_value` part). The picker applies it to whichever side of the current range it sits closer to and adjusts the start or end accordingly.

If the pasted text cannot be parsed, an error toast appears with the message **Could not parse date range**.

## View and Explore Logs
After the query runs successfully, the results table shows all log entries that match the selected stream, time range, and query conditions.

Click a row to open the **Source Details** panel for that record. The panel opens on the **JSON** tab, which shows the raw record, or on the last of **JSON** and **Table** you used. Switch to the **Table** tab to list the record's fields and values. Drag a tab to reorder the tab bar; the order is saved in the browser. In Enterprise Edition, the panel also shows correlated **Logs**, **Metrics**, and **Traces** tabs when telemetry correlation is enabled. See [Correlation Settings](../../account-administration/management/correlation-settings.md). When several streams are ticked, the **JSON** tab does not offer the **Flattened** and **Original** switch and does not fetch the original record.

![Logs view row](../../../images/logs-view-row-v2.png)

## Search Several Streams at Once
Tick two or more streams in the [stream selector](#tick-several-streams) and run the query in non-SQL mode, which means the **SQL Mode** switch is off and the editor holds only a filter (see [Use the Query Editor](#use-the-query-editor)). OpenObserve searches each ticked stream with your filter and merges the results into one list, newest first. It sends one query to the server, with one `SELECT` per searched stream joined by `UNION ALL BY NAME` and ordered by `_timestamp` descending. Streams that your filter skips (see [Filters on fields that not every stream has](#filters-on-fields-that-not-every-stream-has)) get no `SELECT`; when only one stream is left, the query is a single `SELECT` with no `UNION` and no added `ORDER BY`, and the rows still carry `_stream_name`. In non-SQL mode you do not write that `UNION` yourself. Non-SQL mode does not accept a `LIMIT` clause at all, with one stream or several: it shows an error if you add one. With several streams ticked there is no histogram; see [Multi-Stream Limits and Notes](#multi-stream-limits-and-notes).

![Results from three streams in one list with a _stream_name column naming the source stream](images/logs-multistream-stream-name-column.png)

- **`_stream_name` column**: Shown when two or more streams are ticked and SQL mode is off. It names the stream each record came from, and you can close it like any other column. A closed `_stream_name` column comes back the next time the results table is rebuilt, which happens when you run the query again; there is no column picker entry for it, so to get it back, click **Run query**. The search adds the field only in non-SQL mode, and it is not part of any stream's schema. It also appears in **Source Details**. In SQL mode the column appears only when the query returns `_stream_name`, and [Search Around](search-around.md#search-around-with-several-streams-selected) needs that column to run.
- **Field list**: Fields found in two or more of the ticked streams are listed under **Common fields**. Fields found in only one stream are listed under that stream's name.
- **Quick Mode**: Quick Mode (**More** > **Set Once** > **Quick Mode**) limits the query to the fields you mark as Interesting Fields. When it is on, each `SELECT` in the generated query lists only the interesting fields that its stream has instead of `*`; a stream with none of them still uses `*`. See [Quick Mode and Interesting Fields](quickmode.md).

### Find a value when you do not know the stream or field
This is what works on a released build today. There is no select-all in the stream selector, so tick the streams you care about one by one, leave SQL mode off, type the value as plain text and run the query.

:::warning
Plain text does not find an ID in a field that is not a full-text field. An ID such as a `trace_id` is usually not in a full-text field, so typing it as plain text finds nothing. An ID stored in another field needs the field name, for example `trace_id = 'abc123'`. [Search by field](#search-by-field-without-choosing-a-stream) (not in a release yet) takes the field name too.
:::

**Which field holds my ID?** On a released build, find the field name first:

1. Tick the candidate streams in the stream selector.
2. Read the field list on the left. With two or more streams ticked, it shows a **Common fields** group (fields that two or more of the ticked streams share), then one group for each stream with the fields that only that stream has. If a field such as `trace_id` is in **Common fields**, you can filter on it across those streams. If it sits only under one stream's group, only that stream has it.
3. To narrow a long list, type part of a field name in the **Search fields** box above the list. The box matches field names only, not values, and ignores upper and lower case. Groups with no matching field are hidden.
4. Or open the stream's schema: go to **Streams**, select the **Stream Detail** icon in the **Actions** column and open **Schema Settings** (see [Schema Settings](../../data-processing/streams/stream-details.md#schema-settings)). This lists the fields of one stream with their types.

The lists are built from each stream's schema, so a stream that has never received data shows no fields. Once you know the field name, filter on it as in the field route below.

To find everything that mentions a value such as `declined` without knowing where it is, use one of these routes:

- **Plain text across streams.** Tick the streams in the selector (click each one), leave SQL mode off, type `declined` in the editor with no field name, and run the query. OpenObserve searches the full-text fields of every ticked stream. A stream's full-text fields are the fields whose **Index Type** is set to **Full text search** in the stream's schema settings (see [Full text search](../../data-processing/streams/data-type-and-index-type-in-streams.md#full-text-search)), plus the organization's default full-text fields and `_all_values` when the stream indexes all values. By default the organization's default fields are `log`, `message`, `msg`, `content`, `data`, `body`, `json`, `error`, `llm_input` and `llm_output`, so a word in a `message` field is found with no setup (an administrator can turn the defaults off with `ZO_FEATURE_DEFAULT_INDEX_FIELDS_ENABLED=false` or add fields with `ZO_FEATURE_FULLTEXT_EXTRA_FIELDS`; see [environment variables](../../../administration/configuration/environment-variables.md)). A stream with no full-text fields is skipped and a notice says so; see [Filters on fields that not every stream has](#filters-on-fields-that-not-every-stream-has).
- **A field you know.** Filter on the field name in each ticked stream, for example `trace_id = 'abc123'`. Streams without the field are skipped, with a notice. [Search by field](#search-by-field-without-choosing-a-stream) (not in a release yet) does this from a dialog: pick a field such as `trace_id`, enter the value, and use **Select all** to search every stream that has the field.
- **SQL with `match_all`.** If you prefer SQL, tick the streams, turn SQL mode on, and the editor holds one `SELECT` per stream. Add `WHERE match_all('declined')` to each one, for example `SELECT * FROM "checkout_logs" WHERE match_all('declined') UNION ALL BY NAME SELECT * FROM "payments_logs" WHERE match_all('declined')`. `match_all` searches the same full-text fields as plain text, so it also finds nothing for an ID in another field; for that, use `WHERE trace_id = 'abc123'` in each `SELECT`. In the worked example, the `match_all('declined')` query over the three streams returns 2 records.

### Filter by source stream
In non-SQL mode, filter on `_stream_name` like any other field:

```sql
_stream_name = 'checkout_logs'
```

OpenObserve applies the condition to each stream's own search, so it keeps the records of the named stream. The condition can use `=`, `!=`, `IN (...)`, `NOT (...)`, and `AND` and `OR` with other conditions, for example:

```sql
level = 'error' AND _stream_name IN ('checkout_logs', 'payments_logs')
```

Or, to keep everything except one stream:

```sql
level = 'error' AND NOT (_stream_name = 'cart_logs')
```

This filter works only with two or more streams ticked and SQL mode off. In SQL mode the condition is added to the `SELECT` as written, and no table has a `_stream_name` column, so this filter and **Include** and **Exclude** on it do not filter by source stream. With one stream ticked, the condition is sent to the server as typed and fails the same way. In both cases the results area shows the error title **Field not found** with the text **Your query references one or more fields that do not exist in this stream.** With two or more streams ticked and SQL mode off the filter works and shows no error. To filter by stream in SQL mode, name the stream in the `FROM` clause.

In non-SQL mode you can also open **Source Details**, switch to the **Table** tab, open the menu next to the `_stream_name` value, and choose **Include** or **Exclude**. OpenObserve adds `_stream_name = '<stream>'` or `_stream_name != '<stream>'` to your query. If the query already has a condition on `_stream_name`, the new one replaces it.

![Source Details Table tab with the Include and Exclude menu open on the _stream_name value](images/logs-stream-name-include-exclude.png)

### Filters on fields that not every stream has
When your filter uses a field that is missing from some of the ticked streams, OpenObserve does not search those streams and shows a notice such as **One or more filter fields do not exist in "cart_logs, payments_logs", hence no search is performed in the mentioned stream.** The other streams are still searched. If none of the ticked streams has the field, no search runs and an error such as **Field 'order_id' does not exist in the one or more stream.** names the field.

Two cases behave differently:

- In Enterprise and Cloud, if the field belongs to a [semantic field group](../../account-administration/management/correlation-settings.md#custom-semantic-field-groups) and a stream holds another field from that group, OpenObserve searches that stream using its own field name, so the notice does not appear for it. In Open Source this remapping is not available, so the stream is skipped and the notice appears.
- If your filter is plain text typed without a field, for example `timeout error`, streams without full-text fields are skipped and a notice reads **Not searched: cart_logs (no full-text fields).**

### SQL mode with several streams
SQL mode runs the SQL exactly as it is in the editor.

- **Ticking streams rebuilds the editor.** When you change the ticked streams in the selector, OpenObserve resets the query editor, even if it already holds a `SELECT`. With SQL mode on, it writes one `SELECT` per stream joined with `UNION ALL BY NAME`, for example `SELECT * FROM "cart_logs" UNION ALL BY NAME SELECT * FROM "checkout_logs"`. You do not have to write it, and you can edit it like any query. With SQL mode off, the editor is cleared, so tick the streams first and then type your filter. The same reset happens when [Search by field](#search-by-field-without-choosing-a-stream) (not in a release yet) selects streams for you.
- **Editing the query changes the selection.** If you edit the `FROM` clauses, the selector follows the streams that the query names.
- **Add `_stream_name` yourself if you need it.** Return `'checkout_logs' AS _stream_name` from each `SELECT` to get the column and to make [Search Around](search-around.md#search-around-with-several-streams-selected) available.
- **No histogram, no sorting.** With several streams, in either mode, the histogram is hidden. In SQL mode, ticking several streams also turns the **Histogram** switch off, so you may never see the histogram-unavailable message there; the message appears when the histogram is on, for example in non-SQL mode. In SQL mode the generated query also has no `ORDER BY`, so add one if you need newest first.

## Search by Field Without Choosing a Stream
**Not in a release yet.** Skip this section on a released build. See the editions and versions table near the top of this page.

When you know a field name but not which stream holds it, search by field instead of opening streams one by one. Open it from the **Search by field** card on the **Logs** page when no stream is selected.

If a stream is already selected (the page can select one for you, for example the first stream of the organization), bring the card back:

1. Open the stream selector.
2. Click the checkbox of each ticked stream to untick it, until the selector shows **Select Stream**.
3. The **Search by field** card appears in the results area.

The card is also hidden while a stream-not-found message is shown, for example right after you open a broken link or saved view that names a stream that does not exist (the message **The following <stream names> streams were not found. Please verify if the streams exist.** lists the names joined by a comma and no space). Unticking then does not bring the card back. The message clears when a query runs, so tick a stream, click **Run query**, then untick the stream. This case has not been checked in a running Enterprise build.

![Logs page with no stream selected, showing the Select a stream, Search by field and Read the query guide cards](images/logs-field-search-card.png)

1. Click **Search by field**.
2. In the first row, open the field list and pick a field. Each field shows how many streams hold it, for example **in 3 streams**. Internal streams are left out.
3. Choose an operator: **is**, **is not**, **contains**, **exists** or **is missing**. The [operator table](#operators-in-search-by-field) explains each one.
4. Enter a value, or pick one of the suggested values. Suggestions come from your ticked streams in the time range set on the page; see [Value suggestions](#value-suggestions). **exists** and **is missing** need no value. If you leave the value empty for the other operators, the condition means that the field exists.
5. Click **Add condition** to add another field. The conditions are combined with **and**. Each new row offers only fields that share a stream with the fields you already picked.
6. Check **Matching streams**. It lists the streams that have every picked field and ticks up to 20 of them, because a common field such as `trace_id` can match hundreds of streams and searching all of them by default would be slow. **Select all** ticks every matching stream, past 20. Use **Select all** or **Clear**, or tick streams one by one. The counter beside the heading, for example **3 of 3 selected**, shows how many of the matching streams are ticked.
7. Click **Search N streams**.

![Search by field dialog with trace_id is a value and three matching streams ticked](images/logs-field-search-dialog.png)

OpenObserve selects the ticked streams, puts the conditions in the query editor and runs the search. When SQL mode is off, the conditions go into the editor as a filter, so with two or more streams ticked the results include the `_stream_name` column. If SQL mode is already on when you click **Search N streams**, the page stays in SQL mode and adds the conditions to each `SELECT` of the generated query: the results then have no `_stream_name` column and no **Search Around**. Turn SQL mode off first if you want them. Here, one `trace_id` shows what each service logged for the same request.

![Results of a field search across three streams for one trace_id](images/logs-field-search-results.png)

**Check the result.** After the search runs:

- The stream selector shows the streams you ticked in the dialog (as many names as fit its width, then **+N more**), so the streams searched are the streams ticked. If the dialog said **3 of 3 selected**, the selector lists three streams, or fewer names and a **+N more** chip you can hover over.
- The query editor shows your conditions, for example `trace_id = '4bf92f3577b34da6a3ce929d1037'`, and you can keep editing them there.
- The results count, for example **1 to 7 out of 7 events**, and, with SQL mode off, the `_stream_name` column show where the records came from.

Select **SQL** at the top of the dialog to see the query that the search runs, one `SELECT` per stream joined with `UNION ALL BY NAME`. Use the copy icon on the code block to copy it. The dialog shows the query but does not edit it. Searching from the **SQL** view opens the Logs page in SQL mode with exactly that query, and you can edit it there. That query has no `ORDER BY`, so the results are not sorted newest first like the non-SQL search, and it does not return `_stream_name`. With two or more streams those results have no `_stream_name` column and no **Search Around**; with one stream, **Search Around** works as usual.

![Search by field dialog in SQL view showing one SELECT per stream joined with UNION ALL BY NAME](images/logs-field-search-sql-view.png)

### Operators in Search by field

| Operator | Condition it adds | Notes |
|---|---|---|
| **is** | `field = 'value'` | A numeric field is compared as a number when every matching stream (every stream listed under **Matching streams**) stores it as a number and the value is a plain decimal such as `500` or `0.25`. Otherwise the value is compared as text. |
| **is not** | `field != 'value'` | The same numeric rule as **is**. Records that have no value for the field are not matched, as with any SQL `!=`. Use **is missing** to find those. |
| **contains** | `str_match(field, 'value')`; for a numeric field, `str_match(CAST(field AS VARCHAR), 'value')` | Matches the text inside the value and respects case. |
| **exists** | `field IS NOT NULL` | No value needed. |
| **is missing** | `field IS NULL` | No value needed. |

With **is**, **is not** or **contains** and an empty value, the condition is `field IS NOT NULL`, which means the field exists.

### Which count to trust
The **in 3 streams** count beside a field counts the streams you can read that hold it. After you pick a field, later rows count only the streams that also hold the fields already picked, and fields that share no stream with them disappear from the list. That is why a field can be missing from the second row even though it exists elsewhere. **Matching streams** is the list to trust: it holds the streams that have every picked field, and the search runs on the streams ticked there.

**Type-mismatch note.** If a picked field is stored with different types in different matching streams, for example a number in one and text in another, the dialog shows the line `<field> has different types across these streams, so a value may match in only some of them.` under **Matching streams**. The streams affected are the matching streams that store the field with a type different from the others. The dialog does not name them, so open each stream's schema on the **Streams** page to see its type for the field. To fix it, untick the odd streams in **Matching streams**, or search from the **SQL** view, which opens the Logs page in SQL mode with the query, and cast the field there, for example `CAST(status AS VARCHAR) = '500'`.

### Value suggestions
Suggestions are read from a sample of your ticked streams: the first 10, up to 20 values for each. That sample is what "sample" means on this page. They follow the time range and, in Enterprise and Cloud [super cluster](../../../enterprise-setup/supercluster.md) deployments, the region and cluster you chose with the **Region** button on the toolbar, and they respect your other conditions, so a suggestion is a value that can still match. The list reloads about a third of a second after you stop typing or change a condition, and it shows **Loading values…** meanwhile. You can type a value that is not suggested.

The cost is bounded by that sample: at most 10 streams times 20 values are requested, however many streams you tick. The dialog stays usable while suggestions load: you can type a value and click **Search N streams** without waiting, so Search by field works without suggestions. An empty suggestion list usually means no values were found for the field in the time range set on the page, so widen the range or type the value yourself. A suggestion request that fails also leaves the list empty, with no error shown.

### Who can see what
- The field list, **Matching streams** and the suggestions are built only from streams you are allowed to read. In Enterprise and Cloud with role-based access control, a stream you cannot read is not listed, and the server also checks the permission on every search and suggestion request. Open Source has no per-stream permissions, so every user sees every stream.
- **Find out which streams your role can read.** Open the stream selector: in Enterprise and Cloud with role-based access control it lists only the streams you can read, and the **Logs** page and Search by field offer nothing else. To see which roles you hold, or to get access to a stream that is absent, ask an administrator.
- **Restrict which streams a role can read.** An administrator edits a custom role and sets its permissions on the streams module; see [Custom user roles](../../account-administration/identity-and-access-management/role-based-access-control.md#custom-user-roles) in Role-Based Access Control.
- **A ticked stream you cannot read.** A shared link or a saved view that names a stream you cannot read is treated as if the stream did not exist, because the page only knows the streams you can read. A link clears the selection, and a saved view does not apply. Either way the page shows **The following <stream names> streams were not found. Please verify if the streams exist.** (the stream names are in the text). If you write a SQL query that names an unreadable stream, the server refuses the whole search with a 403 and the message **Unauthorized Access**, not just that stream's part.
- **Masked values.** In Enterprise and Cloud, sensitive data redaction is applied by the server before results reach the browser, so results and highlights are expected to show redacted values as redacted (see the note below). **Matching streams** and the field list use only field names and types from the stream schemas, never values. See [Sensitive Data Redaction](../../account-administration/management/sensitive-data-redaction.md).
- **Streams omitted for permission are silent.** A stream that your role cannot read is left out without any message: the field list, **Matching streams** and the counts simply do not include it, so a result can be missing a stream you did not know existed. Nothing tells you a stream was left out, so ask an administrator if you expect one that is absent.

:::note[Not checked in a running Enterprise build]
Redaction on suggestions, highlights and Search Around has not been confirmed on a running Enterprise build; do not rely on it for compliance until it is. The points below are what is expected, not promised.

- Value suggestions in Search by field come from the same search engine as results, which redacts at scan time, so a masked field is expected to suggest its masked values.
- A filter on a masked field is evaluated on the redacted value, not on the stored original, so searching for the original text (for example a real card number that a pattern masks) is expected to return no rows. Plain text and `match_all` searches are treated the same way.
- [Search Around](search-around.md) reads records through the same search path, so a masked value is expected to be masked in its results as well.
:::

### Why a stream or field is not listed
- **No read permission.** You cannot see streams that your role cannot read.
- **Internal stream.** Internal streams are left out of the field list and of **Matching streams**. In the stream selector they are listed last and may be hidden; click **Show** on the **Internal streams** header and tick the one you want, for example `audit` in the `_meta` organization. See [Internal streams](#internal-streams).
- **Empty stream.** The lists are built from each stream's schema, so a stream that has never received data has no fields.
- **No data in the time range.** The time range does not change which streams and fields are listed. A listed stream can still return nothing; widen the time range.
- **No common stream.** If the dialog says **No stream has all of these fields. Remove a condition to widen the search.**, remove a condition.
- **The list did not load.** If the field list shows **Couldn't load fields. Close and open the list to try again.**, close and reopen it. **No fields found in the streams you can read** means no readable stream has fields.

## Worked Example: Follow One Request Across Three Streams
This example uses six fake records in three streams. In the commands, `localhost:5080` and `root@example.com:<YOUR_PASSWORD>` are placeholders: replace them with your own host and credentials, and use the `default` organization or your own. On OpenObserve Cloud, use your own ingestion endpoint and your own ingestion credentials or token instead of `localhost:5080` and the password (see [Ingest logs with curl](../../../ingestion/logs/curl.md)); the records and the rest of the steps are the same.

1. Ingest the records. Each command creates a stream.

    ```bash
    curl -u "root@example.com:<YOUR_PASSWORD>" http://localhost:5080/api/default/cart_logs/_json -d '[
      {"level":"info","service":"cart","trace_id":"abc123","message":"item added to cart","cart_id":"cart-1"},
      {"level":"info","service":"cart","trace_id":"def456","message":"cart viewed","cart_id":"cart-2"}]'
    curl -u "root@example.com:<YOUR_PASSWORD>" http://localhost:5080/api/default/checkout_logs/_json -d '[
      {"level":"error","service":"checkout","trace_id":"abc123","message":"checkout failed: payment declined","order_id":"ord-1"},
      {"level":"info","service":"checkout","trace_id":"def456","message":"checkout completed for order","order_id":"ord-2"}]'
    curl -u "root@example.com:<YOUR_PASSWORD>" http://localhost:5080/api/default/payments_logs/_json -d '[
      {"level":"error","service":"payments","trace_id":"abc123","message":"card declined by issuer","payment_id":"pay-1"},
      {"level":"info","service":"payments","trace_id":"def456","message":"charge succeeded","payment_id":"pay-2"}]'
    ```

    Each command returns a response such as `{"code":200,"status":[{"name":"cart_logs","successful":2,"failed":0}]}`. `successful":2` means both records were stored. If you see `failed` above 0 or a code other than 200, fix that before you continue.

2. On the **Logs** page, set the time range to **Past 1 Hour**, tick `cart_logs`, `checkout_logs` and `payments_logs` in the stream selector, leave the editor empty and click **Run query**. You should see **6 events**, two for each value of `_stream_name`, ordered by `_timestamp` with the newest first. Records sent in the same command can carry the same time, so do not rely on their order. The field list should show **Common fields (5)**: `_timestamp`, `level`, `message`, `service` and `trace_id`, and one field under each stream: `cart_id`, `order_id` and `payment_id`.
3. Type `trace_id = 'abc123'` and run the query. You should see **3 events**, one from each stream: `item added to cart` from `cart_logs`, `checkout failed: payment declined` from `checkout_logs` and `card declined by issuer` from `payments_logs`. This is the whole request, across services, in one list.
4. Extend the filter to `trace_id = 'abc123' AND _stream_name != 'cart_logs'`. You should see **2 events**, from `checkout_logs` and `payments_logs`.
5. Change the filter to `order_id = 'ord-1'`. You should see **1 event**, from `checkout_logs`, and the notice **One or more filter fields do not exist in "cart_logs, payments_logs", hence no search is performed in the mentioned stream.**
6. Change the filter to the plain text `declined`. You should see **2 events**, from `checkout_logs` and `payments_logs`, with `declined` highlighted in yellow. This works because `message` is one of the organization's default full-text fields (see [Find a value when you do not know the stream or field](#find-a-value-when-you-do-not-know-the-stream-or-field)); a word in a field that is not full-text would not be found this way.
7. Open the `checkout_logs` record in **Source Details**, pick a number in **Number of events:**, and click **Search Around** (see [Search Around](search-around.md#search-around-with-several-streams-selected)). You should see records from `checkout_logs` only, with `_stream_name` still filled in. This stream holds only two records, so at most two rows appear, whatever number you pick.
8. **Skip this step on a released build; Search by field is not in a release yet.** Untick all three streams (see the numbered steps in [Search by field](#search-by-field-without-choosing-a-stream)) to bring back the **Search by field** card. Open it, pick `trace_id` (it shows **in 3 streams**), choose **is**, enter `abc123`, and check that **Matching streams** shows **3 of 3 selected**. Add a second condition on `order_id`: **Matching streams** shrinks to `checkout_logs`, **1 of 1 selected**. Click **Search 1 stream**. The selector shows `checkout_logs`, the editor shows both conditions, and the results show **1 event**.

## Highlighted Search Terms
The words your query searches for are highlighted in yellow in the results table, in the **JSON** tab and in the **Table** tab of **Source Details**.

![Results table with the matched text highlighted in the service and message columns](images/logs-search-term-highlighting-results.png)

![Source Details Table tab with the matched word highlighted in the message value](images/logs-search-term-highlighting-source-details.png)

Which part of the query is highlighted, and where:

| Query part | Highlighted | Matching |
|---|---|---|
| `match_all('text')`, `fuzzy_match_all('text', 1)` | The text itself, in every column | Ignores case |
| `str_match(field, 'text')`, `match_field(field, 'text')` | The text, in that field only | Respects case |
| `str_match_ignore_case(field, 'text')`, `match_field_ignore_case(field, 'text')`, `fuzzy_match(field, 'text', 1)` | The text, in that field only | Ignores case |
| `re_match(field, 'pattern')` | Every match of the pattern, in that field only | Regular expression, which respects case unless the pattern starts with `(?i)` |
| Plain text typed without a function, in non-SQL mode, for example `timeout` | The text, in every column | Ignores case |

In the screenshots, `str_match(service, 'pay')` highlights `pay` in the `service` column only, while `match_all('declined')` highlights `declined` wherever it appears.

- Comparisons such as `level = 'error'` and `re_not_match` are not highlighted.
- `fuzzy_match` and `fuzzy_match_all` find values within the edit distance you give, but the highlight covers only the exact text you typed. A misspelled variant that the search returned is not highlighted.
- For `re_match`, only the flags `i`, `m` and `s` at the start of the pattern, for example `(?i)`, are used for highlighting. A pattern that starts with any other flag group is not highlighted, although the search still runs.
- In SQL mode, OpenObserve reads the terms from the text between the first and the second `where` in your query, or to the end of the query when there is only one. It looks for the word `where` anywhere, including inside a name or a string such as `nowhere` or `match_all('somewhere')`, and it also reads clauses after the `WHERE` clause, such as `ORDER BY`. Terms after a second `WHERE`, for example in a subquery or in another `UNION` arm, are not highlighted.
- To keep the page responsive, `re_match` patterns longer than 256 characters and patterns that could backtrack heavily are not highlighted. A `re_match` pattern is also not applied to values longer than 512 characters. Plain text terms are not subject to the 512-character limit. When a query uses a field function such as `str_match`, `match_field` or `re_match`, each pattern highlights at most 100 matches in one value (and the plain terms in that same query are capped at 100 as well). A query that has only `match_all` or plain text is not capped. The search itself is not affected.
- Highlighting follows the query you last ran. It clears when you run a query that has no search terms, such as one with only comparisons like `level = 'error'`.
- Highlighting runs in your browser on the values the server returned. If [sensitive data redaction](../../account-administration/management/sensitive-data-redaction.md) masks a value, the highlight is drawn on the masked value and cannot reveal the original.

## Keep Multi-Stream Searches Fast
A multi-stream search is one query with one `SELECT` per ticked stream, joined with `UNION ALL BY NAME`. The server still reads every ticked stream, so cost grows with the number of streams and with the length of the time range.

- **Shorten the time range.** This is the biggest saving. Watch the **Scan Size** value in the line above the results, for example `(Scan Size: 0.01 MB)`, which is how much data the search read, while you narrow it.
- **Tick only the streams you need.** [Search by field](#search-by-field-without-choosing-a-stream) (not in a release yet) ticks at most 20 matching streams by default because a common field can match hundreds of streams; use **Select all** only when you need them.
- **Filter on a field.** Streams that lack the field are skipped, which saves work. A plain text filter searches the full-text fields of every ticked stream.
- **Know the sample.** Value suggestions in Search by field (not in a release yet) read only the first 10 ticked streams; see [Value suggestions](#value-suggestions).
- **If a search times out,** tick fewer streams and shorten the time range, then run it again; see [Multi-Stream Limits and Notes](#multi-stream-limits-and-notes) for the message.

**Which route to use when a search is slow or returns fewer streams than you expect:**

| Route | Use it when | Trade-off |
|---|---|---|
| Plain text across ticked streams | You know only a word or a value. | Searches the full-text fields of every ticked stream, so it reads the most. Streams with no full-text fields are skipped, with a notice, so the result can be partial. |
| A filter on a field, or [Search by field](#search-by-field-without-choosing-a-stream) (not in a release yet) | You know a field name such as `trace_id`. | Streams without the field are never searched, which is faster; a notice lists them, so the result is partial on purpose. Search by field ticks only streams that have the field. |
| SQL with your own `UNION ALL BY NAME` | You need `LIMIT`, an aggregation, fewer columns or your own `ORDER BY`. | You write and maintain the query, and there is no `_stream_name` column unless you add it, and no histogram. |

## Troubleshoot Multi-Stream Search

| What you see | Cause | Fix |
|---|---|---|
| Notice **One or more filter fields do not exist in "cart_logs, payments_logs", hence no search is performed in the mentioned stream.** | The filter names a field that the listed streams do not have, so they are skipped. | Expected when the field is only in some streams. Filter on a field every stream has, or untick the listed streams. |
| Error **Field 'order_id' does not exist in the one or more stream.** | None of the ticked streams has the field. (This is a different case from `_stream_name`, which is not in any schema.) | Check the spelling, tick a stream that has the field, or use [Search by field](#search-by-field-without-choosing-a-stream) (not in a release yet). |
| Notice **Not searched: cart_logs (no full-text fields).** | The filter is plain text and the stream has no full-text fields. | Filter on a field name, or set full-text search fields in the stream settings. |
| **LIMIT is not supported without SQL mode. Remove it from the filter.** | A non-SQL filter contains `LIMIT`. | Remove `LIMIT`, or turn SQL mode on. |
| **Field not found** (description **Your query references one or more fields that do not exist in this stream.**) when you filter on `_stream_name` | The filter uses `_stream_name` with one stream ticked, or in SQL mode, where the column does not exist. | Turn SQL mode off and tick two or more streams. See [Filter by source stream](#filter-by-source-stream). |
| A `_stream_name` filter in non-SQL mode with two or more streams ticked shows no message | Nothing is wrong: the filter worked. OpenObserve rewrites `_stream_name` for each stream and never checks it as a field. | None needed. See [Filter by source stream](#filter-by-source-stream). |
| **Field not found** (**Your query references one or more fields that do not exist in this stream.**) after a `_stream_name` filter | The filter ran in SQL mode or with one stream ticked, where `_stream_name` is not a column. | Turn SQL mode off and tick two or more streams. See [Filter by source stream](#filter-by-source-stream). |
| **Field '`<name>`' does not exist in the one or more stream.** | The text names a different field in your filter, such as a misspelling like `_stream_nam`, that none of the ticked streams have. | Fix the spelling, drop that field from the filter, or tick streams that have it. |
| **One or more filter fields do not exist in "`<streams>`"...** | The text names a different field in your filter that only some of the ticked streams have. | Fix the spelling, drop that field from the filter, or tick streams that have it. See [Filters on fields that not every stream has](#filters-on-fields-that-not-every-stream-has). |
| **Field not found** on `_stream_name` still appears although two or more streams are ticked | SQL mode is on, which can happen by itself when you type a `SELECT`, or the filter runs somewhere the page does not rewrite it, such as a hand-written alert query. | Turn SQL mode off (check the **SQL Mode** switch, remove the `SELECT`) with two or more streams ticked, and run again. For an alert, see [Multi-Stream Limits and Notes](#multi-stream-limits-and-notes). |
| No **Search Around** button | The record has no `_stream_name`, which happens in SQL mode when the query does not return it. | Return `'<stream>' AS _stream_name` from each `SELECT`, or run the search in non-SQL mode. |
| A stream is missing from the selector | You cannot read it, or it is internal and hidden. | Ask an admin for access, or click **Show** on the **Internal streams** header. See [Why a stream or field is not listed](#why-a-stream-or-field-is-not-listed). |
| A stream has no rows although it is ticked | It has no data in the time range, or the filter does not match it. | Widen the time range and check the filter. |
| The **Search by field** card does not show | A stream is ticked (the page selects one for you when it opens), or a stream-not-found message is showing, or your build is older than the feature. | Untick every stream in the selector until it reads **Select Stream**. If the message **The following <stream names> streams were not found.** is showing, tick a stream, click **Run query**, then untick it. If the card is still missing, Search by field is not in a release yet, so your build will not have it; check **Help** > **About** for your version. See [Search by Field Without Choosing a Stream](#search-by-field-without-choosing-a-stream). |
| **Search query timed out** in a **Query error** card | The search ran longer than the server's query timeout (`ZO_QUERY_TIMEOUT`, default 600 seconds), usually because many streams are ticked over a long time range. | Tick fewer streams and shorten the time range; if it still times out, narrow either further. See [Keep Multi-Stream Searches Fast](#keep-multi-stream-searches-fast) and [Multi-Stream Limits and Notes](#multi-stream-limits-and-notes). |
| Results from a Search by field (not in a release yet) **SQL** search are not newest first | That query has no `ORDER BY`. | Add `ORDER BY _timestamp DESC` in the editor. |
| **Histogram unavailable for CTEs, DISTINCT, UNION, JOIN and LIMIT queries.** (a CTE is a `WITH ... AS` query) | Two or more streams are ticked. The histogram needs exactly one stream, in either mode. In SQL mode, ticking several streams turns the **Histogram** switch off, so you may not see this message there. | Expected. Tick one stream to get the histogram. |
| **Patterns are not available when multiple streams are selected. Please select a single stream.** | **Patterns** was opened with several streams ticked and SQL mode off. | Tick one stream. |
| The field dialog says **`<field>` has different types across these streams, so a value may match in only some of them.** | The matching streams store the field as different types. | See [Which count to trust](#which-count-to-trust). |

## Multi-Stream Limits and Notes
- **Number of streams.** There is no cap on how many streams you can tick or search together. Neither the **Logs** page, an organization setting, a per-user setting nor the server configuration sets a maximum, and there is no organization-wide default for **Hide** on internal streams. Every ticked stream adds one `SELECT` to the query, so the limits that apply are the ones for the whole query: your role's permissions, the [Search quota](../../account-administration/identity-and-access-management/quotas/quotas.md#quota-consideration-for-search-module) if your administrator set one (it counts search requests, not streams), and the query timeout.
- **Timeout.** The server stops a search that runs longer than `ZO_QUERY_TIMEOUT` (default 600 seconds), with `ZO_QUERY_INGESTER_TIMEOUT` and `ZO_QUERY_QUERIER_TIMEOUT` (default `0`, which means use `ZO_QUERY_TIMEOUT`) for the ingester and querier steps. It returns the error **Search query timed out** (error code 20010, HTTP status 408), and the results area shows it in the **Query error** card, with the place where it timed out under **Show details**. The default takes ten minutes to reach, so this error has not been triggered in a test. A search that ticks many streams over a long time range is the usual cause. Narrow the search before you ask your administrator to raise the timeout: tick fewer streams and shorten the time range first, and if it still times out, narrow either one further. This page gives no stream count or time range that is safe, because it depends on your data volume.
- **`LIMIT`.** Non-SQL mode rejects `LIMIT`, with one stream or several. Use SQL mode if you need it.
- **Histogram.** The histogram needs exactly one stream, in both modes. With two or more streams it shows **Histogram unavailable for CTEs, DISTINCT, UNION, JOIN and LIMIT queries.**
- **Visualize** is not available for several streams in non-SQL mode; turn on SQL mode or select one stream.
- **Patterns** is refused for several streams in non-SQL mode, with the message **Patterns are not available when multiple streams are selected. Please select a single stream.**
- **Source Details.** With several streams ticked, the **JSON** tab has no **Flattened** and **Original** switch and the original record is not fetched.
- **`_stream_name`.** The column is created by the search. It is not in any schema, so it is not in the field list.
- **Saved views and share links** keep the ticked streams and the query and restore them when opened. `_stream_name` is not stored in them; the search adds it every time two or more streams run in non-SQL mode, so existing views gain the column without any change.
- **Alerts.** An alert watches one stream, and the server never sees the `_stream_name` column. If you create an alert from a non-SQL multi-stream search (in the **Alerts** group of the **More Actions** menu), the page rewrites your filter for each ticked stream (a `_stream_name` comparison becomes a fixed text value for that stream), attaches the alert to one of the ticked streams, and warns **This query reads more than one stream; the alert will be attached to "<stream>".** You can pick another ticked stream in the confirmation dialog. Pick the stream you named in the filter, or the alert will match nothing. This rewrite happens only when you create an alert from a multi-stream search; alerts you already have on a single stream are not changed. In SQL mode the alert query is the SQL in the editor, and a `_stream_name` filter there fails with **Field not found**, so do not use one. See [Alerts](../../analytics/alerts/index.md).
- **Scheduled searches.** **Create Scheduled Search** sends the query the page built for the current search, including the `UNION ALL BY NAME` query for several streams. Scheduled search is available in Enterprise and Cloud.
- **Dashboards.** **Visualize** and **Add To Dashboard** work for several streams only in SQL mode.
- **Edition.** Matching fields through a semantic field group needs Enterprise or Cloud. Everything else in this multi-stream section works in Open Source, except **Patterns** (Enterprise), **Create Scheduled Search** (Enterprise and Cloud), the correlated **Logs**, **Metrics** and **Traces** tabs (Enterprise) and sensitive data redaction (Enterprise and Cloud).

## FAQ

### Do I have to write the `UNION ALL BY NAME` query myself?
No. In non-SQL mode, tick the streams and type a filter; OpenObserve builds the search for you. In SQL mode it writes the `UNION ALL BY NAME` query when you tick streams and you can edit it. See [SQL mode with several streams](#sql-mode-with-several-streams).

### How do I show only the rows of one stream?
Filter on `_stream_name`, for example `_stream_name = 'checkout_logs'`, or use **Include** and **Exclude** on the `_stream_name` value in **Source Details**. This works with two or more streams ticked and SQL mode off. See [Filter by source stream](#filter-by-source-stream).

### How do I find a value when I do not know the stream or the field?
Tick the streams and type the value as plain text, or, once Search by field is in a release, use it with a field you know and **Select all**. Until then, filter on the field name in each ticked stream. See [Find a value when you do not know the stream or field](#find-a-value-when-you-do-not-know-the-stream-or-field).

### Which streams are internal, and can I still query them?
Internal streams are the ones OpenObserve creates for its own features, recognized by name; a few of them hold data from your own apps. The full list is in [Internal streams](#internal-streams). Hiding them changes only the selector; they stay on the **Streams** page and you can query them by name. See [Internal streams](#internal-streams).

### Can I see streams or values I am not allowed to read?
No. The selector, the field list, **Matching streams** and the suggestions use only streams you can read, and the server checks permission on every search. Redacted values are expected to stay redacted, but this has not been confirmed on a running Enterprise build. See [Who can see what](#who-can-see-what).

### How many streams can I search, and how do I keep it fast?
No per-user or per-organization cap exists, but each stream adds one `SELECT` to the query, and a search that runs longer than the query timeout fails with **Search query timed out**. Tick fewer streams and shorten the time range first, then filter on a field; if it times out, narrow either. See [Keep Multi-Stream Searches Fast](#keep-multi-stream-searches-fast) and [Multi-Stream Limits and Notes](#multi-stream-limits-and-notes).

### Do my saved views and shared links with several streams still work?
Yes. They keep the ticked streams and the query, and the search adds `_stream_name` when it runs in non-SQL mode (in SQL mode only if your query returns it). See [Multi-Stream Limits and Notes](#multi-stream-limits-and-notes).

### Why does a filter skip some of my streams?
The filter names a field that those streams do not have, so OpenObserve skips them and says which. See [Filters on fields that not every stream has](#filters-on-fields-that-not-every-stream-has).

## Use the Histogram and Views
- The histogram displays log event distribution over time. Use the **Histogram** switch to hide it when not needed. The switch is pinned to the toolbar by default and is also in the **More** menu, under **Set Once**.

    ![Logs histogram disabled](../../../images/logs-histogram-disable-v2.png)

- The view buttons on the left of the toolbar switch what the page shows:
    - **Search**: the log results table.
    - **Visualize**: opens a field-based query builder where you pick fields and aggregations to build a chart. Use **Add To Dashboard** to save the chart to a dashboard.
    - **Drill down**: compares log volume across fields. See [Insights](insights.md). Not available in SQL mode.
    - **Patterns**: groups logs into recurring templates. See [Log Patterns](log-patterns.md). Enterprise only.
    - **Timechart**: charts the query you already wrote. Shown only when the server sets `ZO_TIMECHART_ENABLED=true` (default `false`). See [Timechart View](timechart.md).

    ![Logs visualize](../../../images/logs-visualize-v2.png)

These tools help you quickly identify trends or activity spikes within the selected time range.


## Transform Logs with VRL
Turn on **Function Editor** in the **More** menu, under **Set Once**, to write and apply a VRL function to the query output. When it is pinned, use the **fx** switch on the toolbar instead.

1. Go to the Function Editor.
2. Select a saved function or write one manually. Learn more about [VRL functions](../../data-processing/functions/index.md).
3. Run the query to apply the transformation.

![Transform logs with VRL](../../../images/logs-vrl-function-v2.png)

## Adjust Display Options

- **Wrap Table Content**: Turn on word wrapping in the results table.

    ![Logs wrap table content](../../../images/logs-wrap-table-content-v2.png)

- **Auto Refresh**: Set a refresh interval next to **Run query** to update query results continuously.

    ![Auto Refresh interval menu](../../../images/logs-refresh-v2.png)

These options help customize the view for your analysis needs.


## Save and Reuse Views
To save a query and its configuration:

1. Open the **More** menu, point to **Saved Views**, and click **Create Saved View**. If saved views are pinned to the toolbar, click the save icon there instead.
2. Enter a name in the dialog box.
3. Click **Save**.

![Logs save view](../../../images/logs-save-view-v2.png)

To reopen a saved view, open **Saved Views** in the **More** menu. The list shows **Favorites** and **All Saved Views**. Use the actions next to a view to apply, update, or delete it.

## Share a Search
Click the **Share Link** button in the search bar to copy a shortened URL for the current search. The link restores the stream, query, time range, and display settings when opened. Relative time ranges are converted to absolute start and end times, so the link opens the same data every time.

## Export and Schedule Searches

Click the **More Actions** menu (the three-bar icon) to access:

1. **Search History**: View your recently executed queries.

    ![Logs search history](../../../images/logs-search-history-v2.png)

2. **Download results**: Export the results of the current query as **CSV** or **JSON**.
3. **Download results for custom range**: Export a chosen number of records, starting from a record number you set, as CSV or JSON, without modifying the active query.

    ![Logs download results for custom range](../../../images/logs-download-results-for-custom-range-v2.png)

4. **Create Scheduled Search**: Run the current query as a background search job. Scheduled search is available in Enterprise and Cloud editions.

    ![More Actions menu with the Schedule options](../../../images/logs-setting-scheduled-search-v2.png)

5. **List Scheduled Search**: View and manage scheduled search jobs.

    ![Logs scheduled search list](../../../images/logs-scheduled-search-list-v2.png)

The same menu also lets you create an alert from the current search, open **Explain Query** when SQL mode is on (see [Explain and Analyze Query](explain-analyze-query.md)), and, in Enterprise Edition, open **Search Inspect** when the search inspector is enabled.

## Recent Searches

The **Recent searches** drawer lists the queries you run on **Logs**, **Traces**, and **Metrics**, grouped under **Today**, **Yesterday**, and past dates. Open it from the **Recent searches** button in the search bar.

Filter the list with chips:

- **Scope**: the current page (for example **Logs**) or **All pages**.
- **Status**: **Any status**, **Success**, **No results**, or **Error**.
- **Starred**: a toggle that combines with any status.

Each row shows the query, stream tags, a status dot, the time range, and the run count with its last-run time. Use the row actions to **Re-run now**, restore the original time, **Star** or **Unstar**, or open **More** to load without running, copy a link or the query, or delete the entry. The search box filters by query and stream name.

A **No results** status marks Logs and Traces runs that returned zero rows; it is not set for Metrics. Entries recorded earlier show **Success**.

The footer shows a `Showing N of M` count. Click **Clear my history** to delete entries; tick the checkbox to also remove starred entries.

### Retention

History is on by default. Starred entries are kept until you remove them; unstarred entries age out after the retention period.

| Setting | Description | Default |
|---|---|---|
| `ZO_QUERY_HISTORY_ENABLED` | Records the queries you run; `false` stops collection. | `true` |
| `ZO_QUERY_HISTORY_RETENTION_DAYS` | Days to keep unstarred entries. | `14` |

## Next Steps

- To learn how to visualize logs, refer to the [Dashboards](../../analytics/dashboards/dashboards-in-openobserve.md) documentation.
- To learn how to monitor logs continuously, refer to the [Alerts](../../analytics/alerts/index.md) documentation.

**Need some help?**

- Join our [Community Slack](https://short.openobserve.ai/community) 
- Or [Contact support](https://openobserve.ai/contact-us/)
