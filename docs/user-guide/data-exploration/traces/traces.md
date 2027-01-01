---
title: Traces in OpenObserve
metaTitle: View and Configure Traces in OpenObserve
description: Configure tracing, correlate logs, and analyze performance in OpenObserve.
---

This document explains how to use OpenObserve to collect, view, and analyze distributed traces. It covers how to configure tracing for self-monitoring and external applications, correlate traces with logs, and explore trace data in the UI to identify performance bottlenecks and errors.
:::::::tabs
::::::tab[Overview]
:::note[Who can use it]
All OpenObserve users can view traces. 
:::

:::note[Where to find it]
Select **Traces** from the left navigation in the OpenObserve UI. Hover over **Traces** to jump straight to **Spans**, **Traces**, **Service Graph**, or **Service Catalog**.
![Traces page in Traces mode listing traces from the past hour with rate, error and duration charts](../../../ingestion/traces/images/traces-v2.png)
:::

## Why traces matter
When an application serves a request, such as placing an order, it often calls many different services behind the scenes. If something slows down or fails, it can be difficult to know where the problem happened. Traces solve this by recording the journey of a single request as it flows through your system.

## What is a trace? 
A trace is the complete story of one request. It begins when the request enters your system and ends when the final response is sent back.
A trace is made up of smaller pieces called spans. Each span represents one operation in the request journey. Examples of operations include verifying a user’s login, reserving inventory, or charging a payment card.

- Every trace has a trace_id, which is the unique identifier that ties all its spans together.
- Every span has its own `span_id`, which shows its place in the request journey.
- Parent and child relationships between spans make it clear which operation triggered which.

## How OpenObserve helps
OpenObserve collects and stores spans from your services. It then reconstructs the request flow in the Traces UI, where you can see how the request moved across different services, how long each step took, and where issues may have occurred.
<br><br>
**Example: Retail Application** <br>
Imagine a customer clicks **place order** in your online shop. That single action triggers work across several services:

```bash
Browser
├─ API Gateway
    |
    orders-service  		    • operation: POST /checkout
    ├─ auth-service           	• operation: verify token
    ├─ inventory-service      	• operation: reserve items
    ├─ payments-service       	• operation: charge card
    │   └─ payments database  	• operation: SQL query
    └─ email-service          	• operation: send receipt
```
## How this appears as a trace
**Root span:** orders-service POST /checkout starts when the API receives the request and ends when the response is sent.
<br>

**Child spans:**

- auth-service verify token.
- inventory-service reserve items.
- payments-service charge card.
- payments database SQL query.
- email-service send receipt.

:::note[Note]
- All spans share one `trace_id`. Each span has a unique `span_id`. The parent and child links show who called whom and in what order.
- The application component that performs an operation is called a service. For example, auth-service, inventory-service, and payments-service are all services involved in processing the order.
- The specific action performed by the service is called an operation. For example, the auth-service runs verify token, the inventory-service runs reserve items, and the payments-service runs charge card.
:::

## Views available in the UI
**Trace list:** Displays recent traces for the selected time range and selected stream. 

Each row shows:

- Separate **Service** and **Operation name** columns. The first span determines these values.
- The number of spans
- The request **Timestamp**
- The total **Duration**
- Badges for the services involved

The **Timestamp** and **Duration** column headers are clickable to sort the list in ascending or descending order. The list header shows a badge with the total count of traces found and a separate **Error Traces** count badge. A pagination control lets you choose the number of rows per page (`10`, `25`, `50`, or `100`) and navigate between pages.
![Traces result list with Service and Operation Name columns, Traces Found and Error Traces badges, and pagination](../../../images/trace-list-v2.png)

**Customize columns**: Toggle a field's visibility icon in the field sidebar to add or remove it as a table column, drag column headers to reorder them, and click the X on a column header to remove it. Column choices are remembered separately for Traces and Spans modes. Hover any cell to copy its value or add it as an include/exclude filter.

In the field sidebar, fields are organized into groups: **Key Fields** first, then type groups (**String**, **Number**, **Boolean**), semantic/prefix groups (for example, Kubernetes and HTTP), and **Other** last. For a single stream, the groups are expanded by default.

