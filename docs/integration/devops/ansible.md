---
title: Ansible
metaTitle: Ansible Integration Guide
description: Send a trace of every Ansible playbook run to OpenObserve with the community.general OpenTelemetry callback plugin, one span per task and host.
---

# Integration with Ansible

This guide explains how to send **Ansible** playbook runs to OpenObserve as traces. The `community.general.opentelemetry` callback plugin exports each run over OTLP HTTP straight to OpenObserve, so you do not need a collector.

## Overview

| Signal | Source | Where it lands in OpenObserve |
| --- | --- | --- |
| Playbook run traces: a root span per run and a child span per task and host | `community.general.opentelemetry` callback plugin | traces stream `ansible` |

Ansible has no logs or metrics path in this integration. The result of each task travels as a span event on the task's span.

## Automatic (script)

`install.sh` from the [OpenObserve agents repository](https://github.com/openobserve/agents/blob/main/ansible/README.md) sets up the callback on the machine that runs `ansible-playbook`. Run it as your normal user, without `sudo`, from the directory you run your playbooks in. It needs ansible-core 2.13 or later, installed with pip, pipx or in a virtual environment, and `curl`. Only run it in a project you trust: the test run uses that project's `ansible.cfg` and plugins.

```bash
curl -O https://raw.githubusercontent.com/openobserve/agents/main/ansible/install.sh \
  && chmod +x install.sh \
  && ./install.sh "https://<openobserve_host>/api/<org_id>/" "<OpenObserveToken>"
```

`<OpenObserveToken>` is the Basic-auth value of an organization ingestion token; see Prerequisites below.

The installer checks the key against OpenObserve first, and changes nothing if it is rejected. It then:

* installs the OpenTelemetry packages when they are missing, and `community.general` when it is missing or older than 9.0.0;
* enables the callback in the `ansible.cfg` Ansible reads there, or in `~/.ansible.cfg`, after backing the file up, and sets `otel_service_name` and the protocol under `[callback_opentelemetry]`, replacing values you set there. If Ansible reads a file you cannot write, it stops: pass `--config PATH` and set `ANSIBLE_CONFIG` to that path;
* writes the endpoint and the key to `~/.config/openobserve/ansible.env` (mode 600) and adds a line that loads it to your zsh or bash startup file;
* runs a two-task test playbook on `localhost`, which shows up as the trace `test.yml`.

Open a new shell, or run `. ~/.config/openobserve/ansible.env`, so your playbook runs send traces. Every process started from that shell then inherits the key. A script or cron job has to run that line itself. In CI, add `--no-profile` to the install command and run that line in the job before the playbooks.

The key is on the installer's command line, so `ps` and your shell history show it while it runs. Task arguments, results and the error text of a failed task are sent: `hide_task_arguments = true` and `disable_logs = true` under `[callback_opentelemetry]` in `ansible.cfg` drop the arguments and the result events, not that error text. To remove the setup, run `uninstall.sh` from the same directory:

```bash
curl -O https://raw.githubusercontent.com/openobserve/agents/main/ansible/uninstall.sh \
  && chmod +x uninstall.sh \
  && ./uninstall.sh
```

If you installed with `--config PATH`, add the same option. It removes the two `[callback_opentelemetry]` keys even if you set them yourself, and leaves the OpenTelemetry packages and `community.general` installed. See the [agents README](https://github.com/openobserve/agents/blob/main/ansible/README.md) for the options and the full list of changes.

## Manual setup

Use these steps instead of the script, for example to edit `ansible.cfg` yourself.

:::accordion[Prerequisites]

- Ansible on a control node, with a Python environment you can install packages into
- `community.general` 9.0.0 or later. The latest release needs ansible-core 2.19 or later. On an older ansible-core, install an older release, such as `'community.general<14.0.0'` (quoted, so the shell does not read `<`) for ansible-core 2.18.
- OpenObserve account ([Cloud](https://cloud.openobserve.ai/web/) or [Self-Hosted](../../getting-started.md#self-hosted-installation)) reachable from the control node
- An organization ingestion token for this source. In OpenObserve, open **Data Sources**, create it under **Manage tokens** and pick it in the token selector. The snippets then carry its Basic-auth value, which is the `<OpenObserveToken>` below. An ingestion token can write data but cannot read it.
:::

:::accordion[Step 1: Install the OpenTelemetry libraries and the collection]

Run these in the Python environment that runs `ansible-playbook`:

```bash
pip install opentelemetry-api opentelemetry-sdk opentelemetry-exporter-otlp
ansible-galaxy collection install community.general
```

The plugin imports both the gRPC and the HTTP exporter, so it needs the `opentelemetry-exporter-otlp` package even though this guide sends over HTTP. HTTP export needs `community.general` 9.0.0 or later. If the collection is already installed at an older version, add `--upgrade`.

> Sources: [community.general.opentelemetry callback](https://docs.ansible.com/ansible/latest/collections/community/general/opentelemetry_callback.html), [plugin source](https://github.com/ansible-collections/community.general/blob/14.1.0/plugins/callback/opentelemetry.py).
:::

:::accordion[Step 2: Turn on the callback in ansible.cfg]

Save this as `ansible.cfg` in the directory you run `ansible-playbook` from, or in the file that `ANSIBLE_CONFIG` points to:

```ini
[defaults]
callbacks_enabled = community.general.opentelemetry

[callback_opentelemetry]
otel_service_name = ansible
otel_exporter_otlp_traces_protocol = http/protobuf
```

- If `callbacks_enabled` already lists plugins, add `community.general.opentelemetry` to that comma-separated list.
- The protocol line is required because the plugin defaults to gRPC. Only this key or the `OTEL_EXPORTER_OTLP_TRACES_PROTOCOL` variable sets it. The generic `OTEL_EXPORTER_OTLP_PROTOCOL` is ignored.
- `otel_service_name` is the `service_name` of the spans.

> **Task arguments and results are sent.** Under `[callback_opentelemetry]`, `hide_task_arguments = true` drops the arguments and `disable_logs = true` drops the result events. Task names, modules, hosts, statuses and return codes are still sent, and a failed task can still carry its error message, stderr and exception details. A task with `no_log: true` has its arguments and result hidden either way.
:::

:::accordion[Step 3: Set the endpoint and headers]

`ansible.cfg` cannot hold headers, so set these variables where `ansible-playbook` runs. In CI, keep the header in a secret and the endpoint in a variable:

```bash
export OTEL_EXPORTER_OTLP_TRACES_ENDPOINT="https://<openobserve_host>/api/<org_id>/v1/traces"
export OTEL_EXPORTER_OTLP_TRACES_HEADERS="Authorization=Basic%20<OpenObserveToken>,stream-name=ansible"
```

The OpenTelemetry Python SDK reads both variables. The value after `Basic` is separated by `%20`, not a space. The header carries your token, so do not commit it to a repository.

> Sources: [OTLP exporter configuration](https://opentelemetry.io/docs/languages/sdk-configuration/otlp-exporter/), [header parsing in opentelemetry-python](https://github.com/open-telemetry/opentelemetry-python/blob/main/opentelemetry-api/src/opentelemetry/util/re.py).
:::

:::accordion[Step 4: Verify in OpenObserve]

1. Run any playbook, for example one with a `command: echo hi` task on `localhost`.
2. In OpenObserve, open **Traces** and select the `ansible` stream.

Each run is one trace. The playbook span is named after the playbook file. It has one child span per task and host, named after the task. The `ansible.task.*` attributes of each task span arrive as `ansible_task_*` fields, such as `ansible_task_module`, `ansible_task_host_name` and `ansible_task_host_status`, and the task result is a span event.

Spans are sent when the run ends. A run that is killed or interrupted before the end sends nothing, while a run with a failed task still sends its trace, with the span of a task that failed without `ignore_errors` marked as an error.
:::

## Troubleshooting

:::accordion[Playbooks run but no traces appear?]

* Read the top of the `ansible-playbook` output. A warning that the `community.general.opentelemetry` callback failed to load usually means the OpenTelemetry packages are missing from the Python environment that runs Ansible. The playbook still runs.
* Check that `callbacks_enabled` lists the plugin, for example with `ansible-config dump --only-changed`.
* Check that the run reached its end rather than being killed.
:::

:::accordion[Ansible does not read ansible.cfg?]

Ansible ignores an `ansible.cfg` in a world-writable directory and warns about it. Make the directory writable by its owner only, or set `ANSIBLE_CONFIG` to the file's path.
:::

:::accordion[The run ends with an export error?]

A `Failed to export` line that mentions `code: 401` means the header or the endpoint was rejected. Check that `OTEL_EXPORTER_OTLP_TRACES_HEADERS` holds `Authorization=Basic%20` followed by the token, and that the endpoint ends in `/v1/traces`.
:::
