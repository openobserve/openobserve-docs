---
title: Terraform
metaTitle: Terraform Integration Guide
description: Send Terraform plan and apply events to OpenObserve by saving the machine-readable output of your CI job and posting it to the _multi endpoint.
---

# Integration with Terraform

This guide explains how to send **Terraform plan and apply events** to OpenObserve. Terraform prints one JSON event per line when you pass `-json`. A script installs a wrapper that sends that output for you, or you can save it in your CI job and post it to OpenObserve yourself, with nothing to install.

## Overview

| What | How it gets to OpenObserve | Where it lands |
| --- | --- | --- |
| Plan and apply events, diagnostics and outputs | `terraform plan -json` and `terraform apply -json`, saved to files and posted to the `_multi` endpoint | Logs stream `terraform` |

This covers runs where Terraform executes in your own CI job. Runs executed by HCP Terraform or Terraform Enterprise (the `cloud` backend) are not covered.

## Automatic (script)

`install.sh` from the [OpenObserve agents repository](https://github.com/openobserve/agents/blob/main/terraform/README.md) installs `o2-terraform`, a wrapper that runs Terraform and sends its events to the `terraform` logs stream. It needs `terraform` and `curl` or `wget`, and no root. Run it as the user who runs Terraform.

```bash
curl -O https://raw.githubusercontent.com/openobserve/agents/main/terraform/install.sh \
  && chmod +x install.sh \
  && ./install.sh "https://<OPENOBSERVE_HOST>/api/<ORG>/" "<BASE64_TOKEN>"
```

`<BASE64_TOKEN>` is the Basic-auth value of an organization ingestion token; step 1 below shows how to build it.

The installer checks the key against OpenObserve first, and changes nothing if it is rejected. It then writes the wrapper to `~/.local/bin` (`/usr/local/bin` as root) and the URL and key to `~/.config/openobserve/terraform.env` (mode 600), and warns if the bin directory is not on your PATH.

Run Terraform through the wrapper, with the arguments you would give Terraform:

```bash
o2-terraform init \
  && o2-terraform plan -out=tfplan \
  && o2-terraform apply tfplan
```

For `plan`, `apply`, `destroy` and `refresh` it prints one readable line per event and sends the events when the run ends, also when it fails. Other commands, such as `init`, run unchanged and send nothing. The exit code is Terraform's. `apply` needs a saved plan or `-auto-approve`, and `destroy` needs `-auto-approve`. The saved plan can hold sensitive values in cleartext, so keep it out of artifacts. The events hold the same data as in the manual setup below.

**In CI**

In the official `hashicorp/terraform` image, which has `wget` but no `curl`, store the URL and the token as the CI secrets `OPENOBSERVE_URL` and `OPENOBSERVE_AUTH`, pass both to the job as variables of those names, and run this in the job:

```bash
wget -qO install.sh https://raw.githubusercontent.com/openobserve/agents/main/terraform/install.sh \
  && sh install.sh "$OPENOBSERVE_URL" "$OPENOBSERVE_AUTH"
o2-terraform init
o2-terraform apply -auto-approve
```

Run the installer in the job, not while building an image, which would store the token in the image. The installer also saves the key in `~/.config/openobserve/terraform.env`: on a runner that keeps its home directory between jobs, delete that file at the end of the job. The installer takes the key as an argument, so it is on its command line while it runs, and without `curl` it is on `wget`'s too, during the check and the upload. Other processes in the container can see both, and BusyBox `wget` resends the header on a redirect. Add `curl` to the image to avoid the `wget` part. Pull requests from forks get no secrets, so the installer stops there.

To remove the wrapper, run `uninstall.sh`. It removes `o2-terraform` and `terraform.env` only if the installer wrote them. Terraform, the backups and the data in OpenObserve stay.

```bash
curl -O https://raw.githubusercontent.com/openobserve/agents/main/terraform/uninstall.sh \
  && chmod +x uninstall.sh \
  && ./uninstall.sh
```

## Manual setup

Use these steps instead of the script. They save the JSON output of your own commands and post it, with nothing to install.

:::accordion[Prerequisites]

* OpenObserve account ([Cloud](https://cloud.openobserve.ai/web/) or [Self-Hosted](../../getting-started.md#self-hosted-installation))
* A CI job or shell that runs Terraform and has `curl` and `cat`
:::

:::accordion[Step 1: Create an ingestion token]

Create one organization ingestion token for Terraform, so you can revoke it without affecting other sources. In OpenObserve, open **Data Sources**, choose **Manage tokens**, create the token and pick it in the token selector. An ingestion token can write data but cannot read it.

The **Data Sources > DevOps > Terraform** page then fills every snippet below with your URL, organization and token. To build the header value yourself, base64-encode `<EMAIL>:<INGESTION_TOKEN>`:

```bash
echo -n 'you@example.com:<INGESTION_TOKEN>' | base64 | tr -d '\n'
```
:::

:::accordion[Step 2: Run Terraform with JSON output and keep it]

Run this in your CI job or shell, after `terraform init`:

```bash
set -o pipefail
terraform plan -json -out=tfplan | tee terraform-plan.jsonl &&
terraform apply -json tfplan | tee terraform-apply.jsonl
```

* `-json` makes Terraform print one JSON event per line and turns prompts off, so supply every variable. `tee` saves each run to a file.
* `apply -json` needs a saved plan, as here, or `-auto-approve`. It applies without asking, so add `-json` and `tee` to the commands your pipeline already runs.
* The saved plan `tfplan` can hold sensitive values in cleartext, so keep it out of artifacts.
* `set -o pipefail` stops `tee` from hiding Terraform's exit status.
:::

:::accordion[Step 3: Send the files to OpenObserve, also when the run fails]

Run this after Terraform, whether it passed or failed. It posts every `terraform-*.jsonl` file as newline-delimited JSON, and each line becomes one record in the `terraform` stream. The glob sends whichever files exist, so a run that stopped after the plan is still sent. Run it in a clean workspace: old `terraform-*.jsonl` files would be sent again.

**Shell**

```bash
cat terraform-*.jsonl | curl --fail -sS -X POST "https://<OPENOBSERVE_HOST>/api/<ORG>/terraform/_multi" \
  -H "Authorization: Basic <BASE64_TOKEN>" \
  --data-binary @-
```

OpenObserve answers with the number of lines it accepted, for example `{"code":200,"status":[{"name":"terraform","successful":12,"failed":0}]}`. `--fail` makes `curl` exit with an error on an HTTP error such as a `401`.

**GitHub Actions**

Store the token as a repository secret, so the workflow file never holds it. Run this in a clone of the repository with the GitHub CLI:

```bash
gh secret set OPENOBSERVE_TOKEN --body '<BASE64_TOKEN>'
```

Then add this step after the Terraform steps in the same job, in the directory where they saved the files. `if: always()` sends the output of failed runs too, and `shell: bash` makes a missing file fail the step:

```yaml
- name: Send Terraform output to OpenObserve
  if: always()
  shell: bash
  env:
    OPENOBSERVE_TOKEN: ${{ secrets.OPENOBSERVE_TOKEN }}
  run: |
    cat terraform-*.jsonl | curl --fail -sS -X POST "https://<OPENOBSERVE_HOST>/api/<ORG>/terraform/_multi" \
      -H "Authorization: Basic $OPENOBSERVE_TOKEN" \
      --data-binary @-
```

Pull requests from forks get no secrets, so the upload fails there.

What the events contain:

* Resource addresses and actions, resource IDs, provisioner output and the values of outputs not marked sensitive.
* Diagnostics, which can quote your configuration.
* A `planned_change` carries the resource address and the action, not attribute values. Sensitive outputs are sent without their value. If Terraform cannot save its state after an apply, it prints the whole state to its output, and that is sent too.
:::

:::accordion[Step 4: Verify data in OpenObserve]

1. Run Terraform and send its files.
2. In OpenObserve, go to **Logs**, select the `terraform` stream, set the time range and select **Run Query**.

Each line of Terraform's output is one record:

* `type` names the event, such as `version`, `planned_change`, `change_summary`, `apply_start`, `apply_complete`, `apply_errored`, `diagnostic` or `outputs`.
* `_level`, `_message` and `_module` are Terraform's `@level`, `@message` and `@module`.
* `_timestamp` is Terraform's `@timestamp`, so each event keeps the time Terraform gave it, not the time it was sent.
* Nested objects are flattened with underscores, for example `changes_add`, `hook_resource_addr` and `diagnostic_summary`.

To find failures, run `type = 'apply_errored'` for the resources whose apply failed, or `_level = 'error'` to read the error messages.

The **Data Sources > DevOps > Terraform** page runs the same check on the `terraform` logs stream. It does not check runs on HCP Terraform or Terraform Enterprise.
:::

## Troubleshooting

:::accordion[No records in terraform]

* Run the `curl` command by hand and read its reply: `successful` and `failed` count the lines accepted and rejected.
* A `401` means the token is wrong, or the GitHub secret is empty.
* In GitHub Actions the step needs `if: always()`, and a pull request from a fork gets no secrets.
* If the files are empty, check that every Terraform command ran with `-json`.
:::

:::accordion[Field names differ from Terraform's]

OpenObserve turns `@level`, `@message` and `@module` into `_level`, `_message` and `_module`, and `@timestamp` into `_timestamp`. Nested objects are flattened with underscores, so `changes.add` is `changes_add` and `diagnostic.summary` is `diagnostic_summary`.
:::
