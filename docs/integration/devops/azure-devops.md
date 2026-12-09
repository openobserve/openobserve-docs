---
title: Azure DevOps
metaTitle: Azure DevOps Integration Guide
description: Send Azure DevOps build, pipeline run, approval and release deployment events to OpenObserve with service hook Web Hooks subscriptions.
---

# Integration with Azure DevOps

This guide sends **Azure DevOps events** to OpenObserve with service hooks. A Web Hooks subscription posts each event as JSON to OpenObserve, and the events land in the `azure_devops_events` logs stream.

## Overview

Azure DevOps sends one event type per subscription, so you create one subscription for each event type, in each project you want to see. Nothing runs between Azure DevOps and OpenObserve: the subscription posts straight to the OpenObserve `_json` endpoint with an `Authorization` header.

| Event name in Azure DevOps | Event ID |
| --- | --- |
| Build completed | `build.complete` |
| Run state changed | `ms.vss-pipelines.run-state-changed-event` |
| Run stage state changed | `ms.vss-pipelines.stage-state-changed-event` |
| Run job state changed | `ms.vss-pipelines.job-state-changed-event` |
| Run stage waiting for approval | `ms.vss-pipelinechecks-events.approval-pending` |
| Run stage approval completed | `ms.vss-pipelinechecks-events.approval-completed` |
| Release deployment completed | `ms.azure-devops-release.deployment-completed-event` |

Run job state changed exists only in Azure DevOps Services, not in Azure DevOps Server.

## Steps to Integrate

:::accordion[Prerequisites]

* OpenObserve account ([Cloud](https://cloud.openobserve.ai/web/) or [Self-Hosted](../../getting-started.md#self-hosted-installation)), reachable from Azure DevOps over a public HTTPS address
* An Azure DevOps project, and a member of the Project Administrators or Project Collection Administrators group
:::

:::accordion[Step 1: Create an ingestion token]

In OpenObserve, open **Data Sources**, then **Manage tokens**, and create one organization ingestion token for Azure DevOps. Pick it in the token selector on the Azure DevOps card, which fills it into every snippet on the card. An ingestion token can write data but cannot read it.

The snippets below use placeholders. Replace `<openobserve-url>`, `<org>` and `<token>` with the values from the card; `<token>` is the Basic token, the base64 of `email:token`.
:::

:::accordion[Step 2: Add a Web Hooks subscription]

1. In your Azure DevOps project, go to **Project settings** > **Service hooks**.
2. Select **Create subscription**, pick **Web Hooks** and select **Next**.
3. On the **Trigger** screen, pick one of the events above and select **Next**.
4. On the **Action** screen, set:

    | Setting | Value |
    | --- | --- |
    | URL | `<openobserve-url>/api/<org>/azure_devops_events/_json` |
    | HTTP headers | `Authorization: Basic <token>` |
    | Resource details to send | All |

5. Select **Test**. The test event lands in the `azure_devops_events` stream. When it succeeds, select **Finish**.

Use an HTTPS address, because the header carries the token. Anyone who can open a subscription can read its HTTP headers, which is why the token should be an ingestion token that can only write.

**Resource details to send** set to **All** keeps the full run or build object in the event.
:::

:::accordion[Step 3: Repeat for every event]

Repeat Step 2 for each event in the table above. Subscriptions belong to one project, so repeat them in every project you want to see.
:::

:::accordion[Step 4 (optional): Create the subscriptions with a script]

The [Service Hooks REST API](https://learn.microsoft.com/en-us/rest/api/azure/devops/hooks/subscriptions/create?view=azure-devops-rest-7.1) creates the same subscriptions. Fill in your Azure DevOps organization, the project ID and a personal access token with a scope the Create subscription API accepts, such as **Build (read)**. The token's owner must be allowed to manage service hooks in the project. Revoke the personal access token once the subscriptions exist.

```bash
ORG="<organization>"
PROJECT_ID="<project-id>"
PAT="<personal-access-token>"

create() {
  curl -sS --fail-with-body -u ":$PAT" -H "Content-Type: application/json" \
    -X POST "https://dev.azure.com/$ORG/_apis/hooks/subscriptions?api-version=7.1" -d @- <<JSON
{
  "publisherId": "$1",
  "eventType": "$2",
  "consumerId": "webHooks",
  "consumerActionId": "httpRequest",
  "publisherInputs": { "projectId": "$PROJECT_ID" },
  "consumerInputs": {
    "url": "<openobserve-url>/api/<org>/azure_devops_events/_json",
    "httpHeaders": "Authorization: Basic <token>",
    "resourceDetailsToSend": ""
  }
}
JSON
}

for event in \
  tfs:build.complete \
  pipelines:ms.vss-pipelines.run-state-changed-event \
  pipelines:ms.vss-pipelines.stage-state-changed-event \
  pipelines:ms.vss-pipelines.job-state-changed-event \
  pipelines:ms.vss-pipelinechecks-events.approval-pending \
  pipelines:ms.vss-pipelinechecks-events.approval-completed \
  rm:ms.azure-devops-release.deployment-completed-event; do
  create "${event%%:*}" "${event#*:}" || { echo "failed: $event" >&2; break; }
done
```

`httpHeaders` takes one `key:value` pair per line. An empty `resourceDetailsToSend` means **All**; the other choices are `minimal` and `none`. The script stops at the first failed request, so check **Service hooks** for subscriptions it already created before you run it again. Find the project ID with the [Projects REST API](https://learn.microsoft.com/en-us/rest/api/azure/devops/core/projects).
:::

:::accordion[Step 5: Verify data in OpenObserve]

1. Run a pipeline in the project.
2. In OpenObserve, go to **Logs**, select the `azure_devops_events` stream, set the time range and click **Run Query**.

The Data Sources card checks the `azure_devops_events` logs stream only. It passes as soon as one subscription delivers, so confirm each event type in its subscription's **History**.
:::

## Troubleshooting

:::accordion[No `azure_devops_events` stream appears]

In **Project settings** > **Service hooks**, select the subscription, then **History**. It shows the full request and the response OpenObserve sent back for each event.
:::

:::accordion[A subscription shows Enabled (restricted) or Disabled]

Azure DevOps put the subscription on probation or disabled it after failed deliveries, for example a 401 from OpenObserve, and drops new events meanwhile. Check **History** for the response, fix the header or URL, then re-enable the subscription. See [Troubleshoot service hook integrations](https://learn.microsoft.com/en-us/azure/devops/service-hooks/troubleshoot?view=azure-devops).
:::

:::accordion[The Test button fails]

Azure DevOps must reach OpenObserve over HTTPS and cannot send to localhost or special address ranges. If OpenObserve sits behind a firewall or VPN, allow the Azure DevOps IP addresses inbound.
:::

## References

* [Webhooks with Azure DevOps](https://learn.microsoft.com/en-us/azure/devops/service-hooks/services/webhooks?view=azure-devops)
* [Service hook events](https://learn.microsoft.com/en-us/azure/devops/service-hooks/events?view=azure-devops)
* [Service hook consumers](https://learn.microsoft.com/en-us/azure/devops/service-hooks/consumers?view=azure-devops)
