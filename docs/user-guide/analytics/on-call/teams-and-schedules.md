---
title: On-Call Teams and Schedules
metaTitle: "On-Call Teams, Rotations, Covers and Absences in OpenObserve"
description: "Create on-call teams, build rotations and templates, cover or swap a shift, mark people away, and read the coverage and reachability checks that tell you who would be woken."
---

# On-call teams and schedules

A **team** is the unit that gets paged. It has members, one or more **rotations** that decide who is on call at any moment, an [escalation policy](escalation-policies.md) that decides how to page them, and [routing rules](routing.md) that decide which alerts are theirs. This page covers teams, rotations, covers, absences, and the checks that tell you whether a page would reach somebody.

:::note[Note]
On-call is available in OpenObserve Enterprise and Cloud editions and needs the **On-Call** feature in your license. For the whole journey from set up to the first page, start with [On-Call](index.md).
:::

## Before you start

- You are an **Admin** or **Editor**. A **Viewer** can read everything and can mark themselves away, but cannot create or change teams, rotations or covers (this includes **Cover a shift** and **Cover my shift**), cannot use **Send a test page**, and cannot mark someone else away (HTTP 403). See [Permissions](index.md#permissions).
- The people you add exist as users in the organization.
- Their email addresses are real mailboxes on a domain your SMTP transport can deliver to. Reserved domains such as `example.com` are never paged.

## Create a team

1. Go to **Reliability > On-Call > Teams** and click **New team** (on an empty list the button reads **Create a team**). The drawer that opens is titled **Add team**.
2. Fill in the drawer. The values below are the ones used in the walkthrough in [On-Call](index.md#step-1-create-the-team-and-its-rotation):

   | Field | Example | Rules |
   |-------|---------|-------|
   | **Name** | `Payments on-call` | Required, up to 200 characters. |
   | **Timezone** | `Europe/London` | Required. Defaults to your browser's timezone. All shift times for the team use it. |
   | **Description** | `Payments API and checkout` | Optional. |
   | **Members** | Priya Nair, Marcus Chen, Elena Sosa | At least one. The order is the order people take the shift; the next in the list takes over at each handover. **Add everyone in the org (N)** adds all users. |
   | **Shift length** | `Weekly` | `8 hours`, `12 hours`, `Daily`, `Weekly` or `Every 2 weeks`. |
   | **First handover** | Next Monday, `10:00` | When the first shift ends and the second person takes over. Until then the first person on the list is on call, so **On call now** shows them straight after you create the team. |
   | **Also create a Secondary rotation** | Ticked | The same people, one shift behind. |

3. Check the **Upcoming shifts** preview, then click **Create team and rotation**.

![Add team drawer with Payments on-call, three members, a weekly shift and the Secondary rotation checkbox ticked](images/add-team-drawer.png)

Expected result: the team page opens on **Overview**. Its header reads `Europe/London · 3 members · owns 0 routing rules`. The **On call now** line shows `Primary: Priya Nair` and `Secondary: Marcus Chen` for the current shift: Priya is first on the list, and Marcus is the person next in line.

If your organization has no teams yet, **Reliability > On-Call > Pages** shows a five-step checklist headed `Before an alert can wake somebody`: create your team, add members and who is on first, check how they are woken, send alerts to the team, and send a test page. Each step has a button that takes you to the right screen.

![Pages screen of an organization with no teams, showing the five-step setup checklist](images/on-call-setup-checklist.png)

### Edit or delete a team

- Click **Edit team** to change the name, description, timezone or members. The drawer also has a switch that makes the team the **default team**: the catch-all that is paged for alerts no rule owns. See [Default team](routing.md#default-team).
- To delete a team, use **Delete team** on the team's row in the **Teams** list. Deleting a team deletes its routing rules, schedule and policy. Alerts those rules caught go to the default team, or to **Unrouted** if there is none.
- A team cannot be deleted while any of these is true, and the refusal names what to fix: it is the **default team** (make another team the default first); an alert names it as its **On-Call Team**, for example `Viewer check is the on-call team of 4 alerts (…); point them at another team first`; an external alert source (integration) names it; or it has open pages, acknowledged ones included (resolve them or hand them off first).
- Removing the last member of a team deletes the team, unless the team cannot be deleted for one of the reasons above. In that case the removal is refused and the message says why.

## The Teams list

**Reliability > On-Call > Teams** (titled **On-call teams**) lists every team in the organization.

![Teams list with two teams, who holds the Primary and Secondary seats now, timezone, description and the edit and delete actions](images/teams-list.png)

- **Columns:** **Name** (a **Default** badge marks the default team), **Primary** and **Secondary** (the person who holds each seat right now), **Timezone**, **Description** and **Actions** (edit and delete). Sort by any column, and use the column chooser to hide **Secondary**, **Timezone** or **Description**.
- **Search** matches team names, people and timezones. The refresh button shows the age of the data.
- **Seats with nobody on call.** When a team has nobody in its Primary pool, the **Primary** cell shows a red **Nobody on call** tag instead of a name. Sort **Primary** ascending to bring those teams to the top.
- **What the list does not show.** It does not show reachability or the coverage bar, so a team can have a name in the **Primary** cell and still be unable to be paged. Open the team to see its health chip, **Needs attention** bar and **Coverage, next 14 days** bar.
- Click a row to open the team. **New team** opens the **Add team** drawer.

## The team page

Open a team from the **Teams** list. The header shows the timezone, member count, number of routing rules owned, and a health chip.

| Health chip | Meaning |
|-------------|---------|
| **Covered** | Somebody on call can be reached. |
| **Nobody on call** | A rotation has a gap, or nobody is rostered. |
| **Rostered, unreachable** | People are on call, but no channel can reach any of them. |
| **On call but can't be reached** | Some of the people on call cannot be reached. |

The header buttons are the refresh control (with the age of the data), **Cover a shift** and **Edit team**. The tabs are **Overview**, **Schedule**, **Escalation Policies**, **Routing** (with a count of the team's rules) and **Members** (with a member count).

### Overview

**Overview** answers "is this team safe tonight?" It has:

- **Needs attention** at the top, a bar that lists the most serious finding and opens a drawer with all of them (see [Needs attention](#needs-attention)).
- **Coverage, next 14 days**: who is on call now, and a bar that shows, hour by hour, how many **reachable** people are on call:

  | Bar colour | Label | Meaning |
  |------------|-------|---------|
  | Green | **Two or more on call** | Two or more reachable people are on call, one for each rotation that is staffed (for example Primary and Secondary). |
  | Amber | **One on call** | Exactly one reachable person is on call. This is the best a team with a single rotation can show. |
  | Red | **Rostered, unreachable** | People are on call, but no channel can reach any of them. |
  | Empty | **Nobody** | Nobody is on call: a gap in the rotation. |

  A person is reachable when a page to them would land: their email can be delivered, or the OpenObserve mobile app can receive a push (when push is enabled for the deployment). A person who is only reachable by SMS or voice is not counted. A line under the bar states gaps, for example `Nobody on call can be reached in the next 14 days`.
- **Recent pages**: the team's pages in the last 7 days, with status and responder. **View all in On-Call** opens the Pages list.

![Team overview with the needs attention bar, the 14-day coverage bar and recent pages](images/team-overview.png)

### Members

The **Members** tab lists every member with:

- Badges: **On call now**, **Next up**, and **Unreachable** if no channel can reach them.
- **Reachable via**: three icons for Email, SMS and Voice call. Red icons mean the channel is blocked, and the line under them gives the reason, for example `Email won't arrive`. Hover an icon for the exact cause.
- **Pages carried, 30d**: how many pages the person has been paged for in the last 30 days.
- **Next shift**: their current or next shift and which rotation it is on.
- Actions: **Mark away** (calendar icon) and remove (trash icon).

![Members tab with on-call badges, channel icons, pages carried and next shift](images/team-members.png)

Click **Add members** to add people to the team. Removing a member asks you to confirm and tells you what happens: who takes over their current shift, and whether they also leave other rotations so who is on call there can change. A removed person is no longer paged for the team.

Email is judged against the deployment's SMTP transport, the address, and recent delivery history. SMS and Voice depend on a verified phone number and a connected phone provider. See [On-call escalation](../incidents/on-call-escalation.md#review-reachability).

## Rotations and schedules

The **Schedule** tab shows who is on call over time. Use **Day**, **Week** or **2 weeks** to change the range, and the arrows to move. A red marker labelled with the current time shows where "now" is.

Each rotation is a lane, for example **Primary** and **Secondary**, with a caption such as `hands over weekly, Mon 10:00 · 3 people`. A lane captioned `paged alongside Primary` is paged at the same step as Primary in the default policy. The legend explains the colors:

| Legend | Meaning |
|--------|---------|
| **On shift** | A scheduled person is on call. |
| **Cover** | A covering person replaced the scheduled person. |
| **No one on call** | A gap in the rotation. |
| **Away** | The scheduled person is marked away. Their shift passes to the next person. |

Below the lanes, **Covers (N)** lists every cover with **Who is covering**, **Covering for**, **Rotation**, **When**, and a trash action to remove it.

![Two-week schedule with Primary and Secondary rotations, a cover and an away band](images/team-schedule.png)

### Edit a rotation

Click the pencil on a lane to edit it. The drawer has:

| Field | What it does |
|-------|--------------|
| **Rotation name** | Up to 64 characters. Escalation steps that page the rotation use this name, so renaming is safe but deleting is not. |
| **Shift rules** | One **Base** rule that covers all hours, plus optional extra rules added with **+**. Each rule has its own people, handover and active hours. |
| **People** | The handover order. The person marked `on now` is on call at the moment. Click **Edit** to change who is in the rule and the order. |
| **Handover** | `Every 8 hours`, `Every 12 hours`, `Every day`, `Every week` or `Every 2 weeks`, and for week-based handovers the weekday and the time, in the team's timezone. |
| **Active hours** | `All hours`, `Weekdays 09:00–17:00`, `Weekdays, all day`, `Weekends, all day` or `Custom…`. An extra rule with restricted hours applies only in those hours. |
| **Who's on call** | A live preview of the week in **Picture** or **List** view. |

When two rules overlap at the same priority, the editor warns that neither wins and asks you to choose with **Use this rule** or **Use <other rule>**. The rule's menu has **Rename** and **Stop on a date…**. A rule that another rule always overrides is flagged `Never used`.

![Edit rotation drawer with name, shift rules, people, handover, active hours and who's on call preview](images/rotation-editor-drawer.png)

Click **Save**. The changes apply to the next evaluation. **Delete rotation** removes a rotation; a rotation that nobody belongs to pages nobody, which the schedule flags as `not paging`.

### Add a rotation or start from a template

Click **Add rotation** and choose **From scratch** or **From a template**. The templates build the shift rules of one rotation from a few answers and show the coverage they produce before you save:

| Template | Builds |
|----------|--------|
| **Split the week** | One group is on call from Monday 00:00 up to the split day and time you choose; a second group covers the rest of the week. |
| **Follow the sun** | Two to four regions, each holding a window of the day in its own hours. Windows must not overlap. |
| **Weekday / weekend** | One group for weekdays and one for weekends. |
| **Back to a single rotation** | Goes back to one shift rule for the whole team instead of several. |

Applying a template to an existing rotation replaces its shift rules and keeps its name, so escalation steps that page it keep working.

## Cover a shift and mark someone away

There are two tools, and they answer different questions.

| | **Cover a shift** | **Mark away** |
|-|-------------------|---------------|
| Question | "Somebody else takes this one shift on this one rotation." | "This person is unavailable for a period." |
| Scope | One team and one rotation. | Every team in the organization the person belongs to. |
| Who picks the replacement | You choose the person, who must be a member of the team. | The next person in each rotation takes the shift automatically. |
| Where | Team header **Cover a shift**, or the schedule's shift menu **Cover this shift**. | **Mark away** on the Members tab, the shift menu, or **I'm away** on **My on-call**. |

### Cover a shift

1. Open the team and click **Cover a shift**.
2. Choose **Somebody covers** or **Two people swap**.
3. For **Somebody covers**, set **Who is covering** (a team member) and **Which rotation**. The dialog shows `On call: <name>` for the person who would otherwise be on call.
4. Under **When**, choose a preset (**Rest of today**, **Tonight**, **All day tomorrow**, **Next 7 days**) or set the start and end. Tonight is 18:00 to 06:00 in the team's timezone.
5. Read the summary line, for example `Elena Sosa covers Priya Nair on Primary, Thu, Dec 17 – Fri, Dec 18. After that the normal rota continues.`, then click **Save**.

![Cover a shift dialog with Elena covering Priya on Primary tonight](images/cover-a-shift-dialog.png)

Expected result: the schedule lane shows a hollow **Cover** segment for the window, and the **Covers (1)** table lists `Elena Sosa`, `Priya Nair`, `Primary` and the dates. **My on-call** for Elena now shows the shift.

Rules the dialog enforces:

- A cover can span at most 90 days. Split longer ones, or edit the rotation.
- A cover cannot start more than 730 days from now, and cannot be entirely in the past.
- If a cover overlaps an existing one, the dialog warns and the one you save wins for the overlapping hours.
- A swap must happen within one rotation.

To remove a cover, click the trash icon in the **Covers** table and confirm. The rotation takes the window back.

### Mark someone away

Any user can mark themselves away. Marking another person away needs the **Editor** or **Admin** role.

1. On the **Members** tab, click the calendar icon on the person's row (or open **My on-call** and click **I'm away** for yourself).
2. Choose **When**: **Rest of today**, **All day tomorrow**, **Next 7 days**, **Next week, Mon–Sun**, or set the start and end.
3. Optionally add a **Reason**, then click **Mark away**.

![Mark away dialog for Marcus Chen with next week selected and a reason](images/mark-away-dialog.png)

The dialog states the consequence: `Applies on every team Marcus Chen is on in this org. Their shifts go to the next person on each rotation, if there is one.` The schedule shows an **Away** band, and the shifts inside it are skipped. If every person in a rotation is away at the same moment, that is a coverage gap and is reported as one. To end an absence early, use **Clear away** on the member's row.

## Needs attention

The **Needs attention** bar sits on every tab. Its drawer groups what is wrong:

- **Blocking — pages will not be delivered**: for example `This deployment cannot send email, so these pages cannot reach anyone`, listing people affected and the pages sent in the last 7 days.
- **Coverage gaps — a page can run out of people**: for example `Primary and Secondary both put Elena Sosa on call at the same time, so one person holds two positions and a level that pages both would page them twice`, or `Secondary hands Marcus Chen a shift ... that they are marked away for. It will pass to Elena Sosa instead`.

Each finding has an **Open schedule** button. Checks re-run whenever the schedule, escalation or routing changes, or when you click **Re-check now**.

![Needs attention drawer with one blocking finding and three coverage gaps](images/needs-attention-drawer.png)

## My on-call

**Reliability > On-Call > My on-call** is the personal view:

- **Your shifts**: each team and seat you hold (a seat is the position a rotation fills, `Primary` or `Secondary`), when it ends and who is next. A badge shows `On call` while you are. Two icons per row: **Cover my shift** and **Send a test page to <team>**. Both need the **Admin** or **Editor** role; a **Viewer** who is on the team is refused with HTTP 403 and should ask an Editor or Admin to arrange a cover.
- **How we reach you**: your email (`Always on`) and phone (`Not set up` until you add and verify one, see [Add and verify your phone](../incidents/on-call-escalation.md#add-and-verify-your-phone)).
- **History**: the pages you were paged for, with channel, status and time, an unread count, **Unread only** and **Mark all read**.
- **I'm away**: the same dialog as **Mark away**, for yourself.

![My on-call page with shifts, how we reach you and paging history](images/my-on-call.png)

## Troubleshooting

`Rostered, unreachable`, members shown as **Unreachable** and other email problems are listed once in [On-Call troubleshooting](index.md#troubleshooting). These are specific to teams and schedules:

| Symptom | Cause | Fix |
|---------|-------|-----|
| `Primary and Secondary both put <person> on call at the same time` | A team with two members, or a Secondary rotation without an offset. | Move one rotation's start by one shift, or add another member. |
| A shift went to someone else | The scheduled person is marked away. | Check the **Away** band, or **Clear away**. |
| **Cover a shift** is refused | The window is in the past, longer than 90 days, or starts more than 730 days ahead. | Adjust the window. |
| Cannot pick the person who will cover | Only team members can cover. | Add them under **Members** first. |
| Cannot delete a team | It is the default team, an alert names it as its **On-Call Team**, an external alert source names it, or it has open pages. | Read the refusal message: it names the alerts or pages. Point the alerts at another team, make another team the default, or resolve the pages. |
| Cannot remove the last member | Removing them would delete the team, and the team cannot be deleted. | Fix the blocker above, or add another member first. |

## Limits

- Team name 200 characters, rotation name 64 characters.
- A cover is at most 90 days, starts no more than 730 days ahead and cannot end in the past.
- Handover intervals: 8 hours, 12 hours, daily, weekly or every two weeks.
- Follow the sun takes two to four regions.

## Related

- [On-Call](index.md): the end-to-end walkthrough.
- [Escalation policies](escalation-policies.md): decide how the on-call people are paged.
- [Routing](routing.md): decide which alerts reach this team.
- [Pages](pages.md): what responders see and do.
- [On-call escalation](../incidents/on-call-escalation.md): phone verification and reachability.
