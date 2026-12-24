---
title: Telemetry
description: Learn what anonymized telemetry data OpenObserve collects, how it’s used to improve the product, and how to disable or request deletion at any time.
---

# Telemetry

## Why do you collect telemetry data?
We collect anonymized data from users in order to understand OpenObserve's usage and improve OpenObserve. This can be deactivated at any time, and any data that has already been collected can be deleted on request. Please send an email to admin+privacy@zinclabs.io to request deletion of the anonymized data. 

## What tools do OpenObserve uses to collect and visualize data?
OpenObserve sends usage events in the Segment format to the endpoint set by `ZO_TELEMETRY_URL` (default `https://e1.zinclabs.dev`), identified only by a random instance ID. We then feed that data into Amplitude, a tool for graphing and highlighting data, so that we can build visualizations according to our needs.

## What Telemetry data is being collected?

| Metric                    |   Description                         | Example               |
|---------------------------|---------------------------------------|-----------------------|
| instance_id               | Unique installation id                | 7043454519337943041   |
| num_org                   | Total count of organizations          | 3                     |
| num_streams               | Total count of all streams            | 10                    |
| num_users                 | Total count of all users              | 10                    |
| num_service_accounts      | Count of service accounts             | 2                     |
| num_logs_streams          | Count of logs streams                 | 6                     |
| num_metrics_streams       | Count of metrics streams              | 4                     |
| num_traces_streams        | Count of traces streams               | 1                     |
| num_user_streams          | Count of streams, without the ones OpenObserve creates for itself | 8 |
| num_dashboards            | Count of dashboards                   | 5                     |
| streams_total_size_mb     | Storage size of all streams (in MB)   | 6000                  |
| streams_compressed_size_mb | Compressed size of all streams (in MB) | 60                  |
| logs_orig_size, metrics_orig_size, traces_orig_size | Original size per stream type (in MB) | 4000 |
| logs_compressed_size, metrics_compressed_size, traces_compressed_size | Compressed size per stream type (in MB) | 40 |
| num_query_functions       | Count of query functions              | 10                    |
| real_time_alerts          | Count of real-time alerts             | 3                     |
| scheduled_alerts          | Count of scheduled alerts             | 2                     |
| is_local_mode             | Is local mode deployment              | true/false            |
| local_mode_storage        | Storage type used for local mode      | disk/s3               |
| is_HA_mode                | Is Highly available deployment        | true/false            |
| number_of_nodes           | Count of nodes in HA deployment       | 4                     |
| node_role                 | Role of the node that sent the event  | querier               |
| querier_nodes, ingester_nodes | Count of querier and ingester nodes | 2                  |
| os                        | Running operating system              | Linux                 |
| os_release                | OS release                            | 5.10.161+             |
| zo_version                | Version of OpenObserve being used     | 0.1.7                 |
| deployment_type           | Open source or enterprise build       | open_source           |
| meta_store                | Metadata store in use                 | sqlite                |
| cluster_coordinator       | Cluster coordinator in use            | nats                  |
| cpu_count                 | CPUs available to OpenObserve (the container limit, if one is set) | 4 |
| total_memory              | Memory available to OpenObserve, in bytes (the container limit, if one is set) | 8589934592 |
| time_zone                 | UTC offset of timezone                | 0                     |
| host_name                 | Instance name (`ZO_INSTANCE_NAME`)    | ziox-router-6f9c6c549f|


### Which features are used

The heartbeat also carries the fields below. They are only numbers and true/false values, never names or content. OpenObserve counts them about once a day for the whole installation and sends the same values with each heartbeat until the next count. A field is left out when it could not be counted.

Fields that end in `_24h` cover the 24 hours before the count.

| Metric | Description | Example |
|---|---|---|
| num_logs_streams_active_24h, num_metrics_streams_active_24h, num_traces_streams_active_24h | Count of streams of each type with data from the last 24 hours, without the ones OpenObserve creates for itself | 5 |
| logs_ingested_mb_24h, metrics_ingested_mb_24h, traces_ingested_mb_24h | Uncompressed size of the data ingested per stream type (in MB), over 24 complete hours that end at least an hour before the count | 350 |
| num_rum_orgs_active_24h, num_session_replay_orgs_active_24h | Count of organizations with RUM data and with session replays from the last 24 hours | 1 |
| num_rum_funnels, num_rum_named_events | Count of product analytics funnels and named events | 2 |
| num_public_dashboards | Count of published public dashboard links | 1 |
| num_composite_alerts | Count of composite alerts | 2 |
| num_alert_runs_24h, num_alert_run_errors_24h, num_alert_firings_24h | Count of scheduled alert runs, of the runs that failed, and of alert firings | 288 |
| num_scheduled_pipelines, num_realtime_pipelines | Count of scheduled and real-time pipelines | 3 |
| num_pipeline_runs_24h, num_pipeline_run_errors_24h | Count of scheduled pipeline runs, and of the runs that failed | 96 |
| num_reports, num_report_runs_24h, num_report_run_errors_24h | Count of reports, of their runs, and of the runs that failed | 1 |
| num_slos, num_slo_runs_24h, num_slo_run_errors_24h | Count of SLOs, of their runs, and of the runs that failed | 4 |
| num_synthetics_checks, num_synthetics_runs_24h | Count of synthetics checks, and of their runs in each location | 2 |
| num_status_pages | Count of status pages | 1 |
| mcp_enabled | Is the MCP server turned on | true/false |

Enterprise builds also send:

| Metric | Description | Example |
|---|---|---|
| sso_enabled, rbac_enabled | Is SSO or RBAC turned on | true/false |
| num_external_users | Count of users created by SSO or LDAP | 20 |
| num_anomaly_detections | Count of anomaly detection configurations | 2 |
| incidents_enabled, num_incidents_24h | Are incidents available, and count of incidents opened | 3 |
| oncall_enabled, num_oncall_teams, num_oncall_schedules, num_oncall_pages_24h | Is on-call available, and count of teams, schedules and pages opened | 2 |
| autobot_enabled, num_ai_toolsets, num_ai_chats_24h | Is the AI assistant available, and count of toolsets and of chats started. The chat count is sent only when chats are saved | 6 |
| autoinvestigate_enabled, num_autoinvestigate_system_runs_24h, num_autoinvestigate_person_runs_24h | Is AutoInvestigate available, and count of investigations started by the system and by a person | 4 |
| autoresolve_enabled, num_autoresolves | Is AutoResolve available, and count of saved AutoResolves | 1 |
| num_autoresolve_person_runs_24h, num_autoresolve_alert_runs_24h | Count of AutoResolve runs started by a person and by an alert. A run a person starts from an incident counts as started by a person | 2 |
| autoobserve_enabled | Is AutoObserve available | true/false |
| num_autoobserve_orgs_advise, num_autoobserve_orgs_ask, num_autoobserve_orgs_auto, num_autoobserve_orgs_full | Count of organizations that chose each AutoObserve mode | 1 |

Note: This list may change upon new releases as new features are added.

## How do I disable telemetry collection

Set the environment variable `ZO_TELEMETRY=false` to disable telemetry collection. The default is `true`.

