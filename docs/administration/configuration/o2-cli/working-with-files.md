---
title: Working with Files
metaTitle: Export, Apply and Diff with the OpenObserve CLI
description: "Export OpenObserve objects as operator CRD YAML, then diff and apply files with the o2 CLI. Raw API JSON vs CRD YAML, withheld credentials and dry runs."
keywords: o2 export, o2 apply, o2 diff, openobserve gitops, openobserve crd yaml, REDACTED_BY_O2_EXPORT, migrate dashboards between environments
---

# Working with files

`o2` reads resources from files in two formats, and writes the second one:

- **Raw API JSON**: the object exactly as the OpenObserve HTTP API takes it. This is the default.
- **CRD YAML**: the custom resources of the [OpenObserve Kubernetes operator](../o2-k8s-operator/o2-operator-overview.md) (`apiVersion: openobserve.ai/v1alpha1`, `kind`, `metadata`, `spec`). Pass `--crd` to read it.

| Command | Raw API JSON | CRD YAML |
|---------|--------------|----------|
| `o2 create <resource> -f FILE` | Yes, the default | With `--crd` |
| `o2 update <resource> [name] -f FILE` | Yes, the default; replaces the whole object | With `--crd` |
| `o2 delete <resource> -f FILE` | No | Yes, always: only the name (or a dashboard's title) is read |
| `o2 apply -f FILE_OR_DIR`, `o2 diff -f FILE_OR_DIR` | Yes, the default; one object per file | With `--crd`; several documents per file |
| `o2 export`, `o2 get <resource> NAME -o crd` | No | Writes it |

## Raw API JSON

The file is sent to the API unchanged, so it must be JSON in the shape that API expects; YAML is not converted. Nothing is checked before the request, so a mistake comes back as the server's HTTP 400.

Good sources for a raw file are an export from the OpenObserve UI, or the API's own answer for an existing object without the server's fields (IDs, `owner`, timestamps, version counters). `o2 get ... -o json` is not a source: it prints the summary the CLI shows in a table, not the full object.

```bash
o2 create template -f examples/alerttemplates/raw/http-alert-template.json
o2 create alert -f examples/alerts/raw/scheduled-sql-alert.json --folder team-a
o2 update dashboard 7417863561566760960 -f dashboard.json --folder production
```

A raw update sends the file as the new object, so start from the full object, not only the fields to change. A YAML file with an `apiVersion:` line, or a CRD written as JSON, is refused before anything is sent, with a reminder to pass `--crd`.

## CRD YAML

The same files the operator applies. The CLI reads `spec` by its camelCase field names and converts it with the operator's own code, so a file behaves the same in both. It ignores `metadata`, `spec.configRef` and anything the operator does at admission; the connection comes from your profile or the `OPENOBSERVE_*` variables.

```bash
o2 create alert -f scheduled-sql-logs-alert.yaml --crd
o2 update alert -f scheduled-sql-logs-alert.yaml --crd
o2 delete alert -f scheduled-sql-logs-alert.yaml
```

`create`, `update` and `delete` read only the first document of a multi-document file; `apply` and `diff` read them all.

## Export

`o2 export` writes existing objects as CRD YAML: the starting point for keeping them in Git, for the operator, or for moving them to another environment. It only reads. Settings at their server default are left out, and IDs, owners and timestamps are never written.

```bash
o2 export --kind alert,template,destination,function,pipeline,dashboard,folder --dir ./crds --config-ref openobserve-prod
o2 export --kind dashboard --folder Team > team-dashboards.yaml
o2 export --kind stream,saved-view --name-prefix team_a_ --dir ./crds
o2 get alert high-error-rate -o crd
```

| Flag | Effect |
|------|--------|
| `--kind` | Kinds to export. Without it, the default set is exported |
| `--dir DIR` | Write one file per object under `DIR/<kind>/` (mode 0600) instead of printing to stdout |
| `--folder` | Only alerts, dashboards and folders in this folder (name or ID) |
| `--name-prefix` | Only objects whose name (dashboards: title) starts with this |
| `--config-ref`, `--namespace` | Fill in `spec.configRef` and `metadata.namespace` for the operator |

Identity kinds (`ingestion-token`, `service-account`, `role`, `group`), organization-wide kinds (`org-settings`, `alert-calibration-config`, `oncall-routing-config`, `fleet-settings`), fleets (`fleet-config`, `fleet`), `incident-integration` and `status-page-domain` are exported only when `--kind` names them. Tokens are never exported, and enrollment tokens, the password policy, cipher keys, organizations and rate limit rules are never exported at all. Objects no CRD can express, such as Slack app destinations, are skipped with a warning.

Exported organization-wide singletons carry `managementPolicy: Observe`, under which `o2 apply` only compares. Switch to `Enforce` to write.

### Status pages

Status pages are read only in `o2`: the operator writes them. `o2 export` writes them as `StatusPage` CRDs for the operator, and custom domain claims as `StatusPageDomain` only with `--kind status-page-domain`, because applying a claim to another server starts a second claim with a new DNS record.

```bash
o2 export --kind status-page --dir ./crds --config-ref openobserve-prod
o2 export --kind status-page,status-page-domain --dir ./crds
```

- A page's components name their checks by ID (`syntheticIds`).
- OpenObserve never returns a page password, so a password page keeps `visibility: password`, never public, and names a Secret `<page>-<hash of its ID>-password` (key `password`). Create that Secret, with the label `openobserve.ai/status-page-password=true`, before the operator applies the page. The export warns about it.
- A page whose list entry and read disagree on its visibility or password fails the export. Pages that share a name are exported with a warning, since a page is matched by name when it is applied.
- A claim names its page by `statusPageRef` when the page is exported with it and no other page has its name, and by `statusPageId` otherwise.

### Withheld credentials

Credentials the export recognises are replaced by `REDACTED_BY_O2_EXPORT`, with a comment on the field:

```yaml
headers:
  Authorization: REDACTED_BY_O2_EXPORT # secret not exported: put the real header value here; ...
```

This covers destination header values, metadata values that may be keys, passwords, tokens and webhook paths in URLs, the credentials in synthetic checks (their Secrets are named `REDACTED_BY_O2_EXPORT`), and credentials in fleet collector YAML. `${env:...}` and `${file:...}` references are exported as they are.

### Destination header values from Secrets

A `Destination` CRD with `headersFrom` (operator v2.3.0 and later) is resolved by `o2 apply` and `o2 diff` from a `Secret` document in the same files: the Secret must be in the Destination's namespace, carry the label `openobserve.ai/destination-headers: "true"`, and hold the key. A value is never taken from the server, a missing Secret or key is refused before any request, and diff shows only `differs (secret, not shown)`. `o2 destination create` and `update` refuse a file with `headersFrom`; use `o2 apply -f FILE --crd`. Secret `data` and `stringData` values must be YAML strings: quote a value such as `'0123'` so it is used exactly as written.

:::warning
Redaction is classification-based. A credential under a name the classifiers do not recognise, for example in a custom collector component, is exported as it is. Review exported files before sharing or committing them.
:::

## Apply

`o2 apply` creates what is missing and updates what differs, so the server matches the files. `-f` takes files and directories (read recursively for `.yaml`, `.yml` and `.json`) and `-` for stdin.

```bash
o2 apply -f ./crds --crd --dry-run
o2 apply -f ./crds --crd
o2 apply -f alert.json -f dashboard.json      # raw API JSON; the kind is told from the fields
```

- Objects are applied in dependency order: streams, templates, destinations, functions, folders, alerts, composite alerts, SLOs, pipelines, dashboards, saved views, then synthetic checks.
- Objects are matched by name (streams by name and type, dashboards by title in their folder). An update keeps the ID, and an object that already matches is not written, so a second apply changes nothing.
- An alert, composite alert, SLO or synthetic whose folder differs is moved, and a missing folder is created.
- A failed object is reported and the others are still applied; the command then exits 1.
- `--dry-run` prints what would be created and updated, field by field, with secret values hidden, and changes nothing.
- **Status pages are skipped.** `o2 apply` and `o2 diff` skip every `StatusPage` and `StatusPageDomain` document, and every raw status page or custom domain body, with one warning per document (`<file>: skipped StatusPage <name>: status pages are managed by the o2-k8s-operator; the o2 CLI reads them only`), and write nothing for it. The other documents are still applied, so a default `o2 export` directory, which holds status pages, applies as a whole. Files that hold only status pages, custom domains or Secrets fail with "nothing to apply".
- **Organization-wide kinds need `--yes`.** A document that changes the whole organization (identity kinds, organization settings, fleets and similar) is created or updated only with `--yes`; without it nothing is sent for it.

### How apply restores withheld credentials

For a field that still holds `REDACTED_BY_O2_EXPORT`, `o2 apply` keeps the server's current value, so an exported file can be edited and applied back. It refuses, naming the fields and nothing else, and sends nothing, when the credential could end up somewhere else:

- **Endpoint changed**: a destination URL with another scheme, host, port or user name (or SNS topic or region); a synthetic check with another target, `config.port`, `config.username`, basic-auth user name or cookie domain; any endpoint, URL or authenticator in fleet collector YAML that moved, was added or removed. `${env:...}` and `${file:...}` references must match exactly.
- **TLS weakened**: for example a destination's `skipTlsVerify` turned on, or collector YAML that turns on `insecure`, removes a `tls` block, lowers `min_version` or changes a CA file or server name. Strengthening TLS still restores.
- **Browser navigation changed**: a synthetic browser step whose URL leaves the stored origin, or a step added that runs another check.
- **Location added**: a synthetic `locations` entry the stored check does not have, since that probe would receive the credentials. Removing or reordering locations is fine.

A create from a file that still holds the placeholder is refused: put the real value in first. For synthetic checks, name real Secrets and add them to the files as Kubernetes `Secret` documents; `o2 apply` reads them and never applies them.

The operator never fills placeholders in: it refuses a spec or Secret that still holds `REDACTED_BY_O2_EXPORT` with reason `UnresolvedCredentials`. Replace them before you apply an exported file with `kubectl`. See [Operator security](../o2-k8s-operator/security.md#exported-placeholders-are-refused).

### Query validation

Since CLI v2.5.0, `o2 apply` and `o2 diff` check Alert and SLO queries (SQL, PromQL and time-slice PromQL) with OpenObserve's parse-only checks before any write, as the operator's webhook does:

- **A query OpenObserve reports invalid** is refused under its field path (`spec.queryCondition.sql: <message>`); `apply` writes nothing for that document and `diff` exits 2.
- **A blank query** that is present is refused; a query a raw file leaves out is not.
- **When the check cannot get an answer** (an outage, a 5xx, a 403 or 404, or a stream with no data yet), the CLI warns and continues. After a document's first check gets no answer, the rest of the run is not checked.
- **Not checked again:** unchanged queries, documents `diff` reports as unchanged, and runs in `--read-only` mode, which warn.
- **Copying alerts to another organization:** an alert whose SQL names a stream that organization lacks is refused. Pass `--skip-query-validation` to apply it anyway.

### DryRun documents

A CRD document with `spec.managementPolicy: DryRun` (operator v2.4.0 and CLI v2.4.0 and later) is planned but never written by `o2 apply`: apply prints that document's plan, marked `(managementPolicy DryRun, nothing written)`, and still applies the other documents. A DryRun `IncidentIntegration` is not read, because listing integrations creates the organization's default one. `o2 diff` never compares the field. A `null`, empty or misspelled `managementPolicy` stops the run before any request.

## Diff

`o2 diff` takes the same files as `o2 apply` and compares the fields an apply would write, without changing anything.

```bash
o2 diff -f ./crds --crd
o2 export --kind dashboard --folder Team | o2 diff -f - --crd --org staging
```

Status page documents are skipped with a warning, as in `o2 apply`. It exits `0` when everything matches, `1` when an object differs or is missing on the server, and `2` on an error, which suits CI checks. Values the classifiers recognise as credentials show as `REDACTED_BY_O2_EXPORT`, and a field that differs only in a credential reads `differs (secret, not shown)`.

## Moving objects between environments

Export from the source environment and apply to the target with another profile:

```bash
o2 export --kind dashboard --folder production --dir ./prod --profile source
o2 apply -f ./prod --crd --dry-run --profile target
o2 apply -f ./prod --crd --profile target
```

Composite alerts are exported with their children named by alert ID, so the file applies to the same organization; for another one, replace the IDs with `alertRef`s to the `Alert` documents in the files.

See the CLI's [Working with files guide](https://github.com/openobserve/o2-cli/blob/main/docs/guides/working-with-files.md) and the [o2 export](https://github.com/openobserve/o2-cli/blob/main/docs/commands/o2_export.md), [o2 apply](https://github.com/openobserve/o2-cli/blob/main/docs/commands/o2_apply.md) and [o2 diff](https://github.com/openobserve/o2-cli/blob/main/docs/commands/o2_diff.md) reference for every detail.
