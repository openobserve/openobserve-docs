---
title: Alerts Overview
metaTitle: Alerts in OpenObserve | OpenObserve
description: "How alerting works in OpenObserve: scheduled, real-time, composite and anomaly alerts, the sectioned Add Alert form, Would Have Fired and Test it before you save, warning and critical destinations, and the alerts list."
---

# Alerts

Alerts enable continuous monitoring of log, metric, or trace data to detect critical issues or operational patterns that require attention. Define conditions with a guided builder or custom SQL, and receive notifications through email or webhooks such as Slack.

To open alerts, go to **Reliability** in the left navigation and select **All Alerts**. The **Alerts** page has four tabs: **All Alerts**, **Notification Destinations**, **Destination Templates**, and [**Alert Library**](alert-library.md). **All Alerts** opens on the alerts that are firing; see [The alerts list](alerts-list.md).

![All Alerts page with the folder list, type tabs, status counters and the alert table with Last Outcome, Priority, Groups and Tags](../../../images/overview-alerts-list-v2.png)

## Alert types

OpenObserve supports four types of alerts:

- **Scheduled alerts**: Run at fixed intervals to evaluate aggregated or historical data. Use for routine monitoring and trend analysis. For example, every 10 minutes, the alert evaluates your data and checks if the average response time exceeds 500ms. If the condition is met, the alert sends a notification.
- **Real-time alerts**: Monitor data continuously and trigger instantly when conditions are met. Use for critical events requiring instant action. For example, when a specific error pattern appears in your logs, the alert sends a notification within seconds.
- **Composite alerts**: Combine the current state of existing alerts with boolean logic (`AND`, `OR`, `NOT`). Use to reduce alert noise by paging only when several signals line up. See [Composite Alerts](composite-alerts.md) for details.
- **Anomaly detection** *(Enterprise and Cloud)*: Use machine learning to detect unusual patterns in your data without manually setting thresholds. See [Anomaly Detection](anomaly-detection.md) for details.

## Alert creation layout

The alert creation form has two tabs. **Alert Rules** holds three titled sections that unlock in order, and **Advanced** holds everything optional:

```
Header: alert name (click to rename), folder, Start another way (Library, Create with AI, The form)
├── Alert Rules tab
│   ├── What should we watch?    alert type, stream, starter, Watch / Where / Per / Over / Alert when
│   ├── When should we alert you?   Check Every, Would Have Fired, Optional Settings
│   │                               (Must Last, Warning Level, Notify At Most Every, Keep Firing For, Suppress Repeats)
│   └── Who should hear about it?   Destination, Runbook URL, Optional Settings
│                                   (Open an incident, Recovery message, Warning destinations)
└── Advanced tab
    ├── Message: template, row template, variables, description
    ├── Condition (SQL mode): Compare With past windows
    ├── Organize: tags, priority, on-call team
    └── AutoResolve (after the alert is saved)
```

A new alert starts with the name **Add a name** until you click it and type one. Realtime alerts skip **When should we alert you?**, and the settings that belong to it move to **Who should hear about it?**.

The right panel shows a **Preview** of the recent data with your threshold line, and a **Test it** link that replays the whole alert over the last 24 hours without sending anything. **Browse Alert Library** and **Start another way** give you ready-made alerts as a starting point.

![New alert form with the three sections: What should we watch, When should we alert you, Who should hear about it](images/add-alert-empty-sections-v1.png)

For a walkthrough with sample data, expected numbers and a test before you save, see [Create your first alert](create-your-first-alert.md).

## Core components

### Stream

The data source being monitored. Select a stream type (**logs**, **metrics**, or **traces**) and a specific stream name below the **Alert Type** selector.

### The condition rows

Pick a starter under **What to know** (**Count events**, **Percentile**, **Each event**, **Unusual volume** (Enterprise and Cloud, creates an anomaly alert), **Compare with last week**, or **Build It Myself**) and the form fills five rows: **Watch** (what is measured), **Where** (the filter), **Per** (the grouping), **Over** (how far back each check reads) and **Alert when** (the operator and threshold). A summary line under the rows restates it, for example `Count of error events · … · checks every 10 min`.

See [Alert Conditions and Filters](alert-conditions.md) for details on all available functions and modes.

### Query modes

OpenObserve supports three query modes for defining conditions:

- **Filters**: The guided rows above. Suitable for most use cases.
- **SQL**: Click **Build It Myself**, then choose **SQL** under **Define With**. Write custom SQL queries with a full-screen editor, AI assistance, and field browser. Required for advanced filtering and aggregations.
- **PromQL**: On a metrics stream, pick **Write PromQL** under **What to know**.

### Check Every (frequency)

How often the alert evaluation runs. Set the interval in minutes, or switch to a cron expression for precise scheduling. Real-time alerts run continuously and do not have a frequency setting.

