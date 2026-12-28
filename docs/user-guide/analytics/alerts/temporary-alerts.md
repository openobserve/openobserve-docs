---
title: Temporary Alerts
metaTitle: Temporary Alerts and Timed Incident Changes | OpenObserve
description: "Create an alert that ends on its own, switch incident creation on for a limited time, and extend, end or keep either one. Uses the alerts API; the alert list shows a chip with who made the change and when it ends."
---

# Temporary alerts

A temporary alert is an ordinary scheduled or real-time alert with an end time. At the end time OpenObserve disables it, and deletes it seven days later unless you kept it before the end time. Use one for a watch that matters only during an incident, a deploy or a migration, so you do not have to remember to clean up.

A second kind of change works on an existing alert: you turn **Open an incident** on or off for a limited time, and the previous value returns by itself.

:::note[Words used on this page]
The API stores each end time as a **lease**: the end time, the reason, who set it and its state. This page says **end time** when it means the moment, and **lease** only for the API record, its field name and its endpoints. A **timed change** is a lease on **Open an incident**.
:::

:::note[API first]
You set and change end times through the API. The Add Alert form has no field for an end time. The alert list shows a chip on each alert that has an end time (see [Read the chip in the list](#read-the-chip-in-the-list)), and you can edit, pause or delete the alert in the UI as usual.
:::

## Before you start

- The alert type must be **scheduled** or **real-time**. A composite or anomaly alert cannot be created as a temporary alert; the API answers `400` with `Only a scheduled or real-time alert can be created as a temporary alert`.
- The end time must be in the future and at most 7 days away.
- A reason is required, up to 500 characters. It is shown on the alert.
- The caller needs permission to create alerts in the target folder.
- The alert's folder identifier, `<FOLDER_ID>` (see [Find the folder identifier](#find-the-folder-identifier)).
- Temporary changes are not available in a multi-region (super cluster) Enterprise deployment. There the API answers `409` with `Temporary alert changes are not available in a multi-region deployment yet.`
- The expiry sweep that ends temporary alerts and timed changes runs on scheduler nodes only. In Enterprise it runs in the one region that holds the scheduler claim, so a temporary alert is ended by that region.

The examples use `<URL>`, `<ORG>`, `<USER>`, `<PASSWORD>` and `<FOLDER_ID>` as placeholders, the `shop_logs` stream and the `pager_critical` destination.

### If you came here directly

You need one stream that has a `level` field and one destination. Skip this if you followed [Create your first alert](create-your-first-alert.md); otherwise either use a stream and a destination you already have (change `shop_logs`, `level`, `info` and `pager_critical` in the examples to match; an unknown destination name is refused), or create the two in a minute:

1. Create the stream with one event:

   ```bash
   curl -u "<USER>:<PASSWORD>" -H "Content-Type: application/json" \
     -d '[{"level": "info", "service": "checkout", "message": "request completed"}]' \
     "<URL>/api/<ORG>/shop_logs/_json"
   ```

   **Expected result:** the response contains `"successful":1` and `"failed":0`.

2. Go to **Reliability > Notification Destinations**, click **New destination**, choose **Custom Destination**, then **Web Hook**. Set **Name** to `pager_critical`, **Template** to `prebuilt_default`, **URL** to `https://hooks.example.com/oo-test` (any URL that accepts a `POST`; it does not need to exist for the calls below to succeed) and **Method** to `POST`, then click **Save**.

   **Expected result:** `pager_critical` is listed on the **Notification Destinations** tab.

### Find the folder identifier

Every alert lives in a folder, and the create call needs the folder's identifier. List your alert folders:

```bash
curl -u "<USER>:<PASSWORD>" "<URL>/api/v2/<ORG>/folders/alerts"
```

**Expected result:** HTTP `200` and a list. Copy the `folderId` of the folder you want:

```json
{"list": [
  {"folderId": "default", "name": "default", "description": "default", "icon": null},
  {"folderId": "7539294791255744512", "name": "shop", "description": "Shop service alerts", "icon": null}
]}
```

Here `<FOLDER_ID>` is `7539294791255744512` for the `shop` folder, or `default` for the default folder. The identifier of a folder you create differs from this sample.

## Create a temporary alert

Send a normal alert body to `POST /api/v2/<ORG>/alerts?folder=<FOLDER_ID>` with one extra field, `lease`. This example watches for any `info` event every 10 minutes for the next 4 hours:

```bash
ENDS=$(( ($(date +%s) + 4 * 3600) * 1000000 ))     # microseconds since the epoch, 4 hours from now
curl -u "<USER>:<PASSWORD>" -H "Content-Type: application/json" \
  "<URL>/api/v2/<ORG>/alerts?folder=<FOLDER_ID>" -d '{
  "name": "shop_incident_watch",
  "stream_type": "logs",
  "stream_name": "shop_logs",
  "is_real_time": false,
  "query_condition": {"type": "custom", "conditions": {"version": 2, "conditions": {
    "filterType": "group", "logicalOperator": "AND", "conditions": [
      {"filterType": "condition", "column": "level", "operator": "=", "value": "info", "logicalOperator": "AND"}]}}},
  "trigger_condition": {"period": 10, "operator": ">=", "threshold": 1, "frequency": 10,
                        "frequency_type": "minutes", "silence": 10, "timezone": "UTC"},
  "destinations": ["pager_critical"],
  "enabled": true,
  "lease": {"ends_at_us": '"$ENDS"', "reason": "Watching checkout during the incident"}
}'
```

`lease` takes `ends_at_us` (microseconds), `reason`, and an optional `origin_ref` for your own reference.

:::warning[It runs at once]
Creating a temporary scheduled alert pulls its first check forward to the moment you save, instead of waiting for the next scheduled time. This example matches every `info` event, so it fires within seconds and notifies `pager_critical` straight away. Use a destination you can spare, or a filter that should not match, when you only want to try the call.
:::

**Expected result:** HTTP `200` with the alert's identifier. Copy `id` for the calls below.

```json
{"code": 200, "message": "Alert saved", "id": "3NbG6bapyJCAlfXLF5kCniEn2oW", "name": "shop_incident_watch"}
```

In **Reliability > All Alerts**, open the folder: the alert's name has a chip `Temporary, created by <you>, ends at <time>`. Hover the chip to read `Temporary, created by <you>, ends at <time>. Why: Watching checkout during the incident`.

### What the API refuses

| Request | Answer |
| ------- | ------ |
| `ends_at_us` in the past | `400` `The end time must be in the future.` |
| End more than 7 days away | `400` `The end time must be within 7 days.` |
| Empty `reason` | `400` `Give a reason; it is shown on the alert.` |
| `reason` over 500 characters | `400` |
| Composite or anomaly alert | `400` `Only a scheduled or real-time alert can be created as a temporary alert` |

## List leases

```bash
curl -u "<USER>:<PASSWORD>" "<URL>/api/v2/<ORG>/alerts/<ALERT_ID>/leases"
curl -u "<USER>:<PASSWORD>" "<URL>/api/v2/<ORG>/alert_leases?state=active"
```

The first call lists one alert's leases. The second lists up to 500 leases across the organization, newest first, only for alerts you can see. `state` is optional and narrows both calls; any value other than the six in the table below answers `400`.

**Expected result:**

```json
[{"id": "3NbG6dUjizcszxatXiWyPpZSiY2", "alert_id": "3NbG6bapyJCAlfXLF5kCniEn2oW",
  "kind": "created", "set_value": true,
  "starts_at_us": 1797508178761394, "ends_at_us": 1797522591536000,
  "set_by": "user@example.com", "set_by_name": "user@example.com",
  "reason": "Watching checkout during the incident", "state": "active"}]
```

| Field | Meaning |
| ----- | ------- |
| `kind` | `created` for a temporary alert, `creates_incident` for a timed incident change |
| `set_value` | The value the lease set. For a timed incident change, `true` means incident creation is on |
| `state` | `active`, `pending`, `ended`, `kept`, `superseded` or `removed`. The `state` filter of both list calls accepts all six. `pending` is brief: the lease is recorded before the change it covers, and a change whose request never finished is undone, so you rarely see one |
| `state_reason` | Present when OpenObserve let go of the alert, for example `The alert was deleted.` or `Left as it is: <who> changed the alert after this began.` |
| `set_by` | Who made the change. A change made by AutoObserve has `set_by` `system:autoobserve` and `set_by_name` `AutoObserve` |

`superseded` means the lease left the alert as it is. A person's save always wins, and a lease also becomes `superseded` when:

- someone saved the alert after the lease began (editing it, or pausing and resuming it, counts as a save);
- someone saved the alert during the 7 days after a temporary alert was disabled, so it is not deleted;
- the alert was deleted before the lease ended (`The alert was deleted.`);
- the final delete was refused because another object still uses the alert (`Kept, because it is still in use: ...`).

## Extend, end or keep an end time

All three take the alert id and the lease id from the list above. They work only on a lease whose `state` is `active`.

```bash
# Move the end time to 6 hours from now (at most 7 days from now)
NEW=$(( ($(date +%s) + 6 * 3600) * 1000000 ))
curl -u "<USER>:<PASSWORD>" -H "Content-Type: application/json" -X POST \
  "<URL>/api/v2/<ORG>/alerts/<ALERT_ID>/leases/<LEASE_ID>/extend" -d '{"ends_at_us": '"$NEW"'}'

# End it now
curl -u "<USER>:<PASSWORD>" -X POST "<URL>/api/v2/<ORG>/alerts/<ALERT_ID>/leases/<LEASE_ID>/end"

# Keep a temporary alert as an ordinary alert
curl -u "<USER>:<PASSWORD>" -X POST "<URL>/api/v2/<ORG>/alerts/<ALERT_ID>/leases/<LEASE_ID>/keep"
```

| Action | What happens |
| ------ | ------------ |
| **Extend** | Sets a new end time for an active lease, at most 7 days from now. An end time in the past or more than 7 days away answers `400`. |
| **End** | Does now what the end time would do: a temporary alert is disabled and deleted 7 days later; a timed incident change returns to its earlier value. An alert edited since the lease began is left as it is. |
| **Keep** | Turns an active temporary alert into an ordinary alert. It is no longer disabled or deleted. It works only before the end: once the alert has been disabled the lease is `ended` and **Keep** answers `409`. Only temporary alerts can be kept; a timed incident change answers `400`. |

Order of the checks: all three first answer `404` when the lease does not exist or belongs to another alert. **Extend** then checks the new end time (`400`), then whether the lease is still active (`409 not_active`). **Keep** checks the lease type first (`400`), then whether it is active (`409`). **End** answers `409` for a lease that is not active.

**End** does not need the alert to exist. If the alert was deleted but its lease is still `active`, **End** answers `200` with the lease: its `state` is `superseded` and `state_reason` is `The alert was deleted.` A `404` from **End** means the lease itself is not there.

## Switch incident creation on for a while

To turn **Open an incident** on for an existing alert for two hours, then let it go back by itself:

```bash
UNTIL=$(( ($(date +%s) + 2 * 3600) * 1000000 ))
curl -u "<USER>:<PASSWORD>" -H "Content-Type: application/json" -X PATCH \
  "<URL>/api/v2/<ORG>/alerts/<ALERT_ID>/creates_incident" \
  -d '{"value": true, "until_us": '"$UNTIL"', "reason": "Open incidents while we investigate"}'
```

Without `until_us` the call is a plain change that never reverts. On a **temporary alert** a plain change is also a save of the alert, so the temporary alert is no longer ended or deleted at its end time: its lease becomes `superseded` and the alert stays for good. Send `until_us` and `reason` to get a timed change, and note that a timed change on a temporary alert is refused with `409 lease_active`. `expected_version` is optional: send the `version` from the alert you read, and the call fails with `409 version_changed` if someone saved the alert since.

**Expected result:** `200` with the lease. The alert row shows the chip `Incident creation turned on by <you> until <time>`; for a turn-off it reads `turned off`.

Errors you may see:

| Answer | Meaning |
| ------ | ------- |
| `409 version_changed` | The alert was edited after the version you sent, or while the call ran. Read it again and retry. |
| `409 lease_active` | The alert is temporary (`This alert is temporary; keep it first, or set incident creation when creating it.`), or it already has a timed incident change (`Incident creation is already held for a window on this alert; extend or end that one.`). One timed change per alert. |
| `409 change_in_progress` | Another change on the same alert is still running. Retry shortly. |
| `409 not_active` | The lease you named is not active. |
| `409 multi_region` | Not available in a multi-region deployment. |
| `400` | The window is longer than 7 days or the reason is missing, or you tried to turn incidents on for a per-group alert. Turning them off is never refused. |
| `503` | `The change took too long and will be undone within a few minutes. Try again.` The change is undone for you; retry later. |

## Read the chip in the list

The alert list shows a chip next to the name of every alert whose end time has not passed yet. It disappears once the end time has passed.

| Chip | What it shows |
| ---- | ----- |
| `Temporary, created by <who>, ends at <time>` | A temporary alert |
| `Incident creation turned on by <who> until <time>` | A timed incident change that turned incidents on |
| `Incident creation turned off by <who> until <time>` | A timed incident change that turned them off |

Hover for the reason. The chips sit beside the **Acknowledged** and **Muted** chips; see [The alerts list](alerts-list.md).

## What happens at the end

- The expiry sweep runs every minute on scheduler nodes, and in Enterprise only in the region that holds the scheduler claim, so an alert can run up to about a minute past its end time. If no scheduler node is running, nothing ends.
- A temporary alert is disabled at the end. It remains in its folder, paused, for 7 days so you can look at its history, then it is deleted. **Keep** works only before the end: once the alert is disabled the lease is `ended` and **Keep** answers `409`. To rescue a disabled temporary alert, save it again (for example, resume it): any save during the 7 days stops the delete.
- If anyone saved the alert after it was created (for example, you changed its threshold in the UI, or paused and resumed it), the lease is marked `superseded` at the end and the alert is **not** disabled or deleted. Make changes you want to keep through the endpoints above, or accept that an edited alert stays.
- A timed incident change returns to the value the alert had before, unless someone edited the alert in the meantime. In that case the person's edit stays.

## Limits

- Longest end time: 7 days from now. Maximum reason length: 500 characters.
- A deleted temporary alert is removed 7 days after its end.
- Anomaly and composite alerts cannot be temporary alerts.
- Not available in a multi-region deployment.

## FAQ

**Can I create a temporary alert in the UI?** No. Create it with the API. You can see, edit, pause and delete it in the UI.

**Does editing a temporary alert in the UI cancel its end?** Yes. Saving the alert after it was created means that, at the end time, the alert is left as it is and the lease shows `superseded`. If you want it to stay, that is what you want. If you want it to disappear, end it with `.../end` and do not edit it afterwards (an edit during the 7 days after the end also keeps it), or simply delete the alert.

**Can the end time be more than 7 days away?** No. Extend it again before it ends.

**How do I find every temporary alert?** `GET /api/v2/<ORG>/alert_leases?state=active`.

## Related

- [Create your first alert](create-your-first-alert.md)
- [The alerts list](alerts-list.md)
- [Downtimes](downtimes.md): silence an alert for a window instead of ending it
- [Incidents](../incidents/index.md)
