---
title: Query Recommendations Stream
metaTitle: Query Recommendations Stream in OpenObserve
description: Find query optimization advice in Telemetry Advisor and read legacy recommendations in the _meta organization.
---

## Overview

Deployments that include the migration to Telemetry Advisor stop generating records in the legacy `query_recommendations` stream. Existing records remain queryable under the stream's retention policy.

## Find current advice in Telemetry Advisor

After Telemetry Advisor is enabled for the Enterprise deployment and your organization, open **Data** → **Telemetry Advisor**. Select **Logs**, choose a stream, and open **Index advice**.

The Advisor uses observed `LIKE`, `ILIKE`, and supported regular-expression filters with literal patterns. It reports the number of observed queries and suggests one action for a field based on its index settings.

| Field's index settings | Advice |
| --- | --- |
| Full-text index | Review whether `match_all` fits the query. It searches the stream's configured full-text fields. |
| Secondary index only | Review whether `str_match` fits the filter. |
| Neither index | Consider adding a full-text index. |

Use the function hints for compatible filters and compare results when changing a search. The Advisor also suggests secondary indexes to add and existing indexes to review for removal based on their use in the analysis window.

## How recommendations are generated

On earlier Enterprise deployments, the legacy job analyzes recent query usage for each organization and stream. It records which fields were queried, what operators were used, and how frequently. The `query_recommendations` stream can contain the following legacy suggestions.

| Recommendation                             | Trigger condition (When this recommendation is shown)                                                                                      | Why the recommendation is made                                                                                                           |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| **Use `str_match`**                          | The field already has a secondary index, but queries on that field do not use `=`, `IN`, or `str_match`.            | These operators are optimized for indexed fields. Using them allows queries to take advantage of existing indexes. |
| **Use `match_all`**                          | The field is configured for full-text search, but queries on that field do not use the `match_all` function.        | The `match_all` function uses the full-text index efficiently. Without it, queries may perform slower scans.       |
| **Enable secondary index for col `field`** | Queries frequently use equality or membership operators (`=`, `IN`, or `str_match`) on a field that is not indexed. | Adding a secondary index on such fields can significantly reduce query latency.                                    |
| **Use full text search**                   | Queries frequently use pattern-based operators (`LIKE` or regex match) on a field.                                  | This pattern suggests that the field would perform better with full-text search enabled.                           |


:::note[Additional details]
- Fields used as partition keys are excluded from recommendations.  
- The engine estimates distinct value counts for the most active streams to help decide whether indexing will be effective.  
- Each recommendation includes the observed operators, total occurrences, and reasoning.
:::

## How to use it

Operators with permission to query the stream can read existing records.

1. Switch to the `_meta` organization in OpenObserve.
2. Go to **Logs**.
3. From the stream selection dropdown, select `query_recommendations`.
4. Select the time range for the historical records.
5. Click **Run query**.
![use-query-recommendations](../../../images/use-query-recommendations-v2.png)

## Field descriptions
| Field                 | Description                                                                 |
|-----------------------|-----------------------------------------------------------------------------|
| `_timestamp`          | Time when the recommendation was recorded.                                 |
| `column_name`         | Field name in the stream that the recommendation applies to.               |
| `stream_name`         | The stream where this field was queried.                                   |
| `all_operators`       | All operators observed for the field (example: =, >, <).                   |
| `operator`            | Primary operator considered for recommendation.                            |
| `occurrences`         | Number of times the field was queried with the specified operator.         |
| `total_occurrences`   | Total number of queries examined.                                           |
| `num_distinct_values` | Count of distinct values seen in the field.                                |
| `duration_hrs`        | Duration (in hours) over which this pattern was observed.                  |
| `reason`              | Explanation behind the recommendation, including observed operators and occurrence counts. |
| `recommendation`      | Specific suggestion such as **Use str_match**, **Use match_all**, **Enable secondary index**, or **Use full text search**. |
| `type`                | Indicates the type of optimization. Can be `SecondaryIndexStreamSettings`, `FTSStreamSettings`, or `QueryOptimisation`. |

## Examples and how to interpret recommendations
The examples below show how to interpret legacy records.

**Example 1** <br>
![example-1-query-recommendations](../../../images/example-1-query-recommendations-v2.png)
This recommendation indicates that the `event` field in the `usage` stream was queried with an equality (`=`) operator 15 times out of 15 total queries. Since all queries used this field with the `=` operator, a secondary index could improve performance.

:::note[Interpretation]
Add a secondary index on the `event` field in the `usage` stream for improved performance.
:::

<br>

**Example 2** <br>
![example-2-query-recommendations](../../../images/example-2-query-recommendations-v2.png)
This recommendation is for the `status` field in the `triggers` stream. The only query observed used `status` with the `IN` operator, and the field has 5 distinct values. Although the number is small, the uniform pattern indicates a potential for future optimization.

:::note[Interpretation]
Consider indexing status if query volume increases or performance becomes a concern.
:::

