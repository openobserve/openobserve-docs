---
title: Alert Library
metaTitle: Alert Library | OpenObserve
description: "Browse ready-made alerts in the OpenObserve Alert Library, check which ones match the data you ingest, preview them, and add one or many at once."
---

The Alert Library is a catalog of ready-made alerts, such as Kubernetes pod restarts, Kafka consumer lag, or Postgres replication delay. Instead of writing the query and threshold yourself, you pick an alert, check that it fits your data, and add it. The added alert is a normal alert that you can edit like any other.

To open it, go to **Reliability > Alert Library**, or open the **Alert Library** tab on the **Alerts** page.

:::note[Where the alerts come from]
The alerts are maintained in the public [o2-alerts-library](https://github.com/openobserve/o2-alerts-library) repository. On this page your browser loads the catalog from a public OpenObserve S3 bucket (`openobserve-datasources-bucket.s3.amazonaws.com`), not from your OpenObserve server. (The [in-form drawer](#in-form-library-drawer) is different: your server loads it, from the address in `ZO_ALERT_LIBRARY_URL`.) In an air-gapped network, this page shows **The alert library could not be loaded** unless the browser can reach that bucket. Click **Contribute on GitHub** to suggest a new alert.
:::

## Browse the catalog

Each card shows an alert's title, severity, category, and the stream it queries. Narrow the list with:

- **Search**: matches the name, description, or stream.
- **Category**: the left rail lists categories with their alert counts. Use **Search categories** to find one.
- **Severity**: **All**, **Critical**, **Warning**, or **Info**.
- **Alert type**: **All**, **Threshold**, or **Anomaly**.
- The counters above the cards: **Ready to use**, **Not ingested**, or **All**.

![Alert Library with the category rail, Severity and alert type filters, the Ready to use, Not ingested and All counters, and the alert cards](images/alert-library-gallery-v2.png)

### Ready to use or not ingested

OpenObserve checks every alert against the streams in your organization. The counters split the catalog in two:

- **Ready to use**: every stream the alert needs exists in this organization, with the right stream type.
- **Not ingested**: a stream the alert needs does not exist, so the alert would never fire. The card shows **Not ingested:** and the stream name.

![Ready trace alert cards next to a card that shows Not ingested and the missing metric stream](images/alert-library-not-ingested-v2.png)

The details panel goes one step further and checks whether the stream receives data:

| Label | What it means |
|---|---|
| **Data available** | The stream received data in the last 24 hours. |
| **No data yet** | The stream exists but has never received data. |
| **Last data** *time ago* | The stream received data before, but nothing in the last 24 hours. The alert stays quiet until ingestion resumes. |
| **Stream not found** | The stream does not exist in this organization. |

You can still add an alert that is not ready. It starts working once the data arrives. If no alert in a category matches your data, the page says **Nothing here matches your data yet** and links to the **Ingestion guide**.

## Preview an alert

Click a card to open its details:

- **What it detects**: a description of the alert.
- **Query**, **Stream**, and **Stream type**, plus the **Metric condition** for PromQL alerts or **Matching rows required** for SQL alerts.
- **Preview**: OpenObserve runs the alert once against your data and shows **Would fire** or **Would not fire**. If the stream does not exist, there is nothing to evaluate and no preview runs.

From the details panel:

- Click **Add to alerts** to add this one alert. The add wizard opens with it selected.
- Click **Customize in editor** to open the standard alert editor, prefilled with the alert (the same result as **Apply to Form** in the drawer). Use this to change the query or the threshold before you save it.

![Details panel of a ready alert with What it detects, the query, the stream, the Would not fire preview, and the Customize in editor and Add to alerts buttons](images/alert-library-drawer-preview-v2.png)

## In-form library drawer

You do not have to leave the **Add Alert** form to use the library. The form can suggest ready-made alerts that match the data you send, and fill the form with the one you pick.

1. Open **Reliability > All Alerts** and click **New alert**.
2. Click **Browse Alert Library** at the top of **What should we watch?**, or click **Start another way** in the header and choose **Library**. The button and the menu entry show how many ready-made alerts match your data, for example `Browse Alert Library (17)` and `17 match your data`. The count appears only when at least one alert matches; with none, the button has no count and the drawer explains why (see below).
3. In the **Alert Library** drawer, search, or narrow the list with **For <stream>**, **All Packs** and **All Severities**. The line under the filters reads `17 of 17 for k8s_events` when the form already has a stream picked.
4. Click an alert for its details: **What it detects**, the **Query**, **Stream**, **Stream type**, **Matching rows required** and a **Preview** of how the query would have behaved, with its own range buttons.
5. Click **Apply to Form**.

![The Alert Library drawer opened from the Add Alert form, listing 17 alerts for the k8s_events stream with Critical and Warning severities](images/alert-library-form-drawer-v1.png)

![Details of an alert in the drawer with What it detects, a notice that the stream has never received data, the query, and Apply to Form](images/alert-library-form-detail-v1.png)

**Expected result:** the form reloads with the alert's name, query, look-back window, check interval and **Notify At Most Every** filled in, ready for you to change. For `Coredns Unreachable Events` the form opens in SQL mode with the name `coredns_unreachable_events`, a 5-minute look-back, a 10-minute check and 2 hours between repeat notifications. If the form already had changes, a confirmation asks before it replaces them. Pick a destination, run **Test it**, and save.

How matching works:

- The server compares each library alert's fields with the fields in your streams' schemas. It does not read your values or run searches, so a match means the stream could be queried, not that the alert would fire. The **Preview** in the detail panel shows whether it would fire.
- The list shows only alerts that match your data. A footer such as `1,258 more alerts are hidden: they watch data you do not send yet` counts the others, and **Browse all 1,275** opens the full catalog.
- With no match at all, the drawer reads `None of the 1,275 ready-made alerts match your data yet` (the number is the size of the catalog), and the button shows no count.
- The detail panel warns `<stream> exists but has never received data, so this alert has nothing to fire on` when the stream's statistics show no data. The statistics can lag a few minutes behind new ingestion.
- If the stream lacks a field the query reads, the preview shows **Field not found**.

### Where the drawer reads the catalog

The drawer reads from your OpenObserve server, which loads the catalog from the address in `ZO_ALERT_LIBRARY_URL` and keeps a copy in memory. The standalone **Alert Library** page described above still loads from the public bucket in your browser and is not affected by these settings.

| Variable | Default | Description |
| -------- | ------- | ----------- |
| `ZO_ALERT_LIBRARY_URL` | `https://openobserve-datasources-bucket.s3.amazonaws.com/alerts/` | Where the server loads the catalog from. It serves `manifest.json` next to the alert files. A trailing `/` is optional: the server adds one when it is missing. In an air-gapped install, point it at an internal mirror of the same files. |
| `ZO_ALERT_LIBRARY_SYNC_INTERVAL_SECS` | `21600` (6 hours) | How long a node waits before it re-checks the catalog. Values under 60 are raised to 60. |

- Each node keeps its own copy. There is no background timer: a node checks the catalog on the first request that arrives after the interval has passed, and that request is still answered from the copy it already has while the refresh runs. The first request on a node that has never loaded the catalog waits for the download.
- The check sends the catalog's `manifest.json` ETag, so an unchanged catalog is not downloaded again. A mirror that sends no ETag has its `manifest.json` downloaded on every check and compared by content (a hash of the file); only alert files that are already cached are skipped.
- If a refresh fails, the node keeps answering with the copy it has and tries again on the first request after one minute. Only a node that has never loaded the catalog reports it as unavailable, and the drawer then reads `Couldn't load the alert library, so no ready-made alerts can be listed`.
- The catalog format must have major version 1. A catalog in another format is reported as unsupported and the drawer stays empty.
- A request for suggestions needs permission to search the stream and to list alerts. `GET /api/<ORG>/alerts/library/suggestions?stream_type=logs&stream_name=<stream>&alert_type=scheduled&limit=4` is the call behind the button; it returns at most 50 alerts, and the counts cover the whole catalog.

## Add alerts

To add several alerts at once, tick the box on each card, or use **Select all in view** or a category's **Select all**. Your selection is kept when you change filters, and the selection bar shows how many picks are **not in view**. Click **Add *N* alerts**.

![Two ticked alert cards with the selection bar showing 3 selected, 1 not in view, and the Add 3 alerts button](images/alert-library-bulk-select-v2.png)

The **Add alerts from the library** wizard has five steps:

1. **Destination** (optional): the notification destination for every alert in the batch. The library files name destinations from the organization they were exported from, which do not exist in yours, so OpenObserve replaces them with the one you choose. Leave it empty to add the alerts without a destination and attach one later.
2. **Alerts**: check or clear alerts in the batch.
3. **Folder**: the folder the alerts are saved in. Click **+** to create a folder for this batch.
4. **Tune** (optional): turn on **Set these for every alert in this batch** to override **Run every** and **Silence for** (minutes). The library defaults are kept otherwise. Thresholds stay as they are in each alert; to change one, add that alert on its own through **Customize in editor**.
5. **Add**: click **Add *N* alerts**. The alerts are created one by one, each with its own result. A failure does not stop the rest, and **Retry *N* failures** retries only the ones that failed.

![Destination step of the Add alerts from the library wizard with a webhook destination selected](images/alert-library-install-destination-v2.png)

![Tune step with Set these for every alert in this batch turned on and Run every and Silence for set to 10 minutes](images/alert-library-install-tune-v2.png)

![Add step after the run, with each of the three alerts marked as added](images/alert-library-install-results-v2.png)

When a batch holds more than 50 alerts, you must tick a confirmation, for example **I understand this creates 60 alerts in default, each notifying slack-oncall**, before **Add** is enabled. The tick resets when you change the selection, folder, or destination.

## What OpenObserve sets on an added alert

- **Priority** from the library severity: **Critical** → P1, **Warning** → P3, **Info** → P4.
- A `pack:<pack name>` tag, and the library id and version of the alert in its context attributes, so you can tell where it came from.
- You as the owner, and the folder and destination you picked.

The query runs exactly as written in the library. If an alert's filter conditions use a format this version cannot read, it is skipped with an error instead of being added without a filter.

## Anomaly alerts

Anomaly alerts in the library need OpenObserve Enterprise with [anomaly detection](anomaly-detection.md) turned on. In other editions their cards show an **Enterprise** badge and cannot be added. If an operator turned anomaly detection off, they are hidden.

An added anomaly alert learns from the stream's own history and stays quiet until it has enough to train: several hours to about a day, depending on its interval. The **Tune** step does not apply to anomaly alerts.

## Availability

- The Alert Library is available in all editions. Anomaly alerts need Enterprise, as described above.
- Users need permission to list alerts to open it.
- In Enterprise, an operator can hide it by adding `alertLibrary` to `O2_CUSTOM_HIDE_MENUS`. Hiding `alertList` hides the Alert Library too.

## Next steps

- [Alerts overview](index.md): how alerts work and how to edit an added alert.
- [Alert Calibration](alert-calibration.md): check how your alerts behave once they run.
- [Alert Destinations](../../account-administration/management/alert-destinations.md): create a destination before you add alerts.

**Need some help?**

- Join our [Community Slack](https://short.openobserve.ai/community)
- Or [Contact support](https://openobserve.ai/contact-us/)
