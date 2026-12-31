---
title: Quotas
description: Control API usage with quotas. Set rate limits per org or role, cap unlisted routes with the Other module, and see which routes are never limited.
---

This guide explains what Quotas are, how to configure them, how to navigate the Quotas interface, and how to set quota limits.

## What Are Quotas

Quotas in OpenObserve are rate limiting mechanisms that let you control how many API requests users can make per second, per minute, or per hour. 

You can use Quotas to define request-per-second (Req/s) limits for API operations such as **List**, **Get**, **Create**, **Update**, and **Delete**. 
These limits can be applied in two ways: 

- At org-level: Limit how many requests all users in an organization can make to a specific API, such as Logs or Alerts.
- At role-level: Limit how many requests all users in a specific role can make to an API.

> **Note**: If a user exceeds the defined quota, OpenObserve returns an HTTP `429 Too Many Requests` error. The body is `{"error": "rate_limit_exceeded", "message": "Request limit reached for <path>. Please try again in a few moments"}`, where `<path>` is the path of the request that was refused.

:::note[One page, three names]
This page is called **Quotas** in the left navigation (**IAM > Quotas**). The role editor calls its permission **Rate Limit**, and the API routes are under `ratelimit`. They are the same feature, and this guide uses "quota", "limit" and "rate limit" for the same thing.
:::

### Availability
Quotas are an Enterprise Edition feature for high-availability (HA) deployments that you run yourself. They are not in the open source edition.

