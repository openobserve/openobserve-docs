---
title: On-Call Escalation Policies and AI Triage
metaTitle: "On-Call Escalation Policies, Delivery Channels and AI Triage in OpenObserve"
description: "Choose who a team pages at each priority, how long to wait before the next step, which channels carry the page, and how the AutoInvestigate AI triage may hold, raise or quiet a page."
---

# Escalation policies and AI triage

An **escalation policy** answers four questions for a team and a priority: who is paged first, how long to wait for an acknowledgement, who is paged next, and by which channels. Every team has its own policy. It starts with sensible defaults, so you can page the right people before you change anything.

:::note[Note]
On-call is available in OpenObserve Enterprise and Cloud editions and needs the **On-Call** feature in your license. For the full journey, start with [On-Call](index.md).
:::

## Before you start

- A [team](teams-and-schedules.md) with at least one member and a rotation.
- The **Admin** or **Editor** role to edit a policy. **Viewer** can read it but not change it (the save is refused with HTTP 403). See [Permissions](index.md#permissions).
- For SMS and voice: a phone provider ([On-call escalation](../incidents/on-call-escalation.md)). Without one, SMS and voice steps are skipped and pages go by email.
- For AI triage: the AI assistant feature in your license, an AI agent configured for the deployment and the other prerequisites listed in [On-Call: Before you start](index.md#before-you-start). Without them, AI triage does nothing and pages are unaffected.

## How priorities select a ladder

Each alert carries a **Priority** from **P1** (most urgent) to **P5** (least urgent), set in the alert's **Advanced** tab under **Organize**. The priority selects which ladder of the team's policy runs. The help text on the field reads: `For sorting and routing. Does not change when it fires.` An alert with no priority pages as **P2**.

![Organize section of the alert Advanced tab with Priority P1 and On-Call Team Route from ownership rules](images/alert-organize-oncall-team.png)

### The default policy

| Priority | Step 1 (at once unless noted) | Step 2 | Step 3 | Channels |
|----------|--------------------------------|--------|--------|----------|
| **P1** | Whoever is on call in Primary and in Secondary | After 5 minutes: the whole team | After 15 minutes: the whole team | Email, SMS, Voice call (plus the mobile app when push is enabled) |
| **P2** | Whoever is on call in Primary | After 5 minutes: Secondary | After 15 minutes: the whole team | Email, SMS, Voice call (plus the mobile app when push is enabled) |
| **P3** | Whoever is on call in Primary | After 15 minutes: Secondary | After 30 minutes: the whole team | Email |
| **P4**, **P5** | Nobody is paged | | | |

Times are measured from the moment the page opens. Acknowledging the page stops later steps. P4 and P5 page nobody unless you add steps, because a P4 that wakes someone is usually a severity mistake.

If the team has no Secondary rotation, the default P1 step 1 pages the Primary seat only, and P2 and P3 drop their Secondary step, so they have two steps instead of three.

## View a team's policy

1. Open the team and select the **Escalation Policies** tab.
2. Choose a priority chip. Each chip summarizes the channels, the number of steps and the total time, for example `P1 · Email, SMS, Voice call · 3 steps · 15m`, or `P4–P5 · Pages nobody`.
3. The ladder shows each step: the delay (`At once`, `After 5 min`), who is paged, and a red `N of M unreachable` badge when channels cannot reach those people right now. The last line says what happens after the final step: `Nobody else is paged · page shows Nobody answered`.

![Escalation Policies tab with P1 selected showing three steps and the AI triage line](images/escalation-policy-p1.png)

The line at the bottom, for example `AI triage: alongside step 1`, states the AI triage mode for that priority.

## Edit a policy

Click **Edit** on a priority. The drawer title is **Editing the escalation policy**, with a chip row at the top to switch between **P1** to **P5**, and three tabs: **Escalation policy**, **Delivery** and **AI triage**.

### Steps

On the **Escalation policy** tab, **Escalation steps** is a ladder. For each step you choose who it pages, and between steps you choose the wait.

- **Page**: click **Add** to add a target. A step can have several targets.

  | Target | Pages |
  |--------|-------|
  | **Whoever is on call in a rotation** | The person on call in that rotation at the moment the step runs. |
  | **Everyone on a rotation** | Every person in that rotation. |
  | **A specific person** | One named member. |
  | **The whole team** | Every member. |

- **If nobody acknowledges, after**: the wait before this step. Options are `1`, `5`, `10`, `15`, `30` and `60` minutes. The step labels show the total offset (`+5m`, `+15m`).
- The first step's delay can be `Immediately` or another interval, if you want to hold the first page.
- **Add step** adds a step at the end. The trash icon removes a step.

![Escalation policy tab in the editor with three steps, two targets in step 1 and waits of 5 and 10 minutes](images/policy-steps-tab.png)

Validation the editor enforces before **Save**:

- Every step needs at least one target.
- Two steps cannot fire at the same time. Merge them.
- A priority that pages somebody needs at least one channel.
- Texts, calls, Slack and the mobile app also need Email on, so people they cannot reach still get the page by email.

Click **Save**. The toast reads `Policy saved`. The footer of the drawer states the rule: `Changes apply to new pages only.` A page that is already open keeps the ladder it started with; escalate or hand it off by hand if you need a different path (see [Pages](pages.md#escalate-versus-hand-off)).

### Delivery

The **Delivery** tab controls how a page is carried.

| Setting | What it does |
|---------|--------------|
| **Channels** | `Email`, `SMS`, `Voice call`, `Chat / webhook`. When Slack or the mobile app are connected, they appear here too. A step pages every person on every enabled channel. |
| **Webhook destinations** | The alert destinations that receive a post. Any alert destination with a URL can be used. Pick one or more. |
| **Template override** | A message template for on-call posts. Prebuilt templates cannot be chosen; copy one first. The line `Will use: <template> (destination template)` shows what applies. |
| **Team channel** | Where the team's pages are announced. Defaults to `Same destinations as the alert screens`, and shows `from the policy`. One post per firing. Pick other destinations to override. An empty team channel is a deliberate choice and means pages are not announced anywhere. |

An informational banner appears when there is no phone provider: `No phone provider is connected, so SMS and Voice are skipped and these pages go by email.` with a link to **Settings > Telephony**. If the **Chat / webhook** channel is on but no destination is chosen, the editor warns `The webhook channel is on but has no destination, so those pages reach nobody.`

![Delivery tab with all four channels, a webhook destination, template override and team channel](images/policy-delivery-tab.png)

Room posts and person pages are different. A person is paged on each of their channels. A chat or webhook post is a broadcast to a room: it is recorded under **Room posts — broadcasts, not pages** on the page's **Deliveries** tab, and it counts as reaching the step.

### AI triage

See [AI triage](#ai-triage).

## Check delivery before an incident

1. Open the **Escalation Policies** tab, choose a priority and click **Send test page**. This needs the **Admin** or **Editor** role; a **Viewer** is refused with HTTP 403.
2. Confirm. The dialog reads `Send a test page for P1 to <names>? <channels>. It does not escalate.`
3. Read the result, for example `Sent 1 of 3 messages` with a line per person and channel such as `Priya Nair · Email · Not sent: this deployment has no SMTP transport, so no email page can be sent`.

Expected result with a working email transport: `Sent 2 of 2 messages` for a two-person first step, and the recipients receive a message marked `TEST`. A test page opens no page record and never escalates.

The red `N of M unreachable` badges on each step show the same thing without sending anything. For the underlying checks, see [Reachability](../incidents/on-call-escalation.md#review-reachability).

## AI triage

AI triage runs the built-in AutoInvestigate agent on every page and records what it finds on the page. For lower priorities it can also change how the page is delivered. You configure it per team and per priority in the policy editor's **AI triage** tab. The setting is one switch plus a mode per priority.

### Modes

| Mode | Label in the editor | What happens | Default priorities |
|------|--------------------|--------------|--------------------|
| **Parallel** | `Alongside — page at once` | The page goes out immediately. The agent investigates alongside, and its findings follow as a message on non-interrupting channels. The agent can still raise the priority. | **P1** |
| **Gate** | `Wait for the AI, then page` | The first page is held for up to **Wait at most** while the agent investigates, then sent with the AI's findings. If the agent is late or fails, the page goes out as usual and the timeline says `AI triage took too long — paged as usual`. | **P2**, **P3** |
| **Only** | `Investigate only` | The agent investigates and records a verdict. No notification is sent unless the agent raises the priority to one that pages. The page ends in the **Triaged** state. | **P4**, **P5** |
| **Off** | `Off` | The agent does not run and the page behaves as it did without AI triage. | |

P1 can never be held. `Investigate only` is only valid at P4 and P5.

**Wait at most** is `90 seconds` by default and accepts `30` to `600` seconds. The server rejects values outside that range instead of clamping them. A verdict ends the hold immediately; the wait is a ceiling, not a delay.

### What the AI may change

Under **The AI may:**, each switch is an allowance. The agent only recommends; the engine applies a recommendation only if you allowed it and the agent's confidence is high enough.

| Setting | Default | What it allows |
|---------|---------|----------------|
| **Raise priority** | On, `up to 2 levels` | The agent can raise a page's priority, for example P3 to P1, which sends it down the higher priority's ladder. You choose how far it may go: 1, 2 or 3 levels (2 by default). It can never lower a priority. A raise is honoured at any confidence. |
| **Quiet one notification** | On | On a `Gate` page, the agent can send one notification on quieter channels instead of the full set. It never changes the page's recorded priority, and it needs `High` or `Medium` confidence. |
| **Suppress the page** | Off | On a `Gate` page, the agent can stop the page from paging anybody. It needs `High` confidence. The record, the timeline and the verdict are still written. |

If an allowed recommendation is refused because the confidence is too low, the timeline records the refusal and the page goes out as usual.

### What AI triage needs

AI triage runs only when all of these are true:

- `O2_INCIDENTS_RCA_ENABLED` is `true` (the default).
- `O2_AI_ENABLED` is `true` (the default), an agent target is configured for the deployment (the AutoInvestigate service and `O2_AGENT_URL`; see [AutoInvestigate setup](../../../enterprise-setup/sre-agent.md)), and the AI assistant feature is in your license.
- The team's AI triage switch is on and the priority's mode is not `Off`.

For a page that was opened for an incident (see [On-Call](index.md#what-on-call-does)), incidents must also be enabled (`O2_INCIDENTS_ENABLED`, the default) and included in your license.

If any of these is missing, a held page is released immediately and the page shows `No AI analysis for this page`.

On OpenObserve Cloud, AI features draw on your organization's AI credits. See [AI credits](../../account-administration/cloud-ai-credits.md). Whether page triage itself uses credits is not confirmed: see [Known limits of this guide](index.md#known-limits-of-this-guide).

### What the AI produces

The page's **Overview** shows an analysis card while the agent works (`Autobot is investigating`) and then the verdict:

- A headline probable cause with a **confidence** (`High`, `Medium`, `Low`). A `High` confidence states the cause as the headline. A `Low` confidence is shown as an unverified guess.
- A **suspect change** when found: a deploy, commit, configuration change, feature flag or infrastructure change.
- **Impacted services** and the **evidence** that supports the cause.
- A **paging recommendation**: page, downgrade or suppress, with a reason.
- **Proposed actions** such as roll back, scale, restart or open a runbook. These are text only. Nothing runs automatically.
- A **Next step** and a **Full report** link.

The card always shows the headline, a confidence badge, an evidence badge and a **Next step** with a **Full report** link. The suspect change, impacted services, paging recommendation and proposed actions appear when the agent finds them.

![AI verdict card on a page with a headline probable cause, a Medium confidence badge, an Evidence: logs badge, a next step and a Full report link](images/ai-verdict-card.png)

![Policy editor AI triage tab with a mode per priority, the wait budget and what the AI may change](images/policy-ai-triage-tab.png)

For analysis of incidents, see [Incident Management](../incidents/index.md#ai-powered-root-cause-analysis).

## Troubleshooting

| Symptom | Cause | Fix |
|---------|-------|-----|
| The editor shows a problem count | A step has no target, two steps share a delay, or a paging priority has no channel. | Click **Fix** on the problem. |
| `Texts, calls, Slack and the mobile app need Email too` | SMS, Voice, Slack or the mobile app is on with Email off. | Turn Email on. People those channels cannot reach would otherwise get nothing. |
| `The webhook channel is on but has no destination` | No **Webhook destinations** chosen. | Pick an alert destination in the **Delivery** tab. |
| A P1 page paged only by email | No phone provider connected. | Connect one in **Settings > Telephony**. |
| AI triage never shows a verdict | AI is off, unlicensed or unreachable, or the priority is `Off`. | See [What AI triage needs](#what-ai-triage-needs). |
| `AI triage took too long — paged as usual` | The agent did not finish within **Wait at most**. | Raise **Wait at most** (up to 600 seconds) or use `Alongside`. |

Other causes (`N of M unreachable` on every step, P4 and P5 alerts that never page, an open page that ignores your edit, `No AI analysis for this page`) are in the one list at [On-Call troubleshooting](index.md#troubleshooting).

## Limits

- Wait between steps: `1`, `5`, `10`, `15`, `30` or `60` minutes.
- AI triage wait: `30` to `600` seconds, default `90`.
- Raise priority: 1 to 3 levels, 2 by default.
- A step whose messages all failed to send is retried up to 4 times (after 30 seconds, then 1, 2 and 4 minutes) while later steps fire on their own schedule. A step that resolves to nobody is not retried: the ladder moves on at once.
- Each message is sent at most 3 times, with a 15 second limit per send.

## Related

- [On-Call](index.md): the end-to-end walkthrough and test.
- [Teams and schedules](teams-and-schedules.md): decide who is on call.
- [Routing](routing.md): decide which alerts reach this team.
- [Pages](pages.md): what a responder sees.
- [On-call escalation](../incidents/on-call-escalation.md): phone provider, voice keys and reachability.