**Waterfall:** The default view of a trace. Shows spans as color-coded horizontal bars. Parent spans contain child spans. Parent time includes the time of child spans, which may run in parallel.
![Waterfall tab of a trace showing nested spans as horizontal bars](../../../images/timeline-v2.png)
**Trace Graph:** Shows all services involved in the trace and how they call each other, as a **Tree View** or a **Graph View**.
![Trace Graph tab in Graph View showing the services called in a trace](../../../images/service-map-v2.png)
**Span details:** Provide metadata such as file path, code line, service version, thread ID, and additional attributes. Events and error messages appear when available.

A trace also has a **Flame Graph** tab, and traces that contain LLM spans also have **DAG** and **Thread** tabs. You can drag the tabs to reorder them.
![Selected span with the details panel open on the Attributes tab](../../../images/span-details-v2.png)
::::::
::::::tab[How-to]
<br>
The following configuration steps show how to set up OpenObserve for self-monitoring and for collecting traces from external applications.

## Configure for self-monitoring 

**Steps** <br>
:::accordion[Step 1: Navigate to Data Sources and collect authorization details]
Go to **Data sources** > **Custom** > **Traces**.
![Data sources, Custom, Traces, OpenTelemetry page with the collector config](../../../images/opentelemetry-collector-for-traces-v2.png)
Note the following values:

- HTTP Endpoint under OTLP HTTP
- Authorization header value

![OTLP HTTP collector config showing the endpoint and Authorization header (values hidden)](../../../images/navigate-to-traces-v2.png)
:::

:::accordion[Step 2: Configure the environment variables]
Set the following environment variables on the OpenObserve deployment:
```
ZO_TRACING_ENABLED=true
ZO_TRACING_SEARCH_ENABLED=true
OTEL_OTLP_HTTP_ENDPOINT=https://<host>/api/<organization>/v1/traces
ZO_TRACING_HEADER_KEY=Authorization
ZO_TRACING_HEADER_VALUE=<paste the Authorization value from the UI>
```

Replace `<host>` and `<organization>` with the values you saw in the UI. Keep /v1/traces.
:::

:::accordion[Step 3: Apply changes]
Apply the environment variable changes and restart the service.
:::

:::accordion[Verify and view your first trace]

1. From the left navigation menu, select **Logs**. 
2. Select a stream and time range, and run a simple log search query. 
3. From the left navigation menu, go to **Traces**. 
4. Select the trace stream. 
5. Set the time range to the last few minutes, and open the newest trace. 
6. You should see spans from services such as querier, ingester, or scheduler.
:::

## Configure to monitor an external application
You can send traces directly from an external application to OpenObserve.

:::accordion[Step 1: Navigate to Data Sources and collect authorization details]
In your OpenObserve application, go to Data sources > Custom > Traces.
![Data sources, Custom, Traces, OpenTelemetry page with the collector config](../../../images/opentelemetry-collector-for-traces-v2.png)
From the **OTLP HTTP** section, copy the following data:

- HTTP Endpoint
- Authorization header value

From the **OTLP gRPC** section, copy the following data:

- Endpoint 
- Headers: Authorization, organization, stream-name
- TLS setting insecure or secure
:::

:::::accordion[Step 2: Choose how you want to send the data]
![Data sources, Custom, Traces, OpenTelemetry page with the collector config](../../../images/opentelemetry-collector-for-traces-v2.png)

::::tabs
:::tab[OpenTelemetry SDK]
**You can send the data directly from the application using an OpenTelemetry SDK**
<br>


In this method, add the copied authorization values in the exporter setup within your code:

- Set the **endpoint** to the HTTP Endpoint you copied. It ends with /v1/traces.
- Add the **headers** exactly as shown in the UI.
- For **HTTP**, add Authorization.
- For **gRPC**, add Authorization, organization, and stream-name.
- Set **TLS** to secure or insecure to match the UI if you use gRPC.
:::
:::tab[OpenTelemetry Collector]
You can also send data through the **OpenTelemetry Collector**. <br>
To configure this: 