On OpenObserve Cloud you cannot set quotas yourself. The Quotas page exists only in the `_meta` organization (see [Organizations](../organizations.md#_meta-organization)), and Cloud customers cannot open `_meta`. If you need a limit on Cloud, contact support.

![Quotas page in the _meta organization, with the Quotas entry under IAM and the API Limits table](../../../../images/quotas-availability-v2.png)

### What you need

- Enterprise Edition in High-Availability mode. [Refer to the Enterprise Setup guide.](../../../../enterprise-setup/index.md)
- Role-Based Access Control (RBAC) enabled, which means OpenFGA is running. The rate limiter starts only when both rate limiting and RBAC are on. See [Enable RBAC](../enable-rbac-in-openobserve-enterprise.md).
- Access to the Quotas page: you are `root`, or your role in `_meta` has the **Rate Limit** permission (see below). View access opens the page and update access saves changes.
- To be in the `_meta` organization when you open it.

### Access
By default, only root users can access the Quotas settings from the `_meta` organization. You can grant access to other roles using Role-Based Access Control (RBAC).  

>To grant access to other user roles using RBAC: 
>
>1. Log in as a root user.  
>2. Switch to the `_meta` organization from the top navigation bar.  
>3. From the left navigation menu, go to **IAM**.  
>4. Select the **Roles** tab.  
>5. Click the edit icon next to the role you want to update.  
>6. In the **Permissions** tab:  
>   
>    - Locate the **Rate Limit** section.  
>    - Select the type of access you want to grant (e.g., read, write, etc.).  
>    - Review and confirm that the users assigned to the role are correct.  
>7. Click **Save** to apply the changes.  

![Quotas Grant Access](../../../../images/quotas-grant-access-using-rbac-v2.png)

## How to Configure Quotas Using Environment Variables

### Prerequisites

Before you use the Quotas feature, ensure that the following are true:

- Everything under [What you need](#what-you-need).
- NATS is your queue store (Step 2). Quotas cannot run without NATS: with rate limiting on and any other queue store, a node stops at startup.

### Step 1: Enable Quotas

These steps are for the Helm chart of a self-hosted Enterprise cluster. Set `O2_RATE_LIMIT_ENABLED` to `"true"` in the `enterprise.parameters` section of your `values.yaml` file. This activates the Quotas feature in OpenObserve. If you run OpenObserve on virtual machines or Docker instead, set the environment variables listed in Step 3 on every node.

```yaml
enterprise:
  enabled: true
  parameters:
    O2_RATE_LIMIT_ENABLED: "true"
```

### Step 2: Set the internal queue store to coordinate rate limiting

Rate limiting is coordinated through NATS, so `ZO_QUEUE_STORE` must be `nats` while rate limiting is on. In cluster mode (not local mode) leaving it unset is fine, because it then defaults to `nats`. You can also set it explicitly in the `config` section of the `values.yaml` file.

```yaml
config:
  ZO_QUEUE_STORE: "nats"
```

Any other value is refused. If rate limiting is on and the queue store is not `nats` (for example `memory`, which exists only for local mode), OpenObserve refuses to start and prints `ratelimit config error: ZO_QUEUE_STORE must be nats when ratelimit is enabled`. An installation that does not use NATS cannot use quotas.

### Step 3: Apply the change

Roll the new values out to the cluster:

```bash
helm -n openobserve upgrade o2 openobserve/openobserve -f values.yaml
```

Use your own release name, namespace and chart reference if they differ. Then confirm the restart with `kubectl -n openobserve get pods`: every OpenObserve pod should show a fresh **AGE** and the status **Running**. Without Helm, set `O2_RATE_LIMIT_ENABLED=true`, `ZO_QUEUE_STORE=nats` and the RBAC variables (`O2_OPENFGA_ENABLED=true` and its address, see [Enable RBAC](../enable-rbac-in-openobserve-enterprise.md)) as environment variables on every node, and restart the nodes.

### Step 4: Check that it works

The Quotas page does not tell you whether rate limiting is running. It opens and saves rules even when the limiter is off, and then nothing is ever limited. Check three things first:

- **RBAC is on.** `GET https://your-instance/config` returns `"rbac_enabled": true`. If it is `false`, the limiter never starts, and the nodes print no error about it.
- **The limiter started.** The limiter is set up on the router nodes. Find their logs with `kubectl -n openobserve get pods` (the pods with `router` in the name) and `kubectl -n openobserve logs <router-pod>`; on a VM or Docker install, use the log output of the router node's process or container. The default log level (`info`) shows the startup line. Look for `[O2DataSource] O2DataSource data source is watching property` after startup. (The O2DataSource is the store that holds your quota rules.) Other nodes print `Skipping rate limit initialization for non-router role node`, which is normal.
- **A refusal is logged.** Each refused request writes a warning that starts with `Rate limit exceeded for path:` to the log of the node that refused it. Warnings show at the default log level.

Then test it once on an organization you can spare, as in the [worked example](#worked-example-limit-the-streams-list-to-5-requests-per-second) below: set a low limit, send more requests than it allows and look for `429`. Set the limit back to **0** afterwards. If you never see a `429`, the symptom is simply that nothing is limited. Check that `O2_RATE_LIMIT_ENABLED` is `true` on every node, that RBAC is on, and that the nodes restarted after Step 3.

## Quotas Interface

The Quotas page provides a tabbed interface with two views:

### API Limits

Use this to set **org-level** quotas for a specific API module. The limit applies to **all users in the selected organization**, regardless of their role.

You can also apply rules globally by selecting the **global rules** option under the organization selector dropdown. This applies the limit across all organizations and their respective user roles.

![Quotas API Limits](../../../../images/quotas-api-limits-view-v2.png)

### Role Limits

Use this to set **role-level** quotas for specific API modules within an organization. This allows more granular control by assigning **different limits** to each role for the same API module.

![Quotas Role Limits](../../../../images/quotas-role-limits-view-v2.png)

Each tab displays a table with the following:

- **Module**: The API module (e.g., Alerts, Dashboards).  
- **Operations:** Columns for List, Get, Create, Update, and Delete.  
- **Values**: Request limits per operation, for the time unit selected with the **Per Second**, **Per Minute** and **Per Hour** tabs.

> **Note:**
>
>- A dash **(–)** means rate limiting is not applicable.   
>- A value of **0** indicates no rate limit is enforced.
>- The numbers follow the tab you picked: on **Per Second** a cell is requests per second, on **Per Minute** requests per minute, on **Per Hour** requests per hour. A column named **Get (Req/s)** is the same **Get** column on the other tabs. In the API call, the body is the module and then the operation, for example `{"Streams": {"list": 5}}` is the **List** cell of the **Streams** row, and `interval=second|minute|hour` selects the tab.

### How global rules, org rules and role rules combine

- A **global rule** is a template. It applies to each organization that has no rule of its own for that module and operation, and every organization gets its own count, not one shared count. An org rule for the same module and operation is used instead of the global rule.
- A role rule applies in addition to the org or global rule.
- Counts are shared across the cluster. Each router node counts the requests it sees and tells the other nodes over NATS, so the limit is the cluster's, with a short delay between nodes.

## How to Set Quotas

You can configure quotas in two ways:

- By organization using the **API Limits** tab
- By user role using the **Role Limits** tab

### Set API Limits

1. Go to the **API Limits** tab.  
2. Select the target organization from the dropdown.  
3. Click **Edit Quota**.  
4. Enter Req/s limits for each operation against the desired module.   
   Note: You can edit quotas in bulk in both **Table** and **JSON** formats.  
5. Click **Save Changes**.

> **Note**: API limits apply across all roles in the selected organization. <br>
> **Important:** Rate limiting for the Search module requires special consideration. [Learn more about search quotas](#quota-consideration-for-search-module). 

### Set Role Limits

1. Go to the **Role Limits** tab.  
2. Select the organization from the dropdown. Optionally, narrow the list with **Select API Category**.  
3. Expand the role row to view its module list.  
4. Click **Edit Quota**.  
5. Enter limits (Req/s) for each operation.   
   Note: You can edit quotas in bulk in both **Table** and **JSON** formats.  
6. Click **Save Changes**.

>**Note**: If a role limit and an org limit are both defined, both apply: the role's users share the role limit, and everyone in the organization also shares the org limit. See [How quotas work](how-quotas-work.md#scenario-3-both-org-level-and-role-level-limits-are-set).

### Worked example: limit the Streams list to 5 requests per second

This example limits one published API operation, **List** in the **Streams** module (`GET /api/{org_id}/streams`), for one organization. Use a test organization.

1. In `_meta`, go to **IAM > Quotas**, open the **API Limits** tab, pick the organization (here `acme`) and select the **Per Second** tab. Then type `Streams` in the **Search Module** box above the table, which filters the module list by name.
2. Click **Edit Quota**, enter `5` under **List (Req/s)** for **Streams**, and click **Save Changes**. A toast reads **Ratelimit rule updated successfully**.
3. Send 20 list requests at the same moment:

    ```bash
    for i in $(seq 1 20); do
      curl -s -o /dev/null -w "%{http_code}\n" -u "$USER_EMAIL:$USER_PASSWORD" \
        "https://your-instance/api/acme/streams" &
    done; wait
    ```

4. Expected result: no more than about 5 of the 20 answers are `200`, and the rest are `429`. A single request a second later succeeds again, because the limit is per second. The rule applies to every user in `acme`, and to nothing else: requests to other modules and other organizations are not counted.
5. Set **List (Req/s)** for **Streams** back to `0` to remove the limit.

:::warning[A low limit can break the UI]
The web UI itself calls modules such as **Streams** and **Search** on almost every page, often several requests at once. A limit that is too low makes pages fail with `429`, including for administrators. Do not set a low limit on these modules for a whole organization or role without testing, and keep the test organization separate.
:::

**Picking a first limit for a module of your own.** Start well above what the module normally uses, for example two to three times its highest per-second rate in your own monitoring, so that only a runaway client is stopped. Watch for `429` responses, then lower the number in steps. Search needs more care; see [Quota Consideration for Search Module](#quota-consideration-for-search-module).

The same module and operation are set with the API as `{"Streams": {"list": 5}}` in the call shown under [Cap the routes that have no rule](#cap-the-routes-that-have-no-rule).

## How OpenObserve Picks the Rule for a Request

Every request to the HTTP API is matched to a limit in this order. The first step that applies decides.

1. **Never limited.** The request is on the skip list, the fixed list of [routes that are never limited](#routes-that-are-never-limited). No counter is touched and no rule is looked up.
2. **Its own module and operation.** Every published API operation belongs to a module (for example **Alerts**) and an operation (**List**, **Get**, **Create**, **Update** or **Delete**). The request uses the rule you set for that pair. If you set no rule for the pair, or the rule is **0**, it is unlimited. It does **not** fall back to anything else.
3. **The Other module.** A request under `/api` that matches no published operation counts against the reserved module **Other**, with the operation taken from the HTTP method.

### The Other module

**Other** is a catch-all row that appears in the module list of both the **API Limits** and **Role Limits** tabs. It exists so that routes that are not part of the published API, such as internal endpoints behind the UI, can still be capped. It starts at **0** (no limit), so nothing changes until you set a value.

| Method of the request | Operation counted |
|---|---|
| `GET` | **Get** |
| `POST` | **Create** |
| `PUT`, `PATCH` | **Update** |
| `DELETE` | **Delete** |
| `HEAD`, `OPTIONS` and other methods | Never limited |

**Other** has no **List** operation, so its **List** column shows a dash (**-**). The name is reserved: no published API operation can use it.

Examples of routes that count against **Other** are `GET /api/{org_id}/advisor/summary` (counted as **Get**) and `DELETE /api/{org_id}/advisor/ignores/{id}` (counted as **Delete**). These endpoints sit behind the UI and are not part of the published API. Routes that do have an operation in the API reference, such as `GET /api/{org_id}/streams` or `GET /api/{org_id}/dashboards`, never count against **Other**.

There is no single limit for every route. A published operation is limited only by the rule you set for its own module and operation, and **Other** covers only the unpublished routes.

![Quotas page filtered to the Other module, with List shown as a dash and Get, Create, Update and Delete set to 0](images/quotas-other-module.png)

#### Cap the routes that have no rule

This caps only routes that are not part of the published API. A published operation with no rule of its own stays unlimited; set a rule for its module instead, as in the worked example above. You need to be in the `_meta` organization with access to **Quotas**, in an HA deployment with quotas enabled (see [How to configure quotas](#how-to-configure-quotas-using-environment-variables)).

1. Go to **IAM > Quotas** in `_meta`.
2. On **API Limits**, pick the organization from the dropdown (or **global rules**).
3. Type `Other` in **Search Module**. The row shows **-** under **List** and **0** under the other four columns.
4. Click **Edit Quota**, enter `20` under **Get (Req/s)**, and click **Save Changes**.
5. Expected result: a toast reads **Ratelimit rule updated successfully** and the row shows `20` under **Get**.

The same change through the API (replace `acme` with the organization identifier):

```bash
curl -u "$ADMIN_EMAIL:$ADMIN_PASSWORD" -X PUT \
  "https://your-instance/api/_meta/ratelimit/update?update_type=module&org_id=acme&interval=second" \
  -H "Content-Type: application/json" \
  -d '{"Other": {"get": 20}}'
```

For a per-minute or per-hour limit, use `interval=minute` or `interval=hour`. For a role limit, use `update_type=role&user_role=<role>`.

What you should see once the limit is active: up to 20 `GET` requests per second to unpublished routes of `acme` succeed. Requests beyond that in the same second get `429 Too Many Requests` with `{"error": "rate_limit_exceeded", "message": "Request limit reached for <path>. Please try again in a few moments"}`. Requests to published routes, which have their own rule, are not affected. Setting **0** removes the limit.

:::note[Other counts per organization]
**Other** works like every other module: you can set it at the org level, per role, or in the global rules, and a role limit and an org limit both apply when both are set, as described in [How quotas work](how-quotas-work.md#scenario-3-both-org-level-and-role-level-limits-are-set).
:::

### Routes that are never limited

The following requests skip rate limiting completely, whatever rules you set. The table groups the list and gives examples; it is not every route. They are on this list because a `429` would break something that cannot back off, or lock you out of fixing a bad limit.

| Group | Examples (method and path under `/api/{org_id}` unless shown in full) | Why |
|---|---|---|
| Anything outside `/api` | Every path that does not start with `/api/`, for example `/config`, `/healthz`, `/metrics`, `/proxy/...`, `/rum/v1/...`, the agent-compatible intake routes and webhook routes | There is no organization in the path to count against. |
| Data ingestion | `POST` to `{stream}/_json`, `{stream}/_multi`, `_bulk`, `v1/logs`, `v1/metrics`, `v1/traces`, `traces`, `otel/v1/traces`, `v1/profiles`, `v1development/profiles`, `ingest/metrics/_json`, and the log-shipper push and metrics remote-write routes | Agents and shippers must not lose data to a quota. Quotas cannot cap ingestion. |
| The Quotas page | `GET ratelimit/api_modules`, `GET ratelimit/module_list`, `GET ratelimit/role_list`, `PUT ratelimit/update` | An administrator must always be able to open the page and fix a bad limit. |
| Instance config | `GET config` | Other services check every user's token with it. |
| Search-engine-compatible handshakes | `GET` and `HEAD` on the organization root path, and the license, plugin, lifecycle-policy, index-template, data-stream and ingest-pipeline probe routes under it | Log shippers perform them when they connect. |
| Agent protocols | OpAMP `v1/opamp`; synthetics agent `register`, `heartbeat` and `jobs/lease`, `ack`, `resolve`, `artifact-urls`, `upload` | Agents poll on a schedule. |
| Third-party callbacks | Slack OAuth and install exchanges, Slack events, commands and interactions (`/api/slack/...`, with no organization in the path), incident event ingest, OnCall acknowledge links and voice acknowledgements, chart images fetched by mail and chat clients, the browser beacon `POST billings/new_user_attribution` | The caller cannot retry or loses a one-time code on `429`. |
| AI assistant write-backs | Four `POST` write-back routes of AutoResolve runs (`plan`, `outcome`, `consume`, `steps/{step_id}/result`) and `POST /api/v2/{org_id}/ai/memory/agent_edits` | The assistant does not retry a `429`. The routes users call to start, approve or decline a run keep their normal **AutoResolve** rule. |
| Anonymous public pages | `GET /api/status_pages_public/{slug}` and its badge and feed, `GET /api/public_dashboards/{slug}`, `GET /api/public/ai_chats/{token}` (full paths, with no organization) | There is no organization to count against. Status pages have their own per-IP limit. |

If you set a rule for a module whose only routes are on this list, the rule is accepted but has no effect on those routes.

:::note[After an upgrade]
A **Settings** `get` rule no longer limits `GET /api/{org_id}/config` (other **Settings** routes keep it), and rules set earlier for the AutoResolve write-back operations or the **Ratelimit** operations no longer limit those routes. Ingestion is skipped by exact route, not by a substring match, so some trace-search routes that were accidentally skipped before are now limited by their own **Traces** rule. A rule on **mcp** `get` or `delete` now also counts `GET` and `DELETE` on `/api/{org_id}/mcp`.
:::

## Quota Consideration for Search Module

When you run a search query in OpenObserve, the search query is internally divided into multiple partition-level queries, one for each time-based partition that falls within the selected time range.

This means that a single search from the user can trigger multiple internal search calls, depending on how the data is partitioned.

### What is a Partition

A partition in OpenObserve is a time-based chunk of data. It is automatically determined based on:

- The time range selected for the query  
- The size of the data in that time range

### How to View Partitions for a Selected Time Range 

To check how your search query is internally split into partitions:

1. From the left navigation menu, go to the **Logs** page.  
2. Select the target stream from the stream selector.  
3. In the SQL editor, write a query to fetch data from the selected stream. For example:  
   ```sql lineNumbers
   SELECT * FROM default  
   ```  
4. Select the desired time range from the time range selector (top-right corner).  
5. Right-click anywhere on the browser and select **Inspect** to open your browser's developer tools.  
6. Go to the Network tab.  
7. Click **Run query** in the OpenObserve UI.   
8. Look for a request named: `_search_partition?type=logs`  
9. Click the request and view its **Preview** tab.  
10. In the **Preview** tab, find the **partitions** section, which looks like the following:

```text lineNumbers

partitions: [

  [timestamp_1_start, timestamp_1_end],

  [timestamp_2_start, timestamp_2_end]

]

```

Each pair of timestamps represents one partition.

**Example:** If your 15-minute query results in 2 partitions, the system makes 2 internal search calls. If your quota for the Search module is set to 1 request per second (1 Req/s), only one of them can be processed in that second. The second is refused with `429 Too Many Requests`, and the body reads:

```json
{"error": "rate_limit_exceeded", "message": "Request limit reached for <path of the search request>. Please try again in a few moments"}
```

### Quota Planning for Search Module

There is no standard recommendation for setting the minimum quota for the Search module. The appropriate quota depends on your:

- Average query time range  
- Expected number of partitions  
- Number of concurrent users running queries

To define an effective quota, consider testing the partition behavior for your typical query patterns using the method above.

## Next Step
Learn [how quotas work](how-quotas-work.md).

