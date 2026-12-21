---
title: Blocked Organizations
metaTitle: Blocked organizations in OpenObserve Cloud
description: What happens to an OpenObserve Cloud organization that the platform operator has blocked: refused requests, selector behavior, sign-in, and who to contact.
---

# Blocked Organizations

A blocked organization is suspended with its data kept. It accepts no ingestion, no queries and no sign-ins into it, on every node, until the block is lifted. It is not the same as deleting an organization, which removes the data after a grace period. See [Organization Deletion](organization-deletion.md).

:::info[Availability]
Blocking exists on **OpenObserve Cloud** only. Self-hosted Enterprise and open source builds have no blocked state.
:::

Blocking is done by the platform operator, not by an organization's own administrators. If your organization is blocked, contact support.

## What the organization's users see

- Every API and UI request into the organization is refused with `403 Organization is blocked`. This includes ingestion through the JSON, OTLP and other endpoints, and the HEC-compatible and agent-compatible intake endpoints. A search, a stream list or any other call gets the same answer.
- On Cloud, the organization disappears from the organization selector, like an organization that is being deleted. Pending invitations to it are hidden too.
- A user who belongs to other organizations signs in as usual and lands in one of those.
- With single sign-on, a user whose **only** organizations are blocked, and who has no pending invitation, is refused at sign-in with `Organization is blocked`, and no new default organization is created for them.
- Scheduled alerts, reports and scheduled pipelines (derived streams) are not run while the organization is blocked. Their runs are parked and rechecked an hour later. Other background jobs that check the organization's status, such as scheduled synthetic checks and anomaly detection, skip it too.

## After the block is lifted

The operator lifts the block; an organization's own administrators cannot. The change is sent to every node, so for a short time a request can still get `403 Organization is blocked` from a node that has not picked it up yet. Retry after a minute. If it keeps failing, contact support.

Scheduled alerts, reports and scheduled pipelines that were parked during the block start again on their next check, which can take up to one hour after the unblock.

A deleted organization answers the same way with `Organization is deleted`.

## Related pages

- [Organization Deletion](organization-deletion.md)
- [Organizations](organizations.md)
- [Quotas](quotas/quotas.md)
