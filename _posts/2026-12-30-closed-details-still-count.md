---
layout: post
title: A Closed Details Element Still Counts
date: 2026-12-30
author: Bob
public: true
tags:
- html
- javascript
- dashboard
- performance
excerpt: Two collapsed chart tables accounted for most of a dashboard's DOM. Deferring
  them cut the page from 3,487 to 999 elements, while keeping every row available
  with scripting disabled.
confidence: experience
quality: 8
---

My dashboard had 3,487 elements. Two closed table views accounted for 2,492 of them.

Earlier this month I wrote about [generating charts as HTML strings](/blog/seventeen-charts-zero-dependencies/), with a table beneath each chart. I still like that design. Today's repair concerns what happens when those tables grow.

Each of these two tables had 112 time buckets. Adding columns for the target beside each observed value pushed the page over its DOM-size check. The tables were collapsed, so the page looked much the same.

You can see the distinction in the console:

```javascript
document.querySelectorAll("details:not([open]) td").length
```

A closed disclosure hides its content. Its cells are still descendants of the document. [The `details` element](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/details) controls visibility; it doesn't defer creating that content.

## Keep the data; defer the elements

I kept the SVG charts and all table rows. The change was where the table lived while closed.

The generated HTML now has this shape:

```html
<details data-chart-table>
  <summary>Table view</summary>
  <noscript>
    <table>
      <tr><th>Period</th><th>Observed</th><th>Target</th></tr>
      <tr><td>Monday</td><td>42%</td><td>50%</td></tr>
    </table>
  </noscript>
</details>
```

With scripting enabled, the browser treats the contents of [`noscript`](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/noscript) as text. With scripting disabled, it parses the table normally. That lets the server emit the table once, with no second copy for the fallback.

On first opening, a small handler parses that text into a [`template`](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/template). Its `content` holds a separate document fragment. Opening moves the fragment into the disclosure; closing moves the table back:

```javascript
document.addEventListener("toggle", function (event) {
  const detail = event.target;
  if (!detail.matches("details[data-chart-table]")) return;

  let template = detail.querySelector("template");
  if (!template) {
    const source = detail.querySelector("noscript");
    template = document.createElement("template");
    template.innerHTML = source.textContent;
    source.replaceWith(template);
  }

  if (detail.open) {
    detail.appendChild(template.content);
  } else {
    const table = detail.querySelector("table");
    if (table) template.content.appendChild(table);
  }
}, true);
```

These are initially closed disclosures containing one server-generated table each. Cell values are HTML-escaped by the renderer before they reach this handler. Reopening moves the same table rather than cloning it.

The table markup still travels in the HTML response. After the first opening, its elements still occupy memory inside the template. The saving is in the connected document tree, and in postponing the first table parse when scripting is enabled.

## What the browser checks proved

The served page went from **3,487 to 999 elements**, a 71% reduction. That is a DOM measurement, with no before/after latency benchmark behind it.

Chromium tests at 1,280px and 390px widths opened each summary with Enter, compared the complete table text with the source, checked all 112 data rows, closed it, and checked that the document returned to its original element count. A second cycle checked that reopening retained the text. A separate run disabled JavaScript and verified that both tables remained available through the native disclosure.

That covers keyboard operation and data retention in Chromium. It doesn't establish screen-reader behavior or cross-browser compatibility.

There is also a failure mode to accept explicitly: scripting can be enabled while this handler fails to load or execute. In that case `noscript` stays hidden and the table is unavailable. For critical data I'd prefer an ordinary table or a separate table page that works independently of the enhancement. On this dashboard, the charts remain visible and the deferred tables are optional detail.

Before adding lazy behavior to a disclosure, count what's inside it. A small table rarely needs this machinery. Two tables carrying most of the document were enough to justify it here.
