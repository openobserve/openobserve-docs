---
title: Support Matrix
metaTitle: OpenObserve Terraform, Operator and CLI Support Matrix
description: "Which OpenObserve objects o2-terraform, the o2-k8s-operator Kubernetes operator and the o2 CLI each create, update and delete, side by side."
keywords: openobserve terraform provider, openobserve kubernetes operator, o2 cli, observability as code, support matrix
---
# Support matrix

OpenObserve offers three tools for managing its objects as code:

- **[o2-terraform](https://github.com/openobserve/terraform-provider-openobserve)**: the Terraform (and Pulumi) provider.
- **[o2-k8s-operator](https://github.com/openobserve/o2-k8s-operator)**: the Kubernetes operator, with one custom resource per object.
- **[o2-cli](https://github.com/openobserve/o2-cli)**: the `o2` command line. It reads raw API JSON and the operator's custom-resource YAML.

This page shows which objects each tool manages. It is the same in all three repositories, as of o2-terraform 1.11.1, o2-k8s-operator 2.1.0 and o2-cli 2.1.0.

✅ means the tool creates, updates and deletes the object. 🔎 means it only reads the object. ❌ means it does not.

## Managed objects

| Area | Object | o2-terraform | o2-k8s-operator | o2-cli |
|---|---|---|---|---|
| Alerting | Alert | ✅ `openobserve_alert` | ✅ `Alert` | ✅ `o2 alert` |
| | Alert template | ✅ `openobserve_alert_template` | ✅ `AlertTemplate` | ✅ `o2 template` |
| | Alert destination (HTTP, email, SNS) | ✅ `openobserve_alert_destination` | ✅ `Destination` | ✅ `o2 destination` |
| | Composite alert | ✅ `openobserve_composite_alert` | ✅ `CompositeAlert` | ✅ `o2 alert composite` |
| | Anomaly alert | ✅ `openobserve_anomaly_alert` | ✅ `AnomalyAlert` | ✅ `o2 anomaly-alert` |
| | SLO | ✅ `openobserve_slo` | ✅ `SLO` | ✅ `o2 slo` |
| | Downtime | ✅ `openobserve_downtime` | ✅ `Downtime` | ✅ `o2 downtime` |
| | Alert calibration config | ✅ `openobserve_alert_calibration_config` | ✅ `AlertCalibrationConfig` ¹ | ✅ `o2 alert calibration` |
| Data | Stream | ✅ `openobserve_stream` | ✅ `Stream` | ✅ `o2 stream` |
| | Function | ✅ `openobserve_function` | ✅ `Function` | ✅ `o2 function` |
| | Pipeline | ✅ `openobserve_pipeline` | ✅ `Pipeline` | ✅ `o2 pipeline` |
| | Pipeline destination ⁴ | ✅ `openobserve_pipeline_destination` | ✅ `Destination` (`type: http` with `destinationTypeName`) | ✅ `o2 destination` |
| | Regex pattern | ✅ `openobserve_regex_pattern` | ✅ `RegexPattern` | ✅ `o2 regex-pattern` |
| | Stream pattern association | ✅ `openobserve_stream_pattern_association` | ✅ `StreamPatternAssociation` | ✅ `o2 regex-pattern associate` |
| Dashboards | Dashboard | ✅ `openobserve_dashboard` | ✅ `Dashboard` | ✅ `o2 dashboard` |
| | Folder | ✅ `openobserve_folder` | ✅ `Folder` | ✅ `o2 folder` |
| | Saved view | ✅ `openobserve_saved_view` | ✅ `SavedView` | ✅ `o2 saved-view` |
| | Report | ✅ `openobserve_report` | ❌ | ✅ `o2 report` |
| Synthetics | Synthetic check | ✅ `openobserve_synthetic` | ✅ `Synthetic` | ✅ `o2 synthetic` |
| | Status page | ✅ `openobserve_status_page` | ✅ `StatusPage` | 🔎 `o2 status-page` ⁶ |
| | Status page domain ⁵ | ✅ `openobserve_status_page_domain` | ✅ `StatusPageDomain` | 🔎 `o2 status-page domain` ⁶ |
| On-call and incidents | On-call team | ✅ `openobserve_oncall_team` | ✅ `OncallTeam` | ✅ `o2 oncall team` |
| | Team members, channel, schedule and escalation policy | ✅ four resources ² | ✅ fields of `OncallTeam` | ✅ `o2 oncall member`, `channel`, `schedule`, `policy` |
| | Ownership rule | ✅ `openobserve_oncall_ownership_rule` | ✅ `OncallOwnershipRule` | ✅ `o2 oncall ownership` |
| | Routing config | ✅ `openobserve_oncall_routing_config` | ✅ `OncallRoutingConfig` ¹ | ✅ `o2 oncall routing` |
| | Incident integration | ✅ `openobserve_incident_integration` | ✅ `IncidentIntegration` | ✅ `o2 incident-integration` |
| Fleet | Fleet | ✅ `openobserve_fleet` | ✅ `Fleet` ¹ | ✅ `o2 fleet` |
| | Fleet config | ✅ `openobserve_fleet_config` | ✅ `FleetConfig` ¹ | ✅ `o2 fleet config` |
| | Fleet settings | ✅ `openobserve_fleet_settings` | ✅ `FleetSettings` ¹ | ✅ `o2 fleet settings` |
| | Fleet token | ✅ `openobserve_fleet_token` | ✅ `FleetToken` ¹ | ✅ `o2 fleet token` |
| Identity and organization | Ingestion token | ✅ `openobserve_ingestion_token` | ✅ `IngestionToken` ³ | ✅ `o2 ingestion-token` |
| | Service account | ✅ `openobserve_service_account` | ✅ `OpenObserveServiceAccount` ³ | ✅ `o2 service-account` |
| | Role | ✅ `openobserve_role` | ✅ `OpenObserveRole` ³ | ✅ `o2 role` |
| | Group | ✅ `openobserve_group` | ✅ `OpenObserveGroup` ³ | ✅ `o2 group` |
| | Organization settings | ✅ `openobserve_org_settings` | ✅ `OrgSettings` ¹ | ✅ `o2 org-settings` |
| | User | ✅ `openobserve_user` | ❌ | ✅ `o2 user` |
| | Organization | ✅ `openobserve_organization` | ❌ | ✅ `o2 organization` |
| | Cipher key | ✅ `openobserve_cipher_key` | ❌ | ✅ `o2 cipher-key` |
| | Password policy | ✅ `openobserve_password_policy` | ❌ | ✅ `o2 password-policy` |

1. An org-wide kind. It is off until a cluster admin turns it on (`O2_ENABLE_ORG_KINDS`, Helm `config.orgKinds`) and the owner of a `Config`'s credentials allows it with the `openobserve.ai/org-wide-kinds` annotation.
2. `openobserve_oncall_team_member`, `openobserve_oncall_team_channel`, `openobserve_oncall_schedule` and `openobserve_oncall_escalation_policy`.
3. An identity kind. It is off until a cluster admin turns it on (`O2_ENABLE_IDENTITY_KINDS`, Helm `config.identityKinds`) and the `Config`'s owner allows it with the same annotation (value `identity`).
4. Enterprise or Cloud only: an open source server refuses pipeline destinations.
5. Enterprise or Cloud only, with custom domains switched on in the server.
6. Read only in o2-cli: `o2 status-page list`, `get` and `o2 export`; for domains, `list` and `verify`. It does not create, update, delete, apply or diff status pages or their domains; manage them with the operator or o2-terraform.

## Reading without managing

- **o2-terraform**: data sources look up existing objects. For example `openobserve_stream`, `openobserve_users`, `openobserve_rum_token`, `openobserve_synthetic_locations` and `openobserve_oncall_schedule_presets`.
- **o2-cli**: `get` and `list` cover every object above. It also has `o2 rum-token get`, `o2 synthetic locations`, `o2 resources list` and `o2 status`.
- **o2-k8s-operator**: there are no lookups. The org-wide kinds have an `Observe` management policy that only reads: it records the server's values in the resource's status and writes nothing.

## Only in one tool

- **o2-k8s-operator**:
  - `PrometheusRuleBinding` turns Prometheus rule resources into OpenObserve alerts.
  - `Config` holds the connection and its credentials.
  - Drift correction, adoption of existing objects (`spec.adopt`), and admission webhooks that validate a resource before anything is sent.
- **o2-cli**:
  - `o2 export`, `o2 apply` and `o2 diff` across every kind, in raw JSON or the operator's YAML; status pages are exported only, never applied or diffed.
  - `o2 alert import-prometheus`, `export-prometheus` and `generate-k8s`, and `o2 promrule`.
  - `o2 ratelimit` for rate-limit rules.
- **o2-terraform**: plan, state and import, and use from Pulumi through the Terraform bridge.

## Not yet supported

- **Users, organizations, cipher keys, password policies and reports:** o2-terraform and o2-cli manage these. The operator does not, because they are administrator-level objects.

## On this site

- [Kubernetes operator](o2-k8s-operator/o2-operator-overview.md) and its [resources](o2-k8s-operator/o2-operator-features.md)
- [o2 CLI](o2-cli/o2-cli.md)