- Open your team's Collector config file.
- In the exporters section, paste the exporter block exactly as shown in **Data sources** > **Custom** > **Traces** > **OTEL Collector** for the protocol you use.
:::
::::
:::::

:::accordion[Verify and view your first trace]
1. In the external application, perform an operation. 
2. In your OpenObserve instance, go to Traces. 
3. Select the trace stream. 
4. Set the time range to the last few minutes, and open the newest trace. 
5. You should see spans from services such as querier, ingester, or scheduler.
:::

## Configure and view log and trace correlation 
Configure correlation to navigate between traces and their related log records using shared `trace_id` and `span_id` fields.

### Understanding log and trace correlation

- **Logs and Traces Correlation:** Logs become easy to join with traces when each log record includes the active TraceId and SpanId. The OpenTelemetry logs spec calls this out so that a UI can jump from a span to its related logs and back. Field names can be trace_id and span_id or equivalents that you choose. 
- **Trace context:** A small set of identifiers that travels with each request so the tracing systems can follow the same request across services. In OpenTelemetry this context is carried in a SpanContext that contains a TraceId and a SpanId and flags.
- **The `traceparent` header:** An HTTP header that passes the current trace context between services. It has four parts in this order: version, trace-id, parent-id, and trace-flags. Example: 
`traceparent: 00-0af7651916cd43dd8448eb211c80319c-b7ad6b7169203331-01`

### Requirements
- Logs and traces must come from the same application run.
- Your application must write trace context fields into every log record.
- OpenObserve must know the exact field names you used in your logs.

### What makes logs correlatable
The spans are generated by the system or application that you are monitoring. They are created by its tracing library or agent, not by OpenObserve.
<br>
A span is active while your code is handling an operation. When a span is active, the logging component can read the following identifiers from it and add them to each log line.

- trace_id
- span_id

:::accordion[Step 1: Add trace identifiers to your logs in the application]
1. Ensure your tracing library starts a span for each request and keeps the span active during request processing. Many libraries do this automatically once enabled.
2. When you write a log record during that time, include the current span identifiers. Add `trace_id` and `span_id` to the log record.
3. Choose log field names that fit your logging format. Examples include `trace_id` and `span_id` or `traceId` and `spanId`. Make a note of the exact names you used. You will map these field names in OpenObserve in the next step.
:::

::::accordion[Step 2: Tell OpenObserve how your log fields are named]
![Settings, Organization Parameters, Log Details with Trace ID Field Name and Span ID Field Name](../../../images/config-custom-trace-id-v2.png)
1. Open the OpenObserve UI.
2. Go to **Settings** > **Organization Parameters**. 
3. Under **Log Details**: 
- Set **Trace ID Field Name** to match your log field name. Example `trace_id` or `traceId`.
- Set **Span ID Field Name** to match your log field name. Example `span_id` or `spanId`.
4. Save the settings.

:::note[Why this matters]
Traces in OpenObserve always use `trace_id` and `span_id` as defined by OTLP.

Your logs can use different names. The mapping you set here allows the UI to build the correct filter when you open related logs from a span.
:::
::::

:::::accordion[Step 3. View the correlation in the UI]

::::tabs
:::tab[From Traces to Logs]

1. Open **Traces**.
2. Select the trace stream.
3. Choose the time range and select **Run query**.
4. Open a trace to view its timeline.
5. Now choose any of these ways to reach the related logs:
![Span details panel with the View Logs button highlighted](../../../images/traces-to-logs-v2.png)
**A. Use the header stream selector** (open-source edition; Enterprise finds the related logs for you):

- In the trace header, open the stream dropdown next to View Logs.
- Pick the log stream that holds your application logs.
- Select View Logs. The Logs page opens, filtered to the current trace_id and span_id.

**B. Use the magnifier on a span row**:

- Hover any span in Operation Name.
- Select the magnifier icon.
- It goes to the correlated logs stream and shows the log record which is linked to the trace ID and span ID.

**C. Use the span details panel**:

- Select a span to open the detailed span view
- Select **View Logs** in the span details panel.
- It goes to the correlated logs stream and shows the log record which is linked to the trace ID and span ID.
:::
:::tab[From Logs to Trace]

