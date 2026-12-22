---
title: Search Around
metaTitle: Search Around in OpenObserve Logs
description: Learn how to use Search Around in OpenObserve to view logs before and after a record for better debugging context.
---

# Search Around in Logs

This page explains how to use the Search Around feature for a selected log record.

## Overview
The Search Around feature fetches stored log entries that are immediately before and after a selected record. The results are based only on the order in which records are stored in the storage backend, and they do not include filters from the original search query. This behavior gives you additional context for debugging and troubleshooting. 

:::note[Who can use it]
The feature is available to users with access to the **Logs** page, and it needs permission to search the stream of the record you click. In Enterprise and Cloud with role-based access control the server refuses a search on a stream you cannot read; see [Permissions and redaction](#search-around-with-several-streams-selected). Open Source has no per-stream permissions.
:::

---

## How to use
1. Navigate to the **Logs** page in your OpenObserve instance.
![logs page](../../../images/logs-page-v2.png)
2. Choose the log stream that you want to query.
![select-stream](../../../images/select-stream-v2.png)
3. In the query editor, write an SQL query to fetch the desired logs. You can add filters to the query to narrow down the logs. For example,
```sql
SELECT * 
FROM "default"
WHERE match_all('checkout')
```
![sql-query](../../../images/sql-query-v2.png)
This query retrieves logs where any text field contains the keyword `checkout`.  
4. Select the time range for the query.
![time-range-selection](../../../images/time-range-selection-v2.png)
5. Click **Run query** to view the queried records.
![run-query](../../../images/run-query-v2.png)
6. From the results, click the target record to open the **Source Details** view. 
![queried-results](../../../images/queried-results-v2.png)
7. Locate the **Search Around** option available at the bottom of this screen.
![source-details](../../../images/source-details-v2.png)
8. In the **Number of events:** selector, choose how many records you want to retrieve in total, including the selected record. For example, when you select 10, the result set contains 10 records in total, including the selected record. The split is 5 records before the selected record and 4 records after.
9. Click **Search Around**.
![search-around-result](../../../images/search-around-result-v2.png)
The search around results are shown without applying the filters from your original query. The record highlighted in the following image does not contain the keyword checkout, even though the query used `match_all('checkout')`. 
![search-around-result-no-filter](../../../images/search-around-result-no-filter-v2.png)

## Search Around with several streams selected
When you select more than one stream in [non-SQL mode](logs.md#use-the-query-editor) (the **SQL Mode** switch is off), the results list records from all of them and show a `_stream_name` column. In SQL mode the column appears only if your query returns `_stream_name`. That includes a search started from [Search by field](logs.md#search-by-field-without-choosing-a-stream) (not in a release yet) while SQL mode is on, which adds its conditions to the SQL, so turn SQL mode off first if you want Search Around. Learn more in [Search Several Streams at Once](logs.md#search-several-streams-at-once).

Search Around works on one stream at a time. When you click **Search Around** on a record, OpenObserve reads the stream name from that record's `_stream_name` field and fetches the surrounding records from that stream only. The other selected streams are not included. Use it when you have found one record in a merged list and want to see what that stream logged just before and after it.

1. Run your search with two or more streams selected.
2. Click the record to open **Source Details**. The **JSON** and **Table** tabs show the record's `_stream_name`.
3. In **Number of events:**, choose how many records to fetch, and click **Search Around**.

![Source Details of a checkout_logs record with the Number of events selector and the Search Around button](images/logs-multistream-source-details-search-around.png)

The results list shows the records stored before and after the selected record in that stream, with the `_stream_name` column still filled in. As in a single-stream Search Around, the filters from your original query are not applied.

![Search Around results containing only checkout_logs records around the selected record](images/logs-multistream-search-around.png)

To check the result, look at the `_stream_name` column: every row should name the stream of the record you clicked. To see what other streams logged at the same time, run the search again with a filter such as `trace_id = '<value>'` on the ticked streams, or use [Search by field](logs.md#search-by-field-without-choosing-a-stream) (not in a release yet).

:::note[Permissions and redaction]
- Search Around checks your permission to search the stream named in `_stream_name`. In Enterprise and Cloud with role-based access control, the server refuses the search for a stream you cannot read with a 403 and the message **Unauthorized Access**, and no records are shown. Open Source has no per-stream permissions.
- Search Around reads records through the same search path as a query, so in Enterprise and Cloud a value that [sensitive data redaction](../../account-administration/management/sensitive-data-redaction.md) masks is expected to be masked in the Search Around results too. This has not been confirmed on a running Enterprise build, so do not rely on it for compliance until it is; see [Who can see what](logs.md#who-can-see-what).
- If your results have no `_stream_name` column, for example after a SQL query that does not return it, the record has no stream to search around and the **Search Around** option is not offered. See [SQL mode with several streams](logs.md#sql-mode-with-several-streams).
:::
