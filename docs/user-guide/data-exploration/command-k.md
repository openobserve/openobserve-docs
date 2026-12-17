---
title: Command K
metaTitle: Command K - Search and Jump to Any Page or Resource in OpenObserve
description: Press Ctrl+K or Cmd+K to find dashboards, alerts, streams, functions, pipelines and more by name or ID, jump to a page, or create a resource.
---

# Command K

Command K is a global search box. Press <kbd>Ctrl</kbd>+<kbd>K</kbd> (<kbd>⌘</kbd>+<kbd>K</kbd> on a Mac) on any page and type part of a name or ID to open a dashboard, alert, stream, function, pipeline, synthetic check, user or service account. With nothing typed, it lists what you opened recently, the main pages, and shortcuts to create a new dashboard, alert, function or pipeline. It searches the organization you are working in, and it searches resource names and IDs, not the contents of your logs.

It is part of the web interface in every edition. There is nothing to enable. On Enterprise with role-based access control, you only find resources you are allowed to see; see [Permissions](#permissions).

## Before you start

- A user in the organization. Every role can open Command K.
- To follow the worked example in [Check your results](#check-your-results-a-worked-example), create four fake resources. See [Set up sample resources](#set-up-sample-resources).

## Set up sample resources

Skip this section if you are only reading. The worked example needs a stream, two dashboards and a function with predictable names. Run these four commands. Replace the first three lines with your own values (for a local install the URL is `http://localhost:5080` and the organization is `default`).

The commands use bash and `curl`. On Windows, run them in WSL or Git Bash; PowerShell has a different syntax, and its `curl` is a different program, so they do not run there as written.

```bash
export O2_URL=http://localhost:5080 O2_ORG=default
export O2_USER=you@example.com O2_PASS='your-password'

# 1. A log stream named checkout_logs
curl -s -u "$O2_USER:$O2_PASS" -H 'Content-Type: application/json' \
  -d '[{"level":"info","message":"order processed"}]' \
  "$O2_URL/api/$O2_ORG/checkout_logs/_json"

# 2 and 3. Two empty dashboards in the default folder
for title in "Checkout latency overview" "Cart errors"; do
  curl -s -u "$O2_USER:$O2_PASS" -H 'Content-Type: application/json' \
    -d "{\"title\":\"$title\",\"description\":\"\",\"version\":5,\"tabs\":[{\"tabId\":\"default\",\"name\":\"Default\",\"panels\":[]}],\"variables\":{\"list\":[]}}" \
    "$O2_URL/api/$O2_ORG/dashboards?folder=default" | head -c 80; echo
done

# 4. A function named mask_card_number
curl -s -u "$O2_USER:$O2_PASS" -H 'Content-Type: application/json' \
  -d '{"name":"mask_card_number","function":".card_number = \"****\"\n.","params":"row","transType":0}' \
  "$O2_URL/api/$O2_ORG/functions"
```

Expected output:

```text
{"code":200,"status":[{"name":"checkout_logs","successful":1,"failed":0}]}
{"v1":null,"v2":null,"v3":null,"v4":null,"v5":{"version":5,"dashboardId":...
{"v1":null,"v2":null,"v3":null,"v4":null,"v5":{"version":5,"dashboardId":...
{"code":200,"message":"Function saved successfully"}
```

`O2_USER` and `O2_PASS` are the email and password you sign in with. If you sign in only with single sign-on and have no password, go to **IAM > Service Accounts**, click **New service account**, and use its identifier (`<name>.<org>@sa.internal`) as `O2_USER` and its token as `O2_PASS`. On Enterprise and Cloud, give the account a role that can create dashboards and functions; see [Service accounts](../account-administration/identity-and-access-management/service-accounts.md). An ingestion token does not work here, because it is accepted only on ingestion endpoints and this setup also creates dashboards and a function.

Sign in to OpenObserve and select the same organization. The stream, the dashboards and the function exist now. Command K reads the same lists as the list pages, so it usually finds them within seconds; on a cluster a node can take longer, see [Troubleshooting](#troubleshooting).

## Open Command K

Do any one of these:

- Press <kbd>Ctrl</kbd>+<kbd>K</kbd> on Windows and Linux, or <kbd>⌘</kbd>+<kbd>K</kbd> on a Mac.
- Click **Search or jump to...** in the middle of the header. It shows the shortcut for your system.

![The Search or jump to button in the header, with the shortcut shown at its right](images/command-k-header-button.png)

Press the shortcut again, or <kbd>Esc</kbd>, to close it. The shortcut works from a text field as well, so you do not have to click out first. It does not open while a dialog such as a save or delete confirmation is open; close the dialog first. The same shortcut is listed under **Global** when you press <kbd>Shift</kbd>+<kbd>?</kbd> for the keyboard shortcut list.

:::note
Only the shortcut for your system works. On a Mac, <kbd>Ctrl</kbd>+<kbd>K</kbd> does nothing; on Windows and Linux, <kbd>⌘</kbd>+<kbd>K</kbd> does nothing. On the **Infrastructure > Kubernetes** page a separate search for cluster resources has its own shortcut (<kbd>⌘</kbd>+<kbd>Shift</kbd>+<kbd>K</kbd> on a Mac, <kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>K</kbd> elsewhere).
:::

## What you see before you type

![Command K with nothing typed: the type filters, Recent visits, Pages and Create](images/command-k-recent.png)

- **Type filters** across the top: **All**, **Streams**, **Dashboards**, **Alerts**, **Pipelines**, **Functions**, **Synthetics**, **Users** and **Service Accounts**. A type appears only if its menu is available to you: the page must exist in your navigation, not be hidden for your role, and its feature must be enabled and licensed. For example **Synthetics** appears only when synthetic monitoring is enabled, and **Service Accounts** only when service accounts are enabled for the deployment.
- **Recent visits · Local history**: the last resources and pages you opened, newest first. Page visits (for example **Logs** or **Dashboards**) are mixed in with resources. The first row is already highlighted, so <kbd>Enter</kbd> reopens your most recent visit. **Clear recent visits** empties the list.
- **Pages**: the first five pages of your navigation (Home, Logs, Metrics, Traces and so on). Type a page name to find the others, for example `alerts` or `pipelines`.
- **Create**: **New dashboard**, **New alert**, **New function** and **New pipeline**. Each opens the page with its create form ready. A shortcut is missing if you cannot reach that page or the feature is not licensed.

## Find a resource

1. Open Command K and type part of a name, for example `check`.
2. The list updates about a fifth of a second after you stop typing. Results are grouped by type, and the number next to each type filter is how many of that type matched, counted up to 20 and shown as `20+` when there are more. The count on **All** is the sum of those per-type counts plus every matching page (not only the five listed) and **Create** shortcut, so it can be higher than 20: for example 20+ streams, 20+ dashboards and one matching page show as `40+` on **All**.
3. Move to a row with <kbd>↑</kbd> and <kbd>↓</kbd>, then press <kbd>Enter</kbd>.

![Command K with check typed: one stream and one dashboard, with counts on the type filters](images/command-k-results.png)

Each row shows the name on the left and a hint on the right: the folder for dashboards and alerts, and for every other type its ID. For a stream that is `type/name` (for example `logs/checkout_logs`), for a function or pipeline its name or ID, and for users and service accounts their email.

What a result opens:

| Type | Opens | What it searches |
|---|---|---|
| Stream | **Logs** (or **Metrics**, or **Traces**) with that stream selected | Names of log, metric and trace streams |
| Dashboard | The dashboard, in its folder | Dashboard title and ID |
| Alert | The alert's detail page | Alert name and ID: scheduled, real-time, composite and anomaly detection alerts |
| Pipeline | The pipeline editor | Pipeline name and ID |
| Function | **Functions**, with that function open for editing | Function name |
| Synthetic check | The check's results page | Check name and ID |
| User, Service account | **IAM**, with that account open for editing | Display name, and email |

### How matching works

- It matches names ignoring capital letters, accents and extra spaces. `CHECK` finds `checkout_logs`; `cafe` finds `Café`.
- A name matches if it **starts** with your text, if each word you type **starts a word** in the name (words are separated by spaces, `-`, `_`, `.` or `/`), or if your text appears **anywhere** in it. So `card number` finds `mask_card_number`, and `latency` finds `Checkout latency overview`.
- Only names are matched without regard to capitals, accents and spaces. An ID matches only when you type all of it, exactly, including capitals. Paste a dashboard ID (the long number after `dashboard=` in its address) to jump straight to that dashboard.
- Users and service accounts also match on a piece of the email address.
- Best matches come first: exact name, then exact ID, then names that start with your text, then word starts, then anywhere in the name; within a tier, results are alphabetical.
- Ranking is per group, not global. With **All** selected the groups always appear in the same order: **Pages** and **Create** first (only when no type is picked), then **Streams**, **Dashboards**, **Alerts**, **Pipelines**, **Functions**, **Synthetics**, **Users** and **Service Accounts**, the order of the type filters. A group with no match, or a type you cannot search, is left out. Inside each group, the best match comes first as described above. There is no single list ranked across types, so an exact alert name still appears below a weak stream match.
- Your text can be up to 256 characters.

### See more of one type

With **All** selected, each type shows its three best matches, and the type filter shows the count (up to `20+`). To see more of one type:

1. Click the type filter (or press <kbd>Tab</kbd> to reach the filters, then <kbd>Space</kbd> or <kbd>Enter</kbd> on one).
2. The list then shows up to 20 matches of that type. If there are more, the list says **Showing the first 20 matches.**; type more of the name to narrow it.

You can pick several types. Click a picked type again, or press <kbd>Backspace</kbd> in an empty search box, to drop it. Picking a type with nothing typed lists that type's resources, which is a quick way to see everything you can open.

![Command K with only the Dashboards type selected and nothing typed: all dashboards in the organization, by name](images/command-k-type-filter.png)

## Keyboard shortcuts

| Key | Action |
|---|---|
| <kbd>↑</kbd> <kbd>↓</kbd> | Move through the results |
| <kbd>Page Up</kbd> <kbd>Page Down</kbd> | Jump to the previous or next group |
| <kbd>Enter</kbd> | Open the highlighted row |
| <kbd>Ctrl</kbd>+<kbd>Enter</kbd> or <kbd>⌘</kbd>+<kbd>Enter</kbd> (both work on every system) | Open it in a new browser tab |
| <kbd>Tab</kbd> | Move to the type filters. From there <kbd>↓</kbd> moves to the results and <kbd>↑</kbd> back to the search box |
| <kbd>Space</kbd> or <kbd>Enter</kbd> on a filter | Pick or drop the type |
| <kbd>Backspace</kbd> in an empty box | Drop the last picked type |
| <kbd>Esc</kbd> | Close |

Clicking a row opens it as well; <kbd>Ctrl</kbd>, <kbd>⌘</kbd> or <kbd>Shift</kbd>-click and middle-click use the browser's normal new-tab and new-window behaviour.

If your organization has Autobot, the AI assistant available on Enterprise and Cloud (see [Using Autobot](../../enterprise-setup/sre-agent.md#using-autobot)), typing `@autobot` followed by a question adds an **Ask Autobot** row that sends the question to the assistant. A search that finds nothing offers the same row.

## Permissions

Command K shows a resource only when you could already see it on its own list page.

- **Open source:** every user of the organization can find every type the interface shows them.
- **Enterprise with role-based access control:** each type applies the permissions of its own page. Dashboards, alerts and synthetic checks follow folder permissions; functions, pipelines and service accounts follow object permissions; streams follow stream permissions; and a user who cannot list users finds only themselves. Alerts that belong to security detections need the security licence to appear.
- **Enterprise licence:** a type whose feature is not licensed (for example dashboards or alerts) is left out.
- A type your menu does not offer has no filter at all. A type you are not allowed to search keeps its filter, but its count shows `—`, it has no results group, and no error appears.

Resources in other organizations never appear. Switch organization to search another one.

## Recent visits

Command K remembers what you open, so you can return in one keystroke.

- Visits are saved in your browser (local storage), per deployment, user and organization. They are not sent to the server and do not follow you to another browser or computer.
- It keeps the 20 most recent visits from the last 30 days. Visiting something again moves it to the top.
- It records the resources you open and the main list pages (**Logs**, **Metrics**, **Traces**, **Dashboards**, **Alerts**, **Functions**, **Pipelines**, **Synthetics**, **Users**, **Service Accounts**) once their list has loaded. It skips a page while a create or edit form is open.
- A visit to something that has since been deleted or is no longer permitted is dropped the first time you open it and it answers not found or forbidden.
- If the browser blocks storage, the list says **Recent visits cannot be saved** and keeps visits only until the page reloads. With no network, **You are offline. Recent visits are still available.** appears and the list still works.

## Check your results: a worked example

Use the resources from [Set up sample resources](#set-up-sample-resources) in an organization that has no other resources whose name contains `check`, `cart` or `card number`. In a real organization the counts below will be higher and other rows will appear next to these; look for the sample names.

1. Press the shortcut. Expected: a box that says **Search names and IDs**, the type filters, and **Pages** and **Create** sections.
2. Type `check`. Expected: the filters read **All 2**, **Streams 1**, **Dashboards 1** and **0** for the others; under **Streams**, `checkout_logs` with `logs/checkout_logs`; under **Dashboards**, `Checkout latency overview` with `default`.
3. Press <kbd>Enter</kbd>. Expected: **Logs** opens with `checkout_logs` selected. Groups appear in a fixed order and **Streams** comes before **Dashboards**, so the stream is the first row and it is highlighted. If a page name in your deployment also contains `check`, that page is listed first; press <kbd>↓</kbd> to the stream before <kbd>Enter</kbd>.
4. Press the shortcut again and type `card number`. Expected: **Functions** shows `mask_card_number` and the count is 1. Press <kbd>Enter</kbd>: the **Functions** page opens with that function's editor.
5. Press the shortcut, click the **Dashboards** type filter without typing anything. Expected: `Cart errors` then `Checkout latency overview`, both marked `default`.
6. Copy the dashboard's ID: it is the number after `dashboard=` in the address bar when `Checkout latency overview` is open (or the `id` in the dashboard's API response). Press the shortcut and paste it. Expected: only `Checkout latency overview` is listed. Press <kbd>Enter</kbd> to open it.
7. Type `zzzz`. Expected: **No matches** (and an **Ask Autobot** row if Autobot is available).
8. Press the shortcut again with nothing typed. Expected: **Recent visits · Local history** lists `Checkout latency overview`, `mask_card_number` and `checkout_logs`, newest first. Page rows such as **Logs** and **Dashboards** may also appear among them, as in the screenshot under [What you see before you type](#what-you-see-before-you-type): a page is added when its list loads from scratch (for example when you open the page's address directly), so whether you see them depends on what was already loaded. The three resource rows and their order are what to check.

If step 2 shows no results: refresh the page, then check that you are in the same organization the commands wrote to (see the organization selector in the header). If the counts are higher than above, your organization has other matching resources.

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| The shortcut does nothing | You used the other system's shortcut, or a dialog is open | Use <kbd>⌘</kbd>+<kbd>K</kbd> on a Mac and <kbd>Ctrl</kbd>+<kbd>K</kbd> elsewhere, close the dialog, or click **Search or jump to...** |
| A type filter I expect is missing | The feature is switched off or not licensed, or the type's menu is hidden for your role | Ask an administrator. See [Permissions](#permissions) |
| The name is right but it is not listed | Only three results per type show under **All** | Click the type filter to see up to 20, or type more of the name |
| An ID does not match | IDs match only when typed in full | Paste the whole ID, or search by name |
| **Some results are unavailable** under a type | The type has too many entries to scan in the 150 ms the search is allowed, or too many permissions to check at once | **Retry** only helps if the cause was momentary, because it runs the same scan again. The reliable fix is to type more of the name or to pick that type, so only it is searched |
| **This resource type is currently unavailable** or **Search could not be completed** | The search failed (the node is busy or a permission check timed out) | Click **Retry** |
| A resource created a moment ago is not found | The server reads the same cached lists as the list pages, and a cluster node may not have refreshed yet | Wait a few seconds and search again. If it is still missing after about a minute (general advice, not a measured limit), check you are in the right organization and that the resource shows on its own list page |
| It finds the name of a stream but not what is in it | Command K searches names, not log content | Open **Logs** and search the stream |
| **Recent visits** is empty | You have not visited anything in this browser and organization yet, or storage is blocked or was cleared | Open something, or allow local storage for the site |

## Limits and notes

- It searches names and IDs only, and only in the organization you are in.
- It covers streams of type logs, metrics and traces (not enrichment tables or internal chat streams), dashboards, alerts (scheduled, real-time, composite, anomaly detection), pipelines, functions, synthetic checks, users and service accounts.
- Three results per type under **All**; up to 20 when one type is picked; there is no second page in the dialog. The [API](#use-it-from-the-api) can return up to 100 per type and page with `offset`.
- A search scans for at most 150 ms per request. A very large list can come back with **Some results are unavailable**.
- Recent visits: 20 items, 30 days, in the browser only.
- No setting or environment variable controls Command K.

## FAQ

### How do I open it on Windows or Linux and on a Mac?
<kbd>Ctrl</kbd>+<kbd>K</kbd> on Windows and Linux, <kbd>⌘</kbd>+<kbd>K</kbd> on a Mac, or click **Search or jump to...** in the header. See [Open Command K](#open-command-k).

### What does it search?
Names and IDs of streams, dashboards, alerts, pipelines, functions, synthetic checks, users and service accounts in the current organization, plus page names. It does not search log lines, trace spans or metric values. See [Find a resource](#find-a-resource).

### Is it available in open source, and does it need a licence?
It is in every edition and needs no setting. On Enterprise, types that are not licensed are left out and results follow your permissions. See [Permissions](#permissions).

### Can it show me things I am not allowed to open?
No. It applies the same access rules as each list page. See [Permissions](#permissions).

### Why do I only see three dashboards?
With **All** selected, each type previews three. Click the type to see up to 20. See [See more of one type](#see-more-of-one-type).

### How do I open a result in a new tab, or create something from it?
<kbd>Ctrl</kbd>+<kbd>Enter</kbd> or <kbd>⌘</kbd>+<kbd>Enter</kbd> opens the highlighted row in a new tab. The **Create** group has **New dashboard**, **New alert**, **New function** and **New pipeline**. See [What you see before you type](#what-you-see-before-you-type).

### Where are my recent visits stored?
In your browser, per user and organization. They are not sent to the server. See [Recent visits](#recent-visits).

### I created a function and cannot find it.
Search again after a few seconds, and check that you are in the organization where you created it. See [Troubleshooting](#troubleshooting).

## Use it from the API

The search is also available as an API, so scripts and other tools can resolve a name or ID.

```bash
curl -s -u "$O2_USER:$O2_PASS" "$O2_URL/api/$O2_ORG/resources/_search?q=check&types=stream,dashboard"
```

| Parameter | Meaning |
|---|---|
| `q` | Text to search for, up to 256 characters. Required unless `types` is given |
| `types` | Comma-separated list of `stream`, `dashboard`, `alert`, `function`, `pipeline`, `synthetic`, `user`, `service_account`. Default: all |
| `limit` | Hits per type, 1 to 100. Default 20 |
| `offset` | Hits to skip, for exactly one type, up to 10000 |

The response has `hits` (each with `type`, `id`, `name`, `route_ref`, `match_tier`, and `folder_id` and `folder_name` where they apply; `route_ref` holds the identifiers the web interface uses to build the page address of that resource, such as a dashboard ID and its folder ID, and `match_tier` says how the name matched: `exact_name`, `exact_id`, `name_prefix`, `word_prefix`, `name_substring` or `email_substring`, and is left out when `q` is empty) and `sources`, one entry per type with a `status` of `complete`, `partial` or `unavailable`, a `has_more` flag that tells a script to fetch the next page with `offset`, and, for unavailable ones, a `reason` such as `disabled` or `permission_denied`. The response also carries timings in milliseconds: `took_ms` (the whole request), `rbac_ms` (permission checks) and `catalog_ms` (reading the lists). An empty `q` is allowed when `types` names at least one type, which lists that type.

Errors: `400` for a bad parameter, `401` when authentication is missing or wrong ("Authentication required"), `403` when you do not belong to the organization, `429` when the node is already running its maximum number of searches and `503` when the search is unavailable. Every response is marked `Cache-Control: private, no-store`, and the query text is left out of access and audit logs.

## Related

- [Time range picker](time-range-picker.md): the other keyboard-friendly control on data pages; press <kbd>t</kbd> to open it.
- [Role-based access control](../account-administration/identity-and-access-management/role-based-access-control.md): who can see what.
- [Functions](../data-processing/functions/index.md), [Dashboards](../analytics/dashboards/index.md), [Streams](../data-processing/streams/streams-in-openobserve.md): the resources Command K finds.
