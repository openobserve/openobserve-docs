---
title: o2 CLI
metaTitle: OpenObserve CLI (o2)
description: "Install and configure o2, the OpenObserve command line, and manage alerts, dashboards, pipelines and more on open source, Enterprise and Cloud."
keywords: |
  openobserve cli, o2 cli, openobserve command line, observability cli, openobserve automation, observability as code, openobserve ci cd
---

# o2: the OpenObserve CLI

`o2` manages OpenObserve from the command line: dashboards, alerts, alert templates, destinations, pipelines, functions, folders, streams, saved views, reports, composite alerts, SLOs, synthetic checks, organizations, users and more. It also reads status pages and their custom domains, which the operator writes. It talks to the OpenObserve HTTP API directly, so it suits ad-hoc work, scripts and CI jobs.

It works with OpenObserve open source, Enterprise and Cloud. A command for a feature only Enterprise has fails with `<command> requires OpenObserve Enterprise` against an open source server and changes nothing; everything else works on both.

`o2` also reads and writes the custom-resource YAML of the [OpenObserve Kubernetes operator](../o2-k8s-operator/o2-operator-overview.md), so one file can serve ad-hoc changes and a GitOps workflow.

Source, releases and the full command reference: [openobserve/o2-cli](https://github.com/openobserve/o2-cli) (Apache License 2.0).

## Install

`o2` runs on Linux and macOS (amd64, arm64) and Windows (amd64, arm64).

### Homebrew (macOS, Linux)

```bash
brew install --cask openobserve/tap/o2
```

`brew upgrade --cask o2` updates it to the latest release.

If you installed v1.x with Homebrew, that was a formula of the same name. Remove it before installing the cask:

```bash
brew uninstall o2
brew install --cask openobserve/tap/o2
```

### Install script (Linux, macOS)

The script downloads the archive for your platform, checks it against the release's `checksums.txt`, and installs `o2` into `/usr/local/bin`:

```bash
curl -fsSL https://raw.githubusercontent.com/openobserve/o2-cli/main/install.sh | sh
```

Set `VERSION` to pin a release and `INSTALL_DIR` to install elsewhere:

```bash
curl -fsSL https://raw.githubusercontent.com/openobserve/o2-cli/main/install.sh | VERSION=v2.5.0 INSTALL_DIR="$HOME/.local/bin" sh
```

### Release archives

Each [release](https://github.com/openobserve/o2-cli/releases) has one archive per platform and a `checksums.txt` with their SHA-256 sums:

| Platform | Archive |
|----------|---------|
| Linux | `o2_linux_amd64.tar.gz`, `o2_linux_arm64.tar.gz` |
| macOS | `o2_darwin_amd64.tar.gz`, `o2_darwin_arm64.tar.gz` |
| Windows | `o2_windows_amd64.zip`, `o2_windows_arm64.zip` |

```bash
VERSION=v2.5.0
curl -fsSLO "https://github.com/openobserve/o2-cli/releases/download/${VERSION}/o2_linux_amd64.tar.gz"
curl -fsSLO "https://github.com/openobserve/o2-cli/releases/download/${VERSION}/checksums.txt"
grep ' o2_linux_amd64.tar.gz$' checksums.txt | sha256sum -c -
tar xzf o2_linux_amd64.tar.gz o2
sudo mv o2 /usr/local/bin/o2
```

Releases also carry GitHub build provenance: `gh attestation verify o2_linux_amd64.tar.gz -R openobserve/o2-cli`.

:::note[Upgrading from v1.x]
Releases up to v1.4.0 named their archives `o2-<os>-<arch>.tar.gz` and had no checksums. Scripts that download a release by name need the new name. Your profiles in `~/.o2/config.yaml` keep working. See [Upgrading to v2](https://github.com/openobserve/o2-cli/blob/main/docs/guides/upgrading.md).
:::

### From source

```bash
go install github.com/openobserve/o2-cli/v2/cmd/o2@latest
```

Check the result with `o2 --version`.

## Configure

Save a profile in `~/.o2/config.yaml`:

```bash
o2 configure                    # prompts for endpoint, organization, username, and password or token
o2 configure --profile prod     # a second profile
o2 status                       # checks the connection and the credentials
```

Or set the connection in the environment, with no config file at all. This suits CI jobs:

```bash
export OPENOBSERVE_ENDPOINT=https://openobserve.example.com
export OPENOBSERVE_USERNAME=ci-bot@example.com
export OPENOBSERVE_PASSWORD="$O2_SERVICE_ACCOUNT_TOKEN"   # a password, or a service account token
export OPENOBSERVE_ORG_ID=default
o2 status
```

- **User accounts** sign in with a username and password. **Service accounts** use a username and token; the token takes the place of the password. On OpenObserve Cloud, which uses single sign-on, use a service account.
- Settings come from, highest priority first: command-line flags (`--org`), the `OPENOBSERVE_*` environment variables, then the profile chosen with `--profile`, else `O2_PROFILE`, else `default`.
- The `OPENOBSERVE_*` names are the ones the OpenObserve Terraform provider reads.

| Variable | Meaning |
|----------|---------|
| `OPENOBSERVE_ENDPOINT` | Server URL |
| `OPENOBSERVE_USERNAME` | User email or service account email |
| `OPENOBSERVE_PASSWORD` | Password, or a service account token |
| `OPENOBSERVE_ORG_ID` | Organization identifier (a display name also resolves) |
| `OPENOBSERVE_TLS_VERIFY` | `false` skips TLS certificate verification (default `true`) |
| `OPENOBSERVE_MAX_REQUESTS_PER_SECOND` | Same as `--max-rps` |
| `OPENOBSERVE_MAX_RETRIES` | Same as `--max-retries` |
| `OPENOBSERVE_READ_ONLY` | Same as `--read-only` |
| `O2_PROFILE` | Profile to use when `--profile` is not given |

A profile's credentials are sent only to that profile's endpoint. See [Authentication and profiles](authentication.md) for the config file, tokens, TLS and how `OPENOBSERVE_ENDPOINT` interacts with a profile.

## Command structure

Every resource has a resource-first form, `o2 <resource> <verb>`:

```bash
o2 dashboard list
o2 stream list
o2 synthetic get my-check
```

Alerts, dashboards, templates, destinations, pipelines, functions and folders also have a verb-first form, `o2 <verb> <resource>`; `o2 list dashboard` and `o2 dashboard list` are the same. Organizations have the verb-first form for `list`, `get` and `create` (`o2 list organizations`). Every other resource, such as `stream` or `synthetic`, has only the resource-first form.

Results go to stdout. Progress, warnings and success messages go to stderr, so `-o json` and `-o yaml` output can be piped. A failed command prints one `Error:` line on stderr and exits with status 1.

Commands that create or change identity, organization-wide or fleet objects (users, service accounts, ingestion tokens, roles, groups, organization settings and similar) send nothing without `--yes`.

## Output formats

`-o`, `--output` takes:

| Format | Output |
|--------|--------|
| `table` (default) | A summary table |
| `wide` | A table with more detail where the command has it |
| `json`, `yaml` | The summary as JSON or YAML |
| `crd` | `get` commands only: the full object as operator CRD YAML |

`-o json` prints the summary the CLI shows in a table, not the full API object. To get the full object, use `-o crd` or [`o2 export`](working-with-files.md).

### Live state

Since CLI v2.5.0, `o2 alert`, `o2 stream` and `o2 slo` `list` and `get` add live columns from one list call per command:

- alerts: `STATE` and `LAST_TRIGGERED`
- streams: `COMPRESSED_MB` and `LAST_DATA`
- SLOs: `ATTAINMENT` and `BUDGET_LEFT`

A value OpenObserve does not report shows `-`. In `-o json` and `-o yaml` the same values are extra keys; the SLO figures sit under `live_status`, which `apply`, `diff` and `slo create`/`update -f` ignore, so `o2 slo get -o json` can be applied again unchanged.

## Global flags

| Flag | Default | Description |
|------|---------|-------------|
| `--profile` | `default` (or `O2_PROFILE`) | Profile to use |
| `--org` | From `OPENOBSERVE_ORG_ID` or the profile | Organization identifier or name |
| `-o`, `--output` | `table` | Output format: `table`, `wide`, `json`, `yaml`; `get` commands also take `crd` |
| `--config` | `~/.o2/config.yaml` | Config file |
| `--max-rps` | 10 (or `OPENOBSERVE_MAX_REQUESTS_PER_SECOND`) | Most API requests started per second; 0 means no bound |
| `--max-retries` | 5 (or `OPENOBSERVE_MAX_RETRIES`) | Times a request refused by the server's rate limit (HTTP 429) is sent again, 0 to 100 |
| `--read-only` | off (or `OPENOBSERVE_READ_ONLY`) | Send only GET and HEAD requests; any other request fails before it is sent, including POST-based reads such as `o2 function test` |

## Command groups

| Area | Commands | Example |
|------|----------|---------|
| Connection | `configure`, `status` | `o2 configure list` |
| Alerts | `alert` (also `alert composite`, `alert calibration`), `template`, `destination`, `slo`, `anomaly-alert`, `downtime` | `o2 alert list --enabled-only` |
| Prometheus rules | `alert import-prometheus`, `alert export-prometheus`, `alert generate-k8s`, `promrule render` | `o2 alert import-prometheus -f rules.yaml --destination my-slack --dry-run` |
| Dashboards | `dashboard`, `folder`, `saved-view`, `report` | `o2 dashboard list --folder default` |
| Data | `stream`, `function`, `pipeline`, `regex-pattern` | `o2 stream list --type metrics -o json` |
| Synthetics | `synthetic`, `status-page` (also `status-page domain`; read only) | `o2 status-page get "Acme status" -o crd` |
| On-call and incidents | `oncall`, `incident-integration` | `o2 oncall team list` |
| Fleet | `fleet` (also `fleet config`, `fleet token`, `fleet settings`) | `o2 fleet config list` |
| Identity and access | `user`, `service-account`, `role`, `group`, `ingestion-token`, `resources`, `rum-token` | `o2 service-account create --email ci@example.com --token-file ./ci.token --yes` |
| Organization | `organization`, `org-settings`, `password-policy`, `cipher-key`, `ratelimit` | `o2 org-settings set --set scrape_interval=30 --yes` |
| Files | `export`, `apply`, `diff` | `o2 diff -f ./crds --crd` |
| Shell | `completion` | `source <(o2 completion zsh)` |

Enterprise-only groups include `anomaly-alert`, `downtime`, `regex-pattern`, `oncall`, `incident-integration`, `status-page domain`, `fleet`, `cipher-key`, `password-policy`, `ratelimit`, `resources` and `alert calibration`; `role` and `group` need Enterprise with OpenFGA. The [command reference](https://github.com/openobserve/o2-cli/blob/main/docs/index.md) lists every command and flag, generated from the CLI's help text.

## Status pages

Status pages and their custom domains are read only in `o2`. They are created, changed and deleted through the operator's [`StatusPage` and `StatusPageDomain`](../o2-k8s-operator/o2-operator-features.md#status-pages) resources, or with o2-terraform; `o2` has no `status-page create`, `update` or `delete`.

```bash
o2 status-page list -o json
o2 status-page get "Acme status"                         # components and the names of their checks
o2 status-page get "Acme status" -o crd                  # the StatusPage CRD for the operator
o2 status-page domain list "Acme status"                 # claims, with the DNS record each needs
o2 status-page domain verify 2zM0hQ3rVb1nYk8sT5wLd9cXfAe  # check a claim's DNS record now
```

- Status pages need OpenObserve v1.1.0 or later with synthetics switched on. Pages are given by name or ID; a name several pages share needs the ID.
- OpenObserve never returns a page password, so `get` and `list` show only whether one is set.
- `domain list` and `domain verify` need OpenObserve Enterprise or Cloud with custom domains switched on. `verify` asks the server to check the record now, which keeps an unverified claim for 7 more days, and changes nothing else.
- [`o2 export`](working-with-files.md#status-pages) writes status pages as `StatusPage` CRDs, and custom domains as `StatusPageDomain` only with `--kind status-page-domain`. `o2 apply` and `o2 diff` skip both kinds with a warning.

## Quick start

```bash
o2 status
o2 list organizations
o2 create template -f examples/alerttemplates/raw/http-alert-template.json
o2 create destination -f examples/destinations/raw/http-alert-destination.json
o2 create alert -f examples/alerts/raw/scheduled-sql-alert.json --folder team-a
o2 list alert --folder team-a -o json
o2 alert disable error-count-raw
o2 delete alert error-count-raw
```

The example files are in the CLI repository's [examples](https://github.com/openobserve/o2-cli/tree/main/examples) directory. `create` and `update` read raw OpenObserve API JSON by default and operator CRD YAML with `--crd`; see [Working with files](working-with-files.md).

## Related

- [Working with files](working-with-files.md): export, apply and diff; raw JSON and CRD YAML
- [Authentication and profiles](authentication.md)
- [Support matrix](../support-matrix.md): what the Terraform provider, the operator and this CLI each manage
- On GitHub: [command reference](https://github.com/openobserve/o2-cli/blob/main/docs/index.md), [Troubleshooting](https://github.com/openobserve/o2-cli/blob/main/docs/guides/troubleshooting.md), [CHANGELOG](https://github.com/openobserve/o2-cli/blob/main/CHANGELOG.md)
