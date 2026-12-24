---
title: Chart Display Options
metaTitle: Chart Display Options in Dashboards | OpenObserve
description: Read stack totals in tooltips, show pie legend values, set a fixed or automatic gauge range, and control area fill opacity and gradient.
---

# Chart Display Options

This page covers display options that are easy to miss in the panel editor. Each one answers a practical question:

| Option | Chart types | The question it answers |
|---|---|---|
| [Stack total](#stack-total-in-the-tooltip) | Stacked area, stacked bar, horizontal stacked bar | What is the combined value across all series at this time? |
| [Legend values](#legend-values-on-pie-and-donut-charts) | Pie, donut | What is each slice worth, in numbers and in percent, without hovering? |
| [Gauge range](#gauge-range) | Gauge | Is 93 a lot? Fixed or automatic dial limits say so. |
| [Fill opacity and gradient](#area-fill-opacity-and-gradient) | Area | How strongly should the area under a line be shaded? |
| [Other style options](#other-style-options) | Bar, horizontal bar, scatter, PromQL charts | Bar thickness, bar track, point size, series limit. |

They are part of open source OpenObserve, Enterprise and Cloud. No licence is needed.

## Before you start

Already loaded this sample, from this page or another? Skip this section. If you loaded it more than once, delete the stream `docs_request_latency` or `docs_gpu_fleet` first (**Streams**, then the delete action in the stream's row) and load it once. The exact figures on this page assume a single load.

**Before you upload: host, organization and credentials.** Every curl command on this page uses the placeholders `<your-openobserve-host>`, `<your-org>` and `<your-email>:<your-password>`. Open **Data > Data sources** in OpenObserve. It shows a ready-to-copy curl command with your host, organization and an ingestion token filled in. The same tokens are listed under **IAM > Ingestion Tokens**, where the **Authorization** column holds a ready-to-use header. With a token, the user is the token name and the password is the token, which starts with `o2oi_`, for example `-u "default:o2oi_..."`. On OpenObserve Cloud, and for any account that signs in with SSO and so has no password, use an ingestion token. On a self-hosted install you can use your sign-in email and password instead. Uploads to the metrics endpoint use the same credentials.

If an upload fails, nothing is stored. A wrong user or password returns HTTP 401 with `{"code":401,"message":"Unauthorized Access"}`. An HTTP 502 or another 5xx status means the server was busy and nothing was stored: send the command again. A good log upload returns `"code":200` and a good metrics upload returns `{}`. Add `-i` to curl to see the status line.

**Windows.** Use `py` instead of `python3`. In PowerShell write `curl.exe`, not `curl` (which is an alias for another command), and put each command on one line, or end each line with a backtick instead of `\`. The shell versions below use `awk`, so run them in Git Bash or WSL.

**Python or bash.** The GPU temperatures sample is identical from both. The request timings sample uses random values. The bash version uses different random values than the Python script, so for it the exact numbers on this page hold for the Python sample only. The shapes and the order of the results hold for both.

You need permission to create or edit a dashboard. The examples use two small samples of fake data. Load the one you need.

- Request timings, used for stack total, legend values and area fill. It has 2,318 records for four services.
- GPU temperatures, used for the gauge. It has 1,464 records for 24 GPUs.

**Request timings**

1. Save this script as `request_latency.py` and run `python3 request_latency.py`. It prints `2318 rows`.

    :::accordion[request_latency.py]
    ```python
    import json
    import random
    import time

    rnd = random.Random(1216)
    now = int(time.time()) // 60 * 60
    typical = {"/health": 8, "/login": 120, "/search": 450, "/checkout": 1800}
    paths, weights = list(typical), [40, 25, 25, 10]
    rows = []
    for m in range(60, -1, -1):
        t = 60 - m  # minutes since the start of the window
        start = now - m * 60
        slow = 2.2 if 30 <= t < 40 else 1  # the api is slow for ten minutes
        for _ in range(20):
            path = rnd.choices(paths, weights)[0]
            ms = typical[path] * slow * rnd.lognormvariate(0, 0.35)
            rows.append({"_timestamp": (start + rnd.randrange(60)) * 1_000_000,
                         "service": "api", "endpoint": path, "duration_ms": round(ms, 1)})
        for service, base in (("cache", 6), ("db", 40), ("web", 90)):
            for _ in range(6):
                ms = base * rnd.lognormvariate(0, 0.25)
                if service == "cache" and 44 <= t < 48:
                    ms *= 4  # a short cache spike
                rows.append({"_timestamp": (start + rnd.randrange(60)) * 1_000_000,
                             "service": service, "endpoint": "/internal", "duration_ms": round(ms, 1)})
    json.dump(rows, open("docs_request_latency.json", "w"))
    print(len(rows), "rows")
    ```
    :::

    :::accordion[Without Python: bash and awk]
    No Python? Run this in a Bash shell instead of the script and the run step. It writes the same file name with the same fields and the same number of rows, but not the same random values, so the figures on this page will differ in detail while the shapes stay the same.

    ```bash
    awk -v now="$(date +%s)" 'function ln(sd) { return exp(sd * sqrt(-2 * log(1 - rand())) * cos(6.283185307 * rand())) }
    BEGIN {
      srand(1216); now = int(now / 60) * 60
      typ["/health"] = 8; typ["/login"] = 120; typ["/search"] = 450; typ["/checkout"] = 1800
      base["cache"] = 6; base["db"] = 40; base["web"] = 90
      printf "["; sep = ""
      for (m = 60; m >= 0; m--) {
        t = 60 - m; start = now - m * 60; slow = (t >= 30 && t < 40) ? 2.2 : 1
        for (i = 0; i < 20; i++) {
          u = rand(); path = u < 0.40 ? "/health" : u < 0.65 ? "/login" : u < 0.90 ? "/search" : "/checkout"
          printf "%s{\"_timestamp\":%.0f,\"service\":\"api\",\"endpoint\":\"%s\",\"duration_ms\":%.1f}", sep, (start + int(rand() * 60)) * 1000000, path, typ[path] * slow * ln(0.35)
          sep = ","
        }
        for (k = 1; k <= 3; k++) {
          svc = (k == 1) ? "cache" : (k == 2) ? "db" : "web"
          for (i = 0; i < 6; i++) {
            ms = base[svc] * ln(0.25)
            if (svc == "cache" && t >= 44 && t < 48) ms *= 4
            printf ",{\"_timestamp\":%.0f,\"service\":\"%s\",\"endpoint\":\"/internal\",\"duration_ms\":%.1f}", (start + int(rand() * 60)) * 1000000, svc, ms
          }
        }
      }
      print "]"
    }' > docs_request_latency.json
    ```
    :::

2. Send the file. Replace the host, organization and credentials.

    ```bash
    curl -u "<your-email>:<your-password>" \
      -H "Content-Type: application/json" \
      -d @docs_request_latency.json \
      "https://<your-openobserve-host>/api/<your-org>/docs_request_latency/_json"
    ```

    Expected result: a reply with `"code":200` and `"successful":2318`.

**GPU temperatures**

Already loaded `docs_gpu_fleet`, for example from the host map page? Skip this step. If you loaded it more than once, delete the stream first and load it once. The exact figures assume a single load.

1. Save this script as `gpu_fleet.py` and run `python3 gpu_fleet.py`. It prints `1464 rows`.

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

2. Send the file.

    ```bash
    curl -u "<your-email>:<your-password>" \
      -H "Content-Type: application/json" \
      -d @docs_gpu_fleet.json \
      "https://<your-openobserve-host>/api/<your-org>/docs_gpu_fleet/_json"
    ```

    Expected result: a reply with `"code":200` and `"successful":1464`.

The samples are stamped with the time you run the scripts and cover the previous hour. Build the panels with **Past 1 Hour** soon after loading, or use **Past 6 Hours** for the pie so it covers the whole sample. If you build later, the oldest events have left the range and counts are lower. Delete the streams first (**Streams**), then load the samples again to restore them.

For each example, open **Dashboards**, select **New dashboard**, give it a name and select **Save**, then select **Add panel**.

## Stack total in the tooltip

On a stacked chart, the tooltip adds a **Total** row above the series. The total is the sum of every series at that time, so you can read the combined load without adding the numbers yourself. There is nothing to switch on.

1. Add a panel and choose the **Stacked area** chart type.
2. Set **Stream Type** to `logs` and **Stream** to `docs_request_latency`.
3. Keep `histogram(_timestamp)` in **X-Axis** and `count(_timestamp)` in **Y-Axis**.
4. Drag `service` into **Breakdown**.
5. Set **Past 1 Hour** and select **Apply**.

    Expected result: four stacked layers, `api`, `db`, `web` and `cache`. The `api` layer is the thickest.

6. Hover over the chart.

    Expected result: the tooltip lists the time, a bold **Total**, then one row for each series. The total equals the sum of the rows. For example, a bucket with `api : 9.00`, `db : 4.00`, `cache : 3.00` and `web : 2.00` shows `Total : 18.00`.

![a stacked area tooltip with a bold Total above one row for each of api, db, cache and web](images/chart-options-stack-total.png)

The total also works on stacked bar and horizontal stacked bar charts, with SQL and with PromQL. Details:

- The total sums the series at the hovered point before the tooltip is cut to its row limit, so it also covers series that the tooltip does not list.
- A stack with only one series has no total, because the total would repeat that series. A stack whose series have different units has none either, because they cannot be added.
- With several stacks, such as several queries or a time shift, each stack gets its own total. When the series of a stack share a suffix such as `(1 day ago)`, the total carries it, as in `Total (1 day ago)`. Otherwise the totals are numbered, `Total #1`, `Total #2`.
- A period that is time-shifted does not stack onto the current period.

## Legend values on pie and donut charts

A pie legend can show each slice's value and its share, so readers do not have to hover.

1. Add a panel and choose **Pie**. Select the same stream, `docs_request_latency`.
2. Remove the default `histogram(_timestamp)` chip from **X-Axis**. Drag `endpoint` into **X-Axis**. Keep `count(_timestamp)` in **Y-Axis**.
3. Set the time range to **Past 6 Hours** and select **Apply**.

    Expected result: five slices. `/internal` is the largest, at about 47 percent. The legend shows only the names.

4. Open **Config**, then **Legend**. Next to **Legend values**, select **Value** and **Percent**. Both stay highlighted.
5. Select **Apply**.

    Expected result: each legend entry now has its count and its share. With the full sample of 2,318 events, `/checkout` reads `112.00 4.83%`, `/health` reads `479.00 20.66%`, `/internal` reads `1098.00 47.37%`, `/login` reads `301.00 12.99%` and `/search` reads `328.00 14.15%`. The shares add up to 100 percent.

![a pie chart whose legend lists each endpoint with its count and percentage](images/chart-options-legend-values.png)

![the Legend section of the config with the Value and Percent buttons selected](images/chart-options-legend-values-config.png)

Things to know:

- **Legend values** appears only for pie and donut charts, and only while **Show Legends** is on.
- The percentage uses the panel's **Decimals** setting, which is 2 by default.
- Counts and shares depend on the time range. **Past 6 Hours** covers the whole sample.

## Gauge range

A gauge needs a minimum and a maximum so that it knows how full the dial is. The default range is 0 to 100, which suits a percentage and misleads for anything else.

### Fixed range

1. Add a panel and choose **Gauge**. Set **Stream** to `docs_gpu_fleet`.
2. Remove the default `histogram(_timestamp)` chip from **X-Axis** and the default `count(_timestamp)` chip from **Y-Axis**, each with its **×**. **Y-Axis** takes one field, and the add button for `temp_c` stays disabled while the chip is there.
3. Drag `temp_c` into **Y-Axis**. The chip reads `count(temp_c)`. Select the arrow on the chip and choose `max`.
4. Set the time range to **Past 1 Hour** and select **Apply**. The dial shows the highest `temp_c` in the range, so the values below assume the whole GPU sample is inside it; if you built later, the hottest reading can differ slightly.

    Expected result: one dial that reads `93.00` and is about 93 percent full, on the default 0 to 100 range.

5. Open **Config** and select **Gauge**. **Gauge range** is already **Fixed**, which is the default, so leave it. Set **Gauge Max Value** to `120` and turn on **Show min and max labels**. Select **Apply**.

    Expected result: the dial still reads `93.00`, but the arc is about 77 percent full, and the ends are labelled `0.00` and `120.00`.

![a gauge reading 93.00 on a fixed range from 0 to 120](images/chart-options-gauge-fixed.png)

Fixed uses **Gauge Min Value** (default 0) and **Gauge Max Value** (default 100). The minimum must be lower than the maximum, or the panel reports `Gauge min value must be lower than max value`.

### Automatic range

Use **Auto** when you cannot know the maximum in advance, or when several dials should share one scale.

1. Drag `rack` into **X-Axis**, so there is one dial for each rack.
2. In **Config**, **Gauge**, set **Gauge range** to **Auto**. Keep the range at **Past 1 Hour** and select **Apply**.

    Expected result, for **Past 1 Hour** with the whole sample inside it: two dials, `rack-a` at `79.00` and `rack-b` at `93.00`. Both run from `0.00` to `93.00`, the largest value across the dials. `rack-b` is full and `rack-a` is about 85 percent full.

![two gauges for rack-a and rack-b on one automatic range from 0 to 93](images/chart-options-gauge-auto.png)

**Auto** runs from 0, or from the smallest value if it is negative, to the largest value across all dials. A single dial would always be full, so one dial runs to a round number above its largest sample: 1, 2 or 5 times a power of ten. A dial reading `93` gets a maximum of `100`.

The range is stored for each query, so a gauge with several queries can use a different mode for each. The bar gauge chart has its own range option in its section of **Config**.

Other options in **Config**, **Gauge**:

| Option | Choices | Default |
|---|---|---|
| Shape | Default (Semi), Semi, Arc, Circle | Default, which draws Semi |
| Segments | A number from 2 to 100, or empty for continuous | Continuous |
| Neutral value | A number | The minimum |
| Round ends | On, Off | Off |
| Show min and max labels | On, Off | Off |

**Neutral value** makes the progress arc start from that value instead of the minimum, which suits a gauge that can be above or below a target.

## Area fill opacity and gradient

An area chart shades the space under its line. Two options control the shading.

1. Add a panel and choose **Area**. Select `docs_request_latency`. Keep the default chips, `histogram(_timestamp)` and `count(_timestamp)`. Set the time range to **Past 1 Hour** and select **Apply**.

    Expected result: a light blue area with a soft fade toward the bottom.

![an area chart with the default fill](images/chart-options-area-default.png)

2. Open **Config**, then **Line Style**. Set **Fill opacity (%)** to `60` and turn **Fill gradient** off. Select **Apply**.

    Expected result: a stronger, flat blue fill.

![the same chart with 60 percent fill opacity and no gradient](images/chart-options-area-fill.png)

![the Line Style section of the config with Fill opacity set to 60 and Fill gradient off](images/chart-options-area-config.png)

| Option | Choices | Default |
|---|---|---|
| Fill opacity (%) | 0 to 100, or empty for the theme fill | Theme |
| Fill gradient | On, Off | On |

With the gradient on, the fill fades from the opacity you set to transparent at the bottom. The opacity also applies when thresholds colour the fill. Both options are for the **Area** chart type.

## Other style options

These options appear in **Config** only for the chart types listed. Type the name in **Search config** to jump to it.

| Option | Chart types | What it does |
|---|---|---|
| Bar width | Horizontal bar, and PromQL bar, stacked and horizontal stacked | The thickness of each bar in pixels, a whole number from 1 to 200. Empty sizes bars automatically. |
| Show bar track | Horizontal bar | Draws the unfilled track behind each bar. It ends at the Y-axis max if set, otherwise at the largest value. |
| Point size, Point opacity (%) | Scatter | The size of each point (default 5) and its opacity (default 80). |
| Series limit | PromQL charts | The most series drawn for one query, default 100. It cannot exceed the server limit `ZO_MAX_DASHBOARD_SERIES`. The panel says how many series it shows. |
| Y-axis soft min, Y-axis soft max, hard min, hard max | Charts with a Y-axis | Soft limits grow with the data. Hard limits pin the axis. |

## Troubleshooting

**There is no Total row in the tooltip.**
Cause: one of these.

- The chart is not stacked, or the tooltip is hidden.
- The stack has only one series. A total would repeat that series, so none is shown.
- The series in the stack have different units, such as seconds and bytes. They cannot be added.
- The value is on a time-shifted period. A shifted period is a separate stack, so its total is a separate row, named `Total (1 day ago)` or `Total #2` instead of `Total`.

Fix: use a stacked chart type, keep at least two series with the same unit in the stack, and check that the tooltip is not hidden: in **Config**, open **Legend** and make sure **Tooltip** is not set to **Hide**. Look for the shifted-period total under its own name.

**Legend values are missing on a pie chart.**
Cause: **Show Legends** is off, or the chart is not a pie or donut.
Fix: turn on **Show Legends** in **Config**, **Legend**.

**The gauge reads 93 but looks nearly empty or full.**
Cause: the range does not fit the value. The default range is 0 to 100.
Fix: set **Gauge Max Value**, or use **Auto**.

**The panel says "Gauge min value must be lower than max value".**
Cause: **Gauge Min Value** is not below **Gauge Max Value**.
Fix: correct the pair. Until you do, the dial cannot be drawn.

**Fill opacity has no effect.**
Cause: the chart type is not **Area**.
Fix: change the chart type.

**A PromQL chart says "Series limit reached".**
Cause: the query returned more series than the limit.
Fix: raise **Series limit**, up to `ZO_MAX_DASHBOARD_SERIES`, or narrow the query. See [Panels troubleshooting](troubleshooting.md).

## Limits

For every cap in one table, see [Limits at a glance](index.md#limits-at-a-glance).

- **Series limit** is capped by the server setting `ZO_MAX_DASHBOARD_SERIES`, which is 100 unless an administrator changes it.
- **Bar width** accepts whole numbers from 1 to 200.
- **Segments** accepts 2 to 100.

## FAQ

**Why does Auto round a single dial to 100?**
One dial would always fill its own range. Rounding up to 1, 2 or 5 times a power of ten gives it headroom.

**Can I show only the percentage in a pie legend?**
Yes. Select only **Percent**.

## Related

- [Trellis layout](../config/trellis-layout.md)
- [Legend and gridline](../config/legend-and-gridline.md)
- [Heatmap panel](heatmap.md)
- [Panels troubleshooting](troubleshooting.md)