:::note[Note]
OpenObserve aligns the next run to the nearest upcoming time that is divisible by the frequency, starting from the top of the hour in the configured timezone. For example, if the current time is 23:03 and frequency is 5 minutes, the next run is at 23:05. When you use a cron expression instead, the next run is the next time that matches the cron schedule in the configured timezone; the alert does not trigger immediately on save or enable.
:::

### Over (look back window)

The time window of data evaluated per alert run, set in the **Over** row. If it is 30 minutes, the alert evaluates the last 30 minutes of data each run.

### Destination

Where alert notifications are sent. Choose one or combine multiple:

- **Email**: Send to team members or distribution lists. Requires SMTP configuration.
- **Webhook**: Send to external systems via HTTP. Prebuilt destinations cover Slack, Microsoft Teams, PagerDuty, Opsgenie, ServiceNow, Jira, and Discord.

In Enterprise editions, the destination picker also lists **Workflows** that the alert can start.

### Notify At Most Every

Prevents duplicate notifications by pausing repeat notifications after the alert fires. It was called the cooldown period in earlier versions. Set this to at least 10 minutes to avoid notification storms during sustained incidents.

### Open an incident

Toggle this on to automatically create an incident in the **Incidents** page when the alert triggers. This enables incident tracking and correlation across multiple alerts. For a limited time only, use the API: see [Temporary alerts](temporary-alerts.md#switch-incident-creation-on-for-a-while).

### Warning level and warning destinations

A **Warning Level** adds a second, lower threshold. Warning-level firings can go to their own **Warning destinations**. See [Multi-level thresholds](advanced-alert-configuration.md#multi-level-thresholds).

### Runbook URL

A link to the runbook for the alert. It is shown as a **Runbook** button on the alert's detail page and copied onto the on-call pages that its firings create.

## Check the alert before you save it

The form gives you three ways to check an alert, from quickest to most complete:

- **Preview**: the recent counts with your threshold line. The first range button covers the latest checks (for example `2 h` for twelve 10-minute checks), and `12 h` and `24 h` show longer ranges.
- **Would Have Fired**: your condition replayed against the last 24 hours, with a strip of 24 hourly cells.
- **Test it**: the server replays the alert definition, with the warning level, **Must Last**, **Keep Firing For** and **Notify At Most Every**, over the last 24 hours. It does not use your destinations. Nothing is sent or saved. **Send Real Test Message** then posts one `[TEST]` message to the destination.

## Advanced settings

The **Advanced** tab provides additional configuration:

- **Message**: a template that overrides the destination's, a row template, variables and a description.
- **Compare With** *(SQL mode, scheduled alerts)*: compare current alert evaluations against historical reference windows to detect relative changes. See [Compare with Past](scheduled-alerts.md#compare-with-past) for details.
- **Organize**: **Tags**, **Priority** and **On-Call Team**. See [Advanced Alert Configuration](advanced-alert-configuration.md).

![Advanced tab with Message, Organize (tags and priority) and AutoResolve](images/add-alert-advanced-tab-v1.png)

## Alert folders

Use folders to organize alerts on the **Alerts** page. All alerts are stored in the **default** folder unless you assign them to a different folder.

To create a folder, click **+** in the **Folders** panel on the Alerts page, enter a name and description, and click **Save**. Use the **Search Folder** box to find a folder. You can also pick or create a folder from the folder selector under the alert name while creating an alert. In the alert search box, choose **This folder** or **All folders** to search the current folder or every folder.

## Next steps

- [Create your first alert](create-your-first-alert.md): a complete walkthrough with sample data, a backtest and a test message.
- [Scheduled Alerts](scheduled-alerts.md): create scheduled and SQL alerts with advanced configuration.
- [Real-time Alerts](real-time-alerts.md): create alerts that trigger instantly on ingestion.
- [Composite Alerts](composite-alerts.md): combine existing alerts into a boolean expression.
- [Alert Conditions and Filters](alert-conditions.md): deep dive into condition modes, functions, and filters.
- [The alerts list](alerts-list.md): firing counters, tag filter and row chips.
- [Temporary alerts](temporary-alerts.md): alerts that end on their own.
- [Alert History](alert-history.md): view alert trigger history.
- [Downtimes](downtimes.md): silence notifications during maintenance windows.
- [Anomaly Detection](anomaly-detection.md): ML-based anomaly alerts.
- [Import and Export Alerts](import-export-alerts.md): bulk alert management.
- [Alert Library](alert-library.md): add ready-made alerts from a curated catalog.
- [Alert Calibration](alert-calibration.md): find noisy, silent, and failing alerts from their run history.
- [Alert Destinations](../../account-administration/management/alert-destinations.md): configure notification channels.
- [Templates](../../account-administration/management/templates.md): customize notification content.

**Need some help?**

- Join our [Community Slack](https://short.openobserve.ai/community) 
- Or [Contact support](https://openobserve.ai/contact-us/)
