---
title: Panels Overview
description: Panels are the building blocks of OpenObserve dashboards; manage the panel toolbar, run multi-query visualizations, and troubleshoot common panel issues.
---

This section provides complete guidance on using and managing panels in the dashboard. It is intended for users who want to understand the panel toolbar features and troubleshoot common panel-related issues.

**Learn more:**

- [Manage Panels](panel-management.md)
- [Multi-Query Support](multi-query-support.md)
- [Host Map](host-map.md)
- [State Timeline](state-timeline.md)
- [Box Plot](box-plot.md)
- [Heatmap](heatmap.md)
- [Chart Display Options](chart-options.md)
- [Troubleshooting](troubleshooting.md)

## Which panel do I want?

| Panel | The question it answers | Data it needs | When not to use it |
|---|---|---|---|
| [Host map](host-map.md) | Which of my many hosts, GPUs or containers is hot right now? | One number per entity, with up to two group levels such as rack and host. | You need the trend over time (use a line chart), or you have only a handful of entities (use a table). |
| [State timeline](state-timeline.md) | When did each port, service or job change state, and for how long? | A state per entity over time: text such as `up` and `down`, or a few numbers you map to names. | The value is a continuous number with no thresholds (use a line chart). |
| [Box plot](box-plot.md) | How spread out is a value, such as latency, in each category? | Raw numeric values with one category field. | You want change over time (use a heatmap or line chart), or individual outlier points from the query builder, which does not draw them. |
| [Heatmap](heatmap.md) | How is a value distributed over time, and where is it dense? | A numeric value and a time column, grouped into cells, or a histogram metric. | You have few data points, or the y field is a category with hundreds of values. |

## Sample data for the examples

The pages for host map, state timeline, box plot, heatmap and chart options each load their own fake sample and walk you through it. Several pages use the same sample, so load a sample once and reuse it. If a stream already exists from an earlier page, skip that loader. If you loaded one twice, delete the stream first (**Streams**) and load it once, because the exact figures assume a single load. Each loader also has a version that needs no Python.

| Page | Sample it needs | Stream it creates | Time range it expects |
|---|---|---|---|
| [Host map](host-map.md) | GPU temperatures, as logs and as a metric | `docs_gpu_fleet` (logs), `docs_gpu_temp_celsius` (metrics) | Past 1 Hour |
| [State timeline](state-timeline.md) | Port states, as logs and as a metric | `docs_link_state` (logs), `docs_port_state` (metrics) | Past 1 Hour |
| [Box plot](box-plot.md) | Request latency | `docs_request_latency` (logs) | Past 6 Hours |
| [Heatmap](heatmap.md) | Request latency, and a request duration histogram | `docs_request_latency` (logs), `docs_http_request_duration_seconds_bucket` (metrics) | Past 1 Hour |
| [Chart display options](chart-options.md) | Request latency and GPU temperatures | `docs_request_latency`, `docs_gpu_fleet` | Past 1 Hour, and Past 6 Hours for the pie chart |
| [Trellis layout](../config/trellis-layout.md) | Request latency | `docs_request_latency` | Past 1 Hour |

Each sample is stamped with the time you run its script and covers the hour before it. Build the panels soon after loading. If you build later, the oldest data has left the range and the counts are lower. Delete the stream first (**Streams**), then load the sample again to restore the figures. The box plot page uses **Past 6 Hours** so that its counts are exact even if some time passes between loading and building, which is why the same `docs_request_latency` stream appears with a different range there.

## Limits at a glance

Each page has a Limits section with the details. This table lists every cap in one place. The three `ZO_` settings are environment variables of the OpenObserve server. The browser reads them from the server's config endpoint, which the router hands to a querier, so they must be set on the querier nodes. Setting them on every node is fine. Raising a cap costs browser render time and memory, because every series or cell is drawn in the browser, and a very large grid can make the tab unresponsive. On OpenObserve Cloud they are managed for you. A value below 1 falls back to the default. Restart the nodes after changing one.

On Kubernetes with the Helm chart, add them to `extraEnv` in your `values.yaml` and upgrade the release. The example raises the series cap to 200:

```yaml
extraEnv:
  - name: ZO_MAX_DASHBOARD_SERIES
    value: "200"
```

When you change the file, keep any `extraEnv` entries you already have in the same list.

| Limit | Value | Setting | Applies to |
|---|---|---|---|
| Series drawn in one chart | 100 | `ZO_MAX_DASHBOARD_SERIES` | SQL and PromQL charts. A query with a breakdown and several Y fields shares the cap between the Y fields. |
| State timeline series loaded | 2000 | `ZO_MAX_DASHBOARD_STATE_TIMELINE_SERIES` | PromQL state timeline. |
| Host map cells drawn | 5000 | `ZO_MAX_DASHBOARD_HOSTMAP_CELLS` | SQL and PromQL host map. For PromQL it is also the number of series loaded. |
| State timeline rows drawn | 500 | Fixed | SQL and PromQL state timeline. |
| States with their own colour | 20 | Fixed | State timeline states that have no value mapping. |
| Rows in the all-rows tooltip | 20 | Fixed | State timeline. |
| Heatmap cells | 50,000 | Fixed | SQL and PromQL heatmap. Past it the panel cuts rows or columns and says so. |
| Heatmap columns | 120 | Fixed | SQL heatmap. A PromQL heatmap without an explicit step picks one that keeps it to 120 columns. |
| Heatmap rows | 416 | Fixed | SQL heatmap y-axis buckets (50,000 divided by 120). |
| Heatmap series loaded | 100 | `ZO_MAX_DASHBOARD_SERIES` | PromQL heatmap, one series per row. |
| Box plot boxes | 10,000 | Fixed, lowered with **Query Limit** | SQL box plot built with the query builder. The box plot has no PromQL mode, so no PromQL caps apply. |

There is no sizing formula beyond these caps. They exist to keep the browser responsive: a very large grid or thousands of series are all drawn in the browser, so the better fix for a panel that hits a cap is to filter or aggregate in the query, or to use Top N, rather than to raise the cap.
