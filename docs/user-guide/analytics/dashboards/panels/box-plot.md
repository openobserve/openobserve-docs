---
title: Box Plot Panel
metaTitle: Box Plot Panel in Dashboards | OpenObserve
description: Compare the spread of a value, such as latency, across categories with a box plot, using the query builder, with whisker options.
---

# Box Plot Panel

A box plot shows the spread of a number, not just its average. For each category it draws a box from the first quartile (Q1) to the third quartile (Q3), a line at the median, and whiskers for the rest of the range. Use it to compare latency across endpoints, to see whether a service is consistent or erratic, or to spot a category whose slowest requests are far above its typical ones. An average hides all of that.

The box plot is part of open source OpenObserve, Enterprise and Cloud. No licence is needed. It works with SQL. PromQL is not used for this chart. This page covers the query builder. Custom SQL is not covered here.

## Before you start

You need:

- Permission to create or edit a dashboard in your organization.
- A numeric field to measure, such as a duration, and a field that groups it, such as an endpoint or a service. The measured field must be numeric.
- Python 3 and `curl`, only if you want to load the sample data used on this page.

## Load the sample data

Already loaded this sample, from this page or another? Skip this section. If you loaded it more than once, delete the stream `docs_request_latency` first (**Streams**, then the delete action in the stream's row) and load it once. The exact figures on this page assume a single load.

**Before you upload: host, organization and credentials.** Every curl command on this page uses the placeholders `<your-openobserve-host>`, `<your-org>` and `<your-email>:<your-password>`. Open **Data > Data sources** in OpenObserve. It shows a ready-to-copy curl command with your host, organization and an ingestion token filled in. The same tokens are listed under **IAM > Ingestion Tokens**, where the **Authorization** column holds a ready-to-use header. With a token, the user is the token name and the password is the token, which starts with `o2oi_`, for example `-u "default:o2oi_..."`. On OpenObserve Cloud, and for any account that signs in with SSO and so has no password, use an ingestion token. On a self-hosted install you can use your sign-in email and password instead. Uploads to the metrics endpoint use the same credentials.

If an upload fails, nothing is stored. A wrong user or password returns HTTP 401 with `{"code":401,"message":"Unauthorized Access"}`. An HTTP 502 or another 5xx status means the server was busy and nothing was stored: send the command again. A good log upload returns `"code":200` and a good metrics upload returns `{}`. Add `-i` to curl to see the status line.

**Windows.** Use `py` instead of `python3`. In PowerShell write `curl.exe`, not `curl` (which is an alias for another command), and put each command on one line, or end each line with a backtick instead of `\`. The shell versions below use `awk`, so run them in Git Bash or WSL.

**Python or bash.** This sample uses random values. The bash version uses different random values than the Python script, so exact numbers on this page (counts, quartiles, maxima, the darkest cell) hold for the Python sample only. The shapes and the order of the results hold for both.

The sample is fake request timings for four services. The `api` service handles four endpoints with very different typical latencies, so you can see how each box differs.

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

2. Run `python3 request_latency.py`.

    Expected result: it prints `2318 rows`.

3. Send the file. Replace the host, organization and credentials.

    ```bash
    curl -u "<your-email>:<your-password>" \
      -H "Content-Type: application/json" \
      -d @docs_request_latency.json \
      "https://<your-openobserve-host>/api/<your-org>/docs_request_latency/_json"
    ```

    Expected result: a reply with `"code":200` and `"successful":2318`.

The data is the same on every run, apart from the time it is stamped with. Counts and values below do not depend on when you run it.

## Build the panel with the query builder

1. Open **Dashboards**, select **New dashboard**, name it `Latency` and select **Save**. Select **Add panel**.
2. In the chart type list, select the **Box plot** icon.

    Expected result: the wells are named **Category** and **Value**. **Category** holds a `histogram(_timestamp)` chip. **Value** is empty and reads `Add 1 field here`.

3. Set **Stream Type** to `logs` and **Stream** to `docs_request_latency`.
4. Remove the default chip from **Category** with its **×**, then drag `endpoint` into **Category**. A box plot with `histogram(_timestamp)` there draws one box for each time bucket. Keep that chip if you want latency over time.
5. Drag `duration_ms` into **Value**. The chip shows the plain field name, with no function. The panel computes the summary itself.
6. Set the time range to **Past 6 Hours** and select **Apply**.

    Expected result: five boxes, `/checkout`, `/health`, `/internal`, `/login` and `/search`, in that order. `/checkout` is by far the tallest, with its median near 1,900 ms. `/health` is a flat line near zero.

![a box plot of duration_ms for five endpoints, with /checkout far taller than the others](images/box-plot-builder.png)

7. Name the panel `Latency by endpoint` and select **Save**.

Past 6 hours covers the whole sample, so the counts below are exact. With **Past 1 Hour** you would see only the part of the sample inside the last hour.

## Read the result

Hover a box to see its numbers.

![the tooltip over the /checkout box listing Max, Q3, Median, Q1, Min and Samples](images/box-plot-tooltip.png)

For `/checkout` you should see:

| Value | Expected |
|---|---|
| Max | `7932.60` |
| Q3 | about `2764` |
| Median | about `1934` |
| Q1 | about `1465` |
| Min | `611.10` |
| Samples | `112` |

How to read it:

- In plain words: Q1 is the value that 25% of the requests are faster than, the median is the value that half are faster than, and Q3 is the value that 75% are faster than.
- The box holds the middle half of the requests. Half of the checkouts took between about 1.5 and 2.8 seconds.
- The line in the box is the median. Half of the requests were faster than that.
- The whiskers reach the fastest and slowest request (by default). `/checkout` has a long upper whisker: some checkouts took four times the median.
- A dot would be a single value beyond the whisker, an outlier. Dots are not drawn in query builder mode: the builder sends only the summary of each category, so there are no individual values to plot.
- A short box with short whiskers, like `/health`, means a consistent value. A tall box means a wide spread.

Min, Max and Samples are exact. The quartiles are computed by the server with an approximate percentile function, so on another dataset the last digits can differ slightly from an exact calculation. On this sample, the exact quartiles are within about 3 percent of the values above.

The sample counts per endpoint are `/internal` 1,098, `/health` 479, `/search` 328, `/login` 301 and `/checkout` 112, which add up to 2,318.

## Choose how the whiskers are drawn

Open **Config**, then **Data**, and set **Whiskers**:

- **Default (Min to max)**, or **Min to max**, draws the whiskers to the smallest and largest value.
- **1.5 × IQR** draws them up to 1.5 times the box height (the interquartile range, Q3 minus Q1) from the box, and never beyond the smallest or largest value. This keeps a single extreme value from stretching the chart.

![the Data section of the config, with the Whiskers option](images/box-plot-config.png)

Pick **Min to max** to see the true worst case, as when you check a latency limit. Pick **1.5 × IQR** to see the typical spread without one extreme request stretching the chart.

With **1.5 × IQR** in the query builder, `/checkout` has its upper whisker at about 4,700 ms, which is Q3 plus 1.5 times the box height. The lower whisker stays at the minimum, 611.10, because the lower fence would be below zero.

![the same box plot with 1.5 × IQR whiskers, where the /checkout whisker ends near 4700](images/box-plot-iqr-whiskers.png)

In the query builder the values above the upper fence are not drawn as dots. The server returns only the summary of each category, so the individual points never reach the browser.

## Options

| Option | Where | Choices | Default |
|---|---|---|---|
| Whiskers | Config, Data | Default (Min to max), Min to max, 1.5 × IQR | Default, which draws Min to max |
| Unit, Decimals | Config, Data | As for other charts | Default, 2 |
| Query Limit | Config, Data | A number of boxes, `0` for the default | 0 (10,000 boxes) |
| Value mappings, drilldown, colours | Config | As for other charts | None |

The tooltip lists Max, Q3, Median, Q1, Min and Samples. With **1.5 × IQR** it lists **Upper whisker** and **Lower whisker** in place of Max and Min.

## Troubleshooting

**The panel says "Box plot value must be a numeric field".**
Cause: the field in **Value** is text.
Fix: pick a numeric field.

**The boxes are per time bucket, not per endpoint.**
Cause: **Category** still holds the default `histogram(_timestamp)` chip.
Fix: remove that chip with its **×** and drag the field you want to compare into **Category**.

**All boxes look flat or tiny.**
Cause: there is one axis for all categories and no per-category scale. If one category has far larger values than the rest, the axis stretches to fit it and the other boxes are squashed into lines. In the sample, `/checkout` reaches `7932.60` ms while `/health` stays under 40 ms, so `/health` and `/internal` look like flat lines.
Fix: filter the large category out, or put it in a separate box plot panel so each panel gets its own axis. To filter, select the **+** icon in the **Filters** section of the panel editor, choose `endpoint`, and set a condition that excludes `/checkout` (see [Filters](../filters/filters.md)). The axis then ends near 2,200 ms, the largest value of `/search`.

**The quartiles are not exactly what I calculated.**
Cause: the builder uses an approximate percentile on the server.
Fix: no action is needed for monitoring. Min, max and the sample count are exact.

## Limits

For every cap in one table, see [Limits at a glance](index.md#limits-at-a-glance).

- Up to 10,000 categories, which you can lower with **Query Limit**.
- Statistics are computed on the server over every matching row.
- The query builder does not draw outlier points.

## FAQ

**Can I show one box per time bucket?**
Yes. Put `histogram(_timestamp)` in **Category**. Each bucket gets a box.

**Does it work with PromQL?**
No. Use a SQL query.

**Does the box plot draw outlier dots?**
Not in query builder mode. The builder sends only the summary of each category, so the panel has no individual values to draw. With **1.5 × IQR** the whisker stops at the fence.

## Related

- [Heatmap panel](heatmap.md), for the distribution of a value over time
- [Panel management](panel-management.md)
- [Dashboards in OpenObserve](../dashboards-in-openobserve.md)
