---
title: Time Range Picker
metaTitle: Time Range Picker in OpenObserve - Type, Pick, Shift and Auto Refresh
description: Set the time window by typing a range such as "yesterday 9am to 5pm", picking a preset or recent range, stepping windows, and auto refreshing.
---

# Time Range Picker

The time range picker is the control that sets the time window for a page. It sits in the toolbar of Logs, Traces, Metrics, Dashboards, RUM, Infrastructure, alert history and most other pages that show data over time. You can click a preset, or [type the range you want](#type-a-range), such as `2 hours ago` or `yesterday 9am to 5pm`, instead of working through a calendar. The picker also keeps your recent ranges, offers calendar ranges such as **Last week**, steps the window back and forward, and can re-run the page on an interval (auto refresh).

On this page:

- [Open the picker](#open-the-picker) and [choose a range](#choose-a-range): presets, calendar presets, absolute ranges, recent ranges
- [Type a range](#type-a-range): what you can type, and what to do when the text is ambiguous
- [Step the window](#step-the-window), [compare two periods](#compare-two-periods), [copy and paste a range](#copy-and-paste-a-range)
- [Auto refresh](#auto-refresh)
- [A worked example](#check-your-results-a-worked-example) with the numbers to expect
- [Configure](#configure-and-tune), [troubleshoot](#troubleshooting) and [limits](#limits-and-notes)

The picker is part of the web interface in every edition. It needs no setting and no licence.

## Before you start

You need nothing beyond access to a page that has a picker. To follow the worked example in [Check your results](#check-your-results-a-worked-example), you also need:

- A user who can ingest into and search a stream in an organization (any role that can write to streams and run searches).
- `python3` on the machine you ingest from, and the URL, organization, user and password of your OpenObserve, or the details of an [ingestion token](../account-administration/identity-and-access-management/ingestion-tokens.md); see step 2 of [Set up the sample data](#set-up-the-sample-data).

## Set up the sample data

Skip this section if you only want to read about the picker. The worked example below uses 240 fake log events, one per minute for four hours, with a known mix of levels, so every number you see is predictable. The script uses only the Python standard library.

If you skip it, you can still follow the worked example on any stream that has recent data: the button labels, the **Recent** list and the stepping behave the same, but the event counts (120, 240 and 24) will be your own, and you type your own start and end times instead of the `Window` lines.

1. Save this as `seed_picker_demo.py`:

   ```python
   import base64, json, os, time, urllib.request
   from datetime import datetime, timezone

   url = os.environ["O2_URL"].rstrip("/")
   org = os.environ["O2_ORG"]
   auth = base64.b64encode(f"{os.environ['O2_USER']}:{os.environ['O2_PASS']}".encode()).decode()

   hour = 3600
   start = int(time.time()) // hour * hour - 4 * hour  # top of the hour, 4 hours back
   levels = ["info", "info", "info", "warn", "error"]  # 3 info, 1 warn, 1 error in every 5 events
   events = [
       {
           "_timestamp": (start + minute * 60) * 1_000_000,  # microseconds
           "level": levels[minute % 5],
           "service": "checkout" if minute % 2 else "cart",
           "message": f"order {1000 + minute} processed",
           "latency_ms": 40 + (minute * 7) % 120,
       }
       for minute in range(240)  # one event per minute for 4 hours
   ]
   req = urllib.request.Request(
       f"{url}/api/{org}/picker_demo/_json",
       data=json.dumps(events).encode(),
       headers={"Authorization": f"Basic {auth}", "Content-Type": "application/json"},
   )
   print(urllib.request.urlopen(req).read().decode())

   iso = lambda t: datetime.fromtimestamp(t, timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
   print("Window 1:", iso(start), "-", iso(start + 2 * hour))
   print("Window 2:", iso(start + 2 * hour), "-", iso(start + 4 * hour))
   ```

2. Run it. Replace the four values with your own (for a local install, `O2_URL` is `http://localhost:5080`, and `O2_ORG` is `default`):

   ```bash
   O2_URL=http://localhost:5080 O2_ORG=default \
   O2_USER=you@example.com O2_PASS='your-password' \
   python3 seed_picker_demo.py
   ```

   - **Email and password:** `O2_USER` is the email you sign in with and `O2_PASS` is your password.
   - **Ingestion token:** the script only ingests, so a token works. Set `O2_USER` to the token's **name** (for example `default`) and `O2_PASS` to the token **value**, which starts with `o2oi_`. Find both under **IAM > Ingestion Tokens**; an admin can create one with **Create New Token**. This is the way to go if you sign in only with single sign-on and have no password. See [Ingestion tokens](../account-administration/identity-and-access-management/ingestion-tokens.md).
   - **Windows:** the command above is bash syntax. Run it in WSL or Git Bash; PowerShell sets variables differently, so it does not run there as written.

3. You should see this. The two `Window` lines carry today's date in UTC and will differ from the ones below; keep them for later.

   ```text
   {"code":200,"status":[{"name":"picker_demo","successful":240,"failed":0}]}
   Window 1: 2026-12-17T08:00:00Z - 2026-12-17T10:00:00Z
   Window 2: 2026-12-17T10:00:00Z - 2026-12-17T12:00:00Z
   ```

   `successful: 240` means the stream `picker_demo` now exists with 240 events. If `failed` is not 0, the events were older than the ingestion limit; see [Troubleshooting](#troubleshooting).

4. In OpenObserve, open **Logs** and pick the stream `picker_demo` from the stream list on the left.

## Open the picker

Click the time range button in the toolbar (it shows the current range, for example **Past 15 Minutes**), or press <kbd>t</kbd> anywhere on the page except inside a text field or a dialog. If a page has several pickers, <kbd>t</kbd> opens the first one in the main toolbar.

![The picker open on the Relative tab, with a Recent list and the Calendar presets on the left](images/time-range-picker-open.png)

This page uses these words for the parts of the picker. The **panel** is the whole dropdown that opens under the button. From top to bottom it has:

- **The bar**: the text field at the top where you type a range, with a Copy and a Paste button at its right.
- **The rail**: the column on the left with **Recent** (ranges you used before) and **Calendar** presets (Today, Yesterday and so on).
- **The tabs**: **Relative** and **Absolute**, on the right of the rail.
- **A time zone selector** at the bottom.

A range that is accepted applies at once and closes the panel. Some pages apply a change only when you press **Apply**; on those pages the button appears at the bottom right, and pressing <kbd>Enter</kbd> in the typed bar still applies a valid range directly.

:::note
Which parts you see depends on the page.

- **Calendar presets, Recent, typed bar and the arrows:** Logs, Traces, Metrics, Dashboards (including a panel's view and edit screens), the stream explorer, Database monitoring and the AI observability pages on Enterprise.
- **Recent, typed bar and the arrows, but no Calendar list:** most other pages, such as alert history, pipeline history, RUM, Infrastructure, reports, security events, synthetic results and usage pages.
- **Only the Absolute tab:** date-only pickers, for example on a form that needs a day and not a time.
- A few small pickers leave things out: the arrows are hidden in a dashboard panel's settings, in public dashboard links, and on Profiles and search history on narrow screens; the typed bar and the Copy and Paste buttons are hidden in the on-call away and cover forms.
:::

## Choose a range

### Relative presets

Wider ranges scan more data and take longer; see [Does a bigger range cost more?](#does-a-bigger-range-cost-more). If you used an older version of the picker, see [What changed if I used an older version?](#what-changed-if-i-used-an-older-version).

Relative ranges end "now" and move with the clock: **Past 15 Minutes** is always the 15 minutes before the moment the query runs.

1. Open the picker and stay on the **Relative** tab.
2. Click a number on a row. Rows are Seconds, Minutes, Hours, Days, Weeks and Months; the buttons are 1, 5, 10, 15, 30, 45 for seconds and minutes, 1, 2, 3, 6, 8, 12 for hours, and 1 to 6 for days, weeks and months.
3. For another value, use the **Custom** row: type a whole number, then choose the unit.

The button label becomes `Past <n> <Unit>`, for example **Past 2 Hours**. The longest relative range is 10 years (for example `3650d`, `521w` or `120mo`). Absolute ranges have no length limit of their own.

### Calendar presets

Calendar presets cover whole calendar periods in the zone shown at the bottom of the picker.

| Preset | Covers |
|---|---|
| **Today** | Midnight today until now |
| **Yesterday** | Yesterday, midnight to midnight |
| **This week** / **Last week** | Monday to Sunday. **This week** runs from Monday 00:00 until now |
| **This month** / **Last month** | The calendar month. **This month** runs until now |
| **This quarter** / **Last quarter** | January to March, April to June, July to September, October to December. **This quarter** runs until now |

Each row shows the dates it covers on the right, for example `Dec 14 – 20`. Click a row to apply it; the button then reads **Today**, **Yesterday**, **Last week** and so on.

A preset that reaches back further than the page allows is greyed out; see [Query range limit](#the-query-range-limit-of-a-stream).

### Absolute ranges

Use an absolute range for a fixed window such as an incident.

1. Open the picker and select the **Absolute** tab.
2. In the calendar, click the first day, then the last day. If you click only one day, that day is applied when you press **Apply** or close the panel, not at the moment of the click.
3. Set **Start time** and **End time** in 24-hour `HH:MM:SS` form. Picking days does not reset the times: the fields start with the times of the range you had before (for example `12:10:26` to `12:25:26`), and each day you pick keeps them. For whole days enter `00:00:00` and `23:59:59`.
4. Check the zone selector at the bottom. Times are read in that zone.

![The Absolute tab with the calendar, the start and end times and the time zone selector](images/time-range-picker-absolute-tab.png)

On Logs, Traces and similar pages the range applies as soon as it is valid. The button shows the range as `2026/12/17 08:00:00 - 2026/12/17 10:00:00`.

:::note
On most pages, changing the zone in the picker changes the time zone OpenObserve uses everywhere, not only in this picker, and the choice is saved in your browser, so it is still there after you sign out and back in. The default is the last zone you picked, or your browser's zone if you never picked one. A few small pickers, such as the on-call away and cover forms, keep their zone to themselves. Dates you type without a zone are read in the zone selected here.
:::

### Recent ranges

The **Recent** list on the left keeps the absolute ranges you applied. Each row shows the day and hours, such as `Dec 17 · 08:00–10:00`, and the length of the range, such as `2h`.

- Click a row to apply that range again.
- Click the **×** at the right of a row, or focus the row and press <kbd>Delete</kbd>, to remove it.
- The list shows the newest six; **Show more** reveals up to 15.

What is recorded and what is not:

| Recorded | Not recorded |
|---|---|
| Absolute ranges applied from the Absolute tab | Relative presets such as **Past 15 Minutes** |
| Absolute ranges typed or pasted into the bar | Calendar presets such as **Last week** |
| A range chosen by dragging on a chart | Windows reached with the ‹ and › buttons |

The list is stored in your browser, one list per organization and user, and is shared by every picker in that organization. It is not stored on the server and does not follow you to another browser. Using a range again moves it to the top rather than adding a duplicate.

## Type a range

The bar at the top of the panel reads what you type. Type, check the reading under the bar, and press <kbd>Enter</kbd>. To get the same hours whatever zone your browser is in, see [How do I get yesterday 9am to 5pm in UTC from a browser in another zone?](#how-do-i-get-yesterday-9am-to-5pm-in-utc-from-a-browser-in-another-zone).

![The bar showing the text 2 hours ago and its reading: Last 2 hours, with the start and end times and the length](images/time-range-picker-typed-valid.png)

Under the bar you see one of these states:

| What you see | Meaning | What to do |
|---|---|---|
| The reading with start, end and length, and a **↵** button | The text is understood | Press <kbd>Enter</kbd> or click **↵** |
| **Keep typing, or pick a reading below** | The text is the start of a phrase, and the list offers ways to finish it | Click one, or keep typing |
| **`<text>` has two readings. Pick one**, or a variant such as **M can mean minutes or months. Pick one**, **`<time>` can be morning or evening. Pick one**, **`<time>` happens twice on `<date>`. Pick one** or **This zone abbreviation names more than one zone. Pick one** | The text means two different things | Click the reading you meant. See [Ambiguous input](#ambiguous-input) |
| **Can't read this as a time range.** and a **Try ...** line | The text is not understood | Use one of the shown examples or a form from the table below |
| A red reason such as **... is in the future.** or **Longer than this stream's query limit of 6 hours.** | The text is understood but the page cannot use it | Use the suggested reading, or pick a shorter or earlier range |
| **`<date>` is before the earliest date this page allows.** or **`<date>` is after the latest date this page allows.** | The page restricts the dates it accepts, and the range is outside them. A hint such as **Pick a range that ends by `<date>`** names the latest day | Pick a range inside the allowed dates |
| **`<range>` is before the `<retention>` retention.** | The range ends on or before 1 January 1970. The picker treats that as the start of time and refuses anything older | Type a more recent range. See [Troubleshooting](#troubleshooting) |

![The bar showing the misspelled text yesterdy 9 with the message Can't read this as a time range and example forms to try](images/time-range-picker-typed-invalid.png)

### What you can type

All examples were checked against the parser on a Thursday at 10:30 UTC.

| You type | It reads as |
|---|---|
| `15m`, `2h`, `3d`, `2w`, `6mo`, `90s`, `1y` | The last N units up to now. Units are `s`, `m`, `h`, `d`, `w`, `mo` (month) and `y` (year) |
| `last 15 minutes`, `past 2 hours`, `last 30 days`, `2 hours ago`, `a day ago`, `two hours ago`, `last hour`, `1 month` | The same rolling ranges, in words |
| `now-30m` | The last 30 minutes (the form the Copy button produces) |
| `calendar:day:-1`, `calendar:week:-1`, `calendar:month:-1`, `calendar:quarter:-1`, `calendar:year:-1` | A calendar period: `0` is the current one up to now, `-1` the one before it. The form the Copy button produces for a calendar preset. Type it in lower case, with no spaces |
| `1h30m`, `1d 2h` | A combined length, ending now: 90 minutes, 26 hours |
| `now-2h to now-1h` | A window that ended an hour ago |
| `today`, `yesterday`, `this week`, `last week`, `this month`, `last month`, `this year`, `last year`, `this quarter`, `last quarter` | The calendar periods from the table above. `today`, `this week` and the other "this" forms end now |
| `yesterday 9am to 5pm`, `yesterday 14:00 - 16:00`, `monday 9am to 11am` | The stated hours on that day |
| `from 9am to 5pm`, `between 9am and 5pm`, `09:00 - 11:00` | The stated hours today. If they are not over yet, the range is refused as being in the future |
| `2026-12-10` or `Dec 10`, `10 Dec 2026`, `Dec 10 2026` | The whole day (midnight to midnight) |
| `2026-12-10 09:00 - 2026-12-10 11:00`, `2026/12/10 09:00:00 - 2026/12/10 11:00:00`, `Dec 10 9am to 11am`, `dec 1 - dec 5` | The stated range. A date with no time covers its whole day, so `dec 1 - dec 5` ends at the start of Dec 6 |
| `2026-12-10T09:00:00Z - 2026-12-10T11:00:00Z`, `2026-12-10T09:00:00+05:30 - 2026-12-10T11:00:00+05:30`, `2026-12-10 09:00 PST - 2026-12-10 11:00 PST` | The range converted to the picker's zone. The reading says, for example, **Converted from UTC-08:00** |
| `since 9am`, `since yesterday`, `since 2026-12-10`, `2026-12-10 09:00 - now` | From that moment until the moment you apply it. The range is fixed: the bar says **Ends now, won't move**, unlike `2h`, which keeps rolling |
| `1721557986 - 1721565186` (seconds), `1721557986000 - 1721565186000` (milliseconds), `1721557986000000 - 1721565186000000` (microseconds) | An absolute range from epoch timestamps |
| `{"start_date":1721557986000000,"end_date":1721565186000000}` | The text the Copy button produced in earlier versions |
| A single moment: `9am`, `2026-12-10 09:00`, `1721557986` | A 10-minute window around it. The bar says **5 min either side of Thu, Dec 17, 09:00** (start 5 minutes before, end 5 minutes after) |

Case and extra spaces do not matter for phrases: `LAST 15 MINUTES` and `  15m  ` both work. The only exception is the `calendar:` form above, which must be in lower case.

Weeks run Monday to Sunday. A weekday name such as `monday` means the most recent one.

Not understood: decimals (`1.5h`, use `90m`), `noon`, `last night`, `this hour`, `Q4`, and a weekday written with a date (`Wed Dec 16`). Future ranges (`tomorrow`, `next week`) read but are refused as being in the future, and `in 2 hours` is not read, because a picker on a data page cannot look ahead.

### Ambiguous input

When text can mean two things, nothing is chosen for you. The bar lists both readings with their start and end times, and you click the one you meant. The message above the readings says what is unclear: `<text> has two readings`, `M can mean minutes or months`, `<time> can be morning or evening`, `<time> happens twice on <date>` or `This zone abbreviation names more than one zone`. Each message ends with **Pick one**.

For a date such as `5/6`, the reading labelled **Month first, as in your language** or **Day first, as in your language** is the order your interface language normally uses. Pick it if that is how you write dates, or avoid the question by typing `2026-12-10` or `Dec 10 2026`.

![The bar showing 12/10/2026 with two readings: month first (Dec 10) and day first (Oct 12)](images/time-range-picker-typed-ambiguous.png)

| You type | The readings | How to avoid it |
|---|---|---|
| `12/10/2026`, `10-12-2026`, `5/6` | Month first or day first. `12/10/2026` is December 10 or October 12; `5/6` is May 6 or June 5 | Use `2026-12-10` or `Dec 10 2026` |
| `1M`, `6M`, `15M` | Minutes or months | `m` is minutes, `mo` is months. `15m` and `15mo` are never ambiguous |
| `5 minutes`, `5 min`, `15MIN` | The last 5 minutes, or the 10 minutes around 5 minutes past the hour | Write `5m` or `last 5 minutes` |
| A clock written in words, such as `yesterday at nine` | Morning or evening | Write `yesterday 9am` or `yesterday 21:00` |
| A clock time on the day clocks go back, such as `2026-11-01 01:30 - 2026-11-01 02:30` in `America/New_York` | The first or the second occurrence of that hour | Pick the reading with the right UTC offset |
| A time followed by a zone abbreviation that names several zones, such as `2026-12-10 09:00 IST - 2026-12-10 11:00 IST` | Which zone (`IST` is India, Israel or Ireland) | Use a numeric offset such as `+05:30`, or `Z` for UTC |

### Language

The picker reads phrases in the language of your OpenObserve interface: English, Arabic, Chinese (Simplified and Traditional), Dutch, French, German, Italian, Japanese, Korean, Polish, Portuguese, Russian, Spanish, Thai, Turkish and Vietnamese. Numbers and ISO forms such as `2026-12-10 09:00` and `15m` work in every language. If a language's phrase list cannot be loaded, the picker falls back to English.

## Step the window

The **‹** and **›** buttons on either side of the picker move the window by its own length without reopening the picker.

1. Apply a range, for example a two-hour window.
2. Click **‹** to move one window back, or **›** to move one window forward.

How it moves:

- **From an absolute range:** the window moves by its length. A two-hour window moves two hours.
- **From a relative range:** **‹** first turns it into the fixed window it covers right now (**Past 2 Hours** becomes a dated window such as `2026/12/17 07:25:50 - 2026/12/17 09:25:50` of the same length). Click **›** back to where you started and it becomes **Past 2 Hours** again, rolling with the clock.
- **From a calendar preset:** it moves by whole periods. **Yesterday** becomes the day before (labelled `Dec 15`); **›** from there returns to **Yesterday**, then **Today**.
- **›** never moves past now. It is disabled when the window already ends now (or at the latest date the page allows), and a step that would go past now stops at now.
- **‹** is disabled when a page has an earliest date and the window already starts on it.
- A step that would exceed the page's query range limit changes nothing for an absolute or relative window. A calendar preset that would step into a period longer than the limit shows a warning toast about the query range restriction and stays where it was.

![The toolbar after stepping to the next window: the button shows the new range, and the results header reads 1 to 50 out of 120 events](images/time-range-picker-shifted-window.png)

Stepping with **‹** and **›** does not add to **Recent**.

### Compare two periods

To compare this week with last week, or today with yesterday:

1. Click **This week** (or **Today**) in the **Calendar** list and note the result, for example the event count.
2. Click **‹**. A calendar preset steps by whole periods, so **This week** becomes **Last week** (and **Today** becomes **Yesterday**). Note the result again.
3. Click **›** to go back.

:::warning
**Today** and **Yesterday** do not cover the same length. **Today** runs from midnight until now, so before the end of the day it is shorter than **Yesterday**, which is a full 24 hours. Totals such as event counts are not comparable until the day is over. To compare like with like, wait until the day is over, use two absolute ranges of the same length, or compare **Last week** with the week before it.
:::

For a side-by-side view, copy the range with the **Copy** button, open the page in a second browser tab, and paste a different range there. On dashboards, a panel can also compare its current data with an earlier point in time; see [Comparison against](../analytics/dashboards/comparison-against-in-dashboards.md).

## Copy and paste a range

The two icons at the right of the bar copy the current range to your clipboard and apply a range from your clipboard. You can also press <kbd>Ctrl</kbd>+<kbd>V</kbd> (<kbd>⌘</kbd>+<kbd>V</kbd> on a Mac) with the panel open to paste, which works even when the browser blocks the Paste button.

What **Copy** writes depends on the tab you are on:

| Current range | Copied text |
|---|---|
| Relative | `now-15m` |
| Calendar preset | `calendar:week:-1` |
| Absolute | `2026-12-17T08:00:00+00:00 - 2026-12-17T10:00:00+00:00` |

Pasting that text in another browser tab, a chat message or a ticket's comment, then pasting it back into a picker, restores the same kind of range: a relative range keeps rolling and a calendar range keeps meaning "last week". Paste accepts everything in [What you can type](#what-you-can-type), so older copied ranges (JSON with epoch microseconds, ISO ranges, `2026/07/21 13:33:06 - 2026/07/21 15:33:06`, and epoch pairs) still work. A successful paste shows **Date range pasted**. Text that cannot be read as a range, or that needs a choice (such as an ambiguous date), opens in the bar so you can correct it or pick a reading. The error **Could not parse date range** appears only when the bar is not available on that picker, or when the pasted text is longer than 1024 characters.

## Auto refresh

Auto refresh re-runs the page on an interval so a view stays current without clicking **Run query** or **Refresh**. It is the same control wherever it appears. It is available on **Logs**, **Metrics**, dashboards (including a panel's view screen), **RUM > Performance** and **Running queries**. It is not available on **Traces**.

![The Auto refresh panel with a switch, Seconds, Minutes and Hours choices, and the note Applies to relative time ranges only](images/time-range-picker-auto-refresh.png)

Where to find it: the clock-refresh icon (or **Auto: <interval>** button) next to **Run query** on **Logs**, on the **Metrics** toolbar, in the dashboard toolbar and the dashboard panel view, on **RUM > Performance**, and on **Running queries**. On a dashboard you can also set a default under **Settings > General > Default auto refresh**; see [Manage dashboards](../analytics/dashboards/manage-dashboards.md).

To turn it on:

1. Open the auto refresh control.
2. Click an interval: `5s`, `10s`, `15s`, `30s`, `1m`, `5m`, `15m`, `30m`, `1h`, `2h` or `1d`. The panel closes, the icon spins on Logs, and the subtitle reads **Refreshing every 5s**.
3. To pause, open it again and turn the switch off (**Paused. Pick an interval to start.**). Turning the switch on again resumes the last interval you used, or 30 seconds if there is none.

What to expect:

- **Relative ranges move with the clock.** With **Past 15 Minutes** and a 5 second interval, each run starts and ends about 5 seconds later than the last, so new data appears. This is why the panel says **Applies to relative time ranges only**.
- **Absolute ranges do not move.** Auto refresh does not stop: on every tick the page runs again over the same fixed window, so you see the same events and nothing new. This holds on Logs, dashboards, Metrics and RUM Performance alike. On a dashboard every panel queries again with the same start and end; on Metrics the cards on screen query again; on RUM Performance the charts run again. The only change you can see is events that arrive late inside that window.
- **Logs shows only the first page while it refreshes.** A short message appears when you turn it on: **Live mode is enabled. Only top 50 results are shown.** (50 is your rows-per-page setting.) It disappears after a few seconds, so there is no lasting on-screen marker other than the spinning icon and the **Refreshing every** subtitle.
- The interval is part of the page address (`refresh=5` on Logs), so a copied link opens with the same refresh running.
- On Logs, dashboards (including the panel view and the default under **Settings**) and RUM Performance, intervals shorter than the deployment minimum are greyed out, with a tooltip that gives the minimum. The Metrics and Running queries controls do not apply that minimum. See [Configure](#configure-and-tune).
- Refresh stops when you leave the page.

## Check your results: a worked example

This example uses the sample data from [Set up the sample data](#set-up-the-sample-data). The numbers do not depend on the time of day. Use the two `Window` lines your script printed; the values below are from one run.

1. On **Logs** with the stream `picker_demo` selected, open the picker. To see the same clock times as in this example, click the zone selector at the bottom and choose **UTC**; the typed range below is exact in any zone, but the button shows it in the zone you pick.
2. Click in the bar at the top and type your **Window 1** line, for example:

   ```text
   2026-12-17T08:00:00Z - 2026-12-17T10:00:00Z
   ```

   Expected under the bar: `08:00 → 10:00`, a `2 hr` chip, and `UTC · UTC+00:00`. Press <kbd>Enter</kbd>.

3. Expected: the button reads `2026/12/17 08:00:00 - 2026/12/17 10:00:00` and the results header reads **1 to 50 out of 120 events**. Two hours at one event a minute is 120.
4. Click **›**. Expected: the button reads `2026/12/17 10:00:00 - 2026/12/17 12:00:00` and the header again reads **1 to 50 out of 120 events**. This is your Window 2.
5. Click **‹**. Expected: you are back on Window 1, still 120 events.
6. Open the picker. Expected: **Recent** now lists `Dec 17 · 08:00–10:00` with `2h`. Window 2 is not listed, because stepping does not record ranges.
7. Open the picker, type `12h` and press <kbd>Enter</kbd>. Expected: the button reads **Past 12 Hours** and the header reads **240 events** (the whole sample). This step only works within about seven hours of running the seed script; after that the oldest events fall outside 12 hours, so run the script again.
8. Back on Window 1, type `level='error'` in the query editor and click **Run query**. Expected: **1 to 24 out of 24 events**. Every fifth event is an error, so 24 of 120. The warn level also gives 24, and info gives 72.

If a number differs: the count in step 3 is the first thing to check. 120 means the window is right. A different number means the range was not typed exactly as the script printed it (keep the `Z` after each time), or the script's `failed` count was not 0. Fewer than 240 in step 7 means the sample is older than 12 hours; run the script again.

To see auto refresh working, apply **Past 15 Minutes** on the same stream and choose `5s` in the auto refresh control. Open your browser's developer tools, go to the **Network** tab and filter for `_search`. Expected: a new search request every few seconds, and each one covers a window that starts and ends later than the request before it (`start_time` and `end_time` in the request body grow by about 5 seconds per tick). Ticks are less regular when a search takes longer than the interval. Now switch to Window 1 and leave auto refresh on: the requests keep coming, but every one has the same start and end, which is why an absolute range never shows new data.

## Configure and tune

| Setting | Where | Default | Effect |
|---|---|---|---|
| **Max Query Range (hours)** | The stream's settings, **Configuration** tab | `0` (no limit) | The longest window a query on this stream may cover. Presets over it are greyed out and typed ranges over it are refused. Only a user whose role can update streams can change it: Root, Admin or Editor, or on Enterprise a custom role granted update on the stream; Viewer cannot. See [Stream details](../data-processing/streams/stream-details.md) and [Role-based access control](../account-administration/identity-and-access-management/role-based-access-control.md) |
| `ZO_DEFAULT_MAX_QUERY_RANGE_DAYS` | Environment variable | `0` | The same limit for all streams, in days. A non-zero stream value overrides it |
| `ZO_MIN_AUTO_REFRESH_INTERVAL` | Environment variable on the server | `5` | The shortest auto refresh interval, in seconds. Shorter choices are disabled; a `refresh=` value below it in a page address is ignored. Set it in the server's environment and restart, for example `ZO_MIN_AUTO_REFRESH_INTERVAL=15` (in a Helm install, add it under `config:` in your values file, or under `extraEnv:` if it does not reach the pods) |
| `ZO_INGEST_ALLOWED_UPTO` | Environment variable | `5` | How many hours back an event's timestamp may be. Matters for the sample data and for any backfill: older events are rejected |
| Zone | Bottom of the picker | The last zone you picked, else your browser's zone | The zone that dates are read in and shown in. Saved in your browser |
| Language | Your profile | English | The language phrases are read in |

### The query range limit of a stream

When the selected stream has a **Max Query Range**, the picker enforces it before you run anything:

![A typed 12h refused with the message that it is longer than the stream's query limit of 6 hours, the longest allowed reading offered, and the larger presets greyed out](images/time-range-picker-query-limit.png)

- Rolling presets and calendar rows that are too long are greyed out and show the limit in a tooltip.
- A typed range that is too long shows **Longer than this stream's query limit of 6 hours.** and offers the longest range that fits, marked **Longest allowed**. Click it to use it.
- On Logs, any absolute range from the Absolute tab or a saved view that is longer than the limit is cut to the newest part that fits, and a warning reads **Selected range exceeds the N-hour limit. Start time was adjusted to fit.**

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| **Can't read this as a time range.** | The text is not one of the forms above | Use one of the **Try** examples, or a form from [What you can type](#what-you-can-type). Check spelling (`yesterdy`) and avoid decimals |
| **`<text>` has two readings. Pick one**, **M can mean minutes or months. Pick one**, **`<time>` can be morning or evening. Pick one**, **`<time>` happens twice on `<date>`. Pick one** or **This zone abbreviation names more than one zone. Pick one** | The text is ambiguous | Click the reading you meant, or write it unambiguously (see [Ambiguous input](#ambiguous-input)) |
| **`<date>` is before the earliest date this page allows.** or **...is after the latest date this page allows.** | The page restricts the dates it accepts | Pick a range inside the allowed dates; the hint under the message names the latest allowed day |
| **`<range>` is before the `<retention>` retention.** (the retention date can be blank) | The range ends on or before 1 January 1970. This is the only case in which this message appears today | Type a more recent range |
| **`<date>` is in the future.** | The range ends after now | Click the offered reading, or type a range that ends by now. Pickers on data pages do not look ahead |
| **Longer than this stream's query limit of N hours.** | The stream has a **Max Query Range** | Click **Longest allowed**, pick a shorter range, or raise the limit in the stream's settings |
| **Longer than the picker's 10-year limit.** | A relative range over 10 years | Click **Longest allowed**, use a shorter range, or use an absolute range (absolute ranges have no length limit) |
| Presets under **Days**, **Weeks** or **Months**, or whole rows of **Calendar**, are greyed out | The stream's **Max Query Range** is shorter than that preset | Same as above |
| The typed times are hours off | The zone at the bottom of the picker is not the zone you meant | Pick the zone first, or type an offset (`Z`, `+05:30`) |
| The sample script reports `failed` events with **Too old data** | The deployment only accepts events up to `ZO_INGEST_ALLOWED_UPTO` hours old (default 5) | Run the script again; it always starts four hours back at the top of the hour, so its oldest events are between 4 and 5 hours old. If your deployment sets `ZO_INGEST_ALLOWED_UPTO` below 5, raise it to at least 5 (see [Configure and tune](#configure-and-tune)), or skip the seed and use a stream that already has recent data, as described under [Set up the sample data](#set-up-the-sample-data) |
| **Recent** is empty on another computer | Recent ranges live in the browser's local storage | Nothing to fix; apply the range there, or use Copy and Paste |
| **Recent** does not show a range I used | Only absolute ranges are recorded | Use the Absolute tab or type the range |
| Auto refresh shows the same data every time | The range is absolute | Choose a relative range such as **Past 15 Minutes** |
| An auto refresh interval is greyed out, or `refresh=` in a link is ignored | It is below `ZO_MIN_AUTO_REFRESH_INTERVAL` | Choose a longer interval, or lower the setting |
| Pressing <kbd>t</kbd> does nothing | A text field has focus, or the focus is inside a dialog or drawer (a picker inside a dialog is not opened by <kbd>t</kbd>) | Click outside the field, or close the dialog and press <kbd>t</kbd> again |

## Limits and notes

- The longest relative window is 10 years. An absolute range has no length limit; the calendar starts at 1 January 1999, and a typed range cannot end before 1970.
- A range cannot end in the future on data pages. An end up to five seconds ahead of the clock is treated as now.
- Text longer than 512 characters shows **Too long to read as a time range**.
- Recent keeps the 15 newest absolute ranges, per organization and user, in the browser.
- Relative ranges recalculate every time the query runs. The **Share Link** button on Logs turns a relative range into an absolute one, so the link opens the same data every time; see [Logs](logs/logs.md#share-a-search).
- The calendar presets use the zone in the picker, with weeks starting on Monday.

## FAQ

### What can I type instead of using the grid?
Relative phrases and shorthands (`2h`, `last 30 days`, `2 hours ago`), calendar names (`yesterday`, `last week`), clock ranges (`yesterday 9am to 5pm`), dates and ISO ranges with or without zone, and epoch pairs. See [What you can type](#what-you-can-type).

### Why does it ask me to pick between two readings?
Because the text can mean two things, for example `12/10/2026` (December 10 or October 12), `1M` (minute or month), `yesterday at nine` (morning or evening) or a repeated hour when clocks go back. Pick the reading that shows the times you meant; the reading labelled "as in your language" is the date order your interface language normally uses. To avoid the question, type `2026-12-10` or `15m`. See [Ambiguous input](#ambiguous-input).

### How do I get yesterday 9am to 5pm in UTC from a browser in another zone?
Set the zone selector at the bottom of the picker to UTC, then type `yesterday 9am to 5pm`. Or type an explicit form such as `2026-12-16T09:00:00Z - 2026-12-16T17:00:00Z`.

### Why did my "Past 2 hours" turn into fixed times after I clicked the back arrow?
Stepping back needs a fixed window to step from. To return to the live window, click **›** until you are back at the start and it becomes **Past 2 Hours** again, or open the picker and click **2** on the **Hours** row (or type `2h`) again. See [Step the window](#step-the-window).

### Where do my recent ranges go, and can I clear them?
They are in your browser, per organization and user, up to 15 ranges. Remove one with **×** or <kbd>Delete</kbd>. See [Recent ranges](#recent-ranges).

### Does auto refresh work with an absolute range?
It keeps running on Logs, dashboards, Metrics and RUM Performance, but the window does not move, so each run shows the same events. Use a relative range. See [Auto refresh](#auto-refresh).

### Why are Days and Weeks greyed out?
The stream has a **Max Query Range** that is shorter than those presets. See [The query range limit of a stream](#the-query-range-limit-of-a-stream).

### Does a bigger range cost more?
Yes. A wider range scans more data and takes longer, so pick the shortest range that answers your question. You can also narrow the search itself: pick one stream rather than several and add a filter such as `level='error'`. On very large streams, set a **Max Query Range** so nobody can run an accidental 30-day search. See [Configure and tune](#configure-and-tune).

### What changed if I used an older version?
The picker now has a typed bar, a **Recent** list, **Calendar** presets, **‹** and **›** buttons and a shared auto refresh control. **Copy** now writes `now-15m`, `calendar:...` or an ISO range instead of a JSON object, and **Paste** still reads the old formats. Existing shared links keep working: addresses with `period=15m` or an absolute start and end still open the same range, and calendar presets only add values such as `period=calendar:day:-1`. See [Copy and paste a range](#copy-and-paste-a-range).

### Do I need a licence or a setting?
No. The picker is part of every edition and needs no configuration. The settings above only change limits.

## Related

- [Logs](logs/logs.md): searching with the picker.
- [Auto Run](auto-run-query.md): run the query automatically when you change the range.
- [Stream details](../data-processing/streams/stream-details.md): Max Query Range.
- [Manage dashboards](../analytics/dashboards/manage-dashboards.md): dashboard time range and default auto refresh.
- [Environment variables](../../administration/configuration/environment-variables.md): `ZO_MIN_AUTO_REFRESH_INTERVAL`, `ZO_DEFAULT_MAX_QUERY_RANGE_DAYS`, `ZO_INGEST_ALLOWED_UPTO`.
- [Command K](command-k.md): jump to any page or resource from the keyboard.
