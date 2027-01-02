---
title: Host Map Panel
metaTitle: Host Map Panel in Dashboards | OpenObserve
description: Show a fleet of hosts, GPUs or containers as coloured cells grouped by rack or region, and spot the hot ones at a glance, with SQL and PromQL.
---

# Host Map Panel

A host map draws one cell for every entity in a fleet, such as a host, a container or a GPU. Each cell is coloured by a single value, for example temperature or CPU use. Cells are grouped inside frames, so you can see which rack, cluster or region the hot cells live in. Use it when a table of 300 hosts is too long to scan, a bar chart with 300 bars cannot be read, and a line chart with 300 lines is unreadable. A host map answers one question, which cells are out of line, and it shows the answer for the whole fleet on one screen.

The host map is part of open source OpenObserve, Enterprise and Cloud. No licence is needed. It works on any stream type with SQL, and on metrics with PromQL.

This page takes you from an empty dashboard to a working host map with thresholds, then covers the options, the limits and the problems you are most likely to meet.

## Before you start

You need:

- Permission to create or edit a dashboard in your organization.
- A numeric value per entity, plus one field or label that names each entity, plus up to two fields or labels to group by. The example below uses logs for SQL and a metric for PromQL.
- Your own fleet data? Map it like this: **Entity** is a field with a unique id per host or device, **Value** is a numeric field, and **Group by** is one or two label fields such as rack and host. The SQL path is built by dragging fields into those slots; there is no SQL to paste. For the example below the builder generates `SELECT gpu_id as "x_axis_1", max(temp_c) as "y_axis_1", rack as "breakdown_1", host as "breakdown_2" FROM "docs_gpu_fleet" GROUP BY x_axis_1, breakdown_1, breakdown_2`, which you can read in the query editor under the chart.
- Python 3 and `curl` on your machine, only if you want to load the sample data used on this page. If you have your own fleet data, skip to [Build the panel with SQL](#build-the-panel-with-sql) and use your own field names.

## Load the sample data

Already loaded this sample, from this page or another? Skip this section. If you loaded it more than once, delete the stream `docs_gpu_fleet` first (**Streams**, then the delete action in the stream's row) and load it once. The exact figures on this page assume a single load.

**Before you upload: host, organization and credentials.** Every curl command on this page uses the placeholders `<your-openobserve-host>`, `<your-org>` and `<your-email>:<your-password>`. Open **Data > Data sources** in OpenObserve. It shows a ready-to-copy curl command with your host, organization and an ingestion token filled in. The same tokens are listed under **IAM > Ingestion Tokens**, where the **Authorization** column holds a ready-to-use header. With a token, the user is the token name and the password is the token, which starts with `o2oi_`, for example `-u "default:o2oi_..."`. On OpenObserve Cloud, and for any account that signs in with SSO and so has no password, use an ingestion token. On a self-hosted install you can use your sign-in email and password instead. Uploads to the metrics endpoint use the same credentials.

If an upload fails, nothing is stored. A wrong user or password returns HTTP 401 with `{"code":401,"message":"Unauthorized Access"}`. An HTTP 502 or another 5xx status means the server was busy and nothing was stored: send the command again. A good log upload returns `"code":200` and a good metrics upload returns `{}`. Add `-i` to curl to see the status line.

**Windows.** Use `py` instead of `python3`. In PowerShell write `curl.exe`, not `curl` (which is an alias for another command), and put each command on one line, or end each line with a backtick instead of `\`. The shell versions below use `awk`, so run them in Git Bash or WSL.

**Python or bash.** The Python script and the bash version write identical data for this sample, so the exact numbers on this page hold for both.

The sample is a fake fleet of 24 GPUs: 2 racks, 3 hosts per rack and 4 GPUs per host, with one temperature reading per GPU per minute for the last hour. Three GPUs run hot, so you know what the host map should show.

1. Save this script as `gpu_fleet.py`.

    :::accordion[gpu_fleet.py]
    ```python
    import json
    import time

    now = int(time.time()) // 60 * 60
    hot = {"host-b2/gpu-3": 92, "host-b2/gpu-2": 86, "host-a1/gpu-1": 78}
    rows = []
    for m in range(60, -1, -1):
        ts = (now - m * 60) * 1_000_000  # microseconds
        for rack, letter in (("rack-a", "a"), ("rack-b", "b")):
            for n in (1, 2, 3):
                host = f"host-{letter}{n}"
                for g in range(4):
                    base = hot.get(f"{host}/gpu-{g}", 58 + (n * 3 + g * 2) % 9)
                    wobble = ((m * 7 + n * 3 + g) % 5 - 2) * 0.5
                    rows.append({
                        "_timestamp": ts, "rack": rack, "host": host,
                        "gpu": f"gpu-{g}", "gpu_id": f"{host}-gpu-{g}",
                        "temp_c": base + wobble,
                    })
    json.dump(rows, open("docs_gpu_fleet.json", "w"))
    print(len(rows), "rows")
    ```
    :::

    :::accordion[Without Python: bash and awk]
    No Python? Run this in a Bash shell instead of the script and the run step. It writes exactly the same file as the Python script.

    ```bash
    awk -v now="$(date +%s)" 'BEGIN {
      now = int(now / 60) * 60
      hot["host-b2/gpu-3"] = 92; hot["host-b2/gpu-2"] = 86; hot["host-a1/gpu-1"] = 78
      printf "["; sep = ""
      for (m = 60; m >= 0; m--) {
        ts = (now - m * 60) * 1000000
        for (r = 0; r < 2; r++) {
          letter = r ? "b" : "a"
          for (n = 1; n <= 3; n++) {
            host = "host-" letter n
            for (g = 0; g < 4; g++) {
              key = host "/gpu-" g
              base = (key in hot) ? hot[key] : 58 + (n * 3 + g * 2) % 9
              wobble = ((m * 7 + n * 3 + g) % 5 - 2) * 0.5
              printf "%s{\"_timestamp\":%.0f,\"rack\":\"rack-%s\",\"host\":\"%s\",\"gpu\":\"gpu-%d\",\"gpu_id\":\"%s-gpu-%d\",\"temp_c\":%s}", sep, ts, letter, host, g, host, g, base + wobble
              sep = ","
            }
          }
        }
      }
      print "]"
    }' > docs_gpu_fleet.json
    ```
    :::

2. Run it: `python3 gpu_fleet.py`.

    Expected result: the terminal prints `1464 rows` and the file `docs_gpu_fleet.json` appears. That is 61 minutes of 24 GPUs.

3. Send the file to OpenObserve. Replace the host, organization and credentials with yours.

    ```bash
    curl -u "<your-email>:<your-password>" \
      -H "Content-Type: application/json" \
      -d @docs_gpu_fleet.json \
      "https://<your-openobserve-host>/api/<your-org>/docs_gpu_fleet/_json"
    ```

    Expected result: a JSON reply with `"code":200` and `"successful":1464`.

4. In OpenObserve, open **Logs**, choose the stream `docs_gpu_fleet` and set the time range to **Past 1 Hour**.

    Expected result: between 1,440 and 1,464 events, depending on how long ago you loaded the data, because the oldest minute or two fall outside the hour. Each has `rack`, `host`, `gpu`, `gpu_id` and `temp_c`.

The sample is stamped with the time you run the script and covers the previous hour. Build the panel with **Past 1 Hour** soon after loading. If you build it later, the oldest readings have left the range, so the event count is lower and the colour bar and some cell values differ slightly. Delete the stream first (**Streams**), then load the sample again to restore the figures.

## Build the panel with SQL

1. Open **Dashboards**, select **New dashboard**, enter the name `Fleet health` and select **Save**.
2. Select **Add panel**.
3. In the chart type list on the left, select the **Host map** icon.

    Expected result: the editor shows three wells named **Entity**, **Group by** and **Value**, not the usual X-Axis and Y-Axis. A well is a labelled slot at the top of the editor that holds the fields a chart uses, and a field you drop into a well appears as a chip. **Entity** and **Group by** are empty. **Value** holds a `count(_timestamp)` chip, which is carried over from the default chart.

4. Set **Stream Type** to `logs` and **Stream** to `docs_gpu_fleet`. **Stream Type** is the kind of data to query (`logs`, `metrics` or `traces`), and **Stream** is the named set of records of that kind.
5. Drag `gpu_id` into **Entity**. Each distinct value becomes one cell.
6. Remove the `count(_timestamp)` chip from **Value** with its **×**. **Value** takes one field, and while the chip is there the add button for `temp_c` is disabled.

    Expected result: **Value** shows `Add 1 field here`.

7. Drag `temp_c` into **Value**.

    Expected result: the chip in the **Value** well (the Value chip) reads `max(temp_c)`. A numeric field defaults to `max`. To use another function, select the arrow on the chip and choose it, for example `avg`.

8. Drag `rack` into **Group by**, then drag `host` into **Group by** as well.

    Expected result: **Group by** holds two chips, `rack` then `host`. It takes no more than two, so the add buttons for other fields are disabled.

9. Set the time range to **Past 1 Hour** and select **Apply**.

    Expected result: two outer frames, `rack-a` and `rack-b`, each holding three host frames with four cells each, 24 cells in all. The colour bar under the grid runs from `59.00` to `93.00`.

![host map of 24 GPUs, grouped by rack and host, coloured from green to red, with a colour bar from 59.00 to 93.00](images/host-map-builder.png)

10. Enter a panel name such as `GPU temperature by rack` and select **Save**.

The cell is coloured by `max(temp_c)` over the whole time range, so a short spike inside the range still shows. To see the latest value instead, use PromQL (see [Build the panel with PromQL](#build-the-panel-with-promql)), or narrow the time range.

## Colour the cells with thresholds

A continuous green-to-red scale tells you which cell is hottest, but not whether it is too hot. Thresholds turn the scale into named bands.

1. Open **Config** at the right of the editor and select **Thresholds**.
2. Leave the **Absolute** mode selected and keep the **Base** colour green.
3. Select **Add step**. Enter `75` and choose amber.
4. Select **Add step** again. Enter `85` and choose red. Each colour choice is a row of round swatches: the first, with diagonal stripes, means no colour, then the preset colours, and the last, a rainbow wheel with a dropper icon, opens your browser's own colour picker for a custom colour. In browsers that show a hex box in that picker (Chrome and Edge do), type the hex code there.
5. Select **Apply**.

    Expected result: the colour bar is replaced by a three-item legend, `Below 75.00`, `75.00 or more` and `85.00 or more`. Exactly one cell is amber (`host-a1`, `gpu-1`, 79.00). Exactly two are red (`host-b2`, `gpu-2` at 87.00 and `gpu-3` at 93.00). The other 21 are green. The frame header of `host-a1` is amber, `host-b2` is red, and `rack-b` is red, because a frame takes the colour of its worst cell.

![host map with thresholds, one amber cell in rack-a and two red cells in host-b2](images/host-map-thresholds.png)

Colour precedence, from highest to lowest: value mappings, then thresholds, then the colour scale. Use a value mapping when the value is text, such as `ok` or `down`, or when one special value needs its own colour.

## Read and use the map

- **Hover a cell** to see its name, its group path (for example `rack-b › host-b2`), its value with the colour it was given, and its labels. A cell with many labels lists the first few and adds `+N more labels`.

  ![tooltip over a red cell showing host-b2-gpu-3, 93.00 and its labels](images/host-map-tooltip.png)

- **Read the frame headers.** The small square beside each group name has the colour of the group's worst value, so you can find the bad rack without opening it.
- **Show values on the cells.** Open **Config**, select **Host map** and set **Cell label** to **Value**. Also switch **Cell shape** to **Hexagon** if you prefer it. Labels appear only when the cells are large enough to read. Make the panel larger, or use fewer cells, if they do not.

  ![hexagon cells with the temperature printed on each](images/host-map-hexagon-values.png)

- **Click a cell** to run a drilldown, if one is set (see [Drilldown](#drilldown)).

## Build the panel with PromQL

Use PromQL when the data is a metric. The cell value is a metric sample, and the entity and groups are metric labels.

Already loaded this metric sample? Skip step 1. If you loaded it more than once, delete the stream `docs_gpu_temp_celsius` first (**Streams**, metrics type) and load it once. The exact figures on this page assume a single load.

1. Load the metric sample. Save this as `gpu_metrics.py`, run `python3 gpu_metrics.py`, then send the file.

    :::accordion[gpu_metrics.py]
    ```python
    import json
    import time

    now = int(time.time()) // 60 * 60
    hot = {"host-b2/gpu-3": 92, "host-b2/gpu-2": 86, "host-a1/gpu-1": 78}
    points = []
    for m in range(60, -1, -1):
        ts = str((now - m * 60) * 1_000_000_000)  # nanoseconds
        for rack, letter in (("rack-a", "a"), ("rack-b", "b")):
            for n in (1, 2, 3):
                host = f"host-{letter}{n}"
                for g in range(4):
                    base = hot.get(f"{host}/gpu-{g}", 58 + (n * 3 + g * 2) % 9)
                    wobble = ((m * 7 + n * 3 + g) % 5 - 2) * 0.5
                    points.append({
                        "timeUnixNano": ts, "asDouble": base + wobble,
                        "attributes": [{"key": k, "value": {"stringValue": v}}
                                       for k, v in (("rack", rack), ("host", host), ("gpu", f"gpu-{g}"))],
                    })
    body = {"resourceMetrics": [{"scopeMetrics": [{"metrics": [
        {"name": "docs_gpu_temp_celsius", "gauge": {"dataPoints": points}}]}]}]}
    json.dump(body, open("docs_gpu_temp_celsius.json", "w"))
    print(len(points), "points")
    ```
    :::

    :::accordion[Without Python: bash and awk]
    No Python? Run this in a Bash shell instead of the script. It writes exactly the same file as the Python script.

    ```bash
    awk -v now="$(date +%s)" 'BEGIN {
      now = int(now / 60) * 60
      hot["host-b2/gpu-3"] = 92; hot["host-b2/gpu-2"] = 86; hot["host-a1/gpu-1"] = 78
      printf "{\"resourceMetrics\":[{\"scopeMetrics\":[{\"metrics\":[{\"name\":\"docs_gpu_temp_celsius\",\"gauge\":{\"dataPoints\":["; sep = ""
      for (m = 60; m >= 0; m--) {
        ts = (now - m * 60) * 1000000000
        for (r = 0; r < 2; r++) {
          letter = r ? "b" : "a"
          for (n = 1; n <= 3; n++) {
            host = "host-" letter n
            for (g = 0; g < 4; g++) {
              key = host "/gpu-" g
              base = (key in hot) ? hot[key] : 58 + (n * 3 + g * 2) % 9
              wobble = ((m * 7 + n * 3 + g) % 5 - 2) * 0.5
              printf "%s{\"timeUnixNano\":\"%.0f\",\"asDouble\":%s,\"attributes\":[{\"key\":\"rack\",\"value\":{\"stringValue\":\"rack-%s\"}},{\"key\":\"host\",\"value\":{\"stringValue\":\"%s\"}},{\"key\":\"gpu\",\"value\":{\"stringValue\":\"gpu-%d\"}}]}", sep, ts, base + wobble, letter, host, g
              sep = ","
            }
          }
        }
      }
      print "]}}]}]}]}"
    }' > docs_gpu_temp_celsius.json
    ```
    :::

    ```bash
    curl -u "<your-email>:<your-password>" \
      -H "Content-Type: application/json" \
      -d @docs_gpu_temp_celsius.json \
      "https://<your-openobserve-host>/api/<your-org>/v1/metrics"
    ```

    Expected result: the script prints `1464 points` and the reply is `{}` with HTTP 200.

2. Add a panel, choose **Host map**, set **Stream Type** to `metrics` and **Stream** to `docs_gpu_temp_celsius`.
3. Switch the query mode to **PromQL** and **Custom**, then enter:

    ```promql
    max by (rack, host, gpu) (docs_gpu_temp_celsius)
    ```

    The `by (...)` list must include every label you use for **Entity label** and **Group by**, because labels left out of it are dropped from the result.

4. Open **Config** and select **Host map**. Set **Entity label** to `gpu`, **Group by** to `rack` and **Then by** to `host`. **Entity label** is the metric label whose value names each cell. If you leave it empty, the cell takes the legend name, which is built from the series' whole label set, so set it when you want one label as the name. The legend rules are in [the state timeline PromQL section](state-timeline.md#build-the-panel-with-promql).
5. Select **Apply**.

    The colour bar starts at 57.5 here and at 59 in the SQL example, because PromQL shows the newest sample in the window, while the SQL panel shows the maximum over the hour. The unit `°C` comes from the metric name ending in `celsius`.

    Expected result: the same 24 cells in two racks and six hosts. The colour bar runs from `57.50°C` to `93.00°C`.

![host map built from a PromQL query, with Entity label gpu, Group by rack and Then by host](images/host-map-promql.png)

The metric sample has to be fresh. With **Cell value** set to **Last**, the host map asks for the value at the end of the time range and PromQL only looks back 5 minutes, so metrics older than that give **No Data**. Send the sample, then build the panel straight away.

## How to read the result, and what to check

Use these checks to decide whether the map is right.

| What you see | What it means |
|---|---|
| 24 cells in 6 host frames inside 2 rack frames | One cell per distinct `gpu_id`. If you see fewer, the entity field is not unique enough (see the duplicate-name tooltip below). |
| A colour bar from 59.00 to 93.00 | The lowest and highest cell value. With thresholds, you get named bands instead. |
| A frame header square in a worse colour than most cells | At least one cell inside is that bad. Open the frame. |
| Tooltip says `3 cells share this name` | Several rows have the same entity name inside the same group. Their values are reduced to one cell, so add a field that makes the name unique. |
| Two numbers differ between SQL and PromQL panels | SQL shows the function you chose over the whole range, PromQL **Last** shows the latest sample. Both are correct, they answer different questions. |

## Options

Open **Config** and select **Host map**.

| Option | Choices | Default | What it does |
|---|---|---|---|
| Entity label (PromQL only) | A label name | The legend name | The label whose value names each cell. The default, the legend name, is built from the series' label set, so set **Entity label** yourself when you want a single label. See [how the state timeline names rows](state-timeline.md#build-the-panel-with-promql) for the legend rules. |
| Group by, Then by (PromQL only) | Label names | None | Up to two group levels. Leave **Then by** empty for one level. |
| Cell value | Last, Avg, Min, Max | Last | Which number a cell shows when several samples or rows share the same entity and group. It applies to SQL and PromQL panels. In the SQL builder each entity usually comes back as one row, so the setting changes nothing there. For PromQL, Last asks for the newest sample and the others read the whole time range. |
| Sort groups by | Name, Highest value | Name | The order of the frames. |
| Sort cells by | Name, Highest value | Name | The order of cells inside a frame. Highest value puts the hottest first. |
| Cell shape | Square, Hexagon | Square | The cell outline. |
| Cell label | None, Name, Value | None | Text inside each cell. Shown only if the cell is large enough. A long name is cut in the middle. |

![the Host map section of the panel config, with cell value, sorting, shape and label options](images/host-map-config.png)

Other sections of **Config** apply as usual. **Unit** and **Decimals** format the value, **Colors** sets the colour scale, **Value Transformations** holds value mappings, and **Thresholds** is described above.

For SQL panels, the wells replace these options: **Entity** is the one field that names a cell, **Value** is the field and function that colours it, and **Group by** holds up to two fields. When several rows share the same entity and group, **Cell value** reduces them to one number. With the default `Last` it is the newest row.

### Drilldown

Use **Config**, **Drilldown** to open a dashboard, a logs search or a URL when a cell is clicked. These variables are available in the target:

| Variable | Value |
|---|---|
| `${series.__name}` | The cell name. |
| `${series.__value}` | The cell value. |
| `${series.__group}` | The group path, joined with `/`, for example `rack-b/host-b2`. |
| `${series.labels.<label>}` | A label of the clicked cell, for example `${series.labels.host}`. |

## Troubleshooting

**The panel shows No Data (PromQL).**
Cause: with **Cell value** on **Last**, the host map reads the newest sample at the end of the time range, and PromQL looks back at most 5 minutes. A metric last sent more than 5 minutes ago has no value there.
Fix: send fresh data, or set **Cell value** to **Avg**, **Min** or **Max**, which read the whole range.

**The message says "Value field must be numeric or mapped: add a value mapping for its text values".**
Cause: the Value field holds text, such as `up` or `down`.
Fix: choose a numeric field, or open **Config**, **Value Transformations** and map each text value to a colour, as in step 8 of the [state timeline example](state-timeline.md#build-the-panel-with-sql). The cell is filled with the mapping's colour. If you set a background colour in the mapping, the cell takes the full-strength version of that colour; if you set only a text colour, that colour fills the cell. A cell whose text matches no mapping is drawn in a neutral grey, the legend lists `Unmapped text`, and the tooltip says `Not a number and no value mapping matches it`.

**A notice says "Showing 5000 of 7312 cells" or "Showing 5000 of at least 7312 cells".**
Cause: the panel draws at most 5000 cells. For PromQL, the same number limits how many series are loaded, which is why the count can be `at least`.
Which cells stay: the panel sorts the groups and then the cells inside them as set by **Sort groups by** and **Sort cells by**, and keeps the first 5000 cells in that display order. With **Name** that is alphabetical, with **Highest value** it is the hottest first. A group left with no cells disappears. For SQL, the query itself asks for at most 5001 rows (one more than the cap, so the panel can tell that rows were cut) (or the server's default row limit, if that is larger) in whatever order the query returns them, so which hosts arrive is not under your control once the result is cut. For PromQL, the first series the server returns are loaded.
Fix: group the data or filter the query so fewer entities are returned. An administrator can raise `ZO_MAX_DASHBOARD_HOSTMAP_CELLS` (see [Limits](#limits)).

**A notice says "Results stopped at N rows; some hosts may be missing".**
Cause: the SQL query returned more rows than the cell cap (5000 by default), or the server cut the result, so some entities may not have arrived.
Fix: add a filter, or aggregate in the query so it returns one row per entity.

**Cells are missing or fewer than expected.**
Cause: two rows share the same entity and group. They are reduced to one cell using **Cell value**.
Fix: choose an entity field that is unique, for example `gpu_id` rather than `gpu`. The tooltip says `N cells share this name` when this happens.

**The labels on the cells are cut off or missing.**
Cause: **Cell label** only draws when the cell is large enough. A long name is shortened in the middle.
Fix: make the panel larger, use **Value** rather than **Name**, or show fewer cells.

**The Series limit setting is not there.**
Cause: the host map has its own cell limit, so the PromQL **Series limit** input is hidden for it.
Fix: use the cell limit described in [Limits](#limits).

## Limits

For every cap in one table, see [Limits at a glance](index.md#limits-at-a-glance).

| Limit | Value | Setting |
|---|---|---|
| Cells drawn, and PromQL series loaded | 5000 | `ZO_MAX_DASHBOARD_HOSTMAP_CELLS`. A value below 1 falls back to 5000. |
| Group levels | 2 | Fixed. |
| PromQL lookback for Last | 5 minutes | PromQL default. |

When there are more cells than the cap, the first 5000 in display order stay (after **Sort groups by** and **Sort cells by**), and a notice gives the total.

`ZO_MAX_DASHBOARD_HOSTMAP_CELLS` is an environment variable of the OpenObserve server. On a self-hosted deployment, set it on the querier nodes, because the browser reads it from the config endpoint that the router sends to a querier (setting it on every node is fine), and restart them. Raising it costs browser render time and memory, since every series or cell is drawn in the browser, and a very large grid can make the tab unresponsive. On OpenObserve Cloud the value is managed for you.

## FAQ

**Does a host map need agents or a special data model?**
No. Any numeric field or metric works. Nothing in the data has to be called "host".

**Can I use it with traces or logs?**
Yes. The SQL builder works on a logs stream, as in the example above. PromQL needs a metrics stream.

**Which value is used when a host reports every minute?**
In the SQL builder, the function on the Value chip, `max` by default, over the whole range, gives one row per entity. If a query still returns several rows for one entity and group, and for PromQL, **Cell value** decides: **Last** by default.

**Can I add a host map to an existing dashboard?**
Yes. Open the dashboard, select **Add panel** and choose **Host map**.

**Why is the frame colour different from the cells inside?**
The frame takes the colour of the worst cell inside it, so a single hot cell is visible when the frame is collapsed in your eye.

## Related

- [State timeline panel](state-timeline.md)
- [Heatmap panel](heatmap.md)
- [Panel management](panel-management.md)
- [Panels troubleshooting](troubleshooting.md)
- [Dashboards in OpenObserve](../dashboards-in-openobserve.md)
