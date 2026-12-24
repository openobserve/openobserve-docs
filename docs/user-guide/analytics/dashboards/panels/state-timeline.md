---
title: State Timeline Panel
metaTitle: State Timeline Panel in Dashboards | OpenObserve
description: Show how the state of ports, services or jobs changes over time, one coloured row per entity, with SQL or PromQL, value mappings and gap merging.
---

# State Timeline Panel

A state timeline draws one horizontal row for each thing you track, such as a network port, a service or a batch job. Along the row, coloured bars show which state it was in and for how long: `up`, `degraded`, `down`, `running`, `failed`. Use it to answer "when did it go down, and for how long?" for many things at once. A line chart cannot show text states, and one chart per thing does not fit on a screen.

The state timeline is part of open source OpenObserve, Enterprise and Cloud. No licence is needed. It works with SQL on any stream type, and with PromQL on metrics.

## Before you start

You need:

- Permission to create or edit a dashboard in your organization.
- A field that holds the state, a field that names each row, and a timestamp. The state can be text (`up`, `down`) or a number (`0`, `1`, `2`).
- Python 3 and `curl`, only if you want to load the sample data used on this page. With your own data, skip the sample and use your own field names.

## Load the sample data

Already loaded this sample, from this page or another? Skip this section. If you loaded it more than once, delete the stream `docs_link_state` first (**Streams**, then the delete action in the stream's row) and load it once. The exact figures on this page assume a single load.

**Before you upload: host, organization and credentials.** Every curl command on this page uses the placeholders `<your-openobserve-host>`, `<your-org>` and `<your-email>:<your-password>`. Open **Data > Data sources** in OpenObserve. It shows a ready-to-copy curl command with your host, organization and an ingestion token filled in. The same tokens are listed under **IAM > Ingestion Tokens**, where the **Authorization** column holds a ready-to-use header. With a token, the user is the token name and the password is the token, which starts with `o2oi_`, for example `-u "default:o2oi_..."`. On OpenObserve Cloud, and for any account that signs in with SSO and so has no password, use an ingestion token. On a self-hosted install you can use your sign-in email and password instead. Uploads to the metrics endpoint use the same credentials.

If an upload fails, nothing is stored. A wrong user or password returns HTTP 401 with `{"code":401,"message":"Unauthorized Access"}`. An HTTP 502 or another 5xx status means the server was busy and nothing was stored: send the command again. A good log upload returns `"code":200` and a good metrics upload returns `{}`. Add `-i` to curl to see the status line.

**Windows.** Use `py` instead of `python3`. In PowerShell write `curl.exe`, not `curl` (which is an alias for another command), and put each command on one line, or end each line with a backtick instead of `\`. The shell versions below use `awk`, so run them in Git Bash or WSL.

**Python or bash.** The Python script and the bash version write identical data for this sample, so the exact numbers on this page hold for both.

The sample is a fake switch with six ports. It writes one record per port per minute for the last hour. Four events happen in that hour, so you know what the panel should show.

1. Save this script as `link_state.py`.

    :::accordion[link_state.py]
    ```python
    import json
    import time

    now = int(time.time()) // 60 * 60
    # port -> (first minute, last minute, state) inside a 60 minute window
    events = {
        "port-2": (55, 57, "down"),
        "port-3": (20, 35, "down"),
        "port-4": (8, 11, "degraded"),
        "port-5": (40, 50, "degraded"),
    }
    rows = []
    for m in range(60, -1, -1):
        t = 60 - m  # minutes since the start of the window
        for p in range(1, 7):
            port = f"port-{p}"
            first, last, state = events.get(port, (0, -1, "up"))
            state = state if first <= t <= last else "up"
            errors = {"up": 0, "degraded": 12, "down": 400}[state]
            rows.append({"_timestamp": (now - m * 60) * 1_000_000, "port": port, "state": state, "errors": errors})
    json.dump(rows, open("docs_link_state.json", "w"))
    print(len(rows), "rows")
    ```
    :::

    :::accordion[Without Python: bash and awk]
    No Python? Run this in a Bash shell instead of the script and the run step. It writes exactly the same file as the Python script.

    ```bash
    awk -v now="$(date +%s)" 'BEGIN {
      now = int(now / 60) * 60
      s["port-2"] = 55; e["port-2"] = 57; v["port-2"] = "down"
      s["port-3"] = 20; e["port-3"] = 35; v["port-3"] = "down"
      s["port-4"] = 8;  e["port-4"] = 11; v["port-4"] = "degraded"
      s["port-5"] = 40; e["port-5"] = 50; v["port-5"] = "degraded"
      err["up"] = 0; err["degraded"] = 12; err["down"] = 400
      printf "["; sep = ""
      for (m = 60; m >= 0; m--) {
        t = 60 - m
        for (p = 1; p <= 6; p++) {
          port = "port-" p
          state = ((port in s) && t >= s[port] && t <= e[port]) ? v[port] : "up"
          printf "%s{\"_timestamp\":%.0f,\"port\":\"%s\",\"state\":\"%s\",\"errors\":%d}", sep, (now - m * 60) * 1000000, port, state, err[state]
          sep = ","
        }
      }
      print "]"
    }' > docs_link_state.json
    ```
    :::

2. Run `python3 link_state.py`.

    Expected result: it prints `366 rows`, which is 61 minutes of 6 ports.

3. Send the file. Replace the host, organization and credentials.

    ```bash
    curl -u "<your-email>:<your-password>" \
      -H "Content-Type: application/json" \
      -d @docs_link_state.json \
      "https://<your-openobserve-host>/api/<your-org>/docs_link_state/_json"
    ```

    Expected result: a reply with `"code":200` and `"successful":366`.

The events are placed relative to when you run the script, from 52 minutes before the load for the first one to the last minute. Build the panel with **Past 1 Hour** soon after loading. If you build it later, the oldest events have left the range: `port-4` goes first, then `port-3` is cut short. The durations in the table below are then shorter or missing. Delete the stream first (**Streams**), then load the sample again to restore them.

## Build the panel with SQL

1. Open **Dashboards**, select **New dashboard**, name it `Link health` and select **Save**. Select **Add panel**.
2. In the chart type list, select the **State timeline** icon.

    Expected result: the editor shows **X-Axis**, **Y-Axis** and **Breakdown** wells. The X-Axis already holds `histogram(_timestamp)`, which slices time into buckets.

3. Set **Stream Type** to `logs` and **Stream** to `docs_link_state`.
4. Drag `state` into **Y-Axis**.

    Expected result: the chip reads `max(state)`. For text, `max` returns one state per bucket and row, which is right for a single sample per bucket.

5. Drag `port` into **Breakdown**. Each distinct value becomes one row.
6. Set the time range to **Past 1 Hour** and select **Apply**.

    Expected result: six rows, `port-1` to `port-6`. Each is made of narrow bars with gaps, and the legend lists `up`, `down`, `degraded` and `No data`.

![state timeline before tuning: six rows drawn as stripes, with grey gaps between the bars](images/state-timeline-default.png)

The stripes are not a problem with your data. The sample has one record a minute, but the buckets are 30 seconds wide for a one-hour range. By default, an empty stretch after a sample is bridged only if it is at most half a bucket long, which is 15 seconds here, so every empty bucket between two records shows as **No data**. To see the bucket width yourself, hover one narrow bar: the **Duration** in the tooltip is the width of one bucket, 30 seconds here. For a longer range the buckets are wider and half a bucket grows with them. The next steps fix it.

7. Open **Config** and select **State timeline**. Set **Merge gaps up to (seconds)** to `60`.

    Expected result: each row becomes one continuous bar per state. The stripes are gone.

![state timeline config section with Merge gaps up to set to 60](images/state-timeline-config.png)

8. Open **Config**, then **Value Transformations**, and select **Add Value Mapping**. In the dialog, create three mappings:

    | If value | Equals | Display value | Text colour | Background |
    |---|---|---|---|---|
    | `up` | Equals | `Up` | Green | Pale green |
    | `degraded` | Equals | `Degraded` | Amber | Pale amber |
    | `down` | Equals | `Down` | Red | Pale red |

    For each row: choose **Equals** in the condition list, type the value in the box next to it, type the **Display Value**, then pick one swatch in the **Text** line and one in the **Background** line. Set both. The **Background** swatch fills the bar, and the **Text** swatch colours the label inside it. In both lines the swatches run left to right: none, red, amber, green, and so on, with the background swatches being the pale versions of the text colours, so pick the same position in both lines (for `Up`, the green one in each). If you leave **Background** empty the bar gets a palette colour instead of yours, and if you leave **Text** empty the label uses a default colour, so the result will not look like the screenshot below.

    The dialog opens with one blank row. Fill it, then select **+ Add a new mapping** at the bottom for the next row, and again for the third. Remove an unused blank row with its **×**. Select **Apply**.

    Each colour choice is a row of round swatches: the first, with diagonal stripes, means no colour, then the preset colours, and the last, a rainbow wheel with a dropper icon, opens your browser's own colour picker for a custom colour. In browsers that show a hex box in that picker (Chrome and Edge do), type the hex code there.

    ![the Value Mappings dialog with Degraded and Down mappings and a blank row](images/state-timeline-value-mappings.png)

9. Select **Apply** in the editor.

    Expected result: the rows use the colours you chose and show the display text inside the bars.

10. Enter a panel name such as `Port state` and select **Save**.

![the finished state timeline, with Up, Down and Degraded bars on six ports](images/state-timeline-mapped.png)

## Check the result against the data

The sample hides four events. Hover a bar to confirm each one. The tooltip shows the row name, the state, **Start**, **End** and **Duration**.

| Row | State | Expected duration |
|---|---|---|
| `port-3` | Down | 16 minutes (16 records) |
| `port-5` | Degraded | 11 minutes |
| `port-4` | Degraded | 4 minutes |
| `port-2` | Down | 3 minutes |
| `port-1`, `port-6` | Up | The whole range |

If a duration is shorter than the table says, the event starts before the left edge of the range because you built the panel some time after loading. Delete the stream first (**Streams**), then load the sample again to restore it. A difference of a minute can also come from the merge gap bridging a boundary. Because the last record is a minute old by the time you look, a grey dashed **No data** block at the right end is expected. It closes up as soon as new data arrives.

## Use the panel

- **Hover a bar** to see its row, state, start, end and duration. Set **Tooltip shows** to **Rows in view at this time** to see the state of every visible row at the hovered time, up to 20 rows.
- **Zoom and scroll.** Drag over a time range to zoom in, as on other time charts. When there are more rows than fit, scroll the mouse wheel over the chart to move through the rows.
- **Find the unhealthy rows first.** Set **Sort rows by** to **Most time outside the main state**. The main state is the state with the longest total time across all rows, here `up`. `port-3` moves to the top, then `port-5`, `port-4` and `port-2`.
- **Click a bar** to run a drilldown if one is set. These variables are available:

| Variable | Value |
|---|---|
| `${series.__name}` | The row name. |
| `${series.__value}` | The state of the clicked bar. |
| `${series.__start}` and `${series.__end}` | The bar's start and end. |
| `${series.labels.<label>}` | A label of the row. |

## Build the panel with PromQL

Use PromQL when the state is a metric. The sample below writes the same six-port story as a metric called `docs_port_state`, with the value `1` for up, `2` for degraded and `0` for down.

Already loaded this metric sample? Skip step 1. If you loaded it more than once, delete the stream `docs_port_state` first (**Streams**, metrics type) and load it once. The exact figures on this page assume a single load.

1. Save this script as `link_metrics.py` and run `python3 link_metrics.py`. It prints `366 points`.

    :::accordion[link_metrics.py]
    ```python
    import json
    import time

    now = int(time.time()) // 60 * 60
    # port -> (first minute, last minute, value): 0 = down, 2 = degraded, everything else 1 = up
    events = {
        "port-2": (55, 57, 0),
        "port-3": (20, 35, 0),
        "port-4": (8, 11, 2),
        "port-5": (40, 50, 2),
    }
    points = []
    for m in range(60, -1, -1):
        t = 60 - m  # minutes since the start of the window
        ts = str((now - m * 60) * 1_000_000_000)  # nanoseconds
        for p in range(1, 7):
            first, last, value = events.get(f"port-{p}", (0, -1, 1))
            value = value if first <= t <= last else 1
            points.append({"timeUnixNano": ts, "asDouble": value,
                           "attributes": [{"key": "port", "value": {"stringValue": f"port-{p}"}}]})
    body = {"resourceMetrics": [{"scopeMetrics": [{"metrics": [
        {"name": "docs_port_state", "gauge": {"dataPoints": points}}]}]}]}
    json.dump(body, open("docs_port_state_metric.json", "w"))
    print(len(points), "points")
    ```
    :::

    :::accordion[Without Python: bash and awk]
    No Python? Run this in a Bash shell instead of the script. It writes exactly the same file as the Python script.

    ```bash
    awk -v now="$(date +%s)" 'BEGIN {
      now = int(now / 60) * 60
      s["port-2"] = 55; e["port-2"] = 57; v["port-2"] = 0
      s["port-3"] = 20; e["port-3"] = 35; v["port-3"] = 0
      s["port-4"] = 8;  e["port-4"] = 11; v["port-4"] = 2
      s["port-5"] = 40; e["port-5"] = 50; v["port-5"] = 2
      printf "{\"resourceMetrics\":[{\"scopeMetrics\":[{\"metrics\":[{\"name\":\"docs_port_state\",\"gauge\":{\"dataPoints\":["; sep = ""
      for (m = 60; m >= 0; m--) {
        t = 60 - m
        for (p = 1; p <= 6; p++) {
          port = "port-" p
          val = ((port in s) && t >= s[port] && t <= e[port]) ? v[port] : 1
          printf "%s{\"timeUnixNano\":\"%.0f\",\"asDouble\":%d,\"attributes\":[{\"key\":\"port\",\"value\":{\"stringValue\":\"%s\"}}]}", sep, (now - m * 60) * 1000000000, val, port
          sep = ","
        }
      }
      print "]}}]}]}]}"
    }' > docs_port_state_metric.json
    ```
    :::

2. Send the file to the OTLP metrics endpoint. The body is OTLP JSON.

    ```bash
    curl -u "<your-email>:<your-password>" \
      -H "Content-Type: application/json" \
      -d @docs_port_state_metric.json \
      "https://<your-openobserve-host>/api/<your-org>/v1/metrics"
    ```

    Expected result: HTTP 200 and the body `{}`. A metric stream named `docs_port_state` now exists.

3. Add a panel and choose **State timeline**. Set **Stream Type** to `metrics` and **Stream** to `docs_port_state`.
4. Switch the query to **PromQL**, then **Custom**, and enter:

    ```promql
    docs_port_state
    ```

5. Open **Config**, then **Value Transformations**, and select **Add Value Mapping**. Map `1` to `Up` (green), `2` to `Degraded` (amber) and `0` to `Down` (red), each with **Equals**, as in step 8 above. Select **Apply**.
6. Open **Config**, then **State timeline**, and set **Merge gaps up to (seconds)** to `60`, because the samples are a minute apart.
7. Set **Past 1 Hour**, select **Apply**, name the panel `Port state metric` and select **Save**. Then look at the saved panel on the dashboard.

    Expected result: six rows, `port-1` to `port-6`, named by their `port` label. `port-3` is `Down` for 16 minutes, `port-5` is `Degraded` for 11 minutes, `port-2` is `Down` for 3 minutes and `port-4` is `Degraded` for 4 minutes, as in the SQL example. Before you add the value mappings, the legend lists the raw numbers `1`, `0` and `2` instead of names.

![a state timeline built from a PromQL metric, with six ports and Up, Degraded and Down bars](images/state-timeline-promql.png)

Each series becomes a row, named by its legend. By default the name is built from the labels that tell the series apart, which is why the rows above are named `port-1` to `port-6`. To choose the name yourself, open **Config**, **Legend** and type a template in **Legend**, with label names in braces, such as `{port}` or `{host}/{port}`. The state timeline has no **Entity label** or **Group by** option: the **Legend** template is what names the rows. Series that share a legend merge into one row. The query always runs as a range query; there is no **Instant** option. **Time shift** is not offered. A number state appears as its number unless you map it, and every distinct number becomes its own legend entry, up to the cap of 20 colours. For a continuous number such as a temperature, use thresholds or **Between** mappings to turn it into a few states. The step of the query sets the bucket, so set **Merge gaps up to (seconds)** to at least the sample interval.

## Options

Open **Config** and select **State timeline**.

| Option | Choices | Default | What it does |
|---|---|---|---|
| Display | Bands, Cells | Bands | Bands joins equal neighbouring states into one bar. Cells draws one block per time bucket. **Merge gaps** is hidden for Cells. |
| Merge gaps up to (seconds) | A number, or empty | Empty (half a bucket, 15 seconds for a 30 second bucket) | An empty stretch after a sample's bucket keeps that sample's state if it is at most this long. A longer one shows as **No data**. Use `0` to never bridge. |
| Row height (px) | A number | Auto (24 px) | The height of each row. |
| Gap between rows (px) | A number | Auto (4 px) | The space between rows. |
| Show state text | On, Off | On | Prints the state inside a bar that is wide enough. |
| Sort rows by | Name, Most time outside the main state | Name | The row order. |
| Tooltip shows | This segment, Rows in view at this time | This segment | What the tooltip lists. |
| State text alignment | Left, Center, Right | Left for Bands, Center for Cells | Where the text sits in a bar. |

Colours come from value mappings and thresholds. A state with no mapping gets a stable colour from the palette, so the same state keeps its colour between refreshes. A null or NaN value is drawn as **No data**, with a dashed legend entry.

A value mapping can match **Equals**, **Between**, **Matches regex**, **Greater than**, **Less than** or a special value. In **Series Overrides** you can give one row its own display name, thresholds or value mappings.

## Troubleshooting

**Every row is striped, with grey gaps between the bars.**
Cause: the empty stretch between two records is longer than half a bucket, the default merge gap. With one record a minute and a 30 second bucket, half a bucket is 15 seconds, so each empty bucket counts as a gap.
Fix: set **Merge gaps up to (seconds)** to at least the sample interval, for example `60`. Or choose a longer time range, so the bucket is wider.

**The notice says "Showing 500 of N rows."**
Cause: a state timeline draws at most 500 rows.
Fix: filter the query or aggregate so it returns fewer rows. For example group by host, not by container.

**The notice says "20 of N states have their own color; the rest share the other color."**
Cause: the panel colours at most 20 distinct states that have no value mapping. The rest are drawn in one colour and labelled **Other**.
Fix: add value mappings for the states that matter, or group the states in the query.

**A PromQL panel drops rows.**
Cause: the panel loads at most 2000 series (`ZO_MAX_DASHBOARD_STATE_TIMELINE_SERIES`).
Fix: narrow the query, or ask an administrator to raise the limit.

**A bar shows a number, not a name.**
Cause: the state is numeric and has no value mapping.
Fix: add a value mapping, as in step 8 above.

**A row shows No data where I expected a state.**
Cause: the gap is longer than **Merge gaps up to** allows, or the value is null.
Fix: raise **Merge gaps up to (seconds)**, or check the query for nulls.

## Limits

For every cap in one table, see [Limits at a glance](index.md#limits-at-a-glance).

| Limit | Value | Setting |
|---|---|---|
| Rows drawn | 500 | Fixed. |
| States with their own colour (no mapping) | 20 | Fixed. |
| PromQL series loaded | 2000 | `ZO_MAX_DASHBOARD_STATE_TIMELINE_SERIES`. A value below 1 falls back to 2000. |
| Rows listed in the all-rows tooltip | 20 | Fixed. |

`ZO_MAX_DASHBOARD_STATE_TIMELINE_SERIES` is an environment variable of the OpenObserve server. On a self-hosted deployment, set it on the querier nodes, because the browser reads it from the config endpoint that the router sends to a querier (setting it on every node is fine), and restart them. Raising it costs browser render time and memory, since every series or cell is drawn in the browser, and a very large grid can make the tab unresponsive. On OpenObserve Cloud the value is managed for you.

## FAQ

**What is "the main state"?**
The state with the longest total time across all rows. **Most time outside the main state** sorts the rows by how long they spent in any other state.

**Can I use numbers as states?**
Yes. Use value mappings to give each number a name and colour. **Between**, **Greater than** and **Less than** map ranges, for example `0` to `0.5` as `Down`.

**Why does the display change when I change the time range?**
The bucket width follows the time range, and the default merge gap is half a bucket. A longer range makes wider buckets and bridges larger gaps.

**What is the difference between Bands and Cells?**
Bands show how long each state lasted. Cells show every bucket, so you can see exactly how many samples back each state.

## Related

- [Host map panel](host-map.md)
- [Heatmap panel](heatmap.md)
- [Panel management](panel-management.md)
- [Panels troubleshooting](troubleshooting.md)
- [Dashboards in OpenObserve](../dashboards-in-openobserve.md)
