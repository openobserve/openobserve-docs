---
title: Product Analytics
metaTitle: RUM Product Analytics in OpenObserve | Funnels, Named Events and Click Heatmaps
description: Product Analytics turns RUM page views and clicks into named events, saved funnels with breakdown, trend and compare views, app filters that hide bots, and click heatmaps drawn on a session replay snapshot.
---

# Product Analytics

Product Analytics answers product questions from the RUM data you already collect: which pages and features people use, where they drop off in a flow such as checkout, whether a release changed conversion, and which elements on a page get the clicks. It reads the page views, clicks, errors and sessions that the RUM SDK sends to the `_rumdata` stream, so there is nothing extra to instrument beyond turning on click tracking.

Use it when the question is about all your users together. The **Sessions** page lists individual visits and plays their replay, the **Error Tracking** page groups errors into issues, and the **Performance** page charts load times and web vitals. Product Analytics adds up the same events across every session into named events, funnels, paths, retention and heatmaps, and links back to the sessions behind each number.

:::note[Availability]
Product Analytics, including heatmaps, is available in every edition: Open Source, Enterprise and Cloud. It does not need a license. It carries a **Beta** tag in the app, which tells you the feature is still evolving, so labels and options can change.

The fine-grained [permissions](#permissions) that control who can change named events, saved funnels and app filters apply only on Enterprise and Cloud, where RBAC is available. In Open Source every user has full access. On Enterprise and Cloud, start a viewer from the **RUM Viewer** preset (read-only) and an editor from the **Product Analytics Editor** preset. A viewer can open every view and heatmap but cannot save anything. If your role is read-only, **New event** and **New funnel** are still shown at first, and a save is refused with a message that says your role can view but not change. See [Permissions](#permissions).
:::

On this page:

- [Set up](#before-you-start): prerequisites and [verifying your data](#verify-your-setup)
- [Your first funnel](#your-first-funnel)
- [Read a funnel](#read-a-funnel)
- [Check whether a release helped](#check-whether-a-release-helped)
- [Troubleshooting](#troubleshooting)
- [FAQ](#faq)
- [API](#api-reference)

## What you can do

| Tab | What it is for |
|---|---|
| **Overview** | Sessions, identified users, pages per session, active users, a trend chart, and ranked tables of pages, clicks and named events. |
| **Funnels** | Build a funnel from pages, clicks, named events and errors, then split it by a breakdown, chart it over time, or compare it to an earlier period. Save it for your team. |
| **Paths** | See what people did next, or just before, a page, click or named event. |
| **Heatmaps** | See which elements on a page get clicked, drawn on a snapshot of the page. |
| **Retention** | See how many people come back, by the day, week or month they first appeared. |
| **Named events** | Give a feature a name by defining the pages and clicks that make it up. |

On Enterprise and Cloud you control who can change named events and funnels with the [`rum_analytics` permission](#permissions).

## Before you start

- **RUM data**: The app must already send RUM data. See [RUM Setup](setup.md).
- **Click tracking**: Click rankings, click funnel steps, named events based on clicks and heatmaps need user interaction tracking turned on in the RUM SDK: set `trackUserInteractions: true`, as described in [RUM Setup](setup.md#rum-configuration). Without it the **Clicks** table shows **Click tracking is not captured**.
- **User identity**: Counting users, retention and the **Active users** strip need an id on the session. `setUser` gives an explicit identity (see [User Context](setup.md#user-context)). When you set none, the browser SDK still records an anonymous id by default (`trackAnonymousUser` is on unless you turn it off), and Product Analytics can count visitors by that id. The tiles then read **Visitors**, **Identified visitors** or **Active visitors** instead of users (see [How users are counted](#how-users-are-counted)). When no identity resolves at all, Product Analytics counts sessions only, and sessions stay available either way.
- **App version**: To compare releases, set `version` (and `env`) in the SDK options. The **All versions** control and the **Version** breakdown read this field. See [RUM Setup](setup.md#rum-configuration).
- **Sampling**: Only sessions the SDK keeps (`sessionSampleRate`) reach OpenObserve, so every count on these pages covers those sessions. An info icon next to the line under the page title says so. See [Custom Sampling](setup.md#custom-sampling).
- **For heatmaps only**: Everything above for click tracking, plus recorded session replay. Turn on recording with `startSessionReplayRecording()` and a non-zero `sessionReplaySampleRate`, as described in [Session Replay](session-replay.md) and [RUM Setup](setup.md#session-replay). The replay has to come from a recent SDK that records the view a replay belongs to, in a `view_id` field of the `_sessionreplay` stream. No release note names the first SDK version that records it, so no minimum version number is published. To see which version you run, read `@openobserve/browser-rum` in your app's `package.json`, or run `npm ls @openobserve/browser-rum`. To see whether the stream has the field, open `_sessionreplay` in **Streams** and look for `view_id` in its schema. When the field is missing, the heatmap shows **Page snapshots need a newer RUM SDK. The session replay recorded here comes from an older SDK, so there is no screenshot to draw on.** Upgrade the SDK, record a new replay and the field appears once it is ingested. Your role also needs read access to the `_sessionreplay` stream (the **RUM Viewer** preset has it).

## Verify your setup

Before you build anything, check that the data is arriving.

1. Open your app, click a few buttons and move between a few pages.
2. Go to **Experience** > **RUM** and confirm the setup check shows data, as described in [RUM Setup](setup.md#verify-installation).
3. Go to **Experience** > **Product Analytics** and open **Overview**. Data shows up a short time after it is ingested. Select **Refresh** and hover it to see the time the data runs through. **Overview** and **Heatmaps** stay blank when your role has no read access to `_rumdata` (and `_sessionreplay` for the heatmap picture). See [Permissions](#permissions).

You should see:

- **Sessions** and **Pages per session** tiles with non-zero values, and your page templates in the **Pages** table.
- Click names in the **Clicks** table. If you see **Click tracking is not captured** instead, no click in the range carries a target name, so turn on `trackUserInteractions` and click again.
- If your org has no RUM data at all, the page shows the RUM empty state with cards that open the setup guide, and the tabs have nothing to show yet.

Bots, test accounts and your own team's traffic change the numbers you see. A built-in bot rule is on by default, and you can hide more sessions or noisy pages with [app filters](#app-filters). The line under the **Overview** tiles tells you how many sessions the filters hid. Look at it before you trust the first counts, and turn on **Include hidden sessions in this view** to see the unfiltered numbers.

**How long data takes to show.** The browser SDK sends events in batches: at the latest every 30 seconds, sooner when a batch fills up (50 events) or when the page is hidden or closed. So allow about a minute after you click through the app, then select **Refresh** and hover it to see the time the data runs through. If the **Overview** is still empty after several minutes, go back to [RUM Setup](setup.md#verify-installation) and [its troubleshooting](setup.md#no-data-appearing).

## Open Product Analytics

Go to **Experience** > **Product Analytics**. The menu item is labeled **Product Analytics**, and the page title reads **Product analytics**. On Enterprise and Cloud an administrator can hide it with `O2_CUSTOM_HIDE_MENUS`: add `productAnalytics` to hide only Product Analytics, or `rum` to hide RUM and Product Analytics together. Open Source ignores this setting, so the menu item is always shown there.

![Product Analytics Overview tab with session, user and pages-per-session tiles, the Trends chart and the Pages table, shown for the past 6 hours](images/product-analytics-overview.png)

The screenshots on this page use a short range (the past 6 hours, or the last few days) of sample data from a test app, so the counts are small. The default range in the app is the past 7 days.

The controls above the tabs apply to every tab:

| Control | What it does |
|---|---|
| **App** | The RUM application to analyze. The picker appears only when your org has more than one app, and then you can pick up to 10 more apps to compare with the main one, side by side. With a single app the control is a plain label. |
| **All envs** and **All versions** | Limit every view to one or more `env` or `version` values. They filter event by event. |
| **App filters** | Opens the [app filters](#app-filters) of the selected app. The number counts the built-in bot rule (when on) plus your session rules. Hidden-page rules are not counted. |
| **New users only** | Shown only on the funnel builder, **Paths** and **Retention**. It keeps only users first seen in the range, which means users with no activity in the 30 days before the range start. It is disabled for a funnel that counts **Sessions**, which is the default (the tooltip reads **New users only works in Users mode**). Switch **Count by** to **Users** to use it. |
| Date range | The default is the past 7 days. |
| Refresh | Reloads the data. Its tooltip shows the time the data runs through. |
| Share | Copies a link that restores the app, filters, range, funnel and other state of the current tab. |

The page keeps all of this in the URL, so a copied link opens the same view. A part of a link that is no longer valid is reset and a **Part of this link was invalid and was reset** message tells you so.

### Terms used on this page

| Term | Meaning |
|---|---|
| **Count by: Sessions** | Each visit counts once per step, and the steps must all happen in that one session. It works without a user id. Start here. A funnel always counts sessions or users, never raw events. |
| **Count by: Users** | Distinct people. A person can finish the steps across several visits, within the window you choose. It needs a user identity, and it lets you use **New users only**. Choose it when a journey spans visits, for example sign up on one day and buy on another. |
| **Visitors** | What the user counts are called when they are counted by the anonymous id (`usr_anonymous_id`) instead of a user id or email: **Visitors**, **Identified visitors** and **Active visitors**. In a funnel, **Count by: Users** then counts distinct visitors. See [How users are counted](#how-users-are-counted). |
| **Window** | The **who finish steps in** setting (Users mode): **the same session**, **1 hour**, **1 day** or **7 days** after step 1. |
| **Median** and **p90** | In the **Time from step 1** column, the typical time to reach that step (median) and the time within which 90 percent of the sessions got there (p90, shown underneath). |
| **~** | A count scaled up from a sample of sessions, shown when a range is sampled (see below). |
| **Low volume** | Too few sessions for the number to be trusted. The threshold depends on where it appears: fewer than 30 at the step above in either period for a compare change, fewer than 10 for a breakdown value or a trend interval. |
| **Still converting** | A trend interval whose sessions can still reach the second step, because the interval is still running or the window has not closed. Excluded from the average. |
| **Partial** | The range covers only part of that day, week or month. Excluded from the average. |

:::note
When a range holds more than 1,000,000 view and click events, drill-downs, paths and retention read a sample of sessions chosen by a hash of the session id, 1 in 2, 4, 8 or 16 depending on the size. Sampled counts are scaled and marked with **~**, and a **Sampled: 1 in N sessions** tag appears on the **Funnels**, **Paths** and **Retention** tabs. Select **Run exact** to count every session. This can fail on a very large range.
:::

## Your first funnel

This walk-through takes a shop app from instrumented clicks to a saved funnel with an alert. It uses fake names (`shop-web`, `Add to cart`). Replace them with your own.

Finish [RUM Setup](setup.md) first, and check your data with [Verify your setup](#verify-your-setup). The `clientToken` is your org's RUM token. Where to find it is described in the [RUM Setup prerequisites](setup.md#prerequisites): the **Real User Monitoring** page under **Data** > **Data sources**. `site` is the address of your OpenObserve instance, written as in the [RUM configuration table](setup.md#rum-configuration), with the port when you use one. The snippet below shows only the options this walk-through needs. Keep the other options from your setup, such as `apiVersion`.

1. **Turn on click tracking in the SDK.** In the SDK `init` call set `trackUserInteractions: true`, a `version` and an `env`, and identify the person:

    ```javascript
    openobserveRum.init({
      applicationId: 'shop-web',
      clientToken: 'your-client-token-here',
      site: 'localhost:5080',
      insecureHTTP: true,
      organizationIdentifier: 'default',
      service: 'shop-web',
      env: 'production',
      version: '1.5.0',
      trackUserInteractions: true,
      sessionSampleRate: 100,
    });
    openobserveRum.setUser({ id: 'demo-user-1' });
    ```

    The snippet points at a local instance over plain HTTP, so `site` carries the port and `insecureHTTP` is `true`, as in the [RUM Setup](setup.md#initialize-the-sdk) example. For an instance on HTTPS, use your own address (for example `openobserve.example.com:5080`) and leave `insecureHTTP` out or set it to `false`.

    By default a click is named from the element's on-screen text. To name clicks from an attribute instead, add the `actionNameAttribute` option to the same `init` call, for example `actionNameAttribute: 'data-test-id'`, and put the attribute on the elements: `<button data-test-id="add-to-cart">Add to cart</button>` is then recorded as `add-to-cart`. [RUM Setup](setup.md#rum-configuration) does not list this option. See also [Where a click name comes from](#where-a-click-name-comes-from).

    Browse the shop and click **Add to cart** and **Place order** a few times. Wait about a minute for the SDK to send the events, then open **Product Analytics** > **Overview**, refresh, and confirm the **Clicks** table lists `Add to cart`.

2. **Name the click.** Open the **Named events** tab, select **New event**, enter **Added to cart**, choose the **Click** rule type with **Is one of**, pick `Add to cart` from the list, and check the **Matched N sessions** line under the rules. Select **Create named event**. The event appears in the list. Create a second named event the same way: **Purchase completed**, with a **Page** rule that matches your order-confirmation page (for example `/checkout/success`) or a click rule on the confirm button. You need permission to create named events; on Enterprise and Cloud that is the Create permission in [Permissions](#permissions). See [Create a named event](#create-a-named-event).

3. **Build the funnel.** Open **Funnels** and select **New funnel**. For step 1, if your app has different pages, pick your most common entry page from the list. In this example it is the `/products/:id` entry page. Select **Add step** and pick the named event **Added to cart**, then add the page `/checkout`, then the named event **Purchase completed**. With the sample data of the screenshot below (a range of its own, not the range of the compare example later on this page) you see four rows: 437 sessions, 252 (57.7 percent of the previous step), 141 (56.0 percent), 62 (44.0 percent), and an **Overall conversion** of 14.2 percent. Your numbers will differ.

    ![Funnel with four steps from a product page to a completed purchase, showing sessions, conversion and time per step](images/product-analytics-funnel.png)

4. **Read it.** The headline says **62 of 437 sessions**, with a median and p90 time to convert. The **dropped** line under each step is where people left, as a count and as a share of the sessions that reached that step. The app does not mark a worst step by itself (with **Compare to** on, only a drop that got worse than in the previous period turns red), so compare the shares yourself. In the screenshot, 185 sessions (42.3%) left after the product page, 111 (44.0%) after **Added to cart**, and 79 (56.0%) after **/checkout**. The biggest drop is the one with the largest share, so here it is after **/checkout**: 79 of the 141 sessions that reached it never bought. The largest count is after the product page, but that step also has the most people in it, so a count alone overstates it. Select the **79 dropped (56.0%)** line to see what those sessions did instead, how often they hit errors or frustration, and to open their replays.

    You should see, on a small test app, a few hundred sessions at most in step 1, a count that falls at every step, and an **Overall conversion** between 0 and 100 percent that matches the last row over the first. If step 1 is zero, or a later step is zero while the earlier ones are not, see [A step or named event shows zero](#a-step-or-named-event-shows-zero). A handful of sessions gives a noisy rate, so click through the shop a few dozen times before you read the percentages.

5. **Save it.** Select **Save**, enter **Checkout conversion** and select **Save**. The funnel now appears on the **Funnels** tab for everyone in the org who can open Product Analytics.

6. **Watch it.** The **Alert** and **Add to dashboard** buttons sit in the toolbar at the top right of the funnel, next to **Recent** and **Save**. Select **Alert** to start an alert that fires when conversion drops below its current value. A confirmation dialog titled **Add alert** opens, with your app's funnel (for example `shop-web funnel`) under the title. It asks you nothing: it shows two notes, that the alert keeps a copy of the funnel's SQL, so later edits to the funnel or its named events do not change it, and that it uses the app's app filters as they are now, so re-create the alert after they change. Select **Continue to alert** (or **Cancel**) and the alert form opens with the `_rumdata` stream, the funnel's SQL and a period taken from your date range already filled in, ready for you to review and save. Select **Add to dashboard** to put the funnel on a dashboard panel. Its dialog asks for a folder, a dashboard and a tab, and the primary button is **Add**. See [Funnel controls](#funnel-controls) for the conditions.

If a step shows zero, see [A step or named event shows zero](#a-step-or-named-event-shows-zero).

Heatmaps need session replay as well as click tracking. If you want a heatmap next, check [Before you start](#before-you-start) first.

## Use Product Analytics

### Overview

The **Overview** tab summarizes an app for the selected range.

- **Tiles**: **Sessions**, **Identified users**, **Pages per session** and **Sessions with a user id**. Under the tiles, a line tells you how many sessions the app filters hid, with an **Include them** link. When users are counted by the anonymous id, the user tile reads **Visitors**, or **Identified visitors** with the share of sessions it covers when only part of the sessions carry one. Counting by a partly set user id reads **Identified users** with the share.
- **Active users**: Users active in the last 24 hours, 7 days and 30 days, as of the end of the range, titled **Active visitors** when counting by anonymous id. The 30-day figure always looks back 30 days from the range end, whatever range the picker shows.
- **Trends**: Sessions or users per day, and per week when the range is longer than 31 days. Use the **Trend** action on a page, click or named event row to plot it as its own series. The chart holds up to five series.
- **Pages**: Page templates with ids collapsed, for example `/products/:id`. Switch between **All pages**, **Entry pages** and **Exit pages**. Each row shows sessions, users, views, share of sessions and the change from the previous period.
- **Clicks**: Click target names, with empty targets left out.
- **Features**: Your [named events](#named-events) ranked by use.
- **Rising** and **Declining** chips filter a table to rows whose sessions rose or fell by 50 percent or more.

Each row has three shortcuts: **Build funnel** starts a funnel at that page or click, **Paths from here** opens [Paths](#paths) anchored on it, and **Trend** adds it to the chart.

#### How users are counted

Product Analytics counts users by the first of `usr_id`, `usr_email` and `usr_anonymous_id` that identifies at least half of the sessions in the range. When none does, it uses the best partial one and labels the tiles with the share of sessions it covers.

If one value of that field covers more than 20 percent of the identified sessions, it is probably a test or shared account. It is left out of every users count, funnel and retention grid, and an **identity value excluded** tag appears in the header. Select the tag and choose **Include it** to count it again.

### Named events

A **named event** gives a feature a name. You define it once from the pages, clicks or errors that make it up, and then use it as a step in funnels, as an anchor in paths and retention, and as a series in the trend chart. A named event matches when any one of its rules matches, and its rules apply to past data as well as new data.

Open the **Named events** tab to see the events of the selected app, with their rules, the saved funnels that use them, and when each was last updated.

![Named events list with four events and their rules](images/product-analytics-named-events.png)

#### Create a named event

1. Open the **Named events** tab and select **New event**.
2. Enter a **Name** of up to 80 characters. A name is unique within an app, ignoring case.
3. Choose a rule type and fill it in:

    | Rule type | Match options | Notes |
    |---|---|---|
    | **Page** | **Equals**, **Starts with**, **Matches regex**, **URL parameter**, **Referrer host** | A page value is a page template such as `/checkout/success`, with ids collapsed. **URL parameter** matches views whose URL carries a parameter, optionally with a value. **Referrer host** matches the host the visitor came from, including any subdomain. |
    | **Click** | **Is one of**, **Starts with**, **Contains**, **Matches regex** | **Is one of** takes 1 to 20 click names. The list offers the clicks seen in your data, and you can also type any name that is not in the list. |
    | **Error** | **Equals**, **Starts with**, **Contains**, **Matches regex** | Matches the error message. |

4. Optionally set **On page** to match only when the click or error happens on one page.
5. Select **Add rule** to add alternatives. An event can have up to 10 rules.
6. Check the line under the rules, for example **Matched 135 sessions in range**. It counts the sessions the definition matched in the last 7 days up to now, whatever date range is picked on the page, so use it as a sanity check, not as the count for your range. A referrer or error rule shows no count when the app's data has no referrer or error message column yet. When a **URL parameter** rule matches nothing in those 7 days, the line reads **No view in the past 7 days carries this parameter** and an **Open in Logs** link next to it opens `_rumdata` in Logs with the same condition, so you can read the raw URLs. That link appears only for URL-parameter rules, never for click, page or error rules, and it is locked when Logs is not available to you.
7. Select **Create named event**.

![Named event editor with the Added to cart event defined as a click rule and the matched-sessions preview](images/product-analytics-named-event-editor.png)

An app can have up to 50 named events. From the list you can edit, duplicate or delete an event, search by name, and delete several at once. Deleting an event that saved funnels use asks you to confirm and names the funnels, and those funnels then show a **Deleted event** step.

:::note
A rule never matches on a URL parameter that carries a credential: `id_token`, `access_token`, `code` and `token` are refused.
:::

#### Where a click name comes from

A click name is the target name the SDK records for the element that was clicked. By default it is the element's on-screen text, which can change with your copy. For stable names set the SDK option `actionNameAttribute` to an attribute you put on the elements (for example `data-test-id`), and the SDK names clicks from it. The **Overview** shows a hint about this when most of your click names look like on-screen text.

To find the exact string for a rule, open the **Clicks** table on **Overview** or the click picker in the named event editor, which both list the click names seen in your data. A rule must match the name as recorded, so a renamed button needs a new rule or a **Starts with**, **Contains** or **Matches regex** rule.

### Funnels

A funnel counts how many sessions, or users, go through an ordered list of steps. Open the **Funnels** tab to see the saved funnels of the app, or select **New funnel** to build one. A new funnel starts with **Build a funnel**, where you pick a top entry page to begin.

#### Build a funnel

1. On **Funnels**, select **New funnel**.
2. Pick step 1. Choose one of the top entry pages, or open **Or pick step 1 from pages and clicks** and choose a named event, page, click or error.
3. Select **Add step**. The picker suggests the **Most common after step N** steps first, then lists named events, pages, clicks and errors, and has a search box. A funnel has up to 10 steps, and needs at least 2 to be saved.
4. Repeat until the flow is complete. Drag a step by its handle to reorder it, or use the step menu to move or remove it.

The steps table shows, for each step, the sessions that reached it, the conversion from the previous step, the time from step 1 (the median, with the 90th percentile under it) and the conversion from step 1. The headline **Overall conversion** is the last step over the first. Steps are matched in order, and other events may happen between them. The **Why N?** link next to the headline shows how the first-step count was reached, including the sessions removed by bots, app filters, synthetic tests and filters.

#### Funnel controls

| Control | What it does |
|---|---|
| **Count by** | **Sessions** counts each session once per step. **Users** counts distinct users and lets a user finish the steps across several sessions. **Users** needs a user identity, and falls back to sessions when none resolves. Users mode always runs exact and can be slow on a large range. |
| **who finish steps in** (Users mode only) | How long after step 1 a user has to finish the steps: **the same session**, **1 hour**, **1 day** or **7 days**. In **Sessions** mode the steps always have to happen in the same session. |
| **View as** | **Steps** shows the table. **Trend** charts conversion over time. |
| **Compare to** | Compares with an earlier period. See [Compare](#compare-to-an-earlier-period). |
| **Breakdown** | Splits every step by a field. See [Breakdown](#break-a-funnel-down). |
| **Filter all steps** | Keeps only sessions that match every condition, for example country is one of or browser does not contain. The filter is saved with the funnel. A funnel holds up to 10 filters. |
| **Exclusion steps** | Removes a session from the count when it did a page or click between two steps, or within a number of seconds after a step. A funnel holds up to 5 exclusions. |
| **Step filters** (funnel icon on a step) | Narrow one step. A page step can require a time on the page of at least a number of seconds, a frustration signal, a JavaScript error on the view, or a URL parameter or referrer host condition. Any step can require property conditions on its own events. |
| **Alert** | Starts an alert that fires when conversion drops below its current value. It needs a funnel of two or more steps whose counts have finished loading, and the **Steps** view: in the **Trend** view the button is disabled with the hint **Switch to Steps to set an alert**. |
| **Add to dashboard** | Adds the funnel, or its conversion over time, as a dashboard panel. Only sessions funnels without a breakdown can be added. The panel keeps the steps and named-event rules as they are when you add it. |

**Exclusion steps and app filters are different tools.** An exclusion step belongs to one funnel. It removes a session only when that session did a given page or click at a given point in that flow, and it is saved with the funnel. An [app filter](#app-filters) belongs to the app. It hides whole sessions, or pages from the lists, in every tab for everyone, whatever they did. Use an exclusion to ask for people who did not do something between two steps, and an app filter to remove bots, test accounts or noisy pages. A page you hide with an app filter disappears from **Pages**, **Paths** and the step suggestions, but a funnel step that names that page still counts it.

#### See why people dropped off

On the steps table, select the **dropped** count between two steps to open a side panel that shows what those sessions did instead, how often they had errors or frustration compared with the sessions that converted, and a list of the dropped sessions. From there you can open a session replay or open **Paths** for the dropped sessions only. The session list shows each session id and its user label, which is the value of the field the page counts users by (user id, email or anonymous id), with error and frustration counts and the active duration. See [Who can see user data](#who-can-see-user-data).

#### Break a funnel down

Select **+** next to **Breakdown** and choose a field to split every step by. Built-in fields are **Browser**, **OS**, **Device**, **Country**, **Version** and **Env**, plus **App** when more than one app is selected. You can also choose any other column of the RUM stream, such as a payment method that your app records on a click. Then pick **Value from**, the step the value is read from, or let the data pick the first step that carries it (**Automatic**). A session that straddles a change, such as a release, is counted under the value it carried at that step.

The table lists the five values with the most sessions and groups the rest as **Other**. There is no control to list more than five, so use **Filter all steps** to look at a value that lands in **Other**. Sessions that left before the value was set show as **Left before step N**. Values with fewer than 10 sessions at the step named in the note under the table are marked **Low volume**. One breakdown applies at a time. A field the app's data does not have reads as not set for every session, with a message that says so.

![Funnel split by version, showing conversion for each version at every step](images/product-analytics-funnel-breakdown.png)

#### Chart conversion over time

Switch **View as** to **Trend**. Choose the pair of steps to chart in **Conversion from** and **to**, and an **Interval** of **Auto**, **Day**, **Week** or **Month**. The chart plots the share of sessions that entered the first step of the pair and reached the second, and the average conversion over the range.

- The range must cover at least 2 days, otherwise the chart asks for a longer one. It also shows at most 36 intervals, so pick a longer interval for a long range.
- An interval that is still running or can still convert is marked **Still converting**, and one cut by the range edge is marked **Partial**. Neither counts toward the average.
- An interval with fewer than 10 sessions is marked **Low volume**.
- An interval has no point on the line when nobody entered the first step of the pair in it, because there is no rate to draw. It also has none before your RUM data starts.

![Funnel Trend view with conversion from the first step to the last step per day, with the date range and time zone under the chart](images/product-analytics-funnel-trend.png)

The line under the chart shows the date range and the time zone the days are cut in, which is the time zone currently set in the app (UTC when none is set). The screenshot shows `America/Sao_Paulo` because that was the time zone set when it was taken.

#### Compare to an earlier period

Open **Compare to** and choose **Previous period**, **1 hour ago**, **1 day ago** or **1 week ago**. Each option shows the range it compares with. There is no custom date: **Previous period** is the window of the same length that ends where your range starts, and the other options shift the range back by a fixed amount. An option is disabled with a reason when its range overlaps the current one (**overlaps this range**) or equals the previous period (**same as previous period**). Compare works on ranges of up to 31 days.

Every step then shows its conversion for both periods, the change in percentage points, and a **vs** line under the headline. Hover a change to read its 95 percent interval and the number of sessions behind it. Steps with too few sessions to trust (fewer than 30 at the step above, in either period) are marked **low volume**. In the **Trend** view the previous period is drawn as a second line.

Compare also works with a breakdown on. In the **Steps** view each breakdown value shows its previous-period conversion and change. In the **Trend** view the chart has no comparison line while a breakdown is on, because each value of the field is its own line, and the headline still compares the whole funnel.

![Funnel compared with the previous period, with the change in conversion at each step](images/product-analytics-funnel-compare.png)

To judge whether a change is real, see [Check whether a release helped](#check-whether-a-release-helped).

#### Save a funnel

Select **Save**, enter a name of up to 80 characters and an optional description of up to 500 characters, and select **Save**. Saved funnels are shared with everyone in the organization who can open Product Analytics, and appear on the **Funnels** tab.

![Saved funnels list with the funnel name, its steps, when it was last updated and by whom, and the rename, duplicate and delete actions](images/product-analytics-saved-funnels.png)

- An app holds up to 50 saved funnels, and a funnel name is unique within an app.
- To save or read funnels from a script instead of the UI, see the [API reference](#api-reference).
- Saving also stores a snapshot of the funnel's SQL for the whole app, without the page's env, version or compared apps. Later edits to its named events do not reach that stored snapshot.
- Saved funnels keep the steps, filters, exclusions, window, count unit and breakdown. They do not keep the **Compare to** choice, which lives only in the link. To share a compared view, use **Share** or **Copy link**.
- If someone else changes a funnel while you edit it, saving asks whether to **Reload** their version or **Overwrite** it with yours. A funnel deleted by someone else offers **Save as new**.
- From the list you can **Rename**, **Duplicate** and **Delete** a funnel, and delete several at once. **Copy link** is only in the **...** menu of an open funnel, which also has **Rename**, **Duplicate** and **Delete**.

### Paths

The **Paths** tab shows what people did after, or before, a starting point. It answers where people go from a page, which click leads to which page, and what the sessions that dropped out of a funnel did instead.

1. Open the **Paths** tab. Under **From**, pick the **anchor**: a named event, a page or a click. The list is searchable. On a funnel, the dropped-sessions panel can also open **Paths** from a drop-off point, and the anchor then reads **From drop-off after step N** with a **Clear funnel scope** control.
2. Choose **next** to see what people did after the anchor, or **previous** to see what they did just before it.
3. Set the depth with the steps selector: 1 to 5 steps. The default is 3.
4. Choose what counts as a step: **pages and clicks**, **pages** or **clicks**. Turn on **New users only** in the header to keep only users first seen in the range.
5. Read the flow diagram. Each column is one step away from the anchor, each box is a page or click with its sessions and share, and the links show how many sessions went from one box to the next. The most common paths are drawn, and a note says what share of the anchor sessions they cover, so the box counts are at least the values shown. **Left the app** marks sessions that ended there, and **Session start** marks a path that reaches the start of the session.
6. Read the **Top paths** table under the diagram. It lists each full path, most common first, with its sessions and its **Share of anchor**, the part of the anchor sessions that took it. The caption says how many sessions reached the anchor.
7. Select a path to open its sessions in a side panel, and from there a replay. Select **Build funnel from this path** to turn the path into the steps of a new funnel.

For example, anchored on **Added to cart** and looking at the **next** 3 steps, a result such as `/checkout` > `Place order` > `/checkout/success` with a **Share of anchor** of 31% would mean that 31 percent of the sessions that added to cart went on to place an order in those three steps. The numbers in this example are made up to show the layout, not taken from a run.

Pages you hide with app filters drop out of paths, and a footnote lists them. If the anchor itself is a hidden page, the tab says so and asks you to pick another.

:::note
**Paths** was not run in the test app while this page was written: the tab opened and listed the named events as anchors, but no result loaded in that environment. The steps above are described from the product code.
:::

### Retention

The **Retention** tab groups users into cohorts by the first day, week or month in the range in which they showed the start event, and shows what share of each cohort came back in each later period. **Start** and **Return** can be any page, click or named event, or any activity. Choose **Per** as **auto**, **day**, **week** or **month**. Select a cell to see who returned.

The **On** and **On or after** toggle at the end of the controls changes what a cell counts. **On** counts the share of the cohort active in that exact period. **On or after** counts the share active in that period or any later one, so it never reads lower than **On**. A new tab starts with **Start** set to **Start: any activity (first seen in range)**, **Return** set to **Return: any activity**, **Per** set to **auto** and the toggle on **On**. To change **Start** or **Return**, open the picker and choose a page, a click or a named event, and select the clear control to go back to any activity.

Retention follows the same person across sessions, so it needs a user identity. Without one the tab explains how to set it up. The range must cover at least 2 periods and at most 36, and a **Per** option that does not fit is disabled with the reason. See [Read the Retention grid](#read-the-retention-grid) for how to read it.

### Heatmaps

The **Heatmaps** tab shows which elements of a page get clicked. It draws the clicks over a snapshot of the page, taken from a recorded session replay, and ranks the elements in a table next to it.

![Click heatmap of a product page, with the page picture, the click heat overlay and the ranked elements panel](images/product-analytics-heatmap.png)

#### What a heatmap needs

Check the heatmap prerequisites in [Before you start](#before-you-start). In short, the page has two parts, and each fails on its own:

- **The ranking** needs clicks recorded with the element each click landed on. Without that, the page shows **Clicks were recorded, but not which element was clicked, so there is no ranking for this page**.
- **The picture** needs a recorded replay of that page and read access to `_sessionreplay`. Without a replay of that page the picture is replaced by **No session replay was recorded for this page**, and an older SDK shows **Page snapshots need a newer RUM SDK**. The ranking is still shown.
- The picture comes from a recorded view of the selected page that has a full snapshot. OpenObserve prefers the view with the most recorded actions, looks first in the selected range and then back up to 30 days, and shows the page as it looked when it was recorded.

#### Read a heatmap

1. Open the **Heatmaps** tab. The page picker lists the pages with clicks in the range, by number of clicks and sessions. Choose one, or search by URL.
2. Choose a **Device type** (the buttons next to the page picker): **All**, **Desktop**, **Tablet** or **Phone**. Devices are told apart by the viewport width recorded with each click: under 768 pixels is a phone, 768 to 1,023 is a tablet, and 1,024 or more is a desktop. Clicks with no width are counted under **All** only.
3. Read the totals above the picture: **Clicks**, **Sessions** and **Frustrated clicks**. A frustrated click is one flagged by the SDK as a rage click (rapid repeated clicks on the same element; in the current browser SDK source, three clicks within one second and within 100 pixels of each other, with no text selection or scrolling in between), a dead click (the click produced no response) or an error click (the click triggered a JavaScript error).
4. Pick an **Overlay**:

    | Overlay | What it draws |
    |---|---|
    | **Heatmap** | A density glow on every clicked element, brighter for more clicks. |
    | **Markers** | A numbered marker on each element in rank order. Hover for the details. |
    | **Both** | The glow with the markers. |

5. Use **Heat opacity** to fade the glow, **Auto-scroll to hotspot** to scroll the picture or the list to the element you hover, and **Full screen** for a larger view.

The glow is drawn at the center of each clicked element and sized to it. It shows how much each element is clicked, not where inside the element people clicked. The picture is a snapshot, not a live page, so it can differ from your page today. The counts cover the sessions the SDK kept, so they are a sample when your sample rate is below 100.

#### Rank elements

The panel next to the picture lists each element by its CSS selector and click name, with its clicks, its share of all clicks, its sessions, and the rage, dead and error clicks. Hover a row to outline the element on the page, and hover the page to highlight its row.

- Search **Filter elements by name or selector**, and sort by **Most clicks** or **Fewest clicks**.
- **Off snapshot** keeps the elements that were clicked but cannot be found on the snapshot, for example because the page changed since it was recorded. **Frustrated only** keeps elements with a frustration signal.
- **Possibly never clicked** lists buttons, links and inputs on the snapshot that received no clicks. It is available when at least 90 percent of the clicks can be placed on the snapshot.
- A note such as **Top 50 pages and 500 elements by clicks** appears when a list is cut off, and **N of M elements drawn** says how many were placed.

You can also open a heatmap from a session. On a session row of the **Sessions** list the control is an icon-only button, and its tooltip reads **Opens the heatmap for the page this session started on**. In the session viewer header it is a **View heatmap** button with text. Both open the heatmap for the page that session started on. See [Session Tracking](sessions.md).

## Evaluate and check results

### Read a funnel

The page has no benchmark for a good conversion rate, because it depends on your flow. Judge a funnel against your own earlier numbers, and read it in this order:

1. **Overall conversion** and **N of M sessions**. Check that M, the number who entered, is large enough to trust (see [Check whether a release helped](#check-whether-a-release-helped) for a size guide).
2. **The biggest drop.** On this page the biggest drop is the step with the largest **dropped** share, meaning the part of the sessions that reached the step and did not reach the next one. The percentage next to each **dropped** count is that share. The app does not pick or highlight it for you, so read down the percentages. Do not rank by the count alone: the first steps hold the most people, so they lose the most sessions even when they lose a smaller share. With **Compare to** on, a drop that is worse than in the previous period shows in red.
3. **The dropped panel.** Select the **dropped** count. A high error or frustration rate among dropped sessions compared with converted ones points to a broken step. A low one points to a design or intent problem, so open a few replays.
4. **Breakdown.** Split by **Browser**, **Device**, **Country** or **Version** to see whether the drop is in one segment.
5. **Compare.** Check whether it is new or has always been like this.
6. **Paths and Heatmaps.** For the step where people leave, open **Paths from here** or the page's heatmap to see what they did instead.

In the sample funnel above (437 sessions, 14.2 percent overall) 185 of 437 sessions (42.3 percent) leave after the product page, 111 of 252 (44.0 percent) leave after **Added to cart**, and 79 of 141 (56.0 percent) leave after **/checkout**. The largest count is after the product page, but the biggest drop by share is after **/checkout**, where more than half of the people who got that far did not buy. Open the dropped panel there first, then on the **Added to cart** step.

### Worked example: did the redesign help?

Suppose you shipped a checkout redesign and want to know whether it helped. The compare screenshot in [Compare to an earlier period](#compare-to-an-earlier-period) uses the sample funnel with **Compare to** set to **Previous period**. The counts under each step are the current period, with the previous period after **vs**.

| Step | This period | Previous period | Change | 95 percent interval | Reading |
|---|---|---|---|---|---|
| Overall (product page to purchase) | 23 of 129 = 17.8% | 31 of 210 = 14.8% | +3.1 pts | about +/- 8.2 | Spans 0: noise |
| Added to cart, from the product page | 80 of 129 = 62.0% | 113 of 210 = 53.8% | +8.2 pts | about +/- 10.8 | Spans 0: noise |
| /checkout, from Added to cart | 48 of 80 = 60.0% | 63 of 113 = 55.8% | +4.2 pts | about +/- 14.1 | Spans 0: noise |
| Purchase completed, from /checkout | 23 of 48 = 47.9% | 31 of 63 = 49.2% | -1.3 pts | about +/- 18.8 | Spans 0: noise |

The interval figures are computed with the formula the app uses (a normal approximation for the difference of two proportions); hover a change in the app to read the same figure. The overall rate and the first two step rates rose, but the last step, **Purchase completed**, fell by 1.3 points (23 of 48 against 31 of 63). Every interval spans 0, so with 129 and 210 sessions you cannot say the redesign helped or hurt, and the rise in three rows and the fall in the last are both noise. You need more sessions, a longer range, or a larger effect.

### Check whether a release helped

1. **Set the range to start at the release.** Pick an absolute range that starts at the release time and runs to now, or to the end of the period you care about. Only sessions that entered the funnel inside the range are counted, and events outside the range are not read.
2. **Compare to Previous period.** It compares with a window of the same length right before the release. The compare picker has no custom date, so the range length decides how far back it looks. **1 week ago** shifts the range back exactly 7 days, so for a range of up to 7 days it compares the same weekdays.
3. **Read the change and its interval.** Hover the change in percentage points to read the 95 percent interval. If the interval includes 0, treat the change as noise. If it does not, the direction is reliable.
4. **Check the volume.** A change marked **low volume** has fewer than 30 sessions at the step above in one of the periods. Do not decide on it.
5. **Allow for the calendar.** A weekend against a weekday, a sale or a holiday moves conversion without any release. Prefer periods of whole weeks.

A rough guide to how many sessions it takes, from the same formula, for two periods of equal size where the previous step has n sessions in each:

| Sessions at the step above, in each period | Interval at about 20% conversion | Interval at about 50% conversion |
|---|---|---|
| 100 | +/- 11 pts | +/- 14 pts |
| 500 | +/- 5 pts | +/- 6 pts |
| 1,000 | +/- 3.5 pts | +/- 4.4 pts |
| 5,000 | +/- 1.6 pts | +/- 2 pts |

A change smaller than the interval is not distinguishable from noise.

**By app version instead.** If you set `version` in the SDK, you can split by release rather than by time. Add **Breakdown** > **Version**, or limit the page with **All versions**. The breakdown reads the version at the step you choose in **Value from**, so a session that spans a release counts under the version it had at that step. The **All versions** filter works event by event: a session that spans a release contributes only the events recorded under the selected version. For new users only, set **Count by** to **Users** and turn on **New users only**, which drops people with activity in the 30 days before the range start, so the comparison excludes users who started before the release. Compare and breakdown can be combined, but the two views answer different questions: time, or version.

In the breakdown screenshot (a different range than the compare example), version 1.4.0 converts 17 of 240 sessions (7.1 percent) and version 1.5.0 converts 45 of 197 (22.8 percent), a difference of 15.8 points. Worked by hand with the same formula the interval is about +/- 6.7 points, so the gap is well outside noise. The breakdown table does not draw this interval itself.

### Read the Retention grid

Each row is a cohort, the people who first showed the start event in that day, week or month, with its size. Each column is the period after it: **Day 0** is the period the cohort started in, **Day 1** the next day, and so on (**Week N** or **Month N** with those periods). A cell is the share of the cohort active in that period.

For example, a row for a Monday cohort of 200 users with 30 percent in **Day 1** means 60 of them were active on Tuesday under **On**. Under **On or after**, **Day 1** counts users active on Tuesday or any later day in the range, so it is never lower than **On**. For week-4 retention, set **Per** to **week** and read the **Week 4** column. Hatched cells are periods still running and are left out of the **All cohorts, weighted** row. A cohort is the first period in the range with the start event, so people who were active before the range count in their first period here. Turn on **New users only** to keep them out.

A small sample grid shows the arithmetic. It is made up to show how the cells are worked out, not taken from a run. A Monday cohort of 200 users, with **Per** set to **day**:

| Column | Users active (**On**) | **On** | Users active that day or later (**On or after**) | **On or after** |
|---|---|---|---|---|
| **Day 0** | 200 | 100% | 200 | 100% |
| **Day 1** | 60 | 60 / 200 = 30% | 90 | 90 / 200 = 45% |
| **Day 2** | 40 | 40 / 200 = 20% | 70 | 70 / 200 = 35% |
| **Day 3** | 50 | 50 / 200 = 25% | 50 | 50 / 200 = 25% |

The **On or after** counts are distinct users, so they are not the sum of the **On** counts: a user active on Tuesday and Wednesday counts once in **Day 1** under **On or after**, and in each of the two days under **On**. On the last day of the range the two modes match, because no later day exists.

### Why your numbers differ from another tool or your SQL

Product Analytics numbers can differ from another analytics tool or a SQL query on `_rumdata` for these reasons:

- **Bots and app filters.** The built-in bot rule and your saved rules hide sessions. The **Why N?** link on a funnel shows the removal counts. Turn on **Include hidden sessions in this view** to compare.
- **Synthetic sessions** are always excluded.
- **SDK sampling.** Only the sessions the SDK keeps (`sessionSampleRate`) exist in OpenObserve.
- **Sampled queries.** Above 1,000,000 view and click events a range is sampled and counts are scaled and marked **~**. Select **Run exact** to count everything.
- **Ordered matching.** A funnel step counts only when it follows the previous step, with other events allowed in between. A plain count of events per page does not.
- **Sessions or Users.** Sessions counts a visit once, Users counts a person across visits.
- **Identity exclusion.** A value covering more than 20 percent of identified sessions is left out of users counts.
- **Time zones.** Day boundaries use the time zone set in the app, not necessarily UTC.
- **The range.** Only events inside the range are read, so a flow that started before the range start is not seen from its first step.

## Configure and tune

### App filters

App filters decide which sessions and pages an app's Product Analytics views ignore. They are saved per app, apply to every tab for that app at query time, and are the same for everyone in the organization. Select **App filters** in the header to edit them.

Two things work differently from what you might expect. A hidden page vanishes from **Pages**, **Paths** and the step suggestions, but a funnel that names it as a step still counts it. And app filters are not the same as a funnel's **Exclusion steps**: filters remove sessions or pages for the whole app, while an exclusion applies to one funnel and only when a session did a given page or click at a given point. See [Funnel controls](#funnel-controls).

![App filters drawer with the built-in bot rule on, 24 sessions removed, an empty Hidden sessions section and an empty Hidden pages section](images/product-analytics-app-filters.png)

| Section | What it does |
|---|---|
| **Built-in bot rule** | On by default for every app. Removes sessions from the browser families `HeadlessChrome`, `PhantomJS` and `Spider`, and the device family `Spider`. |
| **Suggestions** | Values that stand out in the selected range, such as a bot-like browser family or one user identity that holds a large share of sessions, with a **Hide** action for each. |
| **Hidden sessions** | Session rules. A session is hidden when any rule matches. Each rule picks a field, a match and values. |
| **Hidden pages** | Pages dropped from **Pages**, **Entry and exit**, **Paths** and step suggestions. A funnel step that names a hidden page still matches. |

Session rules can use these fields: **Browser family**, **OS family**, **Device family**, **Country**, **City**, **User id**, **User email**, **Anonymous id**, **Env** and **Version**. The match is **is**, **is one of**, **starts with**, **ends with**, **contains** or **matches regex**. An app can have up to 20 session rules and up to 20 hidden-page rules, and a rule takes up to 20 values. The drawer previews how many sessions remain, and shows who saved the rules last and when.

Synthetic monitoring sessions are always excluded and cannot be switched back on.

To look at hidden sessions without changing the rules, turn on **Include hidden sessions in this view** in the drawer or the funnel side panel. The change applies to your view only, and a banner reminds you. Saved funnels and other people's views are not changed. When the rules change after a funnel was saved, the funnel shows **App filters changed since this funnel was saved** and its counts already use the new rules.

### Permissions

Permissions for Product Analytics apply only on Enterprise and Cloud, where [RBAC](../../account-administration/identity-and-access-management/role-based-access-control.md) is available. In Open Source every user can read and change everything on this page.

With RBAC, these permissions apply:

| What you want to do | Permission you need |
|---|---|
| Open Product Analytics and see named events, saved funnels and app filters | Read access to the `_rumdata` stream. |
| Open a heatmap with its page picture | Read access to the `_rumdata` and `_sessionreplay` streams. The **RUM Viewer** preset has both. |
| Create a named event or a saved funnel | **Create** on the **RUM Product Analytics** module (`rum_analytics`) of the organization. |
| Edit or rename a named event or a saved funnel, and save app filters | **Update** on the module. App filters are saved with the same update permission as named events. |
| Delete a named event or a saved funnel | **Delete** on the module. |

A role that can read RUM data but does not have the module permissions can open every view. The app does not know the role is read-only up front: the **New event** and **New funnel** buttons are shown at first. When the role saves something, the change is refused, and from then on, for that app, the app treats the role as read-only for that part of the page:

- A refused named-event save shows **Your role can view but not change named events (RUM Product Analytics permission)**. It locks named events and app filters, which share that permission. A banner repeats the message, **New event** is hidden, and the edit, rename, duplicate and delete actions on the **Named events** list are disabled with a tooltip.
- A refused funnel save shows **Your role can open but not change saved funnels (RUM Product Analytics permission)**. It locks the saved funnels list only, so the edit, rename, duplicate and delete actions there are disabled. Named events stay as they were.
- **New funnel** stays visible to a role that can read `_rumdata`, even a read-only one, because it only starts an unsaved draft on the **Funnels** tab. Saving that draft is refused the same way. A role that cannot read `_rumdata` sees **Your role cannot read RUM data (the _rumdata stream)** and **New funnel** is hidden.

To grant the permission, edit a custom role in **IAM** > **Roles** and grant the module, or start the role from the **Product Analytics Editor** preset. The module has no **List** or **Get** permission, because reads follow `_rumdata`. See [Role-Based Access Control](../../account-administration/identity-and-access-management/role-based-access-control.md#rum-product-analytics-permissions).

#### Who can see user data

The funnel drop-off, path and retention session lists show a session id and a user label, which is the value of the field Product Analytics counts users by: the user id, the email or the anonymous id, whichever resolved for the app. They do not show IP addresses. Everyone who can read `_rumdata` can see these labels, and the product has no per-field switch. To keep emails out of the lists, send an opaque id in `setUser` instead of an email, and limit who has read access to `_rumdata` and `_sessionreplay`. Opening a session from the list shows what the **Sessions** page shows.

## Troubleshooting

#### A step or named event shows zero

Work through these in order, starting with the **Matched N sessions** line in the named event editor:

1. **Time range.** The editor line counts the last 7 days, while the page counts your selected range, so a rule can match in one and not the other. Widen the range.
2. **App, env and version.** Check the **App** picker and the **All envs** and **All versions** controls.
3. **Hidden sessions.** App filters hide bots and rules you saved. Turn on **Include hidden sessions in this view** and see whether the number returns.
4. **Click tracking.** If the **Clicks** table says **Click tracking is not captured**, `trackUserInteractions` is off or no click carries a name.
5. **Click name against the rule.** A click rule must match the recorded name. Look up the exact name in the **Clicks** table, then fix the rule or switch to **Starts with** or **Contains**.
6. **On page.** A rule with **On page** matches only on that page.
7. **Step order.** A funnel step counts only after the one before it. If step 1 is zero the page says **No sessions reached step 1 in this range**.

#### Counts are lower than in the Sessions list

The app filters hide bots and rules you saved. The line under the Overview tiles tells you how many sessions are hidden. Switch on **Include hidden sessions in this view** to compare.

#### Users show as sessions

No user identity resolves for the app and range. Call `setUser` in the SDK, as described in [User Context](setup.md#user-context), or see **Set up user identity** in the funnel.

#### New users only is greyed out

It is disabled while **Count by** is **Sessions**. Switch to **Users**, which needs a user identity.

#### A Compare to option is greyed out

The option overlaps the current range, or equals **Previous period** for this range length. Compare is also off for ranges longer than 31 days.

#### The trend chart has missing days

A day with nobody entering the first step of the chosen pair has no point. A range under 2 days, or one that makes more than 36 intervals, shows a message instead of the chart.

#### A heatmap has no picture

No replay with a full snapshot was recorded for that page in the last 30 days. Check that session replay is on and sampled for the app, that the SDK is recent, and that your role can read `_sessionreplay`.

#### A click is missing from the heatmap picture

The element is not on the snapshot, for example because the page changed after the replay was recorded. Turn on **Off snapshot** in the element list to find it.

#### A save fails with a message that your role can view but not change

On Enterprise and Cloud, your role has no **Create** or **Update** permission on the **RUM Product Analytics** module. Ask an admin to grant it. See [Permissions](#permissions).

#### A message says results may be incomplete

The message **Results may be incomplete for this range. Narrow the range for complete counts.** means a query on a large range did not finish all its parts. Narrow the range, or switch from **Run exact** back to sampling.

## Limits and notes

| Item | Limit |
|---|---|
| Named events per app | 50 |
| Rules per named event | 10 |
| Click names in one **Is one of** rule | 20 |
| Saved funnels per app | 50 |
| Steps per funnel | 2 to 10 |
| Filters on all steps | 10 |
| Exclusion steps per funnel | 5 |
| Name length | 80 characters |
| Funnel description | 500 characters |
| Session rules and hidden-page rules per app | 20 each |
| Apps compared at once | 10 more apps besides the main one (11 in total) |
| Compare range | 31 days |
| Trend chart | 2 days minimum, 36 intervals at most |
| Retention | 2 to 36 periods |
| Overview trend chart series | 5 |
| Breakdown values shown | 5, then **Other** |
| Sampling threshold | More than 1,000,000 view and click events in the range |

- **Data kept.** Product Analytics reads `_rumdata`, and `_sessionreplay` for heatmap pictures, so the history you can analyze is what those streams retain. See [Stream details](../../data-processing/streams/stream-details.md). The app sets no maximum range of its own beyond the limits above, and the **Per** choices of Retention say **Only N days of RUM data are kept** when the range reaches back past the data.
- **Query load.** Opening or refreshing a tab runs queries on `_rumdata`, and a view runs up to four of them at a time. Their relative cost, from cheapest to dearest:
    - **Sampling** keeps a large range cheap: above 1,000,000 view and click events the drill-downs, paths and retention read 1 in 2, 4, 8 or 16 sessions. **Run exact** reads every session and can fail on a very large range.
    - **Users** mode always runs exact, so it is slower than **Sessions** on the same range.
    - **Compare** scans the earlier period as well, so it roughly doubles the data read, which is why it stops at 31 days.
    - A **dashboard panel** built from a funnel runs its own query each time the dashboard loads or refreshes, so ten panels are ten queries.

    As a starting point, work on 7 days, which is also the default, and widen the range only when you need more history or more sessions for a stable rate. Narrow it again if a funnel is slow. To see how much search load Product Analytics causes, look at the search usage records for `_rumdata`: the app sends these searches with the search type `rum`, which the usage record keeps in its `search_type` field, so they can be told apart from searches run in Logs (`ui`). This comes from the product code and was not checked in a live usage report.
- **Editing together.** If two people edit the same named event or funnel, the second save sees a version conflict and offers **Reload** or **Overwrite**.
- **Several regions.** In a super cluster, named events, saved funnels and app filters are replicated to the other regions. A replicated change that is not newer than what a region holds is ignored, and when two regions create the same name, one is renamed. This is described from the product code and was not run in a multi-region setup.

The screenshots on this page come from sample data in a test app, covering the Overview, the named event editor, funnel steps, breakdown, trend, compare, saved funnels, app filters and heatmap. These parts were **not run in the app** and are described from the product code:

- **Paths**: the tab opened, but no result loaded in the test environment.
- **Retention**: the options, the grid and the cohort rules.
- **Comparing several apps** with the **App** picker.
- **The 7-day window** of the **Matched N sessions** line in the named event editor. The screenshot shows the line, and the window comes from the code.
- **The Why N? breakdown** of how the first-step count was reached.
- Also the heatmap overlay hover behavior, the 90 percent rule for **Possibly never clicked**, the stale-version dialog, the per-list read-only states, the multi-region behavior and the hand-computed intervals in the examples.

If you see a difference, please report it.

## FAQ

**Do I need to instrument anything beyond the RUM SDK?** No. Turn on `trackUserInteractions`, and set `setUser` and `version` if you want users and releases. See [Before you start](#before-you-start).

**Why does a step show zero?** Check the time range, the app and env filters, hidden sessions, click tracking and the exact click name. See [A step or named event shows zero](#a-step-or-named-event-shows-zero).

**Sessions or Users?** Start with **Sessions**. Use **Users** when a person can finish the steps over several visits or when you need **New users only**. See [Terms used on this page](#terms-used-on-this-page).

**How do I tell whether last week's release helped?** Compare to the previous period, then read the 95 percent interval on the change. If it spans 0, it is noise. See [Check whether a release helped](#check-whether-a-release-helped).

**Why do my numbers differ from another tool?** Bots, app filters, SDK sampling, ordered matching and time zones all change them. See [Why your numbers differ](#why-your-numbers-differ-from-another-tool-or-your-sql).

**Can I put a funnel on a dashboard or alert on it?** Yes. **Add to dashboard** adds a sessions funnel without a breakdown, and **Alert** fires when conversion drops below its current value. See [Funnel controls](#funnel-controls).

**Is the heatmap blank?** Session replay and `_sessionreplay` read access are required for the picture, and a recent SDK. See [What a heatmap needs](#what-a-heatmap-needs).

**Who can change things?** On Enterprise and Cloud, the `rum_analytics` module permissions. In Open Source, everyone. See [Permissions](#permissions).

## API reference

Named events and saved funnels can be managed over the REST API under `/api/{org_id}/rum/analytics`, and the app filters can be read. Saving app filters (`PUT /settings`) is used by the app and is not part of the supported public API. Calls take the RUM application name in an `app` query parameter (1 to 256 characters). Send JSON with a `Content-Type: application/json` header and your usual API credentials. On Enterprise and Cloud the [permissions](#permissions) apply to each call: reads need read access to `_rumdata`, a `POST` needs **Create**, a `PUT` needs **Update** and a `DELETE` needs **Delete**.

| Method and path | What it does |
|---|---|
| `GET` and `POST /named_events` | List or create the named events of an app. |
| `GET`, `PUT` and `DELETE /named_events/{id}` | Read, update or delete one event. A delete of an event that saved funnels use is refused with `event_in_use` unless you add `force=true`. |
| `GET /named_events/{id}/funnels` | List the saved funnels that use an event. |
| `GET /named_events/deleted_names?ids=id1,id2` | Look up the last known names of deleted events, for up to 100 comma-separated ids. The app uses it to show the old name of a deleted event in dashboard panels built from a funnel. It takes no `app` parameter. An id that was never deleted is left out. |
| `GET` and `POST /funnels` | List or create saved funnels. |
| `GET`, `PUT` and `DELETE /funnels/{id}` | Read, update or delete one funnel. |
| `GET /settings` | Read the app filters of an app. It returns the built-in default when nothing is saved. |
| `PUT /settings` | Save the app filters of an app. The app uses it, but it is not part of the supported public API and is left out of the published API reference, so it can change without notice. |

An update (`PUT`) of a named event or a funnel carries the `version` you read, and a stale version is rejected with `version_conflict` and the current row, so two people never overwrite each other silently. A create (`POST`) sends no `version`. The app filters `PUT /settings` always carries `version`, and a first save uses `0`.

### Request bodies

The shapes below come from the request structures in the product code. They reject unknown fields.

Create a named event with `POST /named_events?app=shop-web`. An update (`PUT`) takes the same body plus `version`. A rule has a type `t` of `view`, `action` or `error`.

```json
{
  "name": "Added to cart",
  "rules": [
    { "t": "action", "op": "in", "targets": ["Add to cart"] },
    { "t": "view", "op": "eq", "value": "/cart/added" },
    { "t": "error", "op": "contains", "value": "payment failed", "onPage": "/checkout" }
  ]
}
```

- A `view` rule takes `op` of `eq`, `prefix`, `regex`, `param` or `ref`, with `value`, or `name` for a URL parameter.
- An `action` (click) rule takes `op` of `in` (the default), `prefix`, `contains` or `regex`, with `targets` for `in` or `value` for the others. `eq` and `suffix` are refused.
- An `error` rule takes `op` of `eq`, `prefix`, `contains` or `regex`, with `value`. `in` and `suffix` are refused.
- Every rule can take `onPage`.

Save a funnel with `POST /funnels?app=shop-web`. An update takes the same body plus `version`.

```json
{
  "name": "Checkout conversion",
  "description": "Product page to purchase",
  "def": {
    "s": [["p", "/products/:id"], ["c", "Add to cart"], ["p", "/checkout"]],
    "u": "sessions",
    "w": "session"
  },
  "sql": "<the funnel SQL the app compiled>",
  "rules_hash": "<the rulesHash value from GET /settings>"
}
```

- `def.s` holds 2 to 10 steps. Each step is `[kind, key]` or `[kind, key, options]`, where the kind is `p` (page), `c` (click), `r` (error) or `e` (named event id).
- `def.u` is `sessions` or `users`. `def.w` is `session`, `1h`, `1d` or `7d`, and is stored as `session` when `u` is `sessions`. The request field is `rules_hash` (snake case); responses return `rulesHash`.
- Optional `def` fields: `b` (breakdown) with `bs` (the step it is read from), `x` (exclusion steps) and `f` (filters on all steps).
- `sql` is the snapshot of the funnel SQL that the app compiles when you save, up to 65,536 bytes. The server stores it and never runs it, so building one by hand is rarely useful. Copy it from a funnel you read with `GET`.
- A funnel that uses a named event that does not exist is refused with `unknown_event`.

Save app filters with `PUT /settings?app=shop-web`. This shape is what the app sends. The endpoint is not part of the supported public API, so do not build integrations on it:

```json
{
  "bots": true,
  "sessions": [{ "field": "geo_info_country", "op": "in", "values": ["XX"] }],
  "pages": [{ "op": "prefix", "value": "/internal" }],
  "version": 0
}
```

- `field` is one of `user_agent_user_agent_family`, `user_agent_os_family`, `user_agent_device_family`, `geo_info_country`, `geo_info_city`, `usr_id`, `usr_email`, `usr_anonymous_id`, `env` or `version`.
- A session rule `op` is `eq`, `in`, `prefix`, `suffix`, `contains` or `regex`. A page rule `op` is `eq`, `prefix` or `regex`.

Errors come back as JSON with a `code` such as `invalid_app`, `not_found`, `duplicate_name`, `limit_reached`, `version_conflict`, `event_in_use` or `unknown_event`, and a `message`.

## Related

- [RUM Setup](setup.md)
- [Session Tracking](sessions.md)
- [Session Replay](session-replay.md)
- [Error Tracking](error-tracking.md)
- [Role-Based Access Control](../../account-administration/identity-and-access-management/role-based-access-control.md#rum-product-analytics-permissions)
- [Stream details](../../data-processing/streams/stream-details.md)
