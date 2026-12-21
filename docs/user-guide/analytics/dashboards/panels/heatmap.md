---
title: Heatmap Panel
metaTitle: Heatmap Panel in Dashboards | OpenObserve
description: Show how a value is distributed over time with a heatmap, using log or fixed y-axis buckets, palettes, colour scale pins and PromQL histograms.
---

# Heatmap Panel

A heatmap is a grid of coloured cells. Time runs along the bottom, ranges of a value run up the side, and each cell's colour says how many events fell into that time and that range. Use it to see how request latency is distributed, not just its average, to see whether a slowdown hits all requests or only the slowest ones, and to spot a second cluster of slow requests that a line chart averages away.

The heatmap is part of open source OpenObserve, Enterprise and Cloud. No licence is needed. It works with SQL, and with PromQL on metrics, including classic Prometheus histogram buckets.

## Before you start

You need:

- Permission to create or edit a dashboard in your organization.
- A numeric field to spread over the vertical axis, and a count or other number for the colour.
- Python 3 and `curl`, only if you want to load the sample data used on this page.

## Load the sample data

Already loaded this sample, from this page or another? Skip this section. If you loaded it more than once, delete the stream `docs_request_latency` first (**Streams**, then the delete action in the stream's row) and load it once. The exact figures on this page assume a single load.

**Before you upload: host, organization and credentials.** Every curl command on this page uses the placeholders `<your-openobserve-host>`, `<your-org>` and `<your-email>:<your-password>`. Open **Data > Data sources** in OpenObserve. It shows a ready-to-copy curl command with your host, organization and an ingestion token filled in. The same tokens are listed under **IAM > Ingestion Tokens**, where the **Authorization** column holds a ready-to-use header. With a token, the user is the token name and the password is the token, which starts with `o2oi_`, for example `-u "default:o2oi_..."`. On OpenObserve Cloud, and for any account that signs in with SSO and so has no password, use an ingestion token. On a self-hosted install you can use your sign-in email and password instead. Uploads to the metrics endpoint use the same credentials.

If an upload fails, nothing is stored. A wrong user or password returns HTTP 401 with `{"code":401,"message":"Unauthorized Access"}`. An HTTP 502 or another 5xx status means the server was busy and nothing was stored: send the command again. A good log upload returns `"code":200` and a good metrics upload returns `{}`. Add `-i` to curl to see the status line.

**Windows.** Use `py` instead of `python3`. In PowerShell write `curl.exe`, not `curl` (which is an alias for another command), and put each command on one line, or end each line with a backtick instead of `\`. The shell versions below use `awk`, so run them in Git Bash or WSL.

**Python or bash.** This sample uses random values. The bash version uses different random values than the Python script, so exact numbers on this page (counts, quartiles, maxima, the darkest cell) hold for the Python sample only. The shapes and the order of the results hold for both.

The sample is fake request timings for four services, with one ten-minute slowdown on the `api` service and a short spike on `cache`.

1. Save this script as `request_latency.py`.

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
    No Python? Run this in a Bash shell instead of the script and the run step. It writes the same file name with the same fields and the same number of rows, but not the same random values, so quartiles, maxima and per-endpoint counts on this page will differ in detail while the shapes and the order of the results stay the same.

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
2. Run `python3 request_latency.py`. It prints `2318 rows`.
3. Send the file:

    ```bash
    curl -u "<your-email>:<your-password>" \
      -H "Content-Type: application/json" \
      -d @docs_request_latency.json \
      "https://<your-openobserve-host>/api/<your-org>/docs_request_latency/_json"
    ```

    Expected result: a reply with `"code":200` and `"successful":2318`.

The sample covers the hour before you load it. Build the panel with **Past 1 Hour** soon after loading. If you build it later, the oldest events have left the range, so the cell counts and their total are lower.

## Build the panel with SQL

1. Open **Dashboards**, select **New dashboard**, name it `Latency` and select **Save**. Select **Add panel**.
2. In the chart type list, select the **Heatmap** icon.

    Expected result: the wells are **X-Axis**, **Y-Axis** and **Z-Axis**. X holds `histogram(_timestamp)` and Y holds `_timestamp`.

3. Set **Stream Type** to `logs` and **Stream** to `docs_request_latency`.
4. Remove the default `_timestamp` chip in **Y-Axis** with its **×**. Drag `duration_ms` into **Y-Axis**.
5. Drag `_timestamp` into **Z-Axis**.

    Expected result: the chip becomes `count(_timestamp)`, the number of events in each cell.

6. Set **Past 1 Hour** and select **Apply**.

    Expected result: a chart with unreadable y-axis labels and a one-colour look. A raw numeric y has a different value for almost every event, so there is one row per distinct value. Two amber chips, **Series limited** and **Partial**, appear above the chart at its top right. They are normal for this example and do not mean a step went wrong. **Series limited** means the chart draws only some of what the query returned. **Partial** means the server returned an incomplete result, so counts can be lower than the real ones. Both come from the huge number of distinct y values, and they are gone after step 7. Select a chip to read its explanation.

![a heatmap with the raw duration_ms on the y-axis, with unsorted labels and almost no colour](images/heatmap-raw-y-axis.png)

7. Group the values into ranges. Open **Config**, select **Axis**. Set **Y-axis buckets** to **Log** and **Log base** to `2`. Select **Apply**.

    Expected result: twelve rows labelled `2–4`, `4–8`, `8–16`, and so on up to `4096–8192`. The colours now show structure. The densest rows are `4–8` (the `cache` calls and `/health`) and `64–128` (the `web` calls and `/login`). A few isolated cells sit in the top rows, which are slow `/checkout` requests.

![the heatmap with a log base 2 y-axis, twelve rows from 2-4 to 4096-8192](images/heatmap-log-buckets.png)

8. Name the panel `Latency distribution` and select **Save**.

The generated SQL for log base 2 is:

```sql
CASE WHEN duration_ms > 0 THEN pow(2, floor(log2(CAST(duration_ms AS DOUBLE)))) WHEN duration_ms <= 0 THEN 0 END
```

Every value at or below 0 goes into one row, so zero and negative values do not break the grid.

## Check the result

| Check | Expected |
|---|---|
| Number of rows | 12 for the log base 2 example (13 if a value is `<= 0`). |
| Sum of all cells | Up to 2,318, the number of events in the sample. It is a little lower if the oldest minute has left **Past 1 Hour**. To see the cell counts, select **Data**. It is the right-hand button of the two-button switch (**Chart** and **Data**) at the top left of the preview, just above the chart and below the **Filters** row. The count column adds up to the sum. |
| Row with the most events | `4–8`, with about 473 events in the full sample. `64–128` comes second with about 455. |
| Darkest cell | In the `4–8` row, with 8 or 9 events, depending on how the 30 second time buckets line up with the moment you loaded the data. |
| Colour bar | From 0 to the largest cell count, so it ends at that 8 or 9. Cells with no events are left blank and do not count. |

If the sum is lower than 2,318, part of the sample is outside the time range because you built the panel some time after loading. Delete the stream first (**Streams**), then load the sample again, or accept the lower counts.

## Read and use the chart

- **Read the colour.** A cell is a time slot (across) and a range of the value (up). Its colour is the count of events in it, as shown by the colour bar. With the default palette, red is the highest count and pale yellow the lowest. A blank spot has no events.
- **Hover a cell** for its time, its range and its count.
- **Drag across the chart** to zoom into a time range.
- **Click a cell** to run a drilldown, if one is set. In a drilldown, `${series.__name}` is the row (the y value) and `${series.__axisValue}` is the column (the time).
- The colour bar under the chart has two handles. Drag them to focus on a range of values.
- With PromQL, exemplars can be drawn over the cells (see [Exemplars](exemplars.md)).

## Choose the y-axis buckets

The **Y-axis buckets** option groups a numeric y field into ranges in the generated SQL. It works only in the query builder, and only when Y is a numeric field.

| Mode | When to use it | Result |
|---|---|---|
| None | Y is already a small set of values, such as a status code or a service name. | One row per value. |
| Fixed size | The values fall in a known range. | Rows of equal width. Set **Bucket size**. A size of `500` gives rows labelled `0–500`, `500–1000`, `1000–1500`. |
| Log | The values span orders of magnitude, such as latency. | Rows that double or grow tenfold. Choose **Log base** `10` or `2`. |

Example: in Fixed size mode with a size of `500`, the generated SQL is `floor(CAST(duration_ms AS DOUBLE) / 500) * 500` and the rows are labelled `0–500`, `500–1000` and so on.

Choosing a bucket mode sets **Y-axis order** to **Ascending**, with the smallest range at the bottom. **Data order** is not available when buckets are on.

**Y min** and **Y max** cut the range. Values below **Y min** or above **Y max** are left out. They filter the query, so the server reads less data. They are shown once a bucket mode is on. If **Y min** is not less than **Y max**, the panel ignores both and shows the full range.

If the buckets would make more than 416 rows, the panel does not run the query. It reports `Heatmap y-axis buckets can make at most 416 rows; use a larger bucket size or a narrower y range`. A bucket size of zero or less is rejected with `Heatmap y-axis bucket size must be greater than 0`.

## Colours and cells

Open **Config**, then **Data**.

![the Data section of the heatmap config, showing palette, color scale, cell gap and hide cells below](images/heatmap-color-config.png)

| Option | Choices | Default | What it does |
|---|---|---|---|
| Color scale min, Color scale max | A number, or empty | Empty (the data's range) | Pins the values the lowest and highest colours stand for. Use the same pair on several panels to compare them. If min is not below max, the automatic range is used and the panel flags it. |
| Heatmap palette | Spectral, Viridis, Magma, Inferno, Blues, Greens, Reds, Red-yellow-blue | Spectral | The colour ramp. |
| Reverse palette | On, Off | Off | Flips the ramp, so high values take the other end. |
| Color scale | Linear, Square root, Log | Square root | How a count maps to a colour. Square root and log give small counts more colour, so one huge cell does not turn the rest pale. |
| Cell gap | A number of pixels | 1 | The space between cells. |
| Hide cells below | A number | None | Leaves empty any cell with a smaller value. The panel says `Cells below 2.00 are hidden`. |

![the same heatmap using the Viridis palette](images/heatmap-viridis-palette.png)

Open **Config**, then **Axis**.

![the Axis section of the heatmap config with Log buckets and base 2](images/heatmap-axis-config.png)

| Option | Choices | Default | What it does |
|---|---|---|---|
| Axis Width | A number of pixels | Auto | The room kept for the y labels. |
| Y-axis order | Data order, Ascending, Descending | Data order | The order of the rows. Ascending puts the smallest at the bottom. Numbers sort as numbers. |
| Y-axis buckets | None, Fixed size, Log | None | See above. |
| Bucket size | A number greater than 0 | None | The width of a fixed bucket. |
| Log base | 10, 2 | 10 | The base of a log bucket. |
| Y min, Y max | A number | Empty | Limits on the y values. |

## Build the panel with PromQL

Use PromQL for a classic histogram metric, the kind with `_bucket` series and an `le` label. The sample below is a histogram of request durations in seconds, with 100 requests a minute and a ten-minute slowdown.

Already loaded this metric sample? Skip step 1. If you loaded it more than once, delete the stream `docs_http_request_duration_seconds_bucket` first (**Streams**, metrics type) and load it once. The exact figures on this page assume a single load.

1. Save this script as `request_histogram.py` and run `python3 request_histogram.py`. It prints `61 points`.

    :::accordion[request_histogram.py]
    ```python
    import json
    import random
    import time

    rnd = random.Random(1216)
    now = int(time.time()) // 60 * 60
    bounds = [0.01, 0.05, 0.1, 0.5, 1, 5]  # seconds; a final bucket holds everything above
    typical = 0.12  # seconds
    counts = [0] * (len(bounds) + 1)
    total = 0
    points = []
    for m in range(60, -1, -1):
        t = 60 - m  # minutes since the start of the window
        slow = 3 if 30 <= t < 40 else 1  # ten slow minutes
        for _ in range(100):
            seconds = typical * slow * rnd.lognormvariate(0, 0.8)
            counts[next((i for i, b in enumerate(bounds) if seconds <= b), len(bounds))] += 1
            total += 1
        points.append({
            "timeUnixNano": str((now - m * 60) * 1_000_000_000),
            "count": str(total), "sum": total * typical,
            "bucketCounts": [str(c) for c in counts], "explicitBounds": bounds,
            "attributes": [{"key": "service", "value": {"stringValue": "api"}}],
        })
    body = {"resourceMetrics": [{"scopeMetrics": [{"metrics": [
        {"name": "docs_http_request_duration_seconds",
         "histogram": {"aggregationTemporality": 2, "dataPoints": points}}]}]}]}
    json.dump(body, open("docs_http_histogram.json", "w"))
    print(len(points), "points")
    ```
    :::

    :::accordion[Without Python: bash and awk]
    No Python? Run this in a Bash shell instead of the script. It writes a histogram with the same fields and the same shape, but not the same random values, so the exact event counts in the expected result below differ in detail.

    ```bash
    awk -v now="$(date +%s)" 'function ln(sd) { return exp(sd * sqrt(-2 * log(1 - rand())) * cos(6.283185307 * rand())) }
    BEGIN {
      srand(1216); now = int(now / 60) * 60
      split("0.01 0.05 0.1 0.5 1 5", b, " ")
      for (i = 0; i < 7; i++) c[i] = 0
      total = 0; sep = ""
      printf "{\"resourceMetrics\":[{\"scopeMetrics\":[{\"metrics\":[{\"name\":\"docs_http_request_duration_seconds\",\"histogram\":{\"aggregationTemporality\":2,\"dataPoints\":["
      for (m = 60; m >= 0; m--) {
        t = 60 - m; slow = (t >= 30 && t < 40) ? 3 : 1
        for (r = 0; r < 100; r++) {
          s = 0.12 * slow * ln(0.8); k = 6
          for (i = 1; i <= 6; i++) if (s <= b[i]) { k = i - 1; break }
          c[k]++; total++
        }
        printf "%s{\"timeUnixNano\":\"%.0f\",\"count\":\"%d\",\"sum\":%s,\"bucketCounts\":[\"%d\",\"%d\",\"%d\",\"%d\",\"%d\",\"%d\",\"%d\"],\"explicitBounds\":[0.01,0.05,0.1,0.5,1,5],\"attributes\":[{\"key\":\"service\",\"value\":{\"stringValue\":\"api\"}}]}", sep, (now - m * 60) * 1000000000, total, total * 0.12, c[0], c[1], c[2], c[3], c[4], c[5], c[6]
        sep = ","
      }
      print "]}}]}]}]}"
    }' > docs_http_histogram.json
    ```
    :::

    
2. Send the file to the OTLP metrics endpoint. The body is OTLP JSON.

    ```bash
    curl -u "<your-email>:<your-password>" \
      -H "Content-Type: application/json" \
      -d @docs_http_histogram.json \
      "https://<your-openobserve-host>/api/<your-org>/v1/metrics"
    ```

    Expected result: HTTP 200 and the body `{}`. A metric stream named `docs_http_request_duration_seconds_bucket` now exists, with one series for each `le` value.

3. Add a panel and choose **Heatmap**. Set **Stream Type** to `metrics` and **Stream** to `docs_http_request_duration_seconds_bucket`.
4. Switch the query to **PromQL**, then **Custom**, and enter:

    ```promql
    sum by (le) (increase(docs_http_request_duration_seconds_bucket[2m]))
    ```

5. Open **Config**, then **Data**. Check that **Prometheus histogram buckets** is on and that **Bucket unit** is `Seconds (s)`. In this order of steps they are already set when you reach this step. If they are not, turn on **Prometheus histogram buckets** and choose **Seconds (s)**.
6. Set **Past 1 Hour**, select **Apply**, name the panel `Request duration heatmap` and select **Save**. Then look at the saved panel on the dashboard.

    Expected result: seven rows labelled `10.00ms`, `50.00ms`, `100.00ms`, `500.00ms`, `1.00s`, `5.00s` and `+Inf`, one for each bucket boundary. The `500.00ms` row is the busiest, and its cells hold about 140 events over two minutes at most. During the slow ten minutes the cells in the `1.00s` and `5.00s` rows turn warmer and the `100.00ms` row cools.

![a heatmap of a Prometheus histogram with rows from 10ms to 5s and +Inf](images/heatmap-promql-histogram.png)

![the Data section of the config with Prometheus histogram buckets on and Bucket unit set to Seconds](images/heatmap-promql-config.png)

With **Prometheus histogram buckets** on, the panel reads each series as a cumulative `le` bucket. It sorts the buckets by `le`, subtracts each from the next, and draws one grid for each set of other labels. A row is therefore the number of events that fell between the previous boundary and its own. Without it, each series is one row. **Bucket unit** is the unit of the `le` values, so that the row labels read as `500.00ms` and not `0.5`.

A heatmap without an explicit step gets a step that keeps the grid to at most 120 columns.

## Troubleshooting

**The y-axis is a wall of labels and the chart looks one colour.**
Cause: the y field is a raw number with a different value for almost every event.
Fix: set **Y-axis buckets** to **Log** or **Fixed size**, as in step 7.

**The panel says "Showing N of M rows to stay within the heatmap cell limit".**
Cause: the grid would be larger than 50,000 cells, or 120 columns.
Fix: use a wider time bucket, bigger y buckets or a narrower y range.

**The panel says "Duplicate (x, y) rows found".**
Cause: two result rows land in the same cell. Each such cell shows the value of the first row.
Fix in the query builder: the generated query already groups by the x and y fields, so you will rarely see this notice there. If you do, two different values show the same label, for example an empty and a null y value. Add a filter in the **Filters** section that removes the empty or null values. Fix in custom SQL: group the query by the x and y fields, so each cell has one row.

**The message says "Heatmap Y min must be less than Y max" or "Heatmap color scale min must be less than max".**
Cause: the two limits are the wrong way round.
Fix: swap them. Until then, the full range is used.

**Y-axis buckets are missing.**
Cause: they are available only in the query builder and when Y is a numeric field.
Fix: switch from custom SQL to the builder, or use `floor`, `pow` and `log2` in your own query.

**A drilldown passes the wrong value.**
Cause: in a heatmap, `${series.__name}` is the row (the y value) and `${series.__axisValue}` is the column (the time). They are not the other way round.
Fix: swap the variables in the drilldown.

## Limits

For every cap in one table, see [Limits at a glance](index.md#limits-at-a-glance).

| Limit | Value |
|---|---|
| Cells drawn | 50,000 |
| Columns | 120 |
| Rows | 416 (50,000 divided by 120) |

## FAQ

**Why is the default colour scale square root and not linear?**
Most heatmaps have many small counts and a few large ones. A linear scale paints the small ones nearly white. Switch to **Linear** to see true proportions.

**How do I compare two heatmaps?**
Set the same **Color scale min** and **Color scale max** on both.

## Related

- [Box plot panel](box-plot.md), for the spread of one value by category
- [Exemplars](exemplars.md)
- [Panel management](panel-management.md)
- [Dashboards in OpenObserve](../dashboards-in-openobserve.md)
