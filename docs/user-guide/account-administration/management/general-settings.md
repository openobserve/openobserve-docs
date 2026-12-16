---
title: General Settings
description: General Settings configure OpenObserve scrape interval, data retention defaults, light and dark theme colors, usage stream, and Enterprise branding like custom logo and logo text.
---

## General settings
This page explains how to use the organization settings under **Settings** in OpenObserve. They cover scrape interval, data retention defaults, theme colors, and Enterprise branding. In the UI they sit on two neighboring tabs: **General Settings** (theme and query defaults such as the scrape interval) and **Organization Parameters** (usage stream and data retention defaults, among others). This page documents both. 

## What you can do in general settings
General settings provides the following configuration options:

- Scrape interval
- Max series per PromQL query
- Theme configuration for light and dark modes
- Enterprise branding features such as custom logo text and custom logo
- Enable Usage Stream
- Data retention defaults per stream type (Enterprise)

:::note[Note]
`_meta` organizations can access all settings. Regular organizations see only the options allowed for their specific license and permissions. **Data retention defaults** does not vary this way: the **Organization Parameters** tab shows it in every organization of an Enterprise build, without checking your role or licence, and hides it only in open source. What your role changes is whether a save is accepted; see [Set the defaults in the UI](#set-the-defaults-in-the-ui).
:::

### Scrape interval
> This setting is available for all organizations.

![General Settings page with Scrape Interval, Max Series Per Query and Manage Theme](../../../images/theme-config-v2.png)
The scrape interval defines how often the monitoring system collects metrics. Enter the number of seconds in **Scrape Interval (In Seconds)** and select **Save**.

### Max series per query
**Max Series Per Query** sets the maximum number of series a single PromQL query can return, which keeps the UI responsive with large result sets. Leave it empty to use the system default (40,000).

### Enable Usage Stream
**Enable Usage Stream**: when enabled, OpenObserve writes this organization's usage/billing data into its own `usage` stream so you can view per-organization ingestion and usage locally. Turn it on in **Settings > Organization Parameters**.

### Data retention defaults
> The organization screen and the `data_retention` API are available in Enterprise deployments only. The global setting, `ZO_COMPACT_DATA_RETENTION_DAYS`, works in every edition. The organization defaults were added in version 1.3.0 (available from 1.3.0-rc1); an older Enterprise version has no such section.

**In short:** unless you change it, a stream keeps its data for 3650 days. To keep logs for 21 days and metrics for 180 days in one organization, set **Logs** to `21` and **Metrics** to `180` under **Settings > Organization Parameters > Data retention defaults**, then select **Save** (steps 1 to 5 in [Set the defaults in the UI](#set-the-defaults-in-the-ui); the whole example, with the numbers to expect, is in the [Worked example](#worked-example-logs-21-days-metrics-180-days)). On open source there is no such section: you set the same numbers with a server variable, see [Open source](#open-source).

**Jump to:** [Set the defaults in the UI](#set-the-defaults-in-the-ui) | [Set the defaults using the API](#set-the-defaults-using-the-api) | [Open source](#open-source) | [Troubleshooting](#troubleshooting) | [Before you upgrade](#before-you-upgrade)

#### Which path is mine?

To tell which edition you run, open **Help (?) > About**. An Enterprise build shows **Enterprise License Details**; an open-source build says it is the Open Source Edition.

| You run | What you can do |
| --- | --- |
| **Open source** | Set `ZO_COMPACT_DATA_RETENTION_DAYS` on the servers and restart them, for example `ZO_COMPACT_DATA_RETENTION_DAYS=3650,logs:21,metrics:180` for 21 days of logs, 180 days of metrics, and 3650 days for traces, profiles and the other stream types. The plain number applies to every type you do not list, so name what you want to keep. You can also set **Data Retention** on a single stream. See [Open source](#open-source). |
| **Enterprise** | Everything above, plus per-organization defaults in **Organization Parameters** or with the API. Start at [Set the defaults in the UI](#set-the-defaults-in-the-ui). |
| **OpenObserve Cloud** (including a trial organization) | The web app treats a Cloud build as an Enterprise build, so look at **Settings > Organization Parameters**: if the **Data retention defaults** section is there, the Enterprise path applies to you. If it is not, follow the open-source path and use the **Data Retention** of a stream; a server variable is something only the person who runs the servers can set, so ask them for the value of `ZO_COMPACT_DATA_RETENTION_DAYS`. |

**Set one stream's retention (every edition, including Cloud).** It works without any default, and a stream's own value always wins:

- In the UI: **Streams** > **Stream Detail** icon > **Configuration** tab > type `30` in **Data Retention (days)** > **Update Settings**.
- With the API: `PUT /api/<org_id>/streams/<stream_name>/settings?type=logs` with the body `{"data_retention": 30}`.
- What a stream accepts (any whole number from 1 up, `0` to inherit) is in [Data Retention (days)](../../data-processing/streams/stream-details.md#data-retention-days). A shorter number than before deletes the older data.

#### Read this before you change a value

**Which value a stream gets**, most specific first: the stream's own **Data Retention**, then the organization row for its type, then the organization **Default**, then the global value for its type, then the global default. The first one that is set (above 0) wins. The full order is in [Which retention a stream gets](#which-retention-a-stream-gets).

Two words used in the warning: **global** is the value set on the server with `ZO_COMPACT_DATA_RETENTION_DAYS` (3650 days when not set), and a stream **inherits** when its own **Data Retention** is empty or `0`, taking the first default that is set. All the terms are in [Terms used on this page](#terms-used-on-this-page).

:::warning[Saving a shorter value deletes data]
A shorter retention deletes the older data of every stream that inherits it, and nothing brings it back. There is no confirmation dialog. Read [Shortening retention deletes data](#shortening-retention-deletes-data) before you save, and if you use the API, read [Set the defaults using the API](#set-the-defaults-using-the-api) first: it replaces all your stored values.

Two more ways to delete data without meaning to:

- **Upgrading** can start deleting data if your server runs with `ZO_COMPACT_DATA_RETENTION_DAYS=0`: a global `0` no longer turns retention off. Read [Before you upgrade](#before-you-upgrade) first.
- **A plain number on the server.** `ZO_COMPACT_DATA_RETENTION_DAYS=30,logs:21,metrics:180` sets every type you do not name (traces, profiles and the others) to 30 days, shortening them from 3650. See [Open source](#open-source).
:::

:::note[No organization-level minimum for compliance streams]
A *compliance stream* is a stream whose storage class is `compliance` (`storage_type = compliance` in the [stream settings API](../../../reference/api/stream/setting.md); it writes to infrequent-access storage). The 30-day minimum for those streams is checked only when a retention value is set on the stream itself. An organization **Default**, a type row, or the global value can leave a compliance stream below 30 days. The only floor on those values is 3 days. To control who can lower retention, turn RBAC on and give Update on Settings only to people you trust with deletion.
:::

#### Terms used on this page

- **Global**: the value set on the server with [`ZO_COMPACT_DATA_RETENTION_DAYS`](../../../administration/configuration/environment-variables.md). It applies to every organization on that server, and is 3650 days when you do not set it. If you do not run the servers, ask the person who does for its value (on Enterprise, **Global: ...** under each row of **Data retention defaults** shows it too).
- **Inherit**: a stream whose **Data Retention** field is empty (or `0`) has no retention of its own. It takes the first default that is set, instead of a number of its own.
- **Stream type**: logs, metrics, traces, or profiles.
- The **hint under the Data Retention field** says "use the default for this stream type", but the number can come from any level: an organization type row, the organization **Default**, a global per-type value or the global default. To find which one, see [Which level did my number come from](#which-level-did-my-number-come-from).
- The **compactor** is the background part of OpenObserve that merges small files and, on a schedule, deletes data that has outlived its retention. It runs on nodes with the compactor role; a single-node install runs it in the same process. When it deletes, and the timers that set it, are in [When retention runs](#when-retention-runs).
- An **index stream** is an internal stream OpenObserve creates for another stream (stream type `index`, named `<source stream>_<source type>`). It has no retention setting of its own and expires with its source stream.
- A **Security source stream** is a logs stream that [Security](../../security/data-sources.md) reads as security data, either because OpenObserve recognized it or because you included it by hand. Shortening its retention needs an extra permission (see [Shortening retention deletes data](#shortening-retention-deletes-data)).

#### The Data retention defaults section

**Data retention defaults** sets how many days this organization keeps the data of streams that have no retention of their own. Use it to give every logs, metrics, traces, or profiles stream the same retention without editing each stream. To open it, select **Settings** in the left navigation, then the **Organization Parameters** tab.

![Organization Parameters page with the Data retention defaults section, showing a Default row and Logs and Traces rows](images/org-parameters-data-retention-defaults.png)

The screenshot is an example with different rows from the worked example: it shows **Default** at `30`, **Logs** at `14` and **Traces** at `90`, while the [Worked example](#worked-example-logs-21-days-metrics-180-days) sets **Logs** to `21` and **Metrics** to `180`.

The section has a **Default** row and optional rows for individual stream types. Each row shows the value in days. Under the row name, **Global: ...** or **Global {type}: ...**, for example **Global: 30 days** or **Global Logs: 30 days**, shows what applies today without an organization value: a number of days, or **keep forever**, which means there is no global limit (a stream or type value can still delete data). That text comes from `ZO_COMPACT_DATA_RETENTION_DAYS` on the server, not from anything saved in the organization.

| Row | What it sets |
| --- | --- |
| **Default** | Days for every stream whose type has no row of its own below, including other stream types such as service graph and metadata, except derived metadata streams, which follow their source stream (see [Which stream types follow which row](#which-stream-types-follow-which-row)). Enrichment tables are never expired by retention. |
| **Logs**, **Metrics**, **Traces**, **Profiles** | Days for streams of that type only. Click **Add stream type** to add a row, and the close icon on a row to remove it. The **Add stream type** list offers only the types that have no row yet, and the button is disabled once all four have one. |

#### Set the defaults in the UI

The section is shown on the **Organization Parameters** tab of every Enterprise build. The UI does not check your role or licence before showing it. Whether a save is accepted depends on role-based access control (RBAC):

- **RBAC on** ([OpenFGA](../identity-and-access-management/enable-rbac-in-openobserve-enterprise.md), `O2_OPENFGA_ENABLED`, which is `false` unless you turn it on; the Enterprise [Helm values](../../../enterprise-setup/amazon-eks.md) have `openfga.enabled` on by default): saving needs the **Update** permission on **Settings**. By role, only **Admin** has it. **Editor** and **Viewer** do not: the server refuses their save with `403`. An Editor can be given the permission through a custom role. See [Role-based access control](../identity-and-access-management/role-based-access-control.md) and [Enable RBAC](../identity-and-access-management/enable-rbac-in-openobserve-enterprise.md).
- **RBAC off**: there is no permission check on this call. Any user who can sign in to the organization can save new defaults, and so can start the deletion of data. Turn RBAC on if you need to control who can change retention.

A Viewer or Editor can still open the tab and read the values, because reading settings (`GET /api/{org_id}/settings`) needs only the **Get** permission on **Settings**, which the Admin, Editor and Viewer roles hold. The **User** role has no access, and a custom role without it cannot load the page.

The save is a `POST /api/{org_id}/settings` call. [Audit Trail](audit-trail.md) records non-ingestion API calls with their request bodies, but only while `O2_AUDIT_ENABLED` is on (it is on by default).

##### Shortening retention deletes data

:::warning[Read this before you select Save]
- **It deletes data and cannot be undone.** Saving a shorter value removes data older than the new period from every stream that inherits it, once the compactor runs. There is no confirmation dialog.
- **Raising the value later does not bring data back.** Deleted data is gone, and [Extended Retention](../../data-processing/streams/extended-retention.md) cannot select ranges that are already deleted.
- **A quick revert helps only for streams not yet processed.** Each compactor node runs its own retention timer for the streams it owns (see [When retention runs](#when-retention-runs)). The timers are not tied to your Save, so some streams can get delete jobs within seconds of it. Restoring the old value protects only the streams whose node has not run yet. A delete job that was already created is not rechecked, still runs after you raise the value, and is carried out within about 13 seconds by default.
- **The API replaces all your stored defaults.** A key you leave out can shorten that type; see [Set the defaults using the API](#set-the-defaults-using-the-api), first bullet. In the UI, `data_retention` is sent only when you edited something in **Data retention defaults** (saving another setting, such as the usage stream, does not send it). When you did edit it, the UI sends the **Default** and every row on screen, so a type is reset only if you removed its row. The hazard is mainly for API and script callers.
- **Security source streams need extra permission (RBAC on).** If the change shortens the retention of a Security source stream (see [Terms used on this page](#terms-used-on-this-page)), you also need the Delete permission on Security. Without it, the save is refused with "Security source streams need the Security delete permission". See [Security](../../security/index.md).
- **Nothing younger than the period is deleted early.** The compactor deletes whole days that end before now minus the retention period, so the rounding keeps up to about a day of extra data rather than deleting it early. This holds while the resolved value stays the same: lowering any level, or the other ways to delete data (deleting a stream or a time range), delete data that is younger than the old period.
:::

##### Save the defaults

Before you save a shorter value, see what it would delete. Data older than today minus the new period goes. For one stream, open **Stream Details**: **Time range** shows the timestamp of its oldest data, and the cards show **Events** and **Ingested Data** for the whole stream. For a logs stream you can count what is past the cutoff by running `SELECT count(*) FROM "<stream_name>"` in **Logs** with a time range that ends at the cutoff. These numbers come from stream statistics that are recalculated every `ZO_CALCULATE_STATS_INTERVAL` seconds (600 by default), so they can lag. To find the streams a change does not reach, see [See which streams have their own retention](#see-which-streams-have-their-own-retention).

To set the defaults:

1. Select **Settings** in the left navigation, then the **Organization Parameters** tab.
2. In **Data retention defaults**, enter the number of days in **Default**, or click **Add stream type**, pick a type, and enter its days. A new row starts blank: leave it blank and the row shows **Use at least 3 days, or remove this type**, and nothing is saved until you fill it or remove it. A blank **Default** is allowed and means "use the global value".
3. Select **Save** in the bar at the bottom of the Settings pane. This is the Save of the **Organization Parameters** tab (the **General Settings** tab has its own bar). The bar reads **No changes to save** and **Save** is disabled until you edit something; after that it counts **unsaved changes**. If a field shows an error, **Save** scrolls to it and saves nothing. When the save works, the message **Organization settings updated successfully** confirms the change.
4. Verify it worked: go to **Streams**, select the **Stream Detail** icon of a stream of that type, and open the **Configuration** tab. With **Data Retention (days)** empty, the text under it shows the number the stream now inherits, for example **Leave empty to use the default for this stream type: 21 days**. Through the API, `resolved_data_retention` shows the same numbers; see [Set the defaults using the API](#set-the-defaults-using-the-api). This confirms the saved value only. Deletion happens later, after the next retention run and the file-deletion delay (120 minutes by default); check that data is gone only once both have passed.
5. After the next retention run (see [When retention runs](#when-retention-runs)), check the result: open **Stream Details** for the stream and read the start of **Time range**. It should be no older than the new period, plus up to about a day, because retention deletes whole days. The card can lag by up to `ZO_CALCULATE_STATS_INTERVAL` seconds.
6. **Super cluster only:** repeat step 4's API check in every region (`GET /api/<org_id>/settings`) and compare `data.data_retention` and `resolved_data_retention`. Do not rely on the change until they match everywhere; see [Limits and notes](#limits-and-notes).

Values must be whole numbers.

- **Default**: leave it empty or enter `0` to use the global value. Otherwise enter at least 3. A value such as `1`, `2`, `-5` or `2.5` shows **Use 0 or at least 3 days**.
- **Stream type rows**: enter at least 3. An empty row, `0`, or a value below 3 shows **Use at least 3 days, or remove this type**. Remove its row to inherit the organization **Default**, or the global value when **Default** is empty.
- Save is refused while any of these messages is showing.
- Values above 10,000,000 days are treated as 10,000,000.

#### Worked example: logs 21 days, metrics 180 days
Goal: in one organization, keep logs for 21 days and metrics for 180 days, and leave everything else at the global value. The server uses the built-in global default of 3650 days, and this organization has no defaults saved yet.

| In the UI (**Data retention defaults**) | Value |
| --- | --- |
| **Default** | empty |
| **Logs** | `21` |
| **Metrics** | `180` |

The same through the API, using the calls explained later in [Set the defaults using the API](#set-the-defaults-using-the-api). In the calls, `<host>` is your server address and `<org_id>` is the identifier of the organization: the value of `org_identifier` in the address bar when you open **Settings** (often `default`). `O2_USER` and `O2_PASSWORD` are your sign-in. First read what is stored, so that nothing you want to keep is lost:

```bash
curl -u "$O2_USER:$O2_PASSWORD" "https://<host>/api/<org_id>/settings"
```

Look at `data.data_retention`. For this organization it shows `{ "default": 0, "logs": 0, "metrics": 0, "traces": 0, "profiles": 0 }`, so there is nothing to keep. If yours shows other numbers, copy them into the call below. Then send all five keys, changing only the ones you mean to change:

```bash
curl -u "$O2_USER:$O2_PASSWORD" -H "Content-Type: application/json" \
  -X POST "https://<host>/api/<org_id>/settings" \
  -d '{"data_retention": {"default": 0, "logs": 21, "metrics": 180, "traces": 0, "profiles": 0}}'
```

:::warning[Send every key, not only the changed ones]
Sending only `{"data_retention": {"logs": 21, "metrics": 180}}` would also reset `default`, `traces` and `profiles` to `0` (see [Set the defaults using the API](#set-the-defaults-using-the-api), first bullet). In an organization that had `traces: 90` and `default: 30`, traces would fall back to 30 days and the traces older than 30 days would be deleted.
:::

Then `GET /api/<org_id>/settings` returns the values you set under `data`, and what each type resolves to under `resolved_data_retention`:

```json
{
  "data": { "data_retention": { "default": 0, "logs": 21, "metrics": 180, "traces": 0, "profiles": 0 }, "...": "..." },
  "resolved_data_retention": { "default": 3650, "logs": 21, "metrics": 180, "traces": 3650, "profiles": 3650 }
}
```

What to expect: a logs stream with an empty **Data Retention** field shows **21 days** under the field, a metrics stream **180 days**, and a traces stream **3650 days**. A logs stream that has `7` typed on it keeps 7 days. If this organization used to keep logs for 3650 days, the compactor now deletes logs older than 21 days on its next retention run.

**A mixed organization.** Now take another organization, with the global default left at 3650, **Default** set to `30` and a **Logs** row of `21`. Three streams in it resolve like this:

| Stream | Type | **Data Retention** on the stream | Resolves to | Why |
| --- | --- | --- | --- | --- |
| `app_logs` | logs | `7` | 7 days | The stream's own value always wins. |
| `web_logs` | logs | empty | 21 days | No value of its own, so the **Logs** row applies. |
| `app_traces` | traces | empty | 30 days | No value of its own and no **Traces** row, so the organization **Default** applies. |

For this organization `resolved_data_retention` is `{ "default": 30, "logs": 21, "metrics": 30, "traces": 30, "profiles": 30 }`. Clear **Default**, and `app_traces` falls back to the global 3650.

#### Which retention a stream gets
OpenObserve uses the first value that is set (greater than 0), from the most specific to the least:

1. The **Data Retention** set on the stream itself. Clearing the field and saving it sets the stream's own value to `0`, so the stream inherits the next level straight away. The old number is not kept anywhere.
2. The organization row for the stream's type, for example **Logs**.
3. The organization **Default**. **Warning:** setting it for the first time takes precedence over global per-type values such as `ZO_COMPACT_DATA_RETENTION_DAYS=metrics:180`, so a type you configured on the server can get a shorter period. Add a row for that type, or leave **Default** empty, to keep the server value.
4. The global value for the stream's type.
5. The global default, set by [`ZO_COMPACT_DATA_RETENTION_DAYS`](../../../administration/configuration/environment-variables.md). The global default is 3650 days. The variable can also set per-type global values, for example `30,logs:21`.

A stream keeps its data forever only when every one of these levels is `0`. The built-in global default is 3650, so this happens only when you set the global value to `0` (and no organization, type, or stream value is set). Storage then grows without limit, and nothing deletes data for you. A global `0` is therefore not a switch that turns retention off: it only means there is no global limit, and a stream, type or organization value still deletes data past it (see [Before you upgrade](#before-you-upgrade)). Streams that retention never deletes: enrichment tables and `file_list` streams are skipped by it, and so is an index stream whose source stream cannot be identified (it is kept, whatever any level says).

To list the streams that do have a value of their own, and so ignore every default, see [See which streams have their own retention](#see-which-streams-have-their-own-retention).

A change applies to existing streams that have no retention of their own, and the compactor removes data older than the new period on its next retention run; see [When retention runs](#when-retention-runs).

Streams that already have a value of their own keep it as their own retention, and organization defaults do not change them. This includes streams created with the **New stream** form in version 1.2.0 or earlier (the form has been pre-filled with `14` since at least version 0.10.0). The form saved the number in **Data Retention** as the stream's own value whenever the field was shown, which needed a global value above 0 (the built-in 3650 qualifies). A stream created there with the field left as it was has `14` (or whatever was typed) and ignores the organization **Default**, the type rows and the global value. Streams created from version 1.3.0 do not get this pre-filled value: an empty field is saved as no value of its own.

To make such streams inherit, clear **Data Retention** on each stream (**Stream Details > Configuration**) and save, or set `data_retention` to `0` for the stream with `PUT /api/{org_id}/streams/{stream_name}/settings`, as described in the [stream settings API](../../../reference/api/stream/setting.md). The stream then inherits straight away, so if the inherited period is shorter than the old number, the data in between is deleted on the next retention run. A stream you create now with **Data Retention** left empty has no value of its own and inherits.

##### Which stream types follow which row

| Stream type | What controls it, after the stream's own value | Can you set it per type? |
| --- | --- | --- |
| Logs | **Logs** row, then organization **Default**, then global `logs:<days>`, then the global default | Yes: UI row, `logs` key in the API, `logs:<days>` in the server variable |
| Metrics | **Metrics** row, then the same chain | Yes, as for logs |
| Traces | **Traces** row, then the same chain | Yes, as for logs |
| Profiles | **Profiles** row, then the same chain | Yes, as for logs |
| Service graph | Organization **Default**, then the global default | No: no row, no global per-type value |
| Metadata (not derived) | Organization **Default**, then the global default | No |
| Derived metadata: distinct-values streams (`distinct_values_<type>_<source>`) and the trace time index (`trace_time_index_<source>`) | The source stream, unless the derived stream has its own value above 0 | No: they follow their source |
| Index streams (`<source stream>_<source type>`) | The source stream; no setting of their own. If the source cannot be identified, the index stream is kept | No |
| Enrichment tables (and `file_list` streams) | Never expired by retention; the stream form has no **Data Retention** field for enrichment tables | Not applicable |

:::note[Derived streams]
**Can a trace time index outlive its traces?** Normally not. The trace time index stores a copy of its source traces stream's own **Data Retention** value (`0` when the traces stream has none, in which case it follows the traces stream's inherited value). OpenObserve refreshes that copy whenever traces are written to the source stream. So if you change the **Data Retention** of a traces stream that has its own value, the index keeps the old number until the next trace is ingested into that stream. Until then the index can outlive the traces if you shortened the value, or expire before them if you lengthened it. Changing an organization or global value reaches both at once while the traces stream has no value of its own, because the copy is then `0`.
:::

#### When retention runs
This is the one place that lists the timers; other sections link here.

- **Job timer.** Each compactor node generates retention jobs for the streams it owns every [`ZO_COMPACT_DATA_RETENTION_INTERVAL`](../../../administration/configuration/environment-variables.md) seconds (3600 by default) plus about 3 seconds.
- **Allowed hours.** When [`ZO_COMPACT_RETENTION_ALLOWED_HOURS`](../../../administration/configuration/environment-variables.md) is set, nothing is generated outside those hours (UTC); the next run is then the next allowed hour, up to about 24 hours away.
- **Carrying the job out.** A generated job is carried out within about [`ZO_COMPACT_INTERVAL`](../../../administration/configuration/environment-variables.md) plus 3 seconds (the base interval of the compactor's jobs, 10 seconds by default, so about 13).
- **File delay.** The files are removed after [`ZO_COMPACT_DELETE_FILES_DELAY_MINUTES`](../../../administration/configuration/environment-variables.md) (120 by default).
- **Whole days.** Retention deletes whole days, so up to about a day of data older than the period can remain.

#### Which level did my number come from
The hint under a stream's **Data Retention** field gives a number but not its level. To find the level, check these in order and stop at the first that applies. Replace `<host>`, `<org_id>` and `<stream_name>`, and set `O2_USER` and `O2_PASSWORD` in your shell first.

1. **The stream itself.** Call `GET /api/<org_id>/streams/<stream_name>/schema?type=logs`. If `settings.data_retention` is above `0`, the stream's own value is used.
2. **The organization (Enterprise).** Otherwise `inherited_retention_days` is the number the stream gets. Call `GET /api/<org_id>/settings` and read `data.data_retention`. If the key for the stream's type (`logs`, `metrics`, `traces` or `profiles`) is above `0`, that type row set it; if it is `0`, and `default` is above `0`, the organization **Default** set it. Service graph and metadata streams have no type key, so only `default` applies to them.
3. **The server.** If everything in step 2 is `0`, or you run open source (where `data` has no `data_retention`), the number is global, the same as the stream's type under `resolved_data_retention`. It comes from `ZO_COMPACT_DATA_RETENTION_DAYS` on the server: the per-type value such as `logs:21` if there is one, otherwise the plain number, otherwise 3650. If you do not run the servers, ask the person who does for that variable.

An index stream and a derived metadata stream follow their source stream, so run the check on the source stream (see [Which stream types follow which row](#which-stream-types-follow-which-row)).

#### See which streams have their own retention
A stream with its own **Data Retention** ignores every default on this page, so list those streams before you change a default or upgrade. Run this as the root user or an Admin: with RBAC on, the list returns only the streams the caller may see. Replace `<host>` and `<org_id>`, and set `O2_USER` and `O2_PASSWORD` in your shell first; the call needs `jq`.

```bash
for t in logs metrics traces profiles service_graph metadata; do
  curl -s -u "$O2_USER:$O2_PASSWORD" "https://<host>/api/<org_id>/streams?type=$t" \
    | jq -r --arg t "$t" '.list[] | select(.settings.data_retention > 0) | [$t, .name, .settings.data_retention] | @tsv'
done
```

Each line is the stream type, the stream name and its own number of days. No output means no stream has a value of its own, so every stream inherits. The six `type` values are the ones retention can apply to; an index stream follows its source stream and has no value of its own. A `type` that is misspelled is read as `logs`, so check the spelling when a type seems to be missing. A `metadata` stream with its own value appears in the list; a derived one with `0` follows its source stream (see [Which stream types follow which row](#which-stream-types-follow-which-row)).

To see what one stream gets, call `GET /api/<org_id>/streams/<stream_name>/schema?type=logs`. The response holds `settings.data_retention` (the stream's own value, `0` for none) and `inherited_retention_days` (what the stream gets when its own value is `0`; `0` there means no limit at any level). When `settings.data_retention` is above `0`, that number applies instead.

#### Choosing values
OpenObserve does not recommend retention periods; take them from your own rules for the data. What the settings give you is the way to express them:

- When a whole stream type follows one rule, for example all metrics, set a type row.
- When most data follows one rule and a few streams differ, set **Default** and give each exception a **Data Retention** of its own on the stream. A stream's own value always wins, so an organization value never shortens a stream that has its own longer period.
- When one stream has stricter rules than the rest, for example a stream of audit or regulated records, set the number on that stream, and check it against the other levels in [Which retention a stream gets](#which-retention-a-stream-gets) before you shorten a type row or **Default**.
- Short-lived data such as debug logs is where a short type row pays off. Shorten it first on a test organization to see what the numbers resolve to.

#### Where the default shows up
When you create a stream or open **Stream Details**, the text under the **Data Retention** field shows what a stream with no value of its own inherits, for example **Leave empty to use the default for this stream type: 14 days** (example only; the built-in global default is 3650 days). In the **New stream** form the text follows the selected **Stream Type**. Enrichment tables have no **Data Retention** field. See [Create streams](../../data-processing/streams/streams-in-openobserve.md) and [Stream Details](../../data-processing/streams/stream-details.md#data-retention-days).

#### Evidence for auditors
A read-only user can show that a stream keeps N days without changing anything:

- **In the UI.** Open **Stream Details > Configuration**. A number in **Data Retention (days)** is the stream's own period. With the field empty, the text under it gives the days the stream inherits, for example **Leave empty to use the default for this stream type: 21 days**.
- **With the API.** `GET /api/<org_id>/streams/<stream_name>/schema?type=logs` returns `settings.data_retention` (the stream's own value, `0` for none) and `inherited_retention_days` (the days it gets when its own value is `0`). On Enterprise, `GET /api/<org_id>/settings` returns `resolved_data_retention` for each stream type, and `data.data_retention` for the values saved in the organization; reading it needs the **Get** permission on **Settings**.
- **What this shows.** The period that applies today, not that old data is already gone. To show the effect, read the start of **Time range** in **Stream Details** after a retention run (see [When retention runs](#when-retention-runs)). The previous values are not kept anywhere.
- **What the value was on a date D.** Only [Audit Trail](audit-trail.md) can show it, and only if it was enabled (`O2_AUDIT_ENABLED`, on by default) before D: it records the `POST` to `/settings` or the `PUT` to `/streams/<name>/settings` that was sent. Audit Trail is read from the `audit` stream in the `_meta` organization, so only people with access to `_meta` can open it (see **Who can access** in [Audit Trail](audit-trail.md)). A Viewer of your own organization can still call `GET /api/<org_id>/settings` for today's values (see the Viewer line in [Set the defaults in the UI](#set-the-defaults-in-the-ui)).

A stream owner who cannot open **Organization Parameters** still sees the inherited number under the stream's **Data Retention** field: the stream's own response carries it, so it does not depend on that page.

#### Set the defaults using the API
Read the current values with `GET /api/{org_id}/settings`. The `data` object holds the organization settings, including the values you set under `data_retention`; the example is trimmed (example values only). `resolved_data_retention` holds what each stream type resolves to now, including the global values. Its `logs`, `metrics`, `traces` and `profiles` keys are the days a stream of that type with no value of its own gets, and `default` is what every other type with no row of its own (service graph and non-derived metadata, for example) gets: the organization **Default** if set, otherwise the global default. A `0` there means no limit at any level for that type.

A call looks like this. Replace `<host>` and `<org_id>`, and set `O2_USER` and `O2_PASSWORD` in your shell first. `curl -u` sends HTTP basic authentication; if you use a token instead, send it in the `Authorization` header as described in the [API overview](../../../reference/api/index.md).

```bash
curl -u "$O2_USER:$O2_PASSWORD" "https://<host>/api/<org_id>/settings"
```

```json
{
  "data": { "data_retention": { "default": 30, "logs": 14, "metrics": 0, "traces": 0, "profiles": 0 }, "...": "..." },
  "resolved_data_retention": { "default": 30, "logs": 14, "metrics": 30, "traces": 30, "profiles": 30 }
}
```

Set them with `POST /api/{org_id}/settings`. To change one value, read the stored object first and send it back whole with your change:

```json
{
  "data_retention": { "default": 30, "logs": 14, "metrics": 0, "traces": 0, "profiles": 0 }
}
```

- **Replaces as a whole.** `data_retention` replaces the stored defaults. A key you leave out is reset to `0`, which means "inherit": the type then follows the **Default**, or the global value. A type that had a longer value than the **Default** would then be shortened, and its data deleted. Always read first and send every key you want to keep.
- Allowed keys are `default`, `logs`, `metrics`, `traces`, and `profiles`. Other keys are rejected with `422`.
- Each value is `0` or at least `3` (days). For `default`, `0` uses the global value. For `logs`, `metrics`, `traces` and `profiles`, `0` inherits the organization `default`, then the global value. A number below `3` (other than `0`) or a negative number returns `400`. A value that is not a whole number is rejected with `422`.
- The call changes only the settings you send. Other organization settings, such as the scrape interval, are left as they are; only `data_retention` is replaced whole.
- If the change shortens a Security source stream and you lack the Delete permission on Security, the request returns `403`. If the defaults changed while the request was running, it returns `409`; retry it. The `409` applies only to a change that does not shorten a Security source stream.

#### Open source
In the open-source edition there is no **Data retention defaults** section and no organization layer. The `data_retention` field of the settings API is not part of it:

- `GET /api/{org_id}/settings` returns no `data_retention` under `data`. `resolved_data_retention` is present and shows the global values only.
- `POST /api/{org_id}/settings` with only `data_retention` returns `400` with "No valid field found". If you send other settings in the same call, they are saved and `data_retention` is ignored without an error.

What you can do instead:

- Set `ZO_COMPACT_DATA_RETENTION_DAYS` and restart. It takes a plain number, optionally followed by per-type values, for example `3650,logs:21,metrics:180`. The types are `logs`, `metrics`, `traces` and `profiles`. **The plain number applies to every type you do not list**, including the other stream types. Without a plain number the default is 3650.
- Set **Data Retention** on individual streams in [Stream Details](../../data-processing/streams/stream-details.md#data-retention-days).
- The order in [Which retention a stream gets](#which-retention-a-stream-gets) applies without the organization steps (2 and 3).

:::warning[A plain number shortens every type you leave out]
`ZO_COMPACT_DATA_RETENTION_DAYS=30,logs:21,metrics:180` also sets traces, profiles and the other stream types to 30 days, down from the built-in 3650, and the compactor deletes their older data. Name every type you want to keep, as in `3650,logs:21,metrics:180`, or leave the plain number out (`logs:21,metrics:180` leaves the unnamed types at 3650).
:::

Set the variable on every OpenObserve node and give every node the same value. The compactor nodes apply it. The other nodes read it to show the numbers, for example in `resolved_data_retention` and under the **Data Retention** field. How you set it depends on how you deploy:

- Helm: add it to the `config:` block of your values file, as the [Kubernetes setup guides](../../../enterprise-setup/amazon-eks.md) do for other `ZO_` variables, then upgrade the release.

    ```yaml
    config:
      ZO_COMPACT_DATA_RETENTION_DAYS: "3650,logs:21,metrics:180"
    ```

- Other deployments: set it as an environment variable of the process or container, for example `-e ZO_COMPACT_DATA_RETENTION_DAYS=3650,logs:21,metrics:180`, then restart. See the [environment variable reference](../../../administration/configuration/environment-variables.md).

Verify it worked: after the restart, open **Streams**, select the **Stream Detail** icon of a stream with an empty **Data Retention** field and open the **Configuration** tab. The text under the field shows the number it now inherits, for example **21 days** for a logs stream. `GET /api/<org_id>/settings` shows the same numbers under `resolved_data_retention`. Data older than the new period is deleted on the next retention run, plus the file-deletion delay (120 minutes by default); see [If old data is still there](#if-old-data-is-still-there).

An invalid value stops the server at startup, with the message `compact config error: Invalid ZO_COMPACT_DATA_RETENTION_DAYS: <reason>`. The message is a panic written to the server's standard error, so read it where the server's logs go: `kubectl logs <pod>` (add `--previous` if the pod keeps restarting), `docker logs <container>`, `journalctl -u <service>` for a systemd service, or the terminal where you started the server. For example, `ZO_COMPACT_DATA_RETENTION_DAYS=metadata:7` fails with `unknown stream type metadata, expected logs, metrics, traces or profiles` as the reason. A value of 1, 2 or a negative number fails with `retention must be 0 or at least 3 days, got <n>`.

#### If old data is still there
Work through these in order:

1. **Check the period that applies.** Open **Stream Details > Configuration**. A value typed on the stream overrides every default, and a stream with [Extended Retention](../../data-processing/streams/extended-retention.md) keeps the selected ranges beyond the retention period.
2. **Wait for a retention run.** Jobs follow the timers in [When retention runs](#when-retention-runs). When `ZO_COMPACT_RETENTION_ALLOWED_HOURS` is set, the compactor logs `retention skipped: current hour ... is not in allowed hours` outside those hours.
3. **Allow for whole days and the file delay.** Both are described in [When retention runs](#when-retention-runs): up to about a day of older data can remain, and files are removed after the file delay.
4. **Allow for data not stored yet.** Retention works from the file list of stored files. Data an ingester has not yet written to storage is not in it, and is covered on a later run.
5. **Check a compactor is running.** Jobs run only on nodes with the compactor role. Look in the compactor logs for errors starting with `[COMPACTOR] lifecycle: generate_retention_job` or `[COMPACTOR] delete:`.
6. **Check the stream type.** Enrichment tables and `file_list` streams are never expired by retention.

#### Troubleshooting

| Symptom | Cause | Fix |
| --- | --- | --- |
| No **Data retention defaults** section | The build is open source; or an Enterprise version older than 1.3.0; or you are on the **General Settings** tab instead of **Organization Parameters**; or a custom role without the **Get** permission on **Settings** cannot load the page | Check **Help (?) > About** for the edition and version. Open **Settings > Organization Parameters**. On open source use `ZO_COMPACT_DATA_RETENTION_DAYS`; see [Open source](#open-source). |
| **Use 0 or at least 3 days** or **Use at least 3 days, or remove this type** | Value below 3, negative, or not a whole number | Enter 3 or more; use `0` or an empty value only on **Default**, and remove a type row to inherit. |
| `400` from the API | A value below 3 (other than 0), or a negative number; on open source, a call with only `data_retention` | Fix the value; on open source use the environment variable. |
| `403` from the API or on Save (every cause below applies only when RBAC is on) | You lack Update on Settings; or the change shortens a Security source stream and you lack Delete on Security; or the stored defaults could not be read, so the change was treated as destructive and needs Delete on Security | Ask an administrator for the permission, or retry once the settings can be read; see [Set the defaults in the UI](#set-the-defaults-in-the-ui). |
| `409` | Another save changed the defaults while yours was running (a change that does not shorten a Security source stream) | Read the settings again and retry. |
| `422` | An unknown key (only `default`, `logs`, `metrics`, `traces`, `profiles` are allowed) or a value that is not a whole number | Correct the body. |
| A server value such as `metrics:180` is not used | The organization **Default** is set and takes precedence | Add a **Metrics** row, or leave **Default** empty; see [Which retention a stream gets](#which-retention-a-stream-gets). |
| A type you did not mean to change dropped to a shorter period after an API call | The call left that key out, and `data_retention` replaces the stored values as a whole | Restore the value with a new call that sends every key. Data already deleted is not recovered. |
| Data older than the period is still there | See [If old data is still there](#if-old-data-is-still-there) | |
| Data disappeared earlier than expected | A stream, type, organization or global value is shorter than you thought; a save or an API call lowered it; or the server was upgraded with a global `0` | Compare the stream with [Which retention a stream gets](#which-retention-a-stream-gets). Look in [Audit Trail](audit-trail.md) for a `POST` to `/settings` or a stream settings change (`PUT` to `/streams/<name>/settings`); this needs `O2_AUDIT_ENABLED`, which is on by default. The audit record shows what was sent; the previous value is not kept anywhere, and deleted data cannot be restored. |
| The server does not start | `ZO_COMPACT_DATA_RETENTION_DAYS` is invalid. The server panics at startup with `compact config error: Invalid ZO_COMPACT_DATA_RETENTION_DAYS: <reason>`, for example `... : retention must be 0 or at least 3 days, got 1` | Fix the value; see [Open source](#open-source). |

#### Limits and notes
- **Storage and queries:** this page makes no claim about your bill or scan time; they depend on your deployment. Retention deletes the files that fall outside the window, and a search considers only the files in its time range, so fewer stored files means fewer files for a search to consider. Measure the effect with your own queries. Shorter retention means less stored data once the compactor has deleted it, and `0` everywhere lets storage grow without limit. To measure it, read **Compressed Size** and **Events** in **Stream Details** before and after a retention run (the cards refresh every `ZO_CALCULATE_STATS_INTERVAL` seconds, 600 by default; OpenObserve Cloud does not show **Compressed Size**). Queries read only data that still exists: a search over a time range that is already deleted returns nothing for it, and a range that reaches back past the retention period finds nothing in the part past it.
- **Late data:** retention also applies when data is written. When the ingester moves data to storage, data whose event date is already older than the resolved retention period is dropped instead of stored, so ingesting old events into a short-retention stream stores nothing. Raise the stream's retention first if you need to load history.
- **Super cluster:**
    - **Syncing.** A save is written in the region you saved in and queued to the other regions as a whole value. This page promises no timing. The `409` check for a concurrent save is made within the region you saved in, so this page cannot say which of two saves made in different regions at about the same time wins in each region.
    - **Check it.** Save in one region only, then call `GET /api/<org_id>/settings` in every region and compare `data.data_retention` and `resolved_data_retention`. Do not rely on the change until they match everywhere.
    - **Per region.** `ZO_COMPACT_DATA_RETENTION_DAYS`, `ZO_COMPACT_DATA_RETENTION_INTERVAL` and `ZO_COMPACT_RETENTION_ALLOWED_HOURS` are set per region, and each region's compactor applies retention to its own data on its own schedule, so the same organization resolves differently in a region where the variable differs.
- **Upgrade:** a plain-number `ZO_COMPACT_DATA_RETENTION_DAYS` still works, with one change in behavior when the global value is `0`. Read [Before you upgrade](#before-you-upgrade).

#### Before you upgrade
:::warning[A global value of 0 no longer turns retention off]
In earlier versions, `ZO_COMPACT_DATA_RETENTION_DAYS=0` disabled retention for the whole server: nothing was expired, whatever a stream had set. Now `0` only means "no global limit" and the next level applies. If you run with `ZO_COMPACT_DATA_RETENTION_DAYS=0` and any stream, type or organization value is set, upgrading starts deleting data past those values, on the next retention run.
:::

No migration is needed otherwise. The global default is still 3650 days, organization defaults you have not set read as `0` (inherit), and streams with their own retention keep it. Check these before you upgrade:

1. **The variable.** Read the value of `ZO_COMPACT_DATA_RETENTION_DAYS` on your servers. Any positive number keeps stream retention unchanged, with two differences: a negative value now stops the server at startup (see [Open source](#open-source)), and index and distinct-values (derived metadata) streams now expire with their source stream instead of the global value (see [Which stream types follow which row](#which-stream-types-follow-which-row)). If it is `0`, continue with steps 2 and 3.
2. **Streams with their own retention.** With a global `0`, a stream of any type that has its own number starts deleting after the upgrade: logs, metrics, traces, profiles, service graph and metadata streams alike (enrichment tables and `file_list` streams are never expired). Run the list in [See which streams have their own retention](#see-which-streams-have-their-own-retention) for every type, as the root user or an Admin, because with RBAC on the list shows only the streams you may see. Every line it prints is a stream that will start deleting data. You can also read **Data Retention (days)** in **Stream Details > Configuration** for single streams.
3. **Organization defaults (Enterprise).** They exist only from version 1.3.0, so an earlier version has none. If you already run a 1.3.0 release candidate, read `data.data_retention` from `GET /api/<org_id>/settings`; any number above `0` will start deleting data.

To keep your data, set `data_retention` to `0` on each stream (see [Set the defaults using the API](#set-the-defaults-using-the-api) and the [stream settings API](../../../reference/api/stream/setting.md)) and leave organization values empty, or raise those numbers, before you upgrade.

#### FAQ
**Is this available in open source?** The global setting `ZO_COMPACT_DATA_RETENTION_DAYS`, with per-type values, works in every edition. The organization screen and API are Enterprise only. See [Which path is mine?](#which-path-is-mine).

**Which value wins if a stream and the organization both set one?** The stream's own value, then the organization type row, the organization **Default**, the global type value, and the global default. See [Which retention a stream gets](#which-retention-a-stream-gets).

**I lowered a value. When is data deleted, and can I undo it?** On each stream's next retention run, which can be within seconds of saving; see [When retention runs](#when-retention-runs). Deleted data cannot be restored; reverting protects only streams that have not been processed yet. See [Shortening retention deletes data](#shortening-retention-deletes-data).

**When is the data really gone?** Add up the delays in [When retention runs](#when-retention-runs): the job timer, the allowed hours if you set them, the file delay and the whole days. See also [If old data is still there](#if-old-data-is-still-there).

**What happens if I set the global value to 0?** Only the global limit goes away. A stream's own value, a per-type value or an organization value still deletes data. See [Before you upgrade](#before-you-upgrade).

**What is the smallest value?** It depends on where you set it, and `0` always means inherit.

- **Organization Default and type rows** (the UI, and `data_retention` in `POST /api/{org_id}/settings`): at least 3 days. Below that the UI shows an error and the API returns `400`.
- **The server variable** `ZO_COMPACT_DATA_RETENTION_DAYS`: at least 3 days. An invalid value stops the server at startup. See [Open source](#open-source).
- **A stream's own Data Retention** (the field in **Stream Details > Configuration**, and `data_retention` in the [stream settings API](../../../reference/api/stream/setting.md)): there is no 3-day minimum. Any whole number from 1 up is accepted, so `1` or `2` days is allowed and deletes data quickly. The UI refuses a negative number, and the API treats one as no value of its own. The only floor is 30 days for a compliance stream (storage class `compliance`), which the API refuses with `400` below that. See [Data Retention (days)](../../data-processing/streams/stream-details.md#data-retention-days).

**What does an empty retention box on a stream mean?** The stream inherits, and the text under the field shows the number of days it uses now. See [Set the defaults in the UI](#set-the-defaults-in-the-ui), step 4.

**Who can change the defaults?** With RBAC on, users with the Update permission on Settings (by role, Admin only). With RBAC off, anyone who can sign in to the organization. Saves are recorded in Audit Trail while `O2_AUDIT_ENABLED` is on. See [Set the defaults in the UI](#set-the-defaults-in-the-ui).

**Why is data older than the period still there?** See [If old data is still there](#if-old-data-is-still-there).

**Do index and trace time-index streams follow their source stream? Can a trace index outlive its traces?** Index streams follow their source. The trace time index stores a copy of the traces stream's own retention, refreshed when traces are written, so after you change a traces stream's own value it can differ until the next trace arrives. See [Which stream types follow which row](#which-stream-types-follow-which-row).

**Is data ever deleted before its retention period is over?** Not by retention: the compactor deletes whole days that end before now minus the period, so it keeps up to about a day extra rather than removing data early. Lowering a value, deleting a stream or deleting a time range does delete younger data. See [Shortening retention deletes data](#shortening-retention-deletes-data).

**Will shorter retention reduce my storage?** It reduces the stored data once the compactor has deleted it; **Stream Details** shows the size before and after. This page makes no claim about your bill or query speed; measure with your own queries. See [Limits and notes](#limits-and-notes).

### Theme configuration
The **Manage Theme** section lets you manage the default colors for light mode and dark mode for your organization. When you save these values, they are applied across the UI for all users in the organization.
![General Settings page with Scrape Interval, Max Series Per Query and Manage Theme](../../../images/theme-config-v2.png)

You can set the following fields:

- **Light Mode** color
- **Dark Mode** color

Select **Save** to apply the changes.

### Theme configuration using environment variables
You can also configure the default theme colors at the system level. These values become the initial defaults for all organizations.

- `ZO_DEFAULT_THEME_LIGHT_MODE_COLOR`: Sets the default color used in light mode. Default: empty (the application default color is used).
- `ZO_DEFAULT_THEME_DARK_MODE_COLOR`: Sets the default color used in dark mode. Default: empty (the application default color is used).

If these variables are set, the UI loads these colors automatically unless overridden by an organization through the General Settings page.

### Enterprise branding
Enterprise branding options appear in the **Enterprise Features** section, only in the `_meta` org when Enterprise features are enabled.
![enterprise-branding](../../../images/enterprise-branding-v2.png)
<br>

**Custom Logo Text**
Use this field to replace the default OpenObserve text shown in the header. Enter the required text and save the changes.
<br>

**Custom Logo**
Upload custom branding logos to replace the default OpenObserve logo in the header. You can upload one logo for light mode and one for dark mode; each is shown when users are in that theme.

- Supported file formats: PNG, JPG, JPEG, GIF, BMP
- Maximum dimensions: 150 by 30 pixels

After uploading the file, select the save icon to apply the logo.