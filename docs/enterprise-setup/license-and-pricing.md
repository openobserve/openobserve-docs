---
title: License and Pricing
description: OpenObserve Enterprise Edition pricing, license tiers, and usage limits — free up to 50 GB/day, paid above that.
---

## Enterprise License

Enterprise Edition is free for up to 50 GB/day (~1.5 TB/month) of data ingestion

### Pricing:

  - Free tier: Up to 50 GB/day of ingestion (roughly 1.5 TB/month), including full commercial use in accordance with the [license](https://openobserve.ai/legal/enterprise-license/)

  - Registration required if ingesting greater than 50 GB/day.

  - Volume discounts and multi-year contracts available, [contact our sales team](https://openobserve.ai/contact-sales/)

---

### How Enterprise Licensing Works

Enterprise installations work without requesting a license key up to **50 GB/day** of data ingestion. If your ingestion volume goes beyond 50 GB/day, you need to request a license for your team.

#### License Types

1. **Free-Tier License** (≤ 50 GB/Day)
2. **Paid Subscription License** (> 50 GB/Day)

#### Usage Limits

To accommodate occasional traffic spikes, OpenObserve provides a buffer:

- You can exceed your license limit up to **3 times per month** without impact.
- After exceeding your limit 3 times in a calendar month, search queries will be blocked until you upgrade your license or your ingestion volume returns within limits.

This applies to Free-Tier License users (50 GB/day limit).

#### Features in Your License

Each Enterprise license lists the features it includes, for example Workflows, On-Call, or Autobot. Some features are always included. Without a license key, OpenObserve turns on a default set of features.

When a feature is not included in your license:

- Its menu entry shows a lock with the tooltip `Locked: needs <feature>`. You can still open the page.
- The page stays visible, but its actions are disabled. A lock next to the page title shows the same tooltip.
- If a page you can use loads data from a feature that is not included, OpenObserve shows a **Not included in your license** notice that names the missing features.
- API requests that need the feature return HTTP `403` with the message `Features not included in your license: <features>`.

To add a feature, an administrator updates the license key.

#### Online License Refresh

Self-hosted installations with an online license can fetch the current license key from the OpenObserve license server instead of pasting a renewed key by hand. Refresh runs only when an administrator starts it.

1. Go to **Settings** > **License**.
2. In the **Online refresh** section, click **Refresh now**.

The first refresh registers the installation with OpenObserve, and **Status** then shows **Registered**. A refresh applies a renewed key and any new waivers. Waivers are exceptions that OpenObserve adds to your license. They are listed under **Waivers from OpenObserve**. Besides restoring search or raising the ingestion limit, a waiver can:

- Allow extra over-limit days in a month, shown as "Allow N extra over-limit days in <month>".
- Set a reporting grace period, shown as "Reporting grace until <date>". While it lasts, failed usage reports do not pause search.

OpenObserve refuses to roll back to an older key. If you paste a key that is older than the one already applied, the page says "A newer key for this license is already applied". If a refresh fetches an older key, OpenObserve ignores it.

Two settings control online refresh:

- `O2_LICENSE_ONLINE_REFRESH`: turns online refresh on or off. Default: `true`.
- `O2_LICENSE_REFRESH_URL`: the license server address. It must be an absolute `https` URL. Default: `https://license.openobserve.ai`.

An on-premises license validator must use HTTPS unless you set `O2_LICENSE_VALIDATOR_ALLOW_HTTP` to `true`. The OpenObserve-hosted validator always needs HTTPS.

For full terms and conditions, visit the [Enterprise License page](https://openobserve.ai/legal/enterprise-license/).
