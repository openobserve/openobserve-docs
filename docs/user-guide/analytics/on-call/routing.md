---
title: On-Call Routing
metaTitle: "On-Call Routing Rules, Default Team and Unrouted Alerts in OpenObserve"
description: "Decide which on-call team an alert pages. Write routing rules on service, host or cluster, understand which rule wins, set a default team, claim unrouted alerts, and test routing before it matters."
---

# On-call routing

Routing answers one question: when an alert fires, which team is paged? You answer it once, with rules like "alerts for the `payments-api` service go to Payments on-call", and every future alert follows them. You can also pin a single alert to a team, set a catch-all **default team**, and test what would happen without paging anybody.

:::note[Note]
On-call is available in OpenObserve Enterprise and Cloud editions and needs the **On-Call** feature in your license. For the full journey, start with [On-Call](index.md).
:::

## Before you start

- At least one [team](teams-and-schedules.md).
- The **Admin** or **Editor** role to create or change rules, or to set the default team. **Viewer** can read them and use **Test routing**, but creating or changing a rule is refused with HTTP 403. See [Permissions](index.md#permissions).
- Your telemetry carries an identity the rules can match: usually a service name, but also host, region, Kubernetes cluster, namespace or deployment, and other fields that your correlation field groups define. See [Correlation settings](../../account-administration/management/correlation-settings.md).

## How an alert picks a team

When an alert fires, OpenObserve decides the team in this order and stops at the first answer:

1. **The alert's own On-Call Team.** If the alert's **Advanced** tab has an **On-Call Team**, that team is paged. No rule is consulted. The field's help text reads: `Leave empty to route by ownership rules. Pick a team only to override them.`
2. **A routing rule.** The matching rule with the highest rank wins (see [Which rule wins](#which-rule-wins)).
3. **The default team**, if you set one.
4. **Nobody.** The page opens with no team, shows **Unrouted** in the **Team** column, and nobody is paged. The signal appears in the [Unrouted queue](#unrouted-alerts) so someone can claim it. This happens only in an organization that has at least one team: with no teams, no page opens and nothing is queued.

![Organize section of the alert Advanced tab with the On-Call Team field](images/alert-organize-oncall-team.png)

### What the rules match on

A rule matches the alert's **dimensions**. OpenObserve builds the dimensions for each firing from, in order:

1. The first row of the alert's result, using your correlation **field groups**. For example, the **Service** group reads `service`, `service_name` and similar fields, so a row with `service_name = payments-api` yields `Service = payments-api`.
2. The alert's own conditions, when the result is an aggregate with no identity columns (an `=` filter on a service field fills the gap).
3. As a last resort, the service that incident correlation finds for the row.

If the alert groups its results (the **Per** field on the alert form, for example per service), each group is routed on its own. Groups owned by the same team make one page. One firing never pages more than 5 teams: if the groups span more, one page opens, goes to the default team (or, if there is no default team, to the first team that matched), and carries a note that the alert's grouping needs a look.

## Create a routing rule

You can create a rule from a team (it routes to that team) or from the organization **Routing** page (you choose the team).

1. Open the team and select the **Routing** tab, or go to **Reliability > On-Call > Routing**. Click **New rule**.
2. Under **Conditions**, add one or more rows. For each row:

   | Part | Choices |
   |------|---------|
   | **Field** | Any dimension from your correlation field groups, for example **Service**, **Region**, **Host**, **K8s cluster**, **K8s namespace**, **K8s deployment**. |
   | Operator | **is** (exact match) or **starts with** (prefix match; the value is stored with a trailing `*`). |
   | **Value** | Pick a discovered value or type your own. Values are compared in lowercase. |

   Click **and** to add another row. All rows must match for the rule to apply.

3. Under **Wake**, choose the team. The line `On call now: <names>` shows who would be paged right now.
4. Read the footer, for example `Future alerts like this go to Payments on-call`, then click **Save**.

![New rule dialog with Service is payments-api and Wake set to Payments on-call](images/new-routing-rule.png)

Some deployments also show **Own a service**, a picker of discovered services. Picking one claims the whole identity discovery found for that service (its cluster, namespace and deployment) so you do not type each condition.

Rules the editor enforces:

- A rule needs at least one condition. A bare `*` or an empty value is rejected.
- Two rules for the same team and exactly the same conditions are refused: `This team already has a rule for exactly these conditions.` Edit that one instead.
- If another team already has a rule for exactly these conditions, the editor says so and tells you to edit that rule.
- The editor shows when a rule competes with another team's rule, for example `Competes with a rule for <team>: the more specific one wins`.

Expected result: the rule appears in the table with **Health** `Never matched yet`. After a matching alert fires, **Pages caught, 30d** counts the pages, **Last matched** shows when, and **Health** changes to `Active`. A rule that another rule always outranks shows `Overlapped`.

![Rules table with two rules, the pages each caught in 30 days, and the Active health badge](images/routing-rules-table.png)

### Which rule wins

When several rules match one alert, the winner is chosen by the first of these that differs:

1. **More conditions** beat fewer. A rule on `Service` and `Region` beats a rule on `Service` alone.
2. **A finer level** beats a coarser one. A service is finer than a cluster. Within the Kubernetes axis, a deployment is finer than a namespace, which is finer than a cluster. The same holds for regions, zones and cloud-provider axes.
3. **More exact values** beat prefixes. `host is db-01` beats `host starts with db-`.
4. **A longer literal** beats a shorter one. `starts with db-prod-` beats `starts with db-`.

The rules table lists rules in this rank order, and the first listed rule that matches pages. The **Specificity** column shows the finest dimension the rule reaches, and **Order** is the rank.

A rule's conditions are a subset match: the alert can carry any number of other dimensions, as long as the rule's own conditions are all present and equal.

## The two Routing screens

Routing rules appear in two places.

| Screen | Where | Shows |
|--------|-------|-------|
| **Team Routing tab** | Team page, **Routing** tab | The rules for this team: **Order**, **Matches**, **Specificity**, **Pages caught, 30d**, **Last matched**, **Health** and actions (test, edit, delete), with **New rule**. |
| **Organization Routing** | **Reliability > On-Call > Routing** | Two tabs: **Assigned rules** (every team's rules, with an extra **Routes to** column, a search box, a column chooser and a refresh) and **Unrouted rules** (the queue). Header buttons **Test routing** and **New rule**. The footer shows the default team. |

Both screens write the same rules. If a screen shows different columns than described, you are on the other screen.

## Default team

The default team is the catch-all: an alert that matches no rule pages this team instead of nobody. With no default team, the Routing footer reads `Everything else pages nobody` with a **Set a team** button.

1. Go to **Reliability > On-Call > Routing** and click **Set a team** in the footer (or use the default-team switch in a team's **Edit team** drawer).
2. Choose the team and confirm. A team with no members asks for confirmation: `"<team>" has nobody on it. Every signal that matches no other rule will page this team, and reach no one.`
3. The footer now reads `Everything else → <team>`, and the team shows a **Default** badge with the tooltip `Gets every alert no team owns`.

Alerts routed this way show `No routing rule matched — sent to the default team <team>` in the page timeline. To clear it, choose **None — unowned signals page nobody**. You cannot delete the default team while it is the default.

:::note[Note]
Setting a default team changes where every currently unrouted alert goes. Choose it deliberately, and prefer routing rules for named services.
:::

## Unrouted alerts

An alert that no rule, team or default team owns still opens a page record, as long as the organization has at least one team. The page has no team, so nobody is paged. You see it in three places:

- **Pages** list: the **Team** column shows **Unrouted** and the escalation cell says `Nobody is being paged`. The group header reads, for example, `nobody has acknowledged — 2 of these are still paging · 2 have no team, so they are not paging`.
- **Page** detail timeline: `nobody was paged — hand this to a team to start its ladder`.
- **Routing > Unrouted rules**: the queue, below.

The **Unrouted rules** tab lists one row per signal:

| Column | Meaning |
|--------|---------|
| **Signal** | The alert or source that fired. |
| **Identity path** | The dimensions it carried, for example `Region eu-west-1` and `Service search-api`. |
| **Triggers, 30d** | How many times it fired in the last 30 days. |
| **Last seen** | How long ago it last fired. |
| **What happened** | `No one notified` or `Sent to default`. |
| Actions | **Claim** and **Mark handled** (dismiss). |

Use the filters **Both**, **No one notified** and **Sent to default**, and tick **Show dismissed** to see handled rows.

![Unrouted queue with a signal and its identity path, trigger count and what happened](images/unrouted-queue.png)

### Claim an unrouted alert

1. Click **Claim** on a row. The **Give it an owner** dialog opens with its conditions prefilled from the signal's dimensions, for example `Region is eu-west-1` and `Service is search-api`.
2. Remove rows you do not want to match on. Remove the Region row to catch the service in every region. Choose the team under **Wake**. The footer reads `Future alerts like this go to <team>`.
3. Click **Save**.

![Claim dialog prefilled from an unrouted signal with Wake set to Search on-call](images/claim-dialog.png)

Expected result: a toast confirms `1 signal now goes to <team>`, the row leaves the queue, and the next firing of that alert pages the team. **Claim all N** in the header creates a rule for every row for one team. It asks for confirmation first.

## Test routing

**Test routing** shows where an alert would go and who would be paged, without paging anybody.

1. On the Routing page, click **Test routing**.
2. Under **Start from**, optionally pick an existing signal to prefill the conditions, or build them yourself under **Conditions**. Choose a **Priority**.
3. Read the result card: `→ <team> · <channels> · then <person> after 5m` and `Matched rule: Service = payments-api`. If no channel can carry a page, the card says `No channel can carry a page`.
4. Click **Send a test page** (**Admin** or **Editor** only; a **Viewer** can read the result of the test but is refused when sending) to send a real message marked `TEST` to the people the first step would page. The result lists `Sent N of M`, and a line per recipient with the reason for any that were not sent, for example `this deployment has no SMTP transport, so no email page can be sent`.

![Test routing drawer with the matched rule, the first people to page and the per-recipient send result](images/test-routing-drawer.png)

The test page opens no page, never escalates and carries `TEST` in the message. Use it before an alert exists, or when you change a rule.

## Set it on the alert

On an alert, **Advanced > Organize** has the two fields routing uses:

| Field | Effect |
|-------|--------|
| **Priority** | Picks the team's ladder. Unset pages as P2. |
| **On-Call Team** | Optional override. Leave it as `Route from ownership rules` to use rules. |

In **Who should hear about it?**, **Runbook URL** is copied onto every page the alert opens, where it appears as a **Runbook** button. The **Alerts** list has an **On-Call Team** column that shows `From ownership` for alerts routed by rules.

## Troubleshooting

Causes that apply to all of on-call, such as an alert that fired but opened no page, are in the one list at [On-Call troubleshooting](index.md#troubleshooting). These are specific to routing:

| Symptom | Cause | Fix |
|---------|-------|-----|
| An alert fired but **no page** exists at all | The first cause is usually a **real-time** alert, which never opens a page. | See [On-Call troubleshooting](index.md#troubleshooting) for the full ordered list. |
| The page says **Unrouted** | No rule, team override or default matched. | Open **Routing > Unrouted rules** and **Claim** it, or set a default team. |
| The wrong team was paged | A more specific rule belongs to another team, or the alert has its own **On-Call Team**. | Use **Test routing**; the matched rule is shown. Check the alert's **Advanced** tab. |
| A rule shows `Never matched yet` | No alert has matched since it was created, or its values differ in spelling. | Values are compared in lowercase; check the dimension name with **Test routing**. |
| A rule shows `Overlapped` | A more specific rule always wins for the same alerts. | Edit or delete one of them. |
| **Field** has no choices | The built-in field groups (including **Service**, which reads `service_name`) are normally present in a new organization, so an empty list means the groups could not be loaded or were replaced by an organization list that lacks the dimension. | Reload the page. If it stays empty, open **Manage field groups** in the rule editor (or **Settings > Correlation Settings > Field Mappings**) and define a group for that dimension. |
| **Fire now** opens an **Unrouted** page | The alert's dimensions match no rule. | Check the alert's identity fields with **Test routing**, then add a rule. |
| A grouped alert opened one page, not several | One page per team, and at most 5 teams. Past 5, one page goes to the default team (or the first matched team). | Narrow the alert's grouping. |

## Limits

- A rule needs at least one condition. A bare `*` is rejected.
- One firing pages at most 5 teams. Past that, one page opens for the default team, or for the first matched team when there is no default.
- Dimension values are compared in lowercase.
- The default team cannot be deleted while it is the default.

## Related

- [On-Call](index.md): the end-to-end walkthrough and test.
- [Teams and schedules](teams-and-schedules.md): decide who is on call.
- [Escalation policies](escalation-policies.md): decide how they are paged.
- [Pages](pages.md): what a responder sees.
- [Correlation settings](../../account-administration/management/correlation-settings.md): field groups behind routing dimensions.
- [External alert sources](../incidents/external-alert-sources.md): routing alerts that start outside OpenObserve.