1. Open **Logs**.
2. Select the appropriate log stream.
3. Select the time range and select **Run query**.
4. Expand a log record.
5. Select **View Related** to open the traces and metrics related to the record. When service streams are turned off, the button reads **View Trace** instead, next to a traces stream picker, and opens the matching trace directly.
![Expanded log record with the Copy to clipboard and View Related buttons above its trace_id and span_id fields](../../../images/view-trace-from-logs-v2.png)
6. The system shows the trace that matches the `trace_id`.

**Note**: If no results appear after selecting **View Trace**, confirm that in your log stream the trace ID and span ID are available in the `trace_id` and `span_id` respectively. If not, ensure the custom trace ID and span ID fields are configured in **Settings** > **Organization Parameters**. 
![Settings, Organization Parameters, Log Details with Trace ID Field Name and Span ID Field Name](../../../images/config-custom-trace-id-v2.png)
:::
::::
:::::

## View a trace
1. Go to **Traces**.
2. Select the trace stream. 
3. Select time range. 
4. Click **Run query**. 
5. From the query result, select the desired trace. 

Use the **Spans | Traces | Service Graph | Service Catalog** toggle in the search bar to switch the result list between individual spans and aggregated traces (the default view is **Spans**), with **Service Graph** available on Enterprise and **Service Catalog** available in all editions. In **Spans** mode, the result list shows a **Spans Found** count, and selecting a span row opens its trace with that span focused. **Service Catalog** shows a per-service metrics table (requests, error rate, latency percentiles, and health status); clicking a service opens **Traces** filtered by `service_name`. See [Service Catalog](service-catalog.md) for details.

:::note[Flame Graph]
A **Flame Graph** tab is also available for inspecting a trace. Selecting a span in the flame graph opens that span's details in a resizable bottom panel.
:::

## Act on results from the explorer

From the explorer you can turn a search into an alert or dashboard panels, compare spans, and ask the AI assistant about a trace.

- **Add alert**: Select **More actions** in the toolbar, then **Add alert**, to create an SQL alert from the current search. The **Rate**, **Errors**, and **Duration** charts each have a ⋮ menu with **Create alert**. The alert form opens prefilled. It counts distinct traces in the **Traces** view and spans in the **Spans** view. It is not available in SQL Mode.
- **Add to dashboard**: Select **More actions** > **Add RED charts to dashboard**, or use **Add to dashboard** in a chart's ⋮ menu. The charts keep the bar size shown on the page.
- **Drill down**: Select **Drill down** in the toolbar toggle to compare selected spans with a baseline. With nothing selected, pick a preset: **Errors vs the rest**, **Slowest 10% vs the rest**, or **Recent vs earlier**. Switch the baseline between **Rest of range** and **Before selection**.
- **Heatmap selection**: Draw a box on the **Duration** heatmap. A menu offers **Filter to selection**, **Compare selection**, **Ask Autobot**, and **Clear selection**.
- AI assistant: **Explain trace** in the waterfall toolbar and **Ask Autobot about this span** in the span toolbar open the AI assistant with that trace or span as context. They appear only when the AI assistant is available.

## Use SQL Mode, Scope, and Group by in Spans

In the **Spans** view you can run SQL, narrow spans by scope, and group them by a field.

- **SQL Mode**: Turn on **SQL Mode** in the **More** menu of the toolbar, then write a `SELECT` statement for the trace stream. It runs as written. Turning SQL Mode off returns to the filter and keeps your SQL for next time. The **Traces** view takes a filter only. Select **Open in Spans view** to run SQL there.
- **Scope**: Choose **All spans**, **Root spans** (spans with no parent), or **Entry-point spans** (server or consumer spans, plus any root span). The scope applies to the list, the count, and the charts. **Root spans** is unavailable when the stream has no `reference_parent_span_id` field.
- **Group by**: Choose a field to replace the span list with that field's top values. Each row shows **Spans**, **Errors**, **Error %**, p50, p95, p99, and **Rate**. Click a row to filter on its value, or select **Open traces**. In the field sidebar, use **Group by this field**.

**Scope** and **Group by** are hidden in SQL Mode and in the **Traces** view.


