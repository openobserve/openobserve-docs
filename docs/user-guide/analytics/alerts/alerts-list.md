---
title: The Alerts List
metaTitle: Alerts List, Firing Counters and Tag Filter | OpenObserve
description: "Read the Alerts page: the Firing view that opens by default, the state tiles and what each one counts, the tag filter, the chips on each row, and the links that open the list pre-filtered."
---

# The alerts list

The **All Alerts** tab is where you see which alerts are firing right now, which ones failed to evaluate or deliver, and which ones to open next. This page explains what the page opens on, what each counter means, and how the filters combine.

Go to **Reliability > All Alerts**. The screenshots come from a larger example than the tutorial builds: the `shop` folder of [Create your first alert](create-your-first-alert.md) with four alerts, of which three were firing. If you only followed the tutorial, your `shop` folder holds one alert, `shop_error_spike`, and it is quiet, so the **Firing** view shows `No alerts firing in this folder`. [Make an alert fire](#make-an-alert-fire-from-the-sample-data) below gives you a firing one in two minutes.

## It opens on what is firing

A fresh visit selects the **Firing** tile, so the table lists only the alerts that are firing in the selected folder. Click the tile again, or choose **All states**, to see everything.

![The Alerts page in the shop folder with the Firing tile selected: three firing alerts, one with a Temporary chip and one with an Incident creation chip](images/alerts-list-firing-v1.png)

If nothing is firing the table shows `No alerts firing in this folder` and `Everything in this folder is quiet.` with a **Show all alerts** button. With **All folders** chosen in the search box, the title reads `No alerts firing in any folder`. If a type tab is selected, the title names the type, for example `No Scheduled alerts firing in this folder`.

:::note[Links that open the list pre-filtered]
Add `?state=` to the URL of the **All Alerts** page to choose the tiles: `state=firing`, `acknowledged`, `error`, `notify_failed`, `recent`, `failed`, `active` or `paused`, or `state=all` to show every alert. A `?state=` link replaces the Firing default. Add `?level=critical` or `?level=warning` to show only alerts firing at that level; a removable chip `Firing at critical level` appears above the table.
:::

## Make an alert fire from the sample data

The sample spike is hours old, so `shop_error_spike` stays quiet. To see a firing alert, create a second alert in the `shop` folder that looks at the whole 24 hours instead of 10 minutes:

1. Click **New alert**, name it `shop_errors_24h`, and choose the `shop` folder.
2. Pick the `shop_logs` stream and the **Count events** chip, with **Where** `level` is `error`.
3. Set **Over** to `the last 24 Hours`, and **Alert when** to `at least` `200`.
4. In **When should we alert you?**, set **Check Every** to `1` minute, and add a **Warning Level** of `100`.
5. Leave **Destination** empty (the form warns `Nobody will be told`) or pick `pager_critical`, then click **Save**.

**Expected result:** within a minute or two the alert's **Last Outcome** reads **Firing**, the **Firing** tile shows `1`, and the alert's detail page header shows `Critical`. Each row under **Alert History** reads like `255 >= 200 → Critical`: the sample data holds about 255 errors, and the value changes as the data ages. When you finish, [delete it](create-your-first-alert.md#clean-up).

## The state tiles

The strip above the table has nine tiles. You can select several; the table then shows the alerts that match **any** of them. The number on a tile is the count for the folder or scope you are looking at. It does not change when you select a tile or a tag, so you can see how many alerts are in each state while you filter.

| Tile | Counts the alerts that |
| ---- | ---------------------- |
| **All states** | Are in the folder |
| **Failed** (Enterprise and Cloud) | Are anomaly alerts whose model training failed |
| **Firing** | Are firing now: the last evaluation fired or its notification failed, or a firing is open. A firing that you muted still counts. A paused alert never counts. The tile has no level choice: the page has no control for warning or critical, and only `?level=` in the address narrows by level (see [Tell warning from critical](#tell-warning-from-critical)) |
| **Acknowledged** | Are firing and someone has acknowledged them |
| **Eval errors** | Had an error on their last evaluation |
| **Delivery failed** | Fired on their last evaluation but could not deliver the notification |
| **Triggered < 15m** | Last met their condition within the last 15 minutes |
| **Active** | Are enabled |
| **Paused** | Are disabled |

**Failed** is a health overlay, so a failed anomaly alert also counts under **Active** or **Paused**. **Active** and **Paused** together equal **All states**.

If the status cannot be loaded, **Firing**, **Acknowledged**, **Eval errors** and **Delivery failed** show `—` and the page shows `Couldn't load alert status` until it recovers.

## Filter by type, folder and name

- The tabs above the tiles narrow the table to **All**, **Scheduled**, **Realtime**, **Composite** or **Anomaly** (Enterprise and Cloud) alerts.
- The search box matches alert names. The **This folder** and **All folders** switch inside it chooses the scope.
- The refresh button reloads the list and shows how long ago it ran.

## Tell warning from critical

The list has no level column and no level filter control: you cannot pick warning or critical by clicking anything on the page, and the **Firing** tile counts both levels together. The only way to list one level is to type it into the page address, as described above.

The **Last Outcome** chip reads **Firing** at either level. To see the level of one alert, open it: the header chip reads `Critical` or `Warning` and says how long it has been firing. To list only one level, add `?level=critical` or `?level=warning` to the page address, for example `.../alerts?state=firing&level=critical`. The chip `Firing at critical level` that appears can be removed with its close button. The tiles ignore the level; it narrows only the table.

## Filter by tag

When any alert in the scope has a tag, a **Filter by tag** box appears. Open it, pick one or more tags, and the table keeps only the alerts that carry **all** the selected tags. The box lists only the tags that appear in the alerts of the current scope.

![Two tags, prod and service:shop, selected in Filter by tag: two of the four alerts remain while the tiles keep their folder totals](images/alerts-list-tag-filter-v1.png)

In the larger example, `prod` is on all four alerts and `service:shop` on two, so choosing both leaves `shop_error_spike` and `shop_errors_24h`. The tile counts do not change.

Add tags on the **Advanced** tab of the alert under **Organize > Tags**. Tags are lowercased and written bare (`prod`) or as `key:value` (`service:shop`). See [Alert tags](advanced-alert-configuration.md#alert-tags). From a script, `GET /api/v2/<ORG>/alerts?tags=prod,service:shop` applies the same rule on the server: send the tags as one comma-separated value. Repeating the parameter (`?tags=a&tags=b`) is rejected.

## Read a row

| Column | Shows |
| ------ | ----- |
| **Name** | The alert name, with chips for **Acknowledged**, **Muted**, a temporary alert and a timed incident change |
| **Last Outcome** | The result of the last evaluation, for example **Normal** or **Firing** |
| **Priority** | `P1` to `P5`, or a dash when the alert has none |
| **Groups** | For an alert that fires per group, how many groups are firing |
| **On-Call Team** (Enterprise and Cloud) | The team the alert routes to, or `From ownership` |
| **Tags** | The alert's tags |
| **Actions** | Row actions such as edit and clone, and a more-actions menu |

The chips on the name column are:

| Chip | Meaning |
| ---- | ------- |
| `Temporary, created by <who>, ends at <time>` | A temporary alert. See [Temporary alerts](temporary-alerts.md) |
| `Incident creation turned on by <who> until <time>` | A timed incident change |
| **Acknowledged** | A person took ownership of the firing |
| **Muted** | Notifications are silenced until a time |

Click a row to open the alert's detail page. The header shows the current level (`Critical`, firing for 3 min), a **Runbook** button when the alert has a runbook URL, and **Acknowledge**, **Mute** and **Edit** buttons. Under **Alert History** each evaluation shows the value, the threshold and the level, for example `255 >= 200 → Critical`.

![The detail page header of a firing alert (shop_errors_24h in the larger example) with the Critical level chip, the Runbook button, and the Acknowledge, Mute and Edit buttons](images/alert-detail-runbook-v1.png)

## Troubleshoot

| Symptom | Cause and fix |
| ------- | ------------- |
| The page is empty and says nothing is firing | The **Firing** tile is selected by default. Choose **All states** or click **Show all alerts**. |
| An alert is firing but the **Firing** tile does not include it | The alert is paused, or its folder is not the one selected. Switch to **All folders**. |
| `Filter by tag` is missing | None of the alerts in the current scope has a tag. |
| A tag you added does not appear in `Filter by tag` | The box lists the tags in the current scope. Change **This folder** to **All folders**. |
| The counts are `—` | Status could not load. Refresh the page. |
| A selected tag shows no rows | Several tags are combined with AND. Remove a tag to widen the filter. |

## Limits

- The tag filter combines tags with AND. There is no OR.
- Tiles combine with OR.
- The tag box lists only tags in the current scope.

## Related

- [Create your first alert](create-your-first-alert.md)
- [Alert History](alert-history.md)
- [Temporary alerts](temporary-alerts.md)
- [Advanced Alert Configuration](advanced-alert-configuration.md)
