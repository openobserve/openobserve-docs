---
title: On-Call
metaTitle: "On-Call: Teams, Schedules, Escalation and Pages in OpenObserve"
description: "Wake the right person when an alert fires. Set up on-call teams, rotations, escalation policies and routing, then acknowledge, escalate and resolve pages, with AI triage on every page."
---

# On-Call

On-call turns a firing alert into a **page** that reaches the person who is on call for the team that owns the service, and keeps paging up an **escalation ladder** until somebody acknowledges. You define who is on call and when, how long to wait before paging the next person, and which alerts belong to which team. OpenObserve does the rest and records everything it did on the page.

:::note[Note]
On-call is available in OpenObserve Enterprise and Cloud editions. It is in **beta**: you can use it today, and its screens and behavior may still change. The menu entries are marked **BETA**. It needs the **On-Call** feature in your license, and on self-hosted Enterprise your operator controls it with `O2_ONCALL_ENABLED`, which is `true` by default in current releases. See [Before you start](#before-you-start) and [Configure](#configure).
:::

On this page:

- [Words used in this guide](#words-used-in-this-guide), [What on-call does](#what-on-call-does) and [When to keep an external pager](#when-to-keep-an-external-pager)
- [Before you start](#before-you-start): edition and license, email, users, AI triage
- [Set up end to end](#set-up-end-to-end): team, policy, routing, a check that setup works, the alert, the page
- [Test it end to end](#test-it-end-to-end) and [Evaluate the result](#evaluate-the-result)
- [Permissions](#permissions), [Configure](#configure), [Troubleshooting](#troubleshooting), [Limits](#limits) and [Frequently asked questions](#frequently-asked-questions)
- [Known limits of this guide](#known-limits-of-this-guide)

## Words used in this guide

| Term | Meaning |
|------|---------|
| **Team** | A group of people with a timezone, one or more rotations, an escalation policy and routing rules. |
| **Rotation** | A repeating shift pattern over the team's members. A new team gets a **Primary** and, optionally, a **Secondary** rotation. |
| **Seat** | A position on a team's schedule: **Primary** or **Secondary**. "Whoever is on call in Primary" means the person holding the Primary seat right now. |
| **Cover** | A one-off replacement or swap for a stretch of one rotation. |
| **Away** | A person marked unavailable across every team in the organization. Their shifts pass to the next person. |
| **Priority** | **P1** (most urgent) to **P5** (least urgent), set on the alert. It selects which ladder runs. |
| **Escalation policy** | Per priority: the steps to page, the delay between steps, the channels, and the AI triage mode. |
| **Ladder** and **step** | The ordered steps of a policy for one priority. Step 1 pages first. If nobody acknowledges, the next step pages after its wait, and so on. |
| **Routing rule** | "When an alert's dimensions match these conditions, page this team." The rule editor calls the team picker **Wake**: "Wake Payments on-call" means "page that team". |
| **Page** | The record of one alert firing being worked: who was paged, who answered, what was done, and why. |
| **Ringing** | A page that has gone out and that nobody has acknowledged yet. The Pages list groups these under **Ringing**. |
| **Needs attention** | A bar at the top of a team page that lists problems that would stop a page from reaching anybody, such as no email transport or a gap in the schedule. |
| **Per** | A field on the alert form that splits the results by a field (for example per service) so that each group is routed and paged on its own. **No grouping** is the default. |
| **Triage** | The built-in AI agent investigating a page and recording a verdict. See [AI triage](escalation-policies.md#ai-triage). |

## What on-call does

When an alert fires, OpenObserve follows this path:

1. **The alert fires.** Three things open a page: a **scheduled** alert firing, a **composite** alert firing, and **Fire now** on any alert. A **real-time** alert never opens a page, so build paging alerts as scheduled or composite alerts. The alert does not need a destination and does not need an on-call setting, as long as on-call is enabled for the deployment and the organization has at least one team. An organization with no teams opens no page at all.
2. **Routing picks a team.** The alert's own **On-Call Team**, if set, wins. Otherwise your **routing rules** match the alert's service, host, cluster or other dimensions to a team. Otherwise the **default team** is paged. If none applies, the page opens with no team and nobody is paged. See [Routing](routing.md).
3. **The team's escalation policy picks who and how.** The alert's **Priority** (P1 to P5) selects a ladder of steps. Each step names who to page and how long to wait before the next one. See [Escalation policies](escalation-policies.md).
4. **The schedule decides who is "on call".** A step such as "Whoever is on call in Primary" is resolved at the moment it runs, using the team's rotations, covers and absences. See [Teams and schedules](teams-and-schedules.md).
5. **A page opens.** People are paged by email, SMS, voice call, a chat or webhook destination, or the mobile app, depending on the policy. The page records every attempt.
6. **A person responds.** They acknowledge, snooze, escalate, hand off, or resolve. If the alert recovers on its own, the page resolves itself. See [Pages](pages.md).
7. **AI triage looks at the page.** The built-in AutoInvestigate agent can investigate every page, and for lower priorities can hold, quiet, or raise the page. See [AI triage](escalation-policies.md#ai-triage).

If incident correlation takes a firing (incidents are on and the firing joins an incident), the page is opened for that incident instead of for the alert, and the page shows the incident in its **Incident** column. See [Incident Management](../incidents/index.md).

The on-call screens live under **Reliability > On-Call**:

| Entry | What it shows |
|-------|---------------|
| **Pages** | Every page in the organization, with **Mine** and **Everyone** views. On an organization with no teams it shows a five-step setup checklist. |
| **Teams** | The list of teams. Open a team to see its Overview, Schedule, Escalation Policies, Routing and Members tabs. |
| **Routing** | Organization-wide routing rules, the **Unrouted rules** queue, **Test routing** and the default team. |
| **My on-call** | Your own shifts, how you can be reached, paging history, and the **I'm away** button. |

## When to keep an external pager

On-call replaces a separate paging tool only when its limits suit you. Keep an external pager, or run one next to it, when any of these applies:

- **Your paging alerts must stay real-time alerts.** A real-time alert never opens a page. Only scheduled alerts, composite alerts and **Fire now** do, so rebuild the alert as a scheduled one if you can, and keep the pager if you cannot. Alerts that start outside OpenObserve can page through [External alert sources](../incidents/external-alert-sources.md).
- **Responders are not users of the organization.** A team can only contain members of the organization, so each responder needs a user account in it. People who must be paged but cannot have an account need another route.
- **You need to be paged when OpenObserve itself is down.** OpenObserve opens and sends the pages, through its own email transport and, for SMS and voice, through a phone provider you connect. If OpenObserve or those providers are unavailable, no page goes out. Keep an independent path for that case.
- **You need a channel that is not on the list.** Pages go out by email, SMS, voice call, a chat or webhook destination, Slack and the mobile app. A step pages every person on every channel enabled for the priority.

If none of these applies, start with the walkthrough below. It is safe to keep your current pager running next to on-call while you evaluate it.

## Before you start

- **Edition and license.** OpenObserve **Enterprise** or **Cloud**, and the **On-Call** feature in your license. If **Reliability > On-Call** is missing from the menu, ask your operator to confirm `O2_ONCALL_ENABLED=true`. If the entries are there but the screens are locked and say the feature is not included in your license, your license does not include On-Call: see [License](../../account-administration/management/lincense.md) and the [Troubleshooting](#troubleshooting) table. Alerts that fire without the license feature record `not paged: On-Call is not included in your license` in their delivery error, and nobody is paged.
- **Users.** Users in the organization for everyone who will be on call. A team can only contain members of the organization. See [Users](../../account-administration/identity-and-access-management/role-based-access-control.md#users).
- **Email delivery.** Pages go out by email through the deployment's SMTP transport (`ZO_SMTP_ENABLED`, `ZO_SMTP_HOST`, `ZO_SMTP_FROM_EMAIL` and related variables; see [Environment variables](../../../administration/configuration/environment-variables.md)). Member addresses must be real, deliverable mailboxes. Addresses on reserved domains (`example.com`, `example.net`, `example.org`, and anything ending in `.example`, `.invalid`, `.test`, `.local` or `localhost`) are never paged. Without SMTP you can still set everything up and test it, but every email page fails and the product tells you so (see [Troubleshooting](#troubleshooting)).
  - **Self-hosted Enterprise:** your operator sets the SMTP variables on the deployment.
  - **OpenObserve Cloud:** the deployment is run for you, and these pages do not say whether on-call email is already switched on for your organization. Do not assume it is. Check it in the walkthrough: the **Needs attention** bar in step 1 and **Send a test page** in step 4 tell you. If either reports `This deployment cannot send email`, ask OpenObserve support about email for your organization, and meanwhile add a **Chat / webhook** or Slack channel to the policy so pages still reach someone (see [Escalation policies](escalation-policies.md#delivery)).
- **Role.** The **Admin** or **Editor** role to change teams, schedules, policies and routing, and to use **Send a test page** and **Cover a shift**. A **Viewer** can read everything and use **Test routing**, and can respond to pages of a team they belong to. See [Permissions](#permissions).
- **Optional: SMS, voice, mobile app and Slack.** A phone provider for SMS and voice pages ([On-call escalation](../incidents/on-call-escalation.md)), the OpenObserve mobile app for push pages, and a Slack connection for Slack pages.
- **Optional: AI triage.** AI triage investigates pages and records a verdict on each. It runs only when all of these are in place:
  - The **AI assistant** feature is in your license, and `O2_AI_ENABLED` is `true` (the default).
  - An AI agent is configured for the deployment: the AutoInvestigate service (`o2-sre-agent`) is deployed and `O2_AGENT_URL` points to it. See [AutoInvestigate setup](../../../enterprise-setup/sre-agent.md). On a Helm deployment the chart fills `O2_AGENT_URL` in.
  - `O2_INCIDENTS_RCA_ENABLED` is `true` (the default). For a page opened for an incident, incidents must also be enabled (`O2_INCIDENTS_ENABLED`, the default) and included in your license.
  - The team's AI triage switch is on (the default). See [AI triage](escalation-policies.md#ai-triage).

  The license details are on the **License** page under **Settings** in the `_meta` organization (see [License](../../account-administration/management/lincense.md)). Without AI triage, pages still work and show `No AI analysis for this page`.

## Set up end to end

This walkthrough takes about 20 minutes and uses a fake service called `payments-api`. At the end, a real alert opens a real page. Replace the example people and names with your own.

You need three or more organization users, each with a mailbox you can read. The example uses `priya.nair@acme-demo.dev`, `marcus.chen@acme-demo.dev` and `elena.sosa@acme-demo.dev`. The domain `acme-demo.dev` is made up and has no mailboxes: OpenObserve will try to send to those addresses, and your mail server will bounce them or accept and drop them, so the emails will fail delivery. Use your own users' addresses to receive the pages.

If the users do not exist yet, an **Admin** creates them. On self-hosted Enterprise go to **IAM > Users**, click **New user**, enter the email address, pick a role (any role works for a team member) and click **Save**; a new user is asked for a password, first name and last name. On Cloud click **Invite members**, enter the addresses and click **Send invites**. See [Users](../../account-administration/identity-and-access-management/role-based-access-control.md#users).

### Step 1: Create the team and its rotation

1. Go to **Reliability > On-Call > Teams** and click **New team** (on an empty list the button reads **Create a team**). The Teams list is described under [The Teams list](teams-and-schedules.md#the-teams-list).
2. Fill in the **Add team** drawer:

   | Field | Value in the example | Notes |
   |-------|---------------------|-------|
   | **Name** | `Payments on-call` | Required, up to 200 characters. |
   | **Timezone** | `Europe/London` | Required. Defaults to your browser's timezone. Shift times and the schedule are shown in this timezone. |
   | **Description** | `Payments API and checkout` | Optional. |
   | **Members** | Priya, Marcus, Elena | Required, at least one. The order is the order people take the shift. The **first** person on the list is on call from the moment you create the team. **Add everyone in the org (N)** adds all users. |
   | **Shift length** | `Weekly` | Options: 8 hours, 12 hours, Daily, Weekly, Every 2 weeks. |
   | **First handover** | The next Monday, `10:00` | The date and time the **first shift ends** and the second person takes over. Until then the first person on the list is on call, so **On call now** shows them right after you create the team, even though the first handover is days away. After that, the shifts rotate through the list in order. |
   | **Also create a Secondary rotation** | Ticked | On by default. The Secondary rotation uses the same members one shift behind, so the Secondary person is the next in line. Without it the team has one rotation and the default policy pages the Primary seat only. |

   The **Upcoming shifts** preview at the bottom lists who is on call now and at each handover, for Primary and Secondary.

3. Click **Create team and rotation**.

![Add team drawer filled in with name, timezone, members, weekly shift length, first handover date and the Secondary rotation checkbox](images/add-team-drawer.png)

Expected result: the team opens on its **Overview** tab. **On call now** shows `Primary: Priya Nair` and `Secondary: Marcus Chen`, and the header says `3 members`. Priya is on call now because she is first on the list; Marcus takes the Primary seat at the first handover on Monday at 10:00, and the Secondary seat is held by the person next in line.

**Check email delivery before you go on.** Look at the **Coverage, next 14 days** bar on the **Overview** tab and at the **Needs attention** bar above it. The bar uses one colour scheme, defined in [The team page](teams-and-schedules.md#overview): green where two or more reachable people are on call, amber where one is, red where people are on call but none can be reached, and empty where nobody is on call.

- **Green** is what the example team shows when email works: Priya holds Primary, Marcus holds Secondary, and both can be reached. Continue.
- **Amber** means only one reachable person is on call at that time. It is normal for a team with a single rotation, and it is a warning for a team that has two (one of the two cannot be reached). Open **Needs attention** to see which.
- **Red**, or the header chip **Rostered, unreachable**, means people are on call but no channel can reach any of them. The most common cause is that the deployment has no SMTP transport, or that the addresses are on a reserved domain. Click the **Needs attention** bar to read the reason, fix it (see [Troubleshooting](#troubleshooting)), then continue. You can also continue to see how a failing delivery looks, but you will not receive a message.

### Step 2: Check how the team is woken

1. Open the team's **Escalation Policies** tab.
2. Select **P1**. A new team already has the default policy: step 1 at once pages whoever is on call in Primary and Secondary, step 2 after 5 minutes pages the whole team, and step 3 after 15 minutes pages the whole team again, on Email, SMS and Voice call (SMS and Voice are skipped when no phone provider is connected).
3. Select **P3**: one step to Primary at once, then Secondary after 15 minutes, then the whole team after 30 minutes, by Email only. **P4 to P5** page nobody.

![Escalation Policies tab with P1 selected, three steps and the AI triage line](images/escalation-policy-p1.png)

Leave the defaults for now. To change steps, channels or AI behavior, see [Escalation policies](escalation-policies.md).

### Step 3: Route alerts to the team

1. Open the team's **Routing** tab and click **New rule**.
2. In **Conditions**, choose **Service**, **is**, and type `payments-api`. **Service** is a built-in field group that reads `service`, `service_name`, `svc`, `app`, `job` and similar fields from your telemetry, so a row with `service_name = payments-api` matches. A new organization already has this group, so the **Field** list is not empty. If it is empty, reload the page; if it is still empty, open **Settings > Correlation Settings > Field Mappings**, confirm that a group named **Service** exists and lists `service_name` (define a group that does if it does not), then reopen the rule editor (the **Manage field groups** link in the editor opens the same page).
3. Under **Wake**, choose `Payments on-call`. The line below shows `On call now: Priya Nair, Marcus Chen`.
4. Click **Save**.

![New rule dialog with Service is payments-api and Wake set to Payments on-call](images/new-routing-rule.png)

Expected result: the **Routing** tab shows the rule with a **Never matched yet** health badge, and the **Pages caught, 30d** count is `0 pages`. See [Routing](routing.md) for how rules are ranked and what the **Service** dimension reads from.

### Step 4: Check that setup works before you create the alert

Run these three checks in this order, from the safest to the one that sends a message. None of them needs an alert.

1. **Test routing.** Go to **Reliability > On-Call > Routing** and click **Test routing**. Under **Conditions** choose **Service**, **is**, `payments-api`, and set **Priority** to `P1`. Expected result: the result card reads `→ Payments on-call · … · then Elena Sosa after 5m` and `Matched rule: Service = payments-api`. The first part names the team and the people paged at once (Priya and Marcus); `then Elena Sosa after 5m` names the next new person to be reached, because step 2 pages the whole team after 5 minutes and Elena is the only member not paged in step 1. If it says `No channel can carry a page`, email is not set up: fix that first (see the Step 1 check). If it routes to nobody, go back to Step 3.
2. **Send a test page.** In the same drawer click **Send a test page**. Expected result: `Sent N of M` with one line per person and channel that could not be sent, and each recipient receives a message marked `TEST`. With a working email transport, real addresses and no phone provider, the first P1 step of the example team reads `Sent 2 of 2`: one email each to Priya and Marcus. Without an email transport it reads `Sent 0 of 2` and each line says `Not sent: this deployment has no SMTP transport, so no email page can be sent`.
3. **Fire now** comes after you create the alert in Step 5. It is a button on the alert's edit page, at the top right of the header (on a narrow window it moves into the **More** menu), and it is the only one of the three that opens a real page.

![Test routing drawer showing the matched team, the missing channel warning and the per-recipient reasons](images/test-routing-drawer.png)

If check 1 or 2 fails, fix it before going on. A test page opens no page record and never escalates.

### Step 5: Create the alert that will page

1. Ingest a few sample error logs so the alert has data. Replace the host, organization and credentials:

   ```bash
   curl -u '<user>:<password>' -H 'Content-Type: application/json' \
     -X POST 'https://<your-openobserve-host>/api/<org>/payments_logs/_json' \
     -d '[
       {"service_name":"payments-api","level":"error","message":"card authorisation timed out"},
       {"service_name":"payments-api","level":"error","message":"card authorisation timed out"},
       {"service_name":"payments-api","level":"error","message":"card authorisation timed out"},
       {"service_name":"payments-api","level":"error","message":"card authorisation timed out"}
     ]'
   ```

   Expected result: `{"code":200,"status":[{"name":"payments_logs","successful":4,"failed":0}]}`. The alert counts events from the last 10 minutes, so if more than 10 minutes pass before the alert runs, send the curl again.

2. Go to **Reliability > All Alerts** and click **New alert**. On the form (see [Scheduled alerts](../alerts/scheduled-alerts.md) and the [Alerts overview](../alerts/index.md) for every field):
   1. Click **Add a name** at the top left, type `payments_errors` and press Enter. Names cannot contain spaces.
   2. Under **What should we watch?** keep **Alert Type** as **Scheduled**, set **Stream Type** to **Logs** and **Stream Name** to `payments_logs`. The line under the stream reads `Last event N min ago · 4 in 24 h`, which confirms the sample logs arrived. `No data yet` means the curl did not reach this organization and stream.
   3. Keep **What to know** on **Count events**. In **Where**, pick the field `service_name` and the value `payments-api` (type it and press Enter if it is not listed). Leave **Per** on `No grouping`.
   4. For the count, leave **Over** at `the last 10 Minutes` and **Alert when** at `at least 3 events`. That is "count at least 3 over the last 10 minutes".
   5. Under **When should we alert you?** set **Check Every** to `1` minutes.
   6. Read the preview panel on the right: `Would alert now: 4 events in the last 10 minutes (threshold 3).` Under **Who should hear about it?** leave **Destination** empty. The footer warns `Nobody will be told: firings only show in Alert history`. That warning is about notification destinations only. On-call pages do not need a destination.
   7. In **Who should hear about it?**, set **Runbook URL** to `https://runbooks.acme-demo.dev/payments/card-timeouts`. The URL is copied onto every page the alert opens. Once the alert has a priority, or when it opens incidents, this section can also show a **Page an on-call team?** suggestion with **Add** and **Not now**. **Add** only reveals the **On-Call Team** setting that you use in the next sub-step; you can click **Not now**, because the routing rule from Step 3 already chooses the team.

   ![Who should hear about it section with the empty destination, a Runbook URL and the Page an on-call team suggestion](images/alert-notify-runbook-oncall.png)

3. Open the **Advanced** tab. Under **Organize**, set:

   | Field | Value | What it does |
   |-------|-------|--------------|
   | **Priority** | `P1` | Picks which ladder runs. Unset priority pages as P2. |
   | **On-Call Team** | Leave as `Route from ownership rules` | Routing rules choose the team. Pick a team here only to override the rules for this alert. |

   ![Organize section of the alert Advanced tab with Priority set to P1 and On-Call Team set to Route from ownership rules](images/alert-organize-oncall-team.png)

4. Click **Save**. The alert appears in the list with **Priority** `P1`, and `From ownership` in the **On-Call Team** column.

:::accordion[Prefer the API? Create the same alert in one call]
```bash
curl -u '<user>:<password>' -H 'Content-Type: application/json' \
  -X POST 'https://<your-openobserve-host>/api/v2/<org>/alerts?folder=default' \
  -d '{
    "name": "payments_errors",
    "stream_type": "logs", "stream_name": "payments_logs", "is_real_time": false,
    "query_condition": {"type": "custom", "conditions": {"version": 2, "conditions": {
      "filterType": "group", "logicalOperator": "AND", "conditions": [
        {"filterType": "condition", "column": "service_name", "operator": "=", "value": "payments-api", "values": [], "logicalOperator": "AND", "ignore_case": false}]}},
      "multi_time_range": []},
    "trigger_condition": {"period": 10, "operator": ">=", "threshold": 3, "frequency": 1, "frequency_type": "minutes", "silence": 10, "timezone": "UTC"},
    "destinations": [], "enabled": true,
    "description": "Checkout errors from the payments API",
    "priority": 1,
    "runbook_url": "https://runbooks.acme-demo.dev/payments/card-timeouts"
  }'
```
:::

### Step 6: Wait for the page

The alert checks every minute, so within a few minutes it fires and a page opens. Go to **Reliability > On-Call > Pages**. If nothing appears, see [Troubleshooting](#troubleshooting). If you do not want to wait, open the alert and click **Fire now** (see [Test it end to end](#test-it-end-to-end)).

Expected result:

- A row under **Ringing** with a red **P1** badge, the name `payments_errors`, the team `Payments on-call`, and an escalation cell such as `Paging step 1 of 3`. The cell turns red and adds text when the first step could not be delivered.
- Open it. The header reads `Payments on-call · opened HH:MM`. **Routing details** shows `Routed by service payments-api`. The **Runbook** button opens the URL you set.
- The **Deliveries** tab lists one line per person and channel with **Sent** or **Failed**.

![Page detail showing the Triggered status, P1, the runbook, on-call details and routing details](images/page-detail.png)

*The red banner appears when email cannot be delivered; with working email it is absent and **Deliveries** show **Sent**. In the screenshots the alert is named `oc_core_payments_errors` and its stream `oc_core_logs`; they are `payments_errors` and `payments_logs` in this walkthrough.*

### Step 7: Respond

1. Click **Acknowledge**. The page moves from **Triggered** to **Acknowledged** and the ladder stops. The page shows `Acknowledged in` with the time it took.
2. When the issue is fixed, click **Resolve**, pick a **Cause** such as `Dependency failure`, optionally add a **Note**, and click **Resolve**.

The page closes. If you do nothing and the alert recovers by itself, the page resolves with `Alert stopped firing — resolved automatically`.

You have now done the whole loop. The next sections show how to test without waiting for a real incident and how to check each part.

### Step 8: Clean up the demo

The demo alert keeps running every minute. While the sample logs are inside its 10-minute window it can fire again, and once the page is closed and the flap-dampening window (5 minutes by default) has passed, a new firing opens a new page and pages your people again. Remove the demo when you are done:

1. **Close the page.** Resolve it (Step 7), or let it resolve itself once the alert stops firing.
2. **Stop the alert.** In **Reliability > All Alerts**, pause or delete `payments_errors`. Do this first, so no new page opens while you delete the rest.
3. **Delete the routing rule.** On the team's **Routing** tab, delete the `payments-api` rule. If you skip this step, deleting the team removes it anyway.
4. **Delete the team**, if it was only for the demo. On the **Teams** list use **Delete team** on the `Payments on-call` row. A team cannot be deleted while it is the default team, while an alert names it as its **On-Call Team**, or while it has open pages, acknowledged ones included: the refusal names what to fix (see [Edit or delete a team](teams-and-schedules.md#edit-or-delete-a-team)).
5. **Delete the sample stream** `payments_logs` if you do not need it, and remove the demo users if you created them only for this walkthrough.

## Test it end to end

Use these in order, from safest to most realistic. Steps 4 and 5 of the walkthrough already used the first two.

| Test | Where | What it proves | Pages anybody? |
|------|-------|----------------|----------------|
| **Test routing** | **On-Call > Routing > Test routing** | Which team a set of dimensions routes to, which rule matched, the first people to be paged and a warning if no channel can carry the page. | No |
| **Send a test page** (routing) | **Test routing** result | The channels reach the people of the team a set of dimensions routes to. | Yes, with a `TEST` page |
| **Send a test page** (policy) | Team **Escalation Policies** tab, **Send test page** on a priority | The channels for that priority reach the people who would be paged. | Yes, with a `TEST` page |
| **Send a test page to {team}** | **My on-call**, the megaphone icon on a shift row | That you can be reached. | Yes, you |
| **Fire now** | The alert's edit page | The whole path, including routing and the real page. | Yes, a real page opens |

A test page uses the same channels and recipients as a live page, is marked `TEST`, opens no response record and never escalates. The policy test confirms with: `Send a test page for P1 to ... It does not escalate.` The result tells you how many messages were sent, for example `Sent 1 of 3 messages`, and why the others were not.

**Fire now** is the way to see a real page without changing data. Open the alert and click **Fire now**. The dialog says `Runs "<name>" once, right now, and sends its notifications as if it had fired.` A page opens for that alert, using the routing that a normal firing would.

![Fire this alert now confirmation dialog](images/fire-now-dialog.png)

:::warning[Warning]
**Fire now** opens a real page and pages real people. Use a test team or tell the responders first.
:::

## Evaluate the result

After the walkthrough above, with the default policy and a healthy email transport, a page that nobody acknowledges behaves like this:

| Time after the page opens | What happens | Where you see it |
|---------------------------|--------------|------------------|
| 0 min | Step 1 pages whoever is on call in Primary and Secondary (Priya and Marcus). | **Activity**: `Paged Priya Nair, Marcus Chen (step 1)`; **Deliveries**: two **Sent** lines. |
| 5 min | Step 2 pages the whole team (Priya, Marcus, Elena). | **Activity**: `Paged Priya Nair, Marcus Chen, Elena Sosa (step 2)`. |
| 15 min | Step 3 pages the whole team again. | **Activity**: step 3. |
| After step 3 | Nothing more is sent. The page stays **Triggered**, its header shows `Nobody answered`, and a banner reads `Nobody answered. Every step ran by <time>. Acknowledge to take it, or hand it off.` | The header and banner of the page, and `Never acked` in the team's **Recent pages** on the **Overview** tab. |

Acknowledging at any point stops the later steps. A page that someone acknowledged after 7 minutes shows `7m Acknowledged in` on its detail page.

Check these numbers on your own page:

1. **Pages** list, **Escalation** column: `Paging step 1 of 3` right after it opens, then `Paging step 2 of 3` after 5 minutes.
2. **Routing > Assigned rules**: your rule's **Pages caught, 30d** now reads `1 page` (or `N pages`), **Last matched** shows how long ago, and **Health** reads `Active`.

   ![Routing rules table with two rules, pages caught in the last 30 days and the Active health badge](images/routing-rules-table.png)

3. The page's `×N` badge in the list is the number of times the alert has fired against this one open page. Repeat firings join the open page; they do not open a new one, and they do not restart the ladder.
4. The team **Overview** tab lists the page under **Recent pages** with its status and who acknowledged.

![Pages list with two ringing pages, their priority, team, firing count and escalation progress](images/pages-list.png)

*The escalation cells in this screenshot include failed-delivery text, which you see when email cannot be sent.*

### Results when email cannot be sent

If your deployment has no working SMTP transport, a P1 page behaves differently, and the page says so:

- **Deliveries** shows **Failed** for each email.
- The red banner reads `Nobody has seen this page.`, then `All 2 deliveries to <addresses> failed. The ladder tries again in <time>, but the messages are not landing.` and `Likely cause: this deployment cannot send email — no SMTP transport, or no valid From address (ZO_SMTP_FROM_EMAIL).` Once every step has run and nothing is due, the second sentence reads `Nothing is due to try again — the ladder has finished.`
- A step whose messages all failed to send is sent again after about 30 seconds, then after 1, 2 and 4 minutes (up to 4 retries), while later steps still fire on their own schedule. With the default P1 ladder the first three retries land before step 2 at 5 minutes, at about 40 seconds, 1 minute 50 seconds and 3 minutes 50 seconds after the page opens (the exact second depends on when the scheduler next runs). The fourth retry comes after step 2, at about 7 minutes 30 seconds.
- A step that resolves to nobody (an empty rotation, or everyone on it away) is not retried: the ladder moves on to the next step at once. The header then reads `Step N of M reached nobody`: see the [Troubleshooting](#troubleshooting) row for what makes a step reach nobody.
- If the policy also has a **Chat / webhook** destination, the post is delivered under **Room posts — broadcasts, not pages**, and the step counts as reached, so no retries happen.

## Permissions

Page responses and configuration are separate permissions. The table shows the built-in roles; a request a role may not make is refused with HTTP 403.

| Role | Can do |
|------|--------|
| **Viewer** | Open and read every on-call screen: teams, schedules, policies, routing, pages. Mark **themselves** away and clear it, and use **Test routing** (without sending). **Cannot** create, edit or delete teams, rotations, covers, policies, routing rules or the default team, cannot mark another person away, and cannot use **Send a test page** or **Cover my shift**: all of those are refused with HTTP 403. |
| **Viewer on the paged team** | Everything a Viewer can, plus work **that team's** pages: acknowledge, unacknowledge, snooze, unsnooze, add notes, escalate, hand off, promote to an incident and resolve. The viewer only has to be a member of the team, not on shift. **Cover my shift** and **Send a test page** are still refused, because they change the schedule or send a message. To swap a shift, ask an Editor or Admin to arrange the cover. |
| **Viewer not on the paged team** | Can read the page but cannot respond to it. Acknowledge, snooze, notes, escalate, hand off, promote and resolve are refused with HTTP 403: `You need edit access to this alert, or to be on call for it, to acknowledge it`. |
| **Editor** | Everything above, plus create, edit and delete teams, rotations, covers, policies and routing rules, set the default team, mark anyone away, and work **any** team's pages without being on the team. Cannot change **Settings > Telephony** (saving or removing is refused with HTTP 403). |
| **Admin** | Everything an Editor can, plus change **Settings > Telephony**. |

The wording `be on call for it` in the refusal message covers any member of the paged team, on shift or not.

Custom roles are governed by the **On-Call** permission (configuration) and the **On-Call Responses** permission (marking away and responding to pages). A page action also needs either edit access to the alert or membership of the paged team. How custom roles map to these two permissions is not covered by a live check: see [Known limits of this guide](#known-limits-of-this-guide).

Telephony settings (**Settings > Telephony**) are admin-only; see [On-call escalation](../incidents/on-call-escalation.md#configure-the-organization-account).

## Configure

### Settings in the UI

| Setting | Where | What it does |
|---------|-------|--------------|
| Team name, timezone, members, default-team switch | **Teams > Edit team** | The default-team switch makes this the catch-all for alerts no rule owns. |
| Escalation steps, channels, webhook destinations, AI triage | Team **Escalation Policies > Edit** | See [Escalation policies](escalation-policies.md). |
| Routing rules, default team | **On-Call > Routing** | See [Routing](routing.md). |
| Phone provider | **Settings > Telephony** | SMS and voice paging. |
| Field groups used as routing dimensions | **Manage field groups** link in the rule editor | See [Correlation settings](../../account-administration/management/correlation-settings.md). |

### Environment variables

| Variable | Default | Description |
|----------|---------|-------------|
| `O2_ONCALL_ENABLED` | `true` | Enables on-call paging and escalation. Set it to `false` to turn the feature off for the deployment. The **On-Call** license feature is also required. |
| `O2_ONCALL_ESCALATION_CONCURRENCY` | `5` | How many escalation jobs one node runs at a time. |
| `O2_ONCALL_ESCALATION_TIMEOUT_SECS` | `60` | How long an escalation job holds its lease before another node may retry it. |
| `O2_ONCALL_ACK_TOKEN_TTL_HOURS` | `24` | How long the acknowledge link in an email or text stays valid. |
| `O2_ONCALL_EVENT_RETENTION_DAYS` | `90` | How long a closed page keeps its timeline and delivery ledger. `0` or less turns the cleanup off, so closed pages are kept. Open pages are never deleted. |
| `O2_ONCALL_FLAP_DAMPENING_SECS` | `300` | A re-firing within this many seconds after a page closes is noted on the closed page instead of paging again. `0` or less turns dampening off. |
| `O2_ONCALL_RECOVERY_GATE_SECS` | `43200` | How long a page whose root cause is fixed waits on impacted teams before it closes. `0` or less closes it as soon as the cause is fixed. |
| `O2_INCIDENTS_RCA_ENABLED` | `true` | Allows AI analysis of pages and incidents. |
| `O2_AI_ENABLED` | `true` | Master switch for AI features, including AI triage. |
| `ZO_SCHEDULER_ONCALL_CONCURRENCY` | `0` | When above 0, overrides `O2_ONCALL_ESCALATION_CONCURRENCY`. `0` falls back to that variable. |

:::note[Note]
`O2_ONCALL_ENABLED` defaults to `true`, so a deployment that sets nothing has on-call switched on. If your license includes **On-Call**, the entries appear in the menu; if it does not, they show a locked screen. Set `O2_ONCALL_ENABLED=false` to remove the entries.
:::

## Troubleshooting

This table is the one list of causes for on-call. The other on-call pages link here for the causes that apply to the whole feature and keep only the problems specific to their own screen.

| Symptom | Cause | Fix |
|---------|-------|-----|
| **On-Call** is missing from **Reliability** | Not Enterprise or Cloud, or the operator turned it off. | Confirm the edition at the top bar and ask your operator to set `O2_ONCALL_ENABLED=true`. |
| The **On-Call** screens are locked and say the feature is not included in your license | The deployment switch is on but your license does not include the **On-Call** feature. Nobody is paged, and an alert that fires records `not paged: On-Call is not included in your license`. A page that was already open pauses with `escalation paused: On-Call is not included in your license`. | Ask the person who manages your license to add On-Call. See [License](../../account-administration/management/lincense.md). |
| An alert fired but **no page** exists | In this order: 1. The alert is **real-time**: a real-time alert never opens a page, so use a scheduled or composite alert, or **Fire now**. 2. The organization has **no team**, so no page record opens at all. 3. The alert is muted by an active downtime. 4. On-call is disabled or not licensed. 5. The alert did not actually fire. 6. The firing joined an incident, so the page was opened for the incident. | Check the alert's type, the **Teams** list, [Downtimes](../alerts/downtimes.md) and the alert's **Alert history**. An alert covered by an active downtime opens no page. |
| A page exists but the **Team** column says **Unrouted** | No routing rule, alert team or default team matched the alert's dimensions, so nobody was paged. | Open **Routing > Unrouted rules** and click **Claim**. See [Unrouted alerts](routing.md#unrouted-alerts). |
| `This deployment cannot send email` in **Needs attention**, `Nobody has seen this page` with every delivery **Failed**, `Rostered, unreachable` on a team, or `N of M unreachable` on every step | No SMTP transport or no valid `ZO_SMTP_FROM_EMAIL` (or, for a single person, an address on a reserved domain or one that is not a user of the organization). | Self-hosted: configure SMTP, see [Environment variables](../../../administration/configuration/environment-variables.md). Cloud: these pages do not say whether email is enabled for your organization, so ask OpenObserve support, and add a **Chat / webhook** or Slack channel to the policy meanwhile. |
| `No channel can carry a page` in **Test routing** | Same cause, or the policy has no channel for that priority. | Fix SMTP or enable a channel in the policy's **Delivery** tab. |
| Members show **Unreachable** | Address on a reserved domain, not a user of the org, no SMTP, or recent sends failed. | Hover the channel icon on the **Members** tab for the reason. |
| `Step 3 of 3 reached nobody` in a page header | Every delivery in that step failed, or the step resolved to nobody (an empty rotation, or everyone on it away). The number counts every send attempt for the page, including retries, so it can exceed the number of steps (`Step 5 of 3`). | Open the **Deliveries** tab: **Failed** lines mean email or another channel could not send (see the email row above). If there are no lines for the step, check the rotation on the **Schedule** tab. **Activity** shows the real step of each attempt. |
| `No AI analysis for this page` | AI triage is off for the priority, a prerequisite from [Before you start](#before-you-start) is missing, or the triage budget ran out. | See [AI triage](escalation-policies.md#ai-triage). |
| P4 or P5 alerts never page | By design, P4 and P5 page nobody by default. | Add steps for that priority in the policy editor. |
| You edited a policy but an open page kept its old ladder | Policy changes apply to new pages only. | Escalate or hand off the open page by hand. |
| **Fire now** does not open a page | The alert is muted, a downtime is active, or the same alert still has an open page (the firing joins it). | Check the **Pages** list for an open page and its `×N` badge. |
| Acknowledge, snooze or resolve returns **403** | You are a Viewer and not a member of the paged team. | Ask an Editor or Admin, or ask to be added to the team. See [Permissions](#permissions). |
| You cannot delete a team | The refusal names the blocker. | See [Edit or delete a team](teams-and-schedules.md#edit-or-delete-a-team). |

## Limits

| Limit | Value |
|-------|-------|
| Team name | 200 characters |
| Rotation name | 64 characters |
| Cover length | Up to 90 days, starting no more than 730 days ahead, and not in the past |
| Snooze | 1 minute to 24 hours (presets are 15 min, 30 min, 1 h, 3 h) |
| Gap between escalation steps | 1, 5, 10, 15, 30 or 60 minutes |
| AI triage wait | 30 to 600 seconds (default 90) |
| Raise priority (AI triage) | 1 to 3 levels (default 2) |
| Retries of a step whose messages all failed | 4 retries: after about 30 seconds, then 1, 2 and 4 minutes. A step that resolves to nobody is not retried. |
| Send attempts per message | 3, with a 15 second limit per send |
| Teams one grouped firing can page | 5. A firing that spans more teams opens one page, goes to the default team (or, with no default team, the first team that matched) and carries a note that the alert grouping needs a look. |
| Acknowledge link validity | 24 hours by default (`O2_ONCALL_ACK_TOKEN_TTL_HOURS`) |
| Page history retention | 90 days after a page closes by default (`O2_ONCALL_EVENT_RETENTION_DAYS`) |

## Frequently asked questions

:::accordion[Do I need to set anything on the alert to make it page?]
No. Any scheduled or composite alert that fires opens a page when on-call is enabled and the organization has at least one team. A real-time alert never opens a page. Set a **Priority** so the right ladder runs (an unset priority pages as P2), and make sure a routing rule, the alert's **On-Call Team**, or the default team owns it. See [Create the alert](#step-5-create-the-alert-that-will-page) and [Routing](routing.md).
:::

:::accordion[What happens if nobody acknowledges?]
The ladder climbs through its steps at the configured delays, paging more people each time. After the last step it stops and the page shows `Nobody answered`. Acknowledge, escalate or hand off to take it over. See [Evaluate the result](#evaluate-the-result).
:::

:::accordion[Does acknowledging stop the alert?]
No. It stops paging for that page. The alert keeps evaluating, and when it recovers, the open page, acknowledged or not, resolves itself. See [Pages](pages.md#when-the-alert-recovers).
:::

:::accordion[How do I take my own shift off, or cover for someone?]
Use **Mark away** on a person's row of the **Members** tab (or **I'm away** on **My on-call**) when somebody is unavailable across every team, and **Cover a shift** to replace or swap one shift on one rotation. See [Cover a shift and mark someone away](teams-and-schedules.md#cover-a-shift-and-mark-someone-away).
:::

:::accordion[Why did an alert page nobody even though I configured a team?]
Check the page's **Routing details** and **Timeline**. The usual causes are that the alert is real-time, no rule matched the alert's dimensions, the priority is P4 or P5, or the team's channel for that priority is off. See [Troubleshooting](#troubleshooting) and [Routing](routing.md#which-rule-wins).
:::

:::accordion[Can a Viewer acknowledge a page?]
Only on a page of a team the Viewer belongs to. A Viewer who is not on the paged team gets HTTP 403. Editors and Admins can work any team's pages. See [Permissions](#permissions).
:::

:::accordion[Can I use my phone, Slack or an external alert source?]
Yes. SMS and voice paging use a phone provider ([On-call escalation](../incidents/on-call-escalation.md)). Alerts that start outside OpenObserve can page too ([External alert sources](../incidents/external-alert-sources.md)). The mobile app and Slack channels appear as extra channels in a policy's **Delivery** tab once they are set up; their setup is documented separately.
:::

:::accordion[Is AI triage required?]
No. It is on by default with a conservative setup (it can raise priority and quiet a notification, but cannot suppress a page unless you allow it) and does nothing if no AI agent is available. Turn it off per team in the policy's **AI triage** tab. See [AI triage](escalation-policies.md#ai-triage) and its prerequisites under [Before you start](#before-you-start).
:::

## Known limits of this guide

Some behavior described here has not been checked in a running build, so treat it with extra care and test it in your own organization before you depend on it:

- Paging by SMS, voice call, the mobile app and chat or webhook posts, and a fully successful email delivery.
- What a locked On-Call screen looks like when the license does not include the feature.
- How custom roles map to the **On-Call** and **On-Call Responses** permissions.
- The recovery gate across several teams, and the flow that sets the default team.
- The AI verdict's suspect change, impacted services and proposed actions, and whether page triage draws on Cloud AI credits.

## Related

- [Teams and schedules](teams-and-schedules.md): rotations, covers, absences and coverage health.
- [Escalation policies](escalation-policies.md): steps, channels, delivery and AI triage.
- [Routing](routing.md): rules, default team, unrouted alerts and testing.
- [Pages](pages.md): acknowledging, snoozing, escalating, handing off and resolving.
- [On-call escalation](../incidents/on-call-escalation.md): phone provider, phone verification, voice keys and reachability.
- [External alert sources](../incidents/external-alert-sources.md): paging from alerts that start outside OpenObserve.
- [Incident Management](../incidents/index.md): incidents and AI root cause analysis.
- [Scheduled alerts](../alerts/scheduled-alerts.md), [Advanced alert configuration](../alerts/advanced-alert-configuration.md) and [Downtimes](../alerts/downtimes.md).
