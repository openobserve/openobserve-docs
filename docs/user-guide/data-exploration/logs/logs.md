---
title: Logs in OpenObserve
metaTitle: Run Your First Log Search in OpenObserve
description: "Run your first log search in OpenObserve: filter by stream and time range, switch between non-SQL and SQL mode, transform with VRL, and save views."
---

# Logs in OpenObserve

This page explains how to run your first log search in OpenObserve, set a time range, execute a query, apply VRL transformations, adjust display settings, and save or export the results. 

:::note[Before you begin]
Make sure you have the required access to use the **Logs** page. Ensure that at least one stream with data is available in your organization. Learn more about [streams](../../data-processing/streams/streams-in-openobserve.md).
:::

## Get Started with Logs
To start using the **Logs** page:

1. Select the **organization** from the dropdown at the top.
2. In the **Logs** page, choose a log stream using the stream selector.
3. Set the time range using the time range selector.
4. Click **Run query** to view the logs for the selected time range.

![Logs page with search results for the past hour](../../../images/log-search-basic-v2.png)

This is the minimum setup required to explore log data for the selected time range. 


## Use the Query Editor
The **Query Editor** allows you to define filters, expressions, and transformations on your log data.

The editor has two modes, non-SQL mode and SQL mode. Switch between them with **SQL Mode** in the **More** menu, under **Set Once**. Select **Pin to toolbar** next to it to keep the switch on the toolbar. The editor also turns SQL mode on by itself when you type a `SELECT` statement for an existing stream, and turns it off when you remove the `SELECT`.

![More menu with the SQL Mode switch under Set Once](../../../images/logs-query-mode-toggle-v2.png)

**Non-SQL mode**: When SQL mode is off. Use this mode to apply filters, functions such as `match_all`, or other field-based conditions without writing full SQL. Learn more about [SQL functions](../../../reference/sql-functions/index.md).

![Logs query non-SQL mode](../../../images/logs-query-non-sql-mode-v2.png)

**SQL mode**: When SQL mode is on. It enables full SQL syntax. You can write complete SQL queries to control the selection, filtering, and ordering of log records.

For example,

```sql
SELECT * FROM "default" where k8s_namespace_name = 'openobserve'
```

![Logs query SQL mode](../../../images/logs-query-sql-mode-v2.png)

Switching between these modes updates the behavior and syntax of the query editor.

### Query error handling
If a query references a field that does not exist in the stream, the results area shows a **Field not found** error state. If a query calls a function that is not defined, the error state shows **Function not defined**. In both cases the editor underlines the unknown name. Select **Show details** to view additional information from the server, such as the list of valid field names, and use **Copy error details** to copy the full error. When AI features are enabled, use **Ask AI to fix my query** to send the query and the error to Autobot for a correction.


## Set Time Range
Click the time range selector to define a time window for your query:

1. Choose a relative range such as **Past 1 Hour** or **Past 7 Days**, or open the **Absolute** tab and pick a range in the calendar.
2. The Logs page applies the new range as soon as you select it.

You can also type a range in the text bar at the top of the picker, for example `now-15m`. The bar shows how it reads your text and the resolved start and end. Press <kbd>Enter</kbd> to apply it. If the text has more than one possible reading, pick one from the list below the bar.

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

Click the **Copy** (content-copy) icon next to the time range bar. The range is copied to your clipboard as text. A relative range copies as `now-15m`. An absolute range copies as an ISO 8601 pair with the time zone offset at each end, so it means the same thing when pasted elsewhere.

**Paste a time range**

Click the **Paste** (content-paste) icon. If your clipboard contains a valid date range, the picker applies it. An absolute range switches the picker to the **Absolute** tab. If the text is not a full range, it goes into the time range bar so you can finish it. Supported paste formats include:

| Format | Example |
|--------|---------|
| Relative range | `now-15m` |
| JSON object | `{"start_date":1721557986000000,"end_date":1721565186000000}` |
| **ISO 8601 range** | `2026-07-21T13:33:06Z - 2026-07-21T15:33:06Z` |
| **Human log format** | `Jul 21, 2026 13:33:06.000 +0000 - Jul 21, 2026 15:33:06.000 +0000` |
| **Absolute date range** | `2026/07/21 13:33:06 - 2026/07/21 15:33:06` |
| **Epoch timestamps** | `1721557986000000 - 1721565186000000` (µs, ms, or seconds) |

You can also paste a **single date-time value** (any of the above formats without the ` - second_value` part). The picker applies it to whichever side of the current range it sits closer to and adjusts the start or end accordingly.

If the pasted text cannot be parsed, an error toast appears with the message **Could not parse date range**.

## View and Explore Logs
After the query runs successfully, the results table shows all log entries that match the selected stream, time range, and query conditions.

Click a row to open the **Source Details** panel for that record. The panel opens on the **JSON** tab, which shows the raw record, or on the last of **JSON** and **Table** you used. Switch to the **Table** tab to list the record's fields and values. Drag a tab to reorder the tab bar; the order is saved in the browser. In Enterprise Edition, the panel also shows correlated **Logs**, **Metrics**, and **Traces** tabs when telemetry correlation is enabled. See [Correlation Settings](../../account-administration/management/correlation-settings.md).

![Logs view row](../../../images/logs-view-row-v2.png)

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

To mark a view as a favorite, select the star next to it. Select the star again to unfavorite it. Favorites move to the **Favorites** group at the top of the list.

## Share a Search
Click the **Share Link** button in the search bar to copy a shortened URL for the current search. The link restores the stream, query, time range, and display settings when opened. Relative time ranges are converted to absolute start and end times, so the link opens the same data every time.

## Export and Schedule Searches

Click the **More Actions** menu (the three-bar icon) to access:

1. **Search History**: View your recently executed queries.

    ![Logs search history](../../../images/logs-search-history-v2.png)

2. **Download current page**: Export the rows on the page of results you are viewing as **CSV** or **JSON**.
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
