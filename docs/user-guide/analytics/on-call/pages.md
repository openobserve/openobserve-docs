---
title: On-Call Pages
metaTitle: "On-Call Pages: Acknowledge, Snooze, Escalate, Hand Off and Resolve in OpenObserve"
description: "Read an on-call page, acknowledge it, snooze it, escalate within the team, hand it to someone else, promote it to an incident and resolve it with a cause. Includes the pages list and recovery behavior."
---

# On-call pages

A **page** is the record of one alert firing being worked. It starts when an alert fires and routing picks a team, and it ends when somebody resolves it or the alert recovers. It records who was paged, on which channel, what they did, and what the AI found. This page explains what you see and what you can do.

:::note[Note]
On-call is available in OpenObserve Enterprise and Cloud editions and needs the **On-Call** feature in your license. For the full journey from setup to the first page, start with [On-Call](index.md).
:::

## Before you start

- A page opens when a scheduled or composite alert fires (or you use **Fire now**) and the organization has at least one team. A page can open without a team, as **Unrouted**, when no routing rule, alert team or default team owns the alert; nobody is paged then. The escalation ladder pages people only once a team owns the page, so create a team and route alerts to it. See [On-Call](index.md#set-up-end-to-end).
- To respond to a page you need one of: the **Editor** or **Admin** role (you can then work any team's page), or membership of the team that was paged (this includes a **Viewer**). You do not need to be on shift. A **Viewer** who is not on the paged team can read the page, but acknowledge, snooze, notes, escalate, hand off, promote and resolve are refused with HTTP 403. See [Permissions](index.md#permissions).

## The Pages list

Open **Reliability > On-Call > Pages**.

![Pages list with two ringing pages, the priority, team, firing count, escalation progress and who is on call now](images/pages-list.png)

- **Mine** shows pages you are responsible for. **Everyone** shows every page in the organization.
- Pages are grouped: **Ringing** (nobody has acknowledged), **Snoozed**, **Acknowledged** and **Resolved**.
- Use **Status**, the team filter, the priority filter, the **Filter by cause** control and the search box to narrow the list.
- Columns: **Priority**, **Name**, **Team**, **Incident**, **Escalation**, **Responder**, **On call now** and **Created**. A `×N` badge on the name is the number of times the alert has fired against this one page. Repeat firings join the open page; they do not open a new page and they do not restart the ladder.
- **Escalation** shows progress, for example `Paging step 1 of 3`, or a warning in orange or red such as `Step 3 of 3 reached nobody` or `Nobody is being paged`.
- Row actions at the right: acknowledge, resolve, and a menu with more. Tick rows to **acknowledge**, **snooze** or **resolve** several pages at once. Bulk resolve asks `Resolve N pages? This closes each record and stops further escalation.` A page with no team cannot be snoozed; hand it to a team first.

A page is in one of four states:

| State | Meaning |
|-------|---------|
| **Triggered** | A person or team is being paged, and nobody has taken it yet. |
| **Triaged** | An AI-only page: the agent investigated and recorded a verdict, and nobody was paged. See [AI triage](escalation-policies.md#ai-triage). |
| **Acknowledged** | Somebody has taken it. Paging has stopped. |
| **Resolved** | It is closed, either by a person or because the alert recovered. |

There is no separate state for a page nobody answered. When the ladder has run out of steps without an acknowledgement, the page stays **Triggered**, its header shows the label `Nobody answered`, and a banner reads `Nobody answered. Every step ran by <time>. Acknowledge to take it, or hand it off.`

## What a page looks like

Click a page to open it.

![Page detail with the Triggered state, an unacknowledged-for timer, the runbook and the on-call and routing details](images/page-detail.png)

*The red banner appears when email cannot be delivered; with working email it is absent. The alert here is named `oc_core_payments_errors`; the walkthrough in [On-Call](index.md#set-up-end-to-end) calls it `payments_errors`.*

### Header

The header shows the alert name, the team, when it opened and the progress of the ladder, for example `Payments on-call · opened 11:37 · Step 3 of 3 reached nobody`, followed by the state and the priority badge. The buttons are refresh, **Acknowledge**, **Resolve**, and a menu (⋮). The tabs are **Overview**, **Activity**, **Deliveries**, **Prior causes** and, once the AI agent has run, **AI report**.

### Banners and timers

- A red banner reads `Nobody has seen this page.` when nobody has acknowledged and it explains why, for example `All 2 deliveries to <addresses> failed. The ladder tries again in 2m 36s, but the messages are not landing.` with the likely cause. While a later step is still due, the banner has **Escalate** and **Check who can be reached**. When the ladder has finished, it says `Nothing is due to try again — the ladder has finished.` and only **Check who can be reached** remains.
- **Unacknowledged for** counts up until somebody acknowledges, then becomes **Acknowledged in** with the time it took.
- **Fired before** counts earlier firings of the same alert, for example `1 time`.

### Overview tab

- The analysis card: `Autobot is investigating` while the AI works, then its verdict, or `No AI analysis for this page` when AI triage is off or unavailable. A finished verdict shows a headline probable cause, a confidence badge such as `Medium confidence`, an evidence badge such as `Evidence: logs`, a **Next step** and a **Full report** link to the complete report, which is also on the **AI report** tab. See [What the AI produces](escalation-policies.md#what-the-ai-produces).
- **What fired**: the alert's condition, for example `service_name = 'payments-api' and level = 'error' · count >= 3 on payments_logs · every 1m over 10m`, and the alert's description.
- **Runbook**: opens the alert's **Runbook URL**. The copy button next to it copies the link. **Edit alert** opens the alert.
- **On-call details**: who is on call now for each rotation, with `unreached` badges where they cannot be reached, and the next handover.
- **Routing details**: why this team was paged (`Routed by service payments-api`), the team, the stream and the alert ID.

### Activity tab

The timeline of everything that happened. Each line has a time and, once the page has aged, the offset from when it opened, for example `11:42 · +5m`.

![Activity tab showing five paging attempts for step 1 and 2, then the acknowledgement](images/page-activity.png)

*Step 1 appears several times because every email in it failed and was sent again.*

- Paging lines read `Paged Priya Nair, Marcus Chen (step 1)` or `Couldn't reach Priya Nair, Marcus Chen (step 1)`. When every message of a step failed to send, the step is sent again (after about 30 seconds, then 1, 2 and 4 minutes), so the same step appears several times. A step that resolves to nobody (an empty rotation, or everyone on it away) is not retried.
- **Show system activity (N)** reveals the machine-generated entries that are hidden by default.
- The box at the bottom, `What did you find? What did you try?`, adds a note to the timeline. Write what you saw and did so the next responder does not start from zero.

### Deliveries tab

One line per person and channel: **Sent** or **Failed**, the channel (`Email`), and the time since the page opened. Under **Room posts — broadcasts, not pages** are chat or webhook posts, with the destination and template used.

![Deliveries tab with two failed emails and one posted webhook](images/page-deliveries.png)

*The emails show **Failed** when the deployment cannot send email. With working email they show **Sent**.*

### Prior causes tab

What the same alert turned out to be the last times it fired, grouped by cause, so you can start from the most likely explanation.

## Respond to a page

You can respond from the page, from the list row, from the email or text link, from a voice call ([On-call escalation](../incidents/on-call-escalation.md#acknowledge-resolve-or-escalate-from-a-call)), or from Slack or the mobile app if you use them.

### Acknowledge

Click **Acknowledge**. The page moves to **Acknowledged**, the toast reads `Acknowledged · paging stopped for <team>`, and no later step of the ladder fires. The acknowledgement also shows on the alert, or on the incident if the firing is part of one.

If you acknowledged by mistake, click **Unacknowledge**. It restarts paging the team at step 1.

The link in an email or text is valid for 24 hours by default.

### Snooze

Open the menu and choose a duration under **Snooze for**: `15 min`, `30 min`, `1 h` or `3 h`. The page stays open and unassigned, shows `Quiet until HH:MM — still unassigned`, and the ladder pauses. When the snooze ends, or when you click **Unsnooze**, the ladder continues from the step it paused on. A snooze cannot exceed 24 hours and cannot be applied to a resolved page.

![Page menu with snooze durations, Escalate, Hand off and Promote to incident](images/page-actions-menu.png)

### Escalate versus hand off

They sound alike and do different things.

| | **Escalate** | **Hand off** |
|-|--------------|--------------|
| Question | "I need more hands." | "This is not mine." |
| What it does | Pages the next step of this team's own policy now, instead of waiting for the delay. | Moves ownership to a person or to another team. |
| Who owns the page | You stay the owner. | The receiving person or team owns it. |
| Acknowledgement | Unchanged. | Cleared, so the page is open again until they acknowledge. |
| Paging | Next step of the same ladder. | A person is paged directly and the ladder starts again with that person as its first step; the team's own steps still climb past them at their usual delays if nobody acknowledges. A team is paged under its own rotation and policy, from step 1. |

**Escalate** is in the menu and on the red banner. If the policy has no further step, the button reads `Escalate · nobody left to page` and the toast says `Already at the last step of <team>'s policy`.

**Hand off** opens a drawer with **To a person** and **To another team**. A person must be a member of the page's team; to bring in somebody else, hand off to their team. A resolved page cannot be handed off. Choose the person or team, optionally add **Why (optional)**, and click **Hand off**. For a person the drawer states `They are paged and the page becomes theirs.` For a team: `Ownership moves. The receiving team is paged under their own rotation, and the acknowledgement is cleared so the page is open again.` A handed-off page is not finished until the new owner acknowledges.

![Hand this page off drawer with To a person selected](images/hand-off-drawer.png)

### Promote to incident

If the firing deserves an incident, choose **Promote to incident** in the menu. Optionally set an **Incident title** (empty reuses the page title) and a **Severity**, then confirm. The page stays open and keeps its ladder. A promotion can raise the severity but never lower what already woke somebody. See [Incident Management](../incidents/index.md).

### Resolve

Click **Resolve**. In the dialog, choose a **Cause** and optionally add a **Note**.

![Resolve this page dialog with the cause Dependency failure and a note](images/resolve-dialog.png)

| Cause |
|-------|
| Config change or deploy |
| Capacity or load |
| Dependency failure |
| Expected or maintenance |
| Noisy threshold |
| Data or ingestion issue |
| Genuine defect |
| Still unknown |

The cause is saved on the alert and shown in **Prior causes** the next time it fires, and you can filter the Pages list by it. A page that resolved itself when the alert recovered has no cause, because the cause is chosen at **Resolve**. The toast reads `Page resolved`, the state changes to **Resolved**, and the header shows `Resolved after <duration>`.

## When the alert recovers

You do not have to resolve a page when the problem goes away. When the alert stops firing, its open page, acknowledged or not, resolves itself with the entry `Alert stopped firing — resolved automatically`, and the ladder stops.

Two refinements:

- **Flap dampening.** If the alert fires again within `O2_ONCALL_FLAP_DAMPENING_SECS` (300 seconds by default) of a page closing, the new firing is noted on the closed page instead of paging again.
- **Recovery gate.** When an incident's impact spans other teams, those teams get their own page and a **Confirm recovery** action. The owning page closes once each impacted team has confirmed, or after `O2_ONCALL_RECOVERY_GATE_SECS` (12 hours by default). The cross-team case has not been checked in a running build: see [Known limits of this guide](index.md#known-limits-of-this-guide).

## Causes and history

- The **Prior causes** tab and the **Fired before** counter show how often the same alert fired and what it turned out to be.
- The **Filter by cause** control on the Pages list narrows to a cause. Pages that resolved automatically carry no cause, so they are not counted when you filter by a cause.
- A page and its timeline are kept 90 days after it closes by default. See [Limits](index.md#limits).
- The product records a per-cause summary (the "what keeps breaking us" view) through the API, but no screen shows it yet. To count how often a cause occurs, open the Pages list, use **Filter by cause** to pick that cause, keep **Status** on **All** so closed pages are shown, and count the rows. Repeat for each cause you care about.

## My on-call

**Reliability > On-Call > My on-call** lists your shifts and pages. See [My on-call](teams-and-schedules.md#my-on-call).

## Troubleshooting

Problems that apply to the whole feature (`Nobody has seen this page` with failed deliveries, **Unrouted** pages, `Step 5 of 3 reached nobody`, `No AI analysis for this page`, no page at all) are in the one list at [On-Call troubleshooting](index.md#troubleshooting). These are specific to responding to a page:

| Symptom | Cause | Fix |
|---------|-------|-----|
| **Unacknowledge** is refused | The alert was deleted. | The toast says `Can't unacknowledge: this page's alert was deleted`. |
| A snooze is refused | The page has no team, or is already resolved. | Hand a teamless page to a team first. A resolved page cannot be snoozed. |
| Resolve finished but the page opened again | The alert fired again after the dampening window. | A new page opens for a new firing. |
| Acknowledge, snooze, notes, escalate, hand off or resolve is refused with 403 | You are a Viewer and not a member of the paged team. The message reads `You need edit access to this alert, or to be on call for it, to <action> it`. | Ask an Editor or Admin, or ask to be added to the team. See [Permissions](index.md#permissions). |
| Hand off to a person is refused | The person is not a member of the page's team, or the page is already resolved. | Add them to the team, or hand off to their team. |

## Limits

- Snooze: 1 minute to 24 hours.
- The acknowledge link: 24 hours by default.
- Page history: 90 days after closing by default.

## Frequently asked questions

:::accordion[What is the difference between Acknowledge and Resolve?]
Acknowledge says "I have this" and stops paging, but the page stays open. Resolve closes it, records the cause and stops everything. See [Acknowledge](#acknowledge) and [Resolve](#resolve).
:::

:::accordion[Will my acknowledgement stop the alert?]
No. It stops the page. The alert keeps evaluating, and a recovering alert resolves its own page. See [When the alert recovers](#when-the-alert-recovers).
:::

:::accordion[I escalated, but the page still belongs to me. Why?]
That is intended. Escalate asks for more hands from your own team; hand off moves ownership. See [Escalate versus hand off](#escalate-versus-hand-off).
:::

:::accordion[Why does a page show the same step several times?]
When every message of a step failed to send, the step is sent again (after about 30 seconds, then 1, 2 and 4 minutes, up to 4 retries) while later steps still fire on their own schedule. See [Activity tab](#activity-tab).
:::

:::accordion[Can I test what a page looks like without a real incident?]
Yes. Use **Fire now** on an alert for a real page, or **Send a test page** for a message without a record. See [Test it end to end](index.md#test-it-end-to-end).
:::

## Related

- [On-Call](index.md): the end-to-end walkthrough.
- [Teams and schedules](teams-and-schedules.md), [Escalation policies](escalation-policies.md) and [Routing](routing.md).
- [On-call escalation](../incidents/on-call-escalation.md): voice keys, SMS and phone setup.
- [Incident Management](../incidents/index.md) and [External alert sources](../incidents/external-alert-sources.md).
