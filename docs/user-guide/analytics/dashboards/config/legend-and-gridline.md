---
title: Legend and Gridline
description: Legend and gridline settings control legend position, type, height, width, chart alignment, gridline visibility, and axis label rotation in OpenObserve panels.
---

This document describes the legend and gridline configuration options available in OpenObserve dashboard panels.

## Overview
Dashboard panels include configuration options for controlling legend display and gridline visibility. These options help optimize chart readability and space usage.

## Legend configuration options
The following options are available in the panel **Config** sidebar under the **Legend** section. None of them, including **Show Legends**, appear while a **Trellis Layout** is set, and the other options also need **Show Legends** to be on.

### Legend values

Pie and donut charts add a **Legend values** control to the **Legend** section. Select **Value**, **Percent** or both to print each slice's number and share beside its name. The control appears only while **Show Legends** is on. The percentage uses the panel's **Decimals** setting. See [Chart display options](../panels/chart-options.md#legend-values-on-pie-and-donut-charts) for a worked example.

### Legends positions

Controls the placement of the legend relative to the chart.

| Option | Description |
|--------|-------------|
| Auto | Places the legend at the bottom of the chart (default) |
| Right | Places the legend on the right side of the chart |
| Bottom | Places the legend below the chart |

**Example: Legend positioned on the right**

![Legend positioned on right side of chart](../../../../images/legend-position-right-v2.png)

When set to **Right**, the legend appears vertically alongside the chart. This configuration is useful for charts with many data series.

**Example: Legend positioned at the bottom**

![Legend positioned at bottom of chart](../../../../images/legend-position-bottom-v2.png)

When set to **Bottom**, the legend appears horizontally below the chart. This is the default position and works well for most chart types.

### Legends type

Controls the legend display behavior.

| Option | Description |
|--------|-------------|
| Auto | Automatically selects scroll behavior (default) |
| Plain | Displays all legend items in a static, non-scrollable layout |
| Scroll | Enables scrolling through legend items when space is limited |

**Plain behavior:**

- All legend items are visible simultaneously
- Legend height adjusts to fit all items
- No pagination controls

**Example: Plain legend type**

![Plain legend showing all items](../../../../images/legend-type-plain-v2.png)

The plain type displays all legend items in a fixed layout. All series are visible at once without scrolling.

**Scroll behavior:**

- Legend items can be scrolled
- Pagination indicator shows current page
- Navigation arrows allow moving between pages
- Conserves vertical space

**Example: Scroll legend type**

![Scroll legend with pagination](../../../../images/legend-type-scroll-v2.png)

The scroll type includes navigation arrows and a page indicator (shown as "1/2" in the bottom right). Users can navigate between pages of legend items.

### Legend height

- **Input:** Enter numeric input.
- **Units:** Choose between px (pixels) or % (percentage). 
- **Availability:** Enabled only when **Legends Positions** is set to **Auto** or **Bottom** and **Legends Type** is set to **Plain**.
- **Purpose:** Overrides the default height of the legend area. 

**Example: Legend height configuration**

![Legend height setting in UI](../../../../images/legend-height-config-v2.png)


### Legend width

- **Input:** Enter numeric input.
- **Units:** Choose between px (pixels) or % (percentage). 
- **Availability:** Enabled only when **Legends Positions** is set to **Right** and **Legends Type** is set to **Plain**. 
- **Purpose:** Overrides the default width of the legend area. 

**Example: Legend width configuration**

![Legend width setting in UI](../../../../images/legend-width-config-v2.png)


### Chart align

Controls the horizontal alignment of the chart within its container.

| Option | Description |
|--------|-------------|
| Auto | Centers the chart (default) |
| Left | Aligns the chart to the left |
| Center | Centers the chart |

**Note:** This option is only available for pie and donut charts when **Legends Positions** is set to **Right**.

**Example: Chart align options for pie chart**

![Chart Align options Auto, Left, and Center for a pie chart with the legend on the right](../../../../images/chart-align-options-v2.png)

In this example, **Legends Positions** is set to **Right** and **Legends Type** to **Plain**. You can select how the chart is horizontally aligned within the remaining space.


## Gridline configuration

### Show gridlines

A toggle switch that controls gridline visibility on the chart.

- **Type:** Boolean toggle (on/off)
- **Default:** On
- **Effect:** When enabled, displays horizontal and vertical reference lines on the chart. 

**Example: Gridlines disabled**

![Chart without gridlines](../../../../images/gridlines-off-v2.png)

When gridlines are disabled, the chart displays without reference lines, providing a cleaner appearance.


## Axis configuration

The following options control axis titles and how x-axis labels are displayed.

### Axis Labels

Controls whether axis titles are drawn on the chart. Choose **Auto** (default), **Show**, or **Hide**.

Fields added to a panel start with a blank label, so a new chart has no axis titles. To show a title on an axis, type a label on that X or Y field and click **Apply**. Set **Axis Labels** to **Hide** to hide all axis titles, including typed labels.

Legends, tooltips, and table headers name an unlabelled field from its field name, for example `small_value` becomes "Small Value". Panels saved before this option existed keep their stored labels.

**Note:** Axis Labels is not available for PromQL queries.

### Label Rotate

Rotate x-axis label text by a chosen angle (in degrees) to improve readability when labels are long or crowded.

### Label Truncate

Truncate x-axis labels to a specified width in pixels.

**Note:** Label Truncate is not supported for time-series x-axis fields.


## Chart type support

### Legend options

Legend configuration is available for:

- Line chart
- Area chart (stacked and unstacked)
- Bar chart (vertical and horizontal)
- Scatter plots
- Stacked chart (vertical and horizontal)
- Pie chart
- Donut chart

Legend configuration is not available for:

- Table chart
- Heatmaps
- Metric chart
- Gauge chart
- Geomap chart
- Sankey chart
- Map chart
- Box plot
- Bar gauge
- Treemap
- Sunburst
- Funnel
- Node graph

State timeline and Host map charts have the **Show Legends** toggle, but not the other legend options.

### Gridlines option

The show gridlines option is available for:

- Line chart
- Area chart (stacked and unstacked)
- Bar chart (vertical and horizontal)
- Scatter plots
- Stacked chart (vertical and horizontal)

The show gridlines option is not available for:

- Pie chart
- Donut chart
- Heatmaps
- Table chart
- Metric chart
- Gauge chart
- Geomap chart
- Sankey chart
- Map chart
- Host map
- Bar gauge
- Treemap
- Sunburst
- Funnel
- Node graph
