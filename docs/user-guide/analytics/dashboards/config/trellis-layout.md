---
title: Trellis Layout
metaTitle: Trellis Layout and Y-axis Scale | OpenObserve
description: Split one chart into a grid of small charts by a breakdown field, and choose whether they share one Y-axis scale or each fit their own data.
---

# Trellis Layout

**Trellis Layout** splits one chart into a grid of small charts, one for each value of a breakdown field. A line chart with four services on it becomes four small line charts. Use it when one chart has so many series that they hide each other, or when you want to read the shape of each series on its own.

A second option, **Trellis Y-axis scale**, decides whether the small charts share one Y-axis range or each fit their own. It matters whenever the series have very different sizes, as in the example on this page, where one service is 50 times slower than another.

Trellis Layout is part of open source OpenObserve, Enterprise and Cloud. No licence is needed.

## Before you start

You need:

- Permission to create or edit a dashboard in your organization.
- A SQL query with a **Breakdown** field. Trellis is drawn only from SQL breakdowns. A PromQL panel does not support it.
- A chart type that supports it: **Area**, **Bar**, **Horizontal bar**, **Line** or **Scatter**.
- Python 3 and `curl`, only if you want to load the sample data used on this page.

## Load the sample data

Already loaded this sample, from this page or another? Skip this section. If you loaded it more than once, delete the stream `docs_request_latency` first (**Streams**, then the delete action in the stream's row) and load it once. The exact figures on this page assume a single load.

**Before you upload: host, organization and credentials.** Every curl command on this page uses the placeholders `<your-openobserve-host>`, `<your-org>` and `<your-email>:<your-password>`. Open **Data > Data sources** in OpenObserve. It shows a ready-to-copy curl command with your host, organization and an ingestion token filled in. The same tokens are listed under **IAM > Ingestion Tokens**, where the **Authorization** column holds a ready-to-use header. With a token, the user is the token name and the password is the token, which starts with `o2oi_`, for example `-u "default:o2oi_..."`. On OpenObserve Cloud, and for any account that signs in with SSO and so has no password, use an ingestion token. On a self-hosted install you can use your sign-in email and password instead. Uploads to the metrics endpoint use the same credentials.

If an upload fails, nothing is stored. A wrong user or password returns HTTP 401 with `{"code":401,"message":"Unauthorized Access"}`. An HTTP 502 or another 5xx status means the server was busy and nothing was stored: send the command again. A good log upload returns `"code":200` and a good metrics upload returns `{}`. Add `-i` to curl to see the status line.

**Windows.** Use `py` instead of `python3`. In PowerShell write `curl.exe`, not `curl` (which is an alias for another command), and put each command on one line, or end each line with a backtick instead of `\`. The shell versions below use `awk`, so run them in Git Bash or WSL.

**Python or bash.** This sample uses random values. The bash version uses different random values than the Python script, so exact numbers on this page (counts, quartiles, maxima, the darkest cell) hold for the Python sample only. The shapes and the order of the results hold for both.

The sample is fake request timings for four services. `api` is slow and spiky, `db` and `web` are steady at different levels, and `cache` is very fast with one short spike.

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

2. Send the file. Replace the host, organization and credentials.

    ```bash
    curl -u "<your-email>:<your-password>" \
      -H "Content-Type: application/json" \
      -d @docs_request_latency.json \
      "https://<your-openobserve-host>/api/<your-org>/docs_request_latency/_json"
    ```

    Expected result: a reply with `"code":200` and `"successful":2318`.

The sample covers the hour before you load it. Build the panel with **Past 1 Hour** soon after loading. If you build it later, the oldest events have left the range and the lines start later, but each chart keeps its shape and its range.

## Build the panel

1. Open **Dashboards**, select **New dashboard**, name it `Latency` and select **Save**. Select **Add panel**.
2. Choose the **Line** chart type. Set **Stream Type** to `logs` and **Stream** to `docs_request_latency`.
3. Remove the default Y-axis chip, then drag `duration_ms` into **Y-Axis** and set its function to `avg`. Keep `histogram(_timestamp)` in **X-Axis**.
4. Drag `service` into **Breakdown**.
5. Set **Past 1 Hour** and select **Apply**.

    Expected result: one chart with four lines. `api` is far above the rest, so `db`, `web` and `cache` are squashed against the bottom.

![one line chart of average duration with four lines, where api dwarfs the others](images/trellis-off.png)

## Turn on the trellis

1. Open **Config** and expand **Layout**.
2. Set **Trellis Layout** to **Auto**.
3. Select **Apply**.

    Expected result: four small charts, one each for `db`, `api`, `web` and `cache`, in a 2 by 2 grid. The charts follow the order in which each service first appears in the query result. The result is sorted by time, not by name, so the order is not alphabetical and can differ from the screenshots in your run; it does not change what each chart shows. All four share the same Y-axis, 0 to 2,000, so the `api` chart shows its spikes and the other three are nearly flat.

![four small charts on a shared Y-axis from 0 to 2000, with api spiking and the others flat](images/trellis-shared-y-axis.png)

The legend is hidden while a trellis layout is set, because each chart carries its own title.

### Choose how the charts are arranged

| Layout | Result |
|---|---|
| None | No splitting. One chart. |
| Auto | A grid of rows and columns that suits the panel's shape and the number of charts. |
| Vertical | One column. The charts are stacked. |
| Custom | You set **Columns per Row**, from 1 to 16. |

The **Trellis Layout** control is disabled, with an explanation, when the panel has no breakdown, or when **Comparison Against** (time shift) is set. Remove the comparison to use trellis.

## Choose the Y-axis scale

Under **Trellis Layout**, **Trellis Y-axis scale** appears once a layout is set.

1. Select **Independent**.
2. Select **Apply**.

    Expected result: every chart fits its own data and shows its own axis labels. `db` runs about 0 to 80, `web` about 0 to 150 and `cache` about 0 to 40, with a visible jump to about 33 during its spike. `api` stays at 0 to 2,000.

![four small charts, each with its own Y-axis range, where the cache spike is now visible](images/trellis-independent-y-axis.png)

![the Layout section of the config with Trellis Layout Auto and Trellis Y-axis scale Independent](images/trellis-y-axis-scale-config.png)

| Choice | What it does | Use it when |
|---|---|---|
| Auto | Behaves as Shared. The default. | You have no preference. |
| Shared | Every chart uses the same Y range. | You compare sizes across charts: which service is slowest? |
| Independent | Every chart fits its own data and labels its own axis. | You compare shapes: when did each service spike? |

With **Independent**:

- Y-axis soft min and soft max are combined with each chart's own data. A soft max of 100 means a chart whose data stops at 40 still shows up to 100.
- Y-axis hard min and hard max pin the axis of every chart to the same limits.
- Every chart has its own labels, so read the numbers on each axis before you compare heights. A tall line in a small range can be a smaller number than a flat line in a large one.

The choice is saved with the panel. An older panel that has no choice behaves as **Auto**.

## Group several Y-axis fields

If the panel has more than one Y-axis field and a **Breakdown** field, the **Group multi Y-axis for trellis** switch decides how the charts are made:

- **Off** makes one chart for each combination of Y-axis field and breakdown value.

  ![Trellis with two Y-axis fields, grouping off](../../../../images/trellis-multiple-yaxis-v2.png)

- **On** makes one chart per breakdown value, with all the Y-axis series in each.

  ![Trellis with two Y-axis fields and Group multi Y-axis for trellis on](../../../../images/trellis-multiple-yaxis-grouping-v2.png)

## Troubleshooting

**Trellis Layout is disabled.**
Cause: the panel has no **Breakdown** field, or **Comparison Against** is set. The tooltip on the control says which.
Fix: add a breakdown field, or remove the time shift comparison.

**Trellis Layout is not in the Config sidebar.**
Cause: the chart type does not support it.
Fix: choose Area, Bar, Horizontal bar, Line or Scatter.

**Setting a layout draws nothing different, or one chart.**
Cause: the panel is a PromQL panel, or a second query has no breakdown. Trellis is drawn only from SQL breakdowns, and every query in the panel needs one.
Fix: use SQL, and give every query a breakdown field.

**The Trellis Y-axis scale option is not shown.**
Cause: no layout is set. The option appears only after **Trellis Layout** is something other than **None**.
Fix: choose **Auto**, **Vertical** or **Custom**.

**The legend disappeared.**
Cause: the legend options are hidden while a trellis layout is set, because every chart has its own title.
Fix: no action. Set **Trellis Layout** to **None** to get the legend back.

**Axis labels differ between charts and I cannot compare them.**
Cause: **Independent** is on.
Fix: switch to **Shared**.

## Limits

- **Columns per Row** accepts at most 16.
- Trellis supports Area, Bar, Horizontal bar, Line and Scatter charts only, from SQL with a breakdown.
- Trellis is not available with **Comparison Against**.
- The panel is split by the breakdown values it receives, so a breakdown with hundreds of values makes hundreds of tiny charts. Filter the query or use **Top N** to keep it readable.

## FAQ

**Is Auto different from Shared?**
No. **Auto** behaves as **Shared**.

**Can I use a trellis with a table or a pie chart?**
No. Only the five chart types above.

## Related

- [Legend and gridline](legend-and-gridline.md)
- [Chart display options](../panels/chart-options.md)
- [Multi-query support](../panels/multi-query-support.md)
- [Config overview](index.md)
