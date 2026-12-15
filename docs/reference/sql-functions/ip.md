---
title: IP Address Functions
metaTitle: IP Address SQL Functions | OpenObserve
description: "OpenObserve SQL IP functions: match addresses against a CIDR range, group addresses by subnet, and check whether a value is an IPv4, IPv6, or private address."
---

The functions on this page work on IP addresses stored as text, such as `10.1.2.3` or `2001:db8::1`. They accept both IPv4 and IPv6 addresses.

## Function index

| Function | Purpose |
|---|---|
| [`ip_cidr_contains`](#ip_cidr_contains) | Check whether an address is inside a CIDR range |
| [`ip_subnet`](#ip_subnet) | Return the network address of an address for a given prefix |
| [`is_ipv4`](#is_ipv4) | Check whether a value is an IPv4 address |
| [`is_ipv6`](#is_ipv6) | Check whether a value is an IPv6 address |
| [`is_private_ip`](#is_private_ip) | Check whether an address is in a private range |

## What counts as an address

All five functions read a value as an address only when the whole value is a plain address:

- `10.1.2.3`, `2001:db8::1`, and `::ffff:10.1.2.3` are addresses.
- `10.1.2.3:8080` (with a port), ` 10.1.2.3` (with a space), `010.1.2.3` (with a leading zero), and `fe80::1%eth0` (with a zone ID) are not.

A `NULL` value always returns `NULL`.

## `ip_cidr_contains`

**Syntax**: `ip_cidr_contains('cidr', field)`

**Description**:

- Returns `true` when `field` is inside the `cidr` range, and `false` when it is not.
- `cidr` is a constant string in `address/length` form, such as `10.0.0.0/8` or `2001:db8::/32`. Host bits are ignored, so `10.1.2.3/8` is the same as `10.0.0.0/8`.
- Returns `NULL` when `field` is not an address.

**Example**:
```sql
SELECT _timestamp, clientip, log FROM "docs_sql_examples" WHERE ip_cidr_contains('10.0.0.0/8', clientip)
```
This query returns the records whose `clientip` is in the `10.0.0.0/8` range.

To match several ranges, combine calls with `OR`:
```sql
SELECT _timestamp, clientip, log FROM "docs_sql_examples" WHERE ip_cidr_contains('10.0.0.0/8', clientip) OR ip_cidr_contains('192.168.0.0/16', clientip)
```

:::note[Gotchas]
- The CIDR comes first and the address second.
- The CIDR must be a constant string. Passing a field as the CIDR fails the query.
- A CIDR without `/length`, or with a length over 32 (IPv4) or 128 (IPv6), fails the query.
- An IPv4 CIDR never matches an IPv6 address, including an IPv4-mapped one such as `::ffff:10.1.2.3`.
- Use `NOT ip_cidr_contains(...)` to exclude a range. Records whose field is not an address return `NULL` and are excluded either way.
:::

## `ip_subnet`

**Syntax**: `ip_subnet(field, 'prefix'[, 'v6_prefix'])`

**Description**:

- Returns the network address of `field` as a string, without the `/length` part. For example, `ip_subnet('192.168.1.77', '/24')` returns `192.168.1.0`.
- `prefix` is either a prefix length written with a leading slash, such as `/24`, or an IPv4 netmask, such as `255.255.255.0`.
- `v6_prefix` sets the prefix for IPv6 addresses, such as `/64`. Without it, IPv6 addresses use `prefix` too.
- IPv4-mapped IPv6 addresses such as `::ffff:10.1.2.3` use the IPv4 `prefix` and keep their mapped form: `::ffff:10.1.2.0`.
- Returns `NULL` when `field` is not an address, or when the prefix does not fit the address (for example, `/48` on an IPv4 address).

**Example**:
```sql
SELECT ip_subnet(clientip, '/24', '/64') AS subnet, COUNT(*) AS requests FROM "docs_sql_examples" GROUP BY subnet ORDER BY requests DESC LIMIT 10
```
This query lists the 10 busiest subnets, grouping IPv4 clients by `/24` and IPv6 clients by `/64`.

:::note[Gotchas]
- Write the prefix length with a slash: `'/24'`, not `'24'`. Without the slash, the query fails.
- With only two arguments, `prefix` also applies to IPv6 addresses. `ip_subnet('2001:db8:abcd:12::1', '/24')` returns `2001:d00::`. Pass `v6_prefix` when your data has both families.
- An IPv4 netmask cannot apply to IPv6 addresses. With `'255.255.0.0'` as the only prefix, IPv6 addresses return `NULL`, and passing an IPv4 netmask as `v6_prefix` fails the query.
- `prefix` and `v6_prefix` must be constant strings.
:::

## `is_ipv4`

**Syntax**: `is_ipv4(field)`

**Description**:

- Returns `true` when `field` is an IPv4 address in dotted-decimal form, such as `192.168.1.10`, and `false` otherwise.

**Example**:
```sql
SELECT COUNT(*) AS ipv4_requests FROM "docs_sql_examples" WHERE is_ipv4(clientip)
```
This query counts the records whose `clientip` is an IPv4 address.

:::note[Gotchas]
- An IPv4-mapped IPv6 address such as `::ffff:10.1.2.3` is IPv6, so `is_ipv4` returns `false` for it.
- The argument must be a string. Cast a numeric field first, for example `is_ipv4(CAST(field AS VARCHAR))`.
:::

## `is_ipv6`

**Syntax**: `is_ipv6(field)`

**Description**:

- Returns `true` when `field` is an IPv6 address, such as `2001:db8::1` or `::1`, and `false` otherwise.
- IPv4-mapped addresses such as `::ffff:10.1.2.3` are IPv6 addresses and return `true`.

**Example**:
```sql
SELECT clientip, COUNT(*) AS requests FROM "docs_sql_examples" WHERE is_ipv6(clientip) GROUP BY clientip ORDER BY requests DESC LIMIT 10
```
This query returns the 10 IPv6 clients with the most requests.

:::note[Gotchas]
- An address with a zone ID, such as `fe80::1%eth0`, returns `false`.
:::

## `is_private_ip`

**Syntax**: `is_private_ip(field)`

**Description**:

- Returns `true` when `field` is in a private range, and `false` when it is a public or other address.
- Private ranges are `10.0.0.0/8`, `172.16.0.0/12`, and `192.168.0.0/16` for IPv4 ([RFC 1918](https://www.rfc-editor.org/rfc/rfc1918)), and `fc00::/7` for IPv6 unique local addresses.
- Returns `NULL` when `field` is not an address.

**Example**:
```sql
SELECT clientip, COUNT(*) AS requests FROM "docs_sql_examples" WHERE is_private_ip(clientip) = false GROUP BY clientip ORDER BY requests DESC LIMIT 10
```
This query returns the 10 public client addresses with the most requests.

:::note[Gotchas]
- Loopback (`127.0.0.1`, `::1`), link-local (`169.254.0.0/16`, `fe80::/10`), and carrier-grade NAT (`100.64.0.0/10`) addresses are not private and return `false`.
- An IPv4-mapped address such as `::ffff:10.1.2.3` returns `false`, even when the embedded IPv4 address is private.
- `WHERE NOT is_private_ip(field)` and `WHERE is_private_ip(field) = false` skip records whose field is not an address, because those return `NULL`.
:::

## Next steps

- [SQL functions reference](index.md): full list of functions you can use in queries.
- [Approximate aggregate functions](approximate-aggregate/index.md): `approx_topk` finds the most frequent client addresses on large streams.

**Need some help?**

- Join our [Community Slack](https://short.openobserve.ai/community)
- Or [Contact support](https://openobserve.ai/contact-us/)
