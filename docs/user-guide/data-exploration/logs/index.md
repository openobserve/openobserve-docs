---
title: Logs Overview
metaTitle: Logs Overview - Explore and Query Log Data in OpenObserve
description: Explore log data in OpenObserve. Search one stream or several at once, run SQL queries, transform with VRL, save views, and schedule searches.
---

# Logs Overview

## Overview
Logs are a type of stream in OpenObserve that record structured event data from applications, systems, or services. Each log entry includes a timestamp, message, and optional metadata fields such as severity, service name, or container details.

You can use the Logs page to:

- View and filter log data by time and fields
- Search several streams at once (finding a stream by one of its fields is not in a release yet)
- Write and run SQL queries
- Transform logs using VRL functions
- Save views and, in Enterprise and Cloud editions, schedule searches
- Export logs for offline analysis

:::note[Who can access]

- **Enterprise** and **Cloud** editions support Role-Based Access Control (RBAC) to restrict log access per stream and role.
- **Open Source** edition provides full access to all logs for all users.
:::

## Next steps

- [Logs in OpenObserve](logs.md): run your first log search and explore the editor.
- Search several streams, search by field and highlighted terms: [combine streams in one result list](logs.md#search-several-streams-at-once), [find a stream by one of its fields](logs.md#search-by-field-without-choosing-a-stream) (not in a release yet), and [see matched terms highlighted](logs.md#highlighted-search-terms). Stuck? See [troubleshooting](logs.md#troubleshoot-multi-stream-search) and the [FAQ](logs.md#faq).
- [Search Around](search-around.md): inspect events surrounding a specific log entry, including from a multi-stream search.
- [Quick Mode and Interesting Fields](quickmode.md): focus the table on the fields that matter.
- [Explain and Analyze Query](explain-analyze-query.md): understand query plans and performance.
- [Refresh Cache and Run Query](refresh-cache-run-query.md): re-run a query without cached results.
- [Insights](insights.md): compare log volume across fields with the **Drill down** view.
- [Timechart View](timechart.md): chart the current query over time (needs `ZO_TIMECHART_ENABLED`).
- [Log Patterns](log-patterns.md): group logs into recurring templates (Enterprise).

**Need some help?**

- Join our [Community Slack](https://short.openobserve.ai/community) 
- Or [Contact support](https://openobserve.ai/contact-us/)
