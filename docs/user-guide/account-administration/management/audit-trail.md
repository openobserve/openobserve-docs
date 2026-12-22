---
title: Audit trail
metaTitle: Audit Trail in OpenObserve
description: Track all non-ingestion API activity in OpenObserve Enterprise using Audit Trail, with logs sent to a stream for dashboards and alerting.
---

# Audit Trail

:::info[Availability]
This feature is available in Enterprise Edition and Cloud. Not available in Open Source.
:::
    
## What is audit trail?
Audit Trail records user actions across all organizations in OpenObserve. It captures non-ingestion API calls and helps you monitor activity and improve security.

:::note[Who can access]
All Enterprise Edition users with access to the `_meta` organization can use Audit Trail.
:::

:::note[Where to find it]
Audit events are published into the `audit` stream under the `_meta` organization.
:::

## Configuration
| Environment Variable        | Description                                                      | Default |
| --------------------------- | ---------------------------------------------------------------- | ------- |
| `O2_AUDIT_ENABLED`          | Enables audit logging. On by default; set to `false` to opt out | `true`  |
| `O2_AUDIT_BATCH_SIZE`       | Number of audit records to batch before publishing               | `500`   |
| `O2_AUDIT_PUBLISH_INTERVAL` | Interval in seconds after which unpublished audits are published | `600`   |


## How it works
When audit logging is enabled (the default; controlled by `O2_AUDIT_ENABLED`), OpenObserve collects details, including request bodies with credential fields redacted, of every non-ingestion API call made by users across all organizations. These events are stored temporarily in memory. Once the number of events reaches the batch size or the publish interval is reached, they are sent to the `audit` stream in the `_meta` organization. From there, you can view, query, or use them in dashboards and alerts.

:::note[Example]
The following example shows a captured audit event from the `audit` stream:
:::
  ![audit-trail](../../../images/audit-trail-v2.png)

:::note[Use cases]
Because audit events are stored in a log stream, you can:

- Build dashboards to track user activity
- Configure alerts to detect unusual trends
:::

## Records that deserve a closer look

Two kinds of records answer security questions directly:

- **Reads of original values.** When root or a user with the **Logs Unredacted Data** permission searches a stream that has query-time redaction patterns, OpenObserve writes one record per stream with `http_path` set to `search/unredacted`, the stream in `target` (for example `logs/pii_demo`), the SQL in `http_body` and the user in `user_email`. Redacted reads write none. See [Audit who read unredacted data](sensitive-data-redaction.md#audit-who-read-unredacted-data).
- **Secret store changes.** Calls to the [secret](secrets.md) and external vault routes are recorded like any other non-ingestion API call, and so are reads of the list. Each record carries the email of the user in `user_email`. Query `audit` for an `http_path` that starts with the organization name and `/secrets`, for example `default/secrets` or `default/secrets/backends`. `http_body` holds `[REDACTED: secret write]`. The value and the credential are never part of the record. See [Find who changed a secret](secrets.md#find-who-changed-a-secret) for the query.
- **Secret use.** Each time OpenObserve reads a secret to send a request, it writes a record with `user_email` `system` and `http_path` `secret.fetch`. `http_body` holds the secret id, the feature that used it and the outcome, never the value. See [Find who used a secret](secrets.md#find-who-used-a-secret).
