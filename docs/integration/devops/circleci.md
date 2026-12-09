---
title: CircleCI
metaTitle: CircleCI Integration Guide
description: Send pipeline, workflow, job and step traces from CircleCI to OpenObserve with CircleCI's built-in OpenTelemetry exporter.
---

# Integration with CircleCI

This guide explains how to send **CircleCI** traces to OpenObserve using CircleCI's built-in OpenTelemetry exporter. CircleCI sends the spans straight to OpenObserve, so you do not run a collector.

## Overview

CircleCI exports one span for each pipeline, workflow, job and step. They land in the `circleci` traces stream in OpenObserve.

- Every span has `service.name` set to `CircleCI Pipelines`.
- Spans carry `cicd.*` attributes, `com.circleci.*` attributes for CircleCI IDs, statuses and resources, and `vcs.*` attributes on pipelines started by a Git event.
- Only traces are exported. There are no logs or metrics.
- This works on CircleCI cloud only, not CircleCI Server. You must be an organization admin to set it up.

## Steps to Integrate

:::accordion[Prerequisites]

- A CircleCI cloud organization where you are an organization admin
- OpenObserve account ([Cloud](https://cloud.openobserve.ai/web/) or [Self-Hosted](../../getting-started.md#self-hosted-installation)) reachable over the internet from CircleCI
- An organization ingestion token for this source. In OpenObserve, open **Data Sources**, create it under **Manage tokens** and pick it in the token selector. The snippets then carry its Basic-auth value, which is the `<OpenObserveToken>` below. An ingestion token can write data but cannot read it, and you can revoke it without touching other sources.
:::

:::accordion[Step 1: Add an exporter in CircleCI]

1. In CircleCI, select your organization and click **Org** in the sidebar.
2. Click **OpenTelemetry Configuration**, then **Add exporter**.
3. Fill in the fields:
    - **Protocol**: `http`
    - **Endpoint**:
        ```
        https://<openobserve_host>/api/<org_id>/v1/traces
        ```
    - **Use insecure connection**: leave off
    - **Additional Headers**:
        ```
        Authorization: Basic <OpenObserveToken>
        stream-name: circleci
        ```
4. Click **Add exporter** to save.

Enter the full URL including `/v1/traces`. CircleCI appends `/v1/traces` only when you enter a bare `hostname:port`. When you give a full URL, it calls the path exactly as written. Header values are plain text, not URL-encoded.

> Sources: [CircleCI OpenTelemetry integration](https://circleci.com/docs/guides/integration/open-telemetry-integration/). The CircleCI API reference says to give only a host and port, but the integration guide's HTTP example uses a full URL with a path, which OpenObserve needs.
:::

:::accordion[Step 2 (alternative): Create the exporter with the API]

The same exporter can be created with the CircleCI API. The endpoint is marked experimental and allows five exporters per organization.

```bash
curl -sH "Circle-Token: <CircleCI personal API token>" -X POST -H "Content-Type: application/json" \
  -d '{"org_id": "<CircleCI org ID>", "endpoint": "https://<openobserve_host>/api/<org_id>/v1/traces", "protocol": "http", "headers": {"Authorization": "Basic <OpenObserveToken>", "stream-name": "circleci"}}' \
  'https://circleci.com/api/v2/otel/exporters'
```

Use a personal API token of an organization admin. To list the exporters of an organization:

```bash
curl -sH "Circle-Token: <CircleCI personal API token>" \
  'https://circleci.com/api/v2/otel/exporters?org-id=<CircleCI org ID>'
```
:::

:::accordion[Step 3: Verify in OpenObserve]

1. Run a pipeline in CircleCI after saving the exporter.
2. In OpenObserve, open **Traces** and select the `circleci` stream.
3. You should see traces named `Pipeline: ...`, with `Workflow: ...`, `Job: ...`, `Task: ...` and `Step: ...` spans underneath.
:::

## Troubleshooting

:::accordion[No spans appear?]

* Save the exporter, then run a new pipeline.
* List the exporters with the API call above. An exporter CircleCI cannot use shows what is wrong under `issues`.
* Confirm an organization admin created the exporter.
* If OpenObserve limits access by IP, allow CircleCI's core service ranges (`dig core.knownips.circleci.com A +short`), not the job executor ranges.
:::

:::accordion[Spans fail with a 404?]

The endpoint must be the full URL ending in `/v1/traces`. If you entered only the OpenObserve host and `/api/<org_id>`, CircleCI calls that path as written.
:::

:::accordion[Spans fail with a 401?]

Check that the `Authorization` header is `Basic` followed by the token, and that the token is an ingestion token of the same organization as `<org_id>`. Enter the value as plain text, not URL-encoded.
:::

:::accordion[Webhooks]

CircleCI outbound webhooks are signed but cannot carry an `Authorization` header, so they cannot send to OpenObserve directly and this guide does not use them.
:::