## Use the Waterfall and Trace Graph tabs
Use the **Waterfall** and **Trace Graph** tabs to inspect performance and find slow spans:
![Waterfall tab with Critical path turned on](../../../images/trace-timeline-v2.png)
1. Go to **Traces**. 
2. From the stream selector, select the trace stream.
3. Set a time range.
4. Select **Run query**.
5. From the list of traces, open a trace.
6. The trace opens on the **Waterfall** tab. 
7. In **Operation Name**, expand the tree and look for the longest bars. The longest bar indicates the most time consuming span. The duration is shown at the right edge of each bar. Turn on **Critical path** to highlight the chain of spans that set the total duration.
8. Switch to the **Trace Graph** tab.
9. The nodes show which services participated in this trace and how they call each other.

## Use filters to find the related logs
1. Go to **Traces**. 
2. From the stream selector, select the trace stream.
3. Add a filter in the non-SQL editor to find spans with errors, for example, `span_status = "ERROR"`.
4. Set a time range.
5. Select **Run query**. 
6. From the list of traces, open a trace. Traces should have an error badge.
![Traces list with the Error Traces badge and error status badges highlighted](../../../images/error-badge-spans-v2.png)
7. In the span tree, click the span highlighted in red warning sign. 
![Waterfall with the failing span highlighted](../../../images/warning-spans-v2.png)
8. The detailed span view opens, showing the complete context for that span.  
![Error tab of a failing span showing the HTTP status, error type and exception](../../../images/span-view-v2.png)
9. If log and trace correlation is configured, select **View Logs** in the span details panel to open the related logs for further investigation.   

## Filter by duration
Click the `duration` field in the field sidebar to view its duration statistics: `P25`, `P50`, `P75`, `P95`, `P99`, and `Max` (the maximum observed duration). Each statistic provides one-click buttons to add a `duration >= <value>` or `duration <= <value>` filter to the query.

Duration filters also accept human-readable unit suffixes, for example:

- `duration >= '1.50ms'`
- `duration >= '2 seconds'`
- `duration <= '100us'`

The accepted units are `us` (or `µs`), `ms`, `s`, and `m`. OpenObserve auto-converts these values to microseconds.

:::note[Enterprise]
While a query runs, a **Cancel** button replaces **Run query**, allowing you to abort in-flight queries.
:::

## Explore the detailed span view
![Span details panel showing the summary chips and the Attributes, Error, Events, Links, Logs and Metrics tabs](../../../images/detailed-span-view-v2.png)

| Tab | What it shows | When to use |
|-----|---------------|-------------|
| Preview | Input, output, and model parameters of an LLM span. Appears only for LLM spans. | Read what the model received and returned. |
| Attributes | All attributes of the span, as JSON or as a table. | Copy/paste into tickets, verify raw values, or see fields not surfaced elsewhere. |
| Error | Consolidated error indicators for the span: HTTP status, gRPC status/name/message, exception events, error type, DB response status, and process exit code. | Quickly assess what failed and why without scanning across multiple tabs. |
| Database | Database call details: DB system, the query/statement (syntax-highlighted by `db_system`), collection/table, rows returned, batch size, response status code, and a query summary. Appears only when the span has `db_*` attributes. | Inspect the database operation a span performed. |
| Events | Time-ordered records emitted inside the span (INFO/ERROR messages with context). | Read the span's timeline narrative and error messages without leaving the trace. |
| Links | Links from this span to spans in other traces. | Follow work that continues in another trace. |
| Logs | Logs correlated with the span's service. Appears only when service streams are enabled (Enterprise), and is locked without an Enterprise licence. | Read the service's logs around the span. |
| Metrics | Correlated metric streams for the span's service. Use the selection **pills** (**Essentials**, **Compute**, **Memory**, **Storage**, **Network**, **All**) together with the **Pods** / **Nodes** scope chips to choose which metrics to display. **Essentials** is the default when curated streams exist. Appears only when service streams are enabled (Enterprise), and is locked without an Enterprise licence. | Inspect the resource health of the service that emitted the span without leaving the trace. When no matching metrics exist, the view reads **No Data Found**. |

::::::
:::::::
