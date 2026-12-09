---
title: GitHub
metaTitle: GitHub Actions Integration Guide
description: Send GitHub Actions workflow traces, repository metrics and job logs to OpenObserve with the OpenTelemetry Collector and the GitHub webhook.
---

# Integration with GitHub

This guide explains how to send **GitHub Actions workflow traces**, optional **repository metrics** and **job logs** to OpenObserve.

## Overview

GitHub signs its webhooks but cannot send an `Authorization` header, so it cannot post to OpenObserve directly. Traces and metrics go through an OpenTelemetry Collector that you run, using its `github` receiver. Job logs use a community GitHub Action instead.

| What | How it gets to OpenObserve | Where it lands |
| --- | --- | --- |
| Workflow run, job, step and queue spans | GitHub webhook to a collector with the GitHub receiver | Traces stream `github` |
| Repository metrics (optional) | The same receiver reads the GitHub API with a personal access token | One `vcs_*` stream per metric |
| Job logs (optional) | The `mdp/openobserve_github_action_logs` Action | Logs stream `githubactions` |

The GitHub receiver is **alpha**.

## Steps to Integrate

:::accordion[Prerequisites]

* OpenObserve account ([Cloud](https://cloud.openobserve.ai/web/) or [Self-Hosted](../../getting-started.md#self-hosted-installation))
* A GitHub repository or organization where you can add webhooks
* For traces and metrics: a host where you can run the collector, reachable from GitHub over HTTPS. Job logs need only Step 6 and do not use the collector.
:::

:::accordion[Step 1: Create an ingestion token and install the collector]

Create one organization ingestion token for GitHub, so you can revoke it without affecting other sources. In OpenObserve, open **Data Sources**, choose **Manage tokens**, create the token and pick it in the token selector. An ingestion token can write data but cannot read it.

The **Data Sources > DevOps > GitHub** page fills every snippet below with your URL, organization and token. To build the header value yourself, base64-encode `<EMAIL>:<INGESTION_TOKEN>`:

```bash
echo -n 'you@example.com:<INGESTION_TOKEN>' | base64
```

Install OpenTelemetry Collector Contrib 0.166.0:

```bash
curl --proto '=https' --tlsv1.2 -fOL https://github.com/open-telemetry/opentelemetry-collector-releases/releases/download/v0.166.0/otelcol-contrib_0.166.0_linux_amd64.tar.gz
tar -xvf otelcol-contrib_0.166.0_linux_amd64.tar.gz
sudo mv otelcol-contrib /usr/local/bin/
```

For other platforms, use the matching asset from the [collector releases](https://github.com/open-telemetry/opentelemetry-collector-releases/releases/tag/v0.166.0).
:::

:::accordion[Step 2: Configure the collector for workflow traces]

Create `config.yaml`. The file holds your credentials, so make it readable by you only before you save anything into it, and again whenever you replace it:

```bash
touch config.yaml && chmod 600 config.yaml
```

Then save this into it. Replace `<WEBHOOK_SECRET>` with a random string and keep it for Step 4:

```yaml
receivers:
  github:
    webhook:
      endpoint: 0.0.0.0:19418
      path: /events
      health_path: /health
      secret: <WEBHOOK_SECRET>
    scrapers:
      scraper:
        github_org: placeholder

exporters:
  otlphttp/openobserve:
    endpoint: https://<OPENOBSERVE_HOST>/api/<ORG>
    headers:
      Authorization: Basic <BASE64_TOKEN>
      stream-name: github

service:
  pipelines:
    traces:
      receivers: [github]
      exporters: [otlphttp/openobserve]
```

The receiver needs the `scrapers` entry even when it only serves traces, so leave `github_org: placeholder` as it is.
:::

:::accordion[Step 3: Run the collector]

```bash
otelcol-contrib --config ./config.yaml
```

Or with Docker. `--user` makes the container read the owner-only `config.yaml` as you:

```bash
docker run --rm --user "$(id -u):$(id -g)" -p 19418:19418 -v "$PWD/config.yaml:/etc/otelcol-contrib/config.yaml:ro" otel/opentelemetry-collector-contrib:0.166.0
```

Make port `19418` reachable from GitHub over HTTPS, for example behind a reverse proxy or load balancer that terminates TLS. Opening `https://<COLLECTOR_HOST>/health` should answer `200`.
:::

:::accordion[Step 4: Add the GitHub webhook]

1. In GitHub, open the repository or organization, then **Settings > Webhooks > Add webhook**.
2. Set **Payload URL** to `https://<COLLECTOR_HOST>/events`.
3. Set **Content type** to `application/json`.
4. Set **Secret** to the random string from Step 2.
5. Choose **Let me select individual events**, tick **Workflow jobs** and **Workflow runs**, and keep **Active** ticked.
6. Select **Add webhook**.

Things to know:

* A run and its jobs become spans once they complete. Each run is one trace in the `github` stream, with a span per job, step and queue time.
* Give the steps in a job unique `name:` values. Steps with the same name share a span ID.
* `service.name` on each trace is the repository name.
:::

:::accordion[Step 5 (optional): Add repository metrics]

The receiver scrapes the `vcs.*` repository metrics, such as `vcs.change.time_to_merge`, when it has a metrics pipeline and a personal access token. Replace the contents of `config.yaml` with the following (it keeps its owner-only mode, and it now also holds the token). Replace `<GITHUB_ORG>` with the organization or user to scrape, `<GITHUB_PAT>` with the token, and `<WEBHOOK_SECRET>` as before, then restart the collector:

```yaml
extensions:
  bearertokenauth/github:
    token: <GITHUB_PAT>

receivers:
  github:
    collection_interval: 300s
    webhook:
      endpoint: 0.0.0.0:19418
      path: /events
      health_path: /health
      secret: <WEBHOOK_SECRET>
    scrapers:
      scraper:
        github_org: <GITHUB_ORG>
        auth:
          authenticator: bearertokenauth/github

exporters:
  otlphttp/openobserve:
    endpoint: https://<OPENOBSERVE_HOST>/api/<ORG>
    headers:
      Authorization: Basic <BASE64_TOKEN>
      stream-name: github
  otlphttp/openobserve-metrics:
    endpoint: https://<OPENOBSERVE_HOST>/api/<ORG>
    headers:
      Authorization: Basic <BASE64_TOKEN>

service:
  extensions: [bearertokenauth/github]
  pipelines:
    traces:
      receivers: [github]
      exporters: [otlphttp/openobserve]
    metrics:
      receivers: [github]
      exporters: [otlphttp/openobserve-metrics]
```

Create the token for the organization or user that owns the repositories, with read permission on them (for a fine-grained token, set the repository access and the repository or organization permissions explicitly). See the [receiver's token setup](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/v0.166.0/receiver/githubreceiver#github-personal-access-token-pat-setup). Without read access, only the repository count is available. The metrics exporter sends no `stream-name`, so each metric lands in its own `vcs_*` stream.
:::

:::accordion[Step 6 (optional): Send job logs with the GitHub Action]

The community Action [mdp/openobserve_github_action_logs](https://github.com/mdp/openobserve_github_action_logs) posts the job logs of a run to OpenObserve. The endpoint below names the stream `githubactions`, which the GitHub starter pack reads.

1. Store the credentials as repository secrets. The Action sends its username and key as Basic auth, so `OPENOBSERVE_USERNAME` is the email address of the user the token belongs to and `OPENOBSERVE_KEY` is the ingestion token itself (not the base64 value). With the GitHub CLI, from a clone of the repository:

    ```bash
    gh secret set OPENOBSERVE_USERNAME --body 'you@example.com'
    gh secret set OPENOBSERVE_KEY --body '<INGESTION_TOKEN>'
    ```

    The Data Sources page fills these in for the token you picked. If you pick no token, it uses your user passcode, which works the same way.

2. Merge this job into the `jobs:` section of a workflow. Put the ids of the jobs whose logs you want in `needs`:

    ```yaml
    jobs:
      send_logs_to_openobserve:
        runs-on: ubuntu-latest
        needs: build-and-test
        if: ${{ always() }}
        permissions:
          actions: read
        steps:
          - uses: mdp/openobserve_github_action_logs@0e02401c5ba940e8a565fe5e4f3c59700f5a0b81
            with:
              openobserve_endpoint: https://<OPENOBSERVE_HOST>/api/<ORG>/githubactions/_json
              openobserve_username: ${{ secrets.OPENOBSERVE_USERNAME }}
              openobserve_key: ${{ secrets.OPENOBSERVE_KEY }}
              github_token: ${{ secrets.GITHUB_TOKEN }}
    ```

    `if: always()` sends the logs of failed runs too, and `actions: read` lets the job read them. Pull requests from forks get no secrets, so the upload fails there. The Action is pinned to a commit: review a newer one before you change it. It reads the first page of the run's jobs, and only those that have finished, so list every job whose logs you want in `needs`.
:::

:::accordion[Step 7: Verify data in OpenObserve]

1. Run a short workflow in a repository that has the webhook.
2. In OpenObserve, go to **Traces**, select the `github` stream, set the time range and select **Run Query**.
3. For job logs, go to **Logs** and select the `githubactions` stream. For metrics, look for `vcs_*` streams in **Streams**.

The **Data Sources > DevOps > GitHub** page runs the same check on the `github` traces stream. It does not check job logs or metrics.
:::

## Troubleshooting

:::accordion[No traces in github]

* In GitHub, open the webhook and its **Recent Deliveries** tab. A connection error means GitHub cannot reach the collector over HTTPS: open `https://<COLLECTOR_HOST>/health` from outside your network.
* A `400` response means the collector rejected the delivery, often because the webhook **Secret** differs from `secret` in `config.yaml`.
* Traces appear only after a run or job completes.
* Check the collector's output for `401` errors from OpenObserve: they mean the exporter token is wrong.
:::

:::accordion[No vcs_* streams]

* The scraper reads GitHub every 5 minutes with the configuration above.
* Check that `github_org` names an organization or user the token can read, and that the token has read access to its repositories. The collector logs a `401` when the token is rejected.
:::

:::accordion[No logs in githubactions]

* Open the `send_logs_to_openobserve` job in GitHub Actions and read its log.
* If it cannot read the run's logs, the job is missing `permissions: actions: read`.
* A `401` means the two secrets do not match your OpenObserve credentials.
:::
