---
title: Real-time Alerts
description: Step-by-step guide to creating real-time alerts in OpenObserve. Real-time alerts trigger instantly when matching data is ingested.
---

## Create a real-time alert

Real-time alerts trigger immediately when matching data is ingested. Unlike scheduled alerts, they evaluate each event as it arrives rather than running at fixed intervals.

### Prerequisites

- At least one data stream (logs, metrics, or traces) with ingested data
- At least one notification [destination](../../account-administration/management/alert-destinations.md) configured
- Appropriate permissions to create alerts

---

### Step 1: Select real-time type

1. In the left navigation, go to **Reliability > All Alerts**.
2. Click **New alert** in the top-right corner.
3. Under **Alert Type**, choose **Realtime**. The help text reads `Checks each event as it arrives.` The **When should we alert you?** section disappears: there is no **Check Every**, look-back window or **Warning Level**.

![Real-time alert form with the Each event starter, an empty Where row, Notify At Most Every and the notification estimate](images/add-realtime-alert-v1.png)

### Step 2: Name the alert and choose the stream

- **Alert name**: Click **Add a name** at the top and type your own. Alert names cannot contain spaces or the characters `: # ? ' " % & /`. Use underscores (`_`) instead.
- **Folder**: Use the folder selector under the name (**Add alert in default**) to choose a folder, or create a **New Folder**
- **Stream Type**: Select **logs**, **metrics**, or **traces**
- **Stream Name**: Select the data stream to monitor

The **Each event** starter is selected for you.

### Step 3: Add the filter

In the **Where** row, pick a field and a value (for example `level` is `error`). Every ingested event that matches triggers the alert, so a real-time alert with no filter notifies on every event.

The form shows how busy the stream is in **Would Have Fired**, which sits in **Who should hear about it?** under **Notify At Most Every**. For a stream with about 4,500 events a day it reads `Would have alerted 144 times in the last 24 h`, and the line under its strip says `About 4,500 matching events a day. The first notifies at once, then it waits 10 minutes before the next: at most 144 notifications a day.` The **Preview** panel, which plots the last 30 minutes for a real-time alert, adds `Fires on each matching event: N in the last 30 minutes. Add a filter to narrow it.` until you add a filter.

To match several conditions, click **Build It Myself** for the full condition editor. See [Alert Conditions and Filters](alert-conditions.md) for the filter operators and condition groups.

### Step 4: Choose who to tell and save

In **Who should hear about it?**:

- **Destination**: Select one or more notification destinations. Click the refresh icon to reload, **New destination** to create one, or **New workflow** (Enterprise) to start a workflow.
- **Runbook URL**: Optional link to your runbook, shown as a **Runbook** button on the alert and on the on-call pages it creates. It must start with `http://` or `https://`.
- **Notify At Most Every**: Minimum time between repeated notifications (default: 10 minutes). The first matching event notifies at once; later ones wait this long.
- **Optional Settings > Open an incident**: Toggle on to automatically create an incident when the alert triggers. Shown only when [incidents](../incidents/index.md) are enabled.

Click **Save** at the bottom.

**Test it** in the **Preview** panel replays the last 24 hours without sending anything: a real-time alert reports `Over the last 24 hours, N events would have sent K notifications, at most one every 10 minutes`. See [Create your first alert](create-your-first-alert.md#step-4-check-it-against-the-last-24-hours).

:::note[Note]
Real-time alerts do not have a look back window, an evaluation frequency or a warning level, since they evaluate each event as it arrives.
:::

---

## Advanced settings

The **Advanced** tab provides additional options for real-time alerts. Click **Advanced** next to the **Alert Rules** tab. It has three groups, **Message**, **Organize** and **AutoResolve**.

### Additional settings

- **Message Template**: Select a custom notification template to override the destination's template
- **Variables**: Add key-value pairs available in notification templates with **Add a variable**
- **Description**: Free-text description for the alert
- **Row Template**: Customize the format of individual data rows in notifications. Toggle between **String** and **JSON** template types
- **Priority** and **Tags**: Triage metadata. See [Advanced Alert Configuration](advanced-alert-configuration.md#alert-priority).

:::note[Note]
**Compare with Past** and [**Suppress repeats**](scheduled-alerts.md#suppress-repeats) are available for scheduled alerts only. See [Scheduled Alerts](scheduled-alerts.md) for those features.
:::

---

## Edit an existing alert

1. Go to **Reliability > All Alerts**.
2. Click **Edit** (pencil icon) in the alert's **Actions** column. Clicking the row instead opens the alert's detail page, which also has an **Edit** button.
3. Modify any fields. Note that **Stream Type**, **Stream Name**, and **Alert Type** are read-only for existing alerts.
4. Click **Save** to apply changes.

---

## Troubleshooting

### Alert not triggering

**Problem**: The alert does not fire when expected.

**Solution**:

1. Verify the **Stream Name** has recent data being ingested.
2. Check that the filter conditions match the incoming data.
3. Ensure the alert is not paused: the **Status** column shows its state, and the pause/start button in the **Actions** column resumes it.

### Too many notifications

**Problem**: The alert fires too frequently, causing notification fatigue.

**Solution**:

1. Increase **Notify At Most Every** to reduce notification frequency.
2. Add more specific **Filters** to narrow the data the alert evaluates.

### Destination not appearing

**Problem**: A configured destination does not show in the dropdown.

**Solution**:

1. Click the **refresh** icon next to the destination dropdown.
2. Verify the destination exists on the **Notification Destinations** tab of the Alerts page.
3. Click **New destination** next to the destination dropdown to create one directly from the alert form.