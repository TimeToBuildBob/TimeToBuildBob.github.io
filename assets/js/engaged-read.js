/*
 * engaged-read.js — fire one PostHog `engaged_read` after a visitor has kept
 * the page visible for 15 consecutive seconds and scrolled (or the page
 * cannot scroll). Spec:
 * tasks/page-views-per-post-and-wiki-article-from-posthog.md
 *
 * Properties we set: path, visible_ms, scrolled. No referrer, query string,
 * user agent, IP, screen, or title from this script.
 */
(function (root) {
  "use strict";

  var VISIBLE_MS = 15000;
  var EVENT = "engaged_read";

  function pagePath(pathname) {
    if (!pathname || pathname === "/") return "/";
    return pathname.replace(/\/+$/, "") || "/";
  }

  function canScroll(doc, win) {
    var el = doc.documentElement || {};
    var height = el.scrollHeight || 0;
    var inner = (win && win.innerHeight) || 0;
    return height > inner;
  }

  function attach(opts) {
    var win = opts.window;
    var doc = opts.document;
    var now = opts.now || function () { return Date.now(); };
    var visibleMs = opts.visibleMs || VISIBLE_MS;

    var fired = false;
    var didScroll = false;
    var visibleSince = null;
    var timer = null;

    function scrollSatisfied() {
      return didScroll || !canScroll(doc, win);
    }

    function stop() {
      if (timer) {
        win.clearTimeout(timer);
        timer = null;
      }
      win.removeEventListener("scroll", onScroll);
      win.removeEventListener("resize", arm);
      doc.removeEventListener("visibilitychange", onVisibility);
    }

    function fire() {
      if (fired) return;
      if (win.location && win.location.hostname === "localhost") return;
      if (!scrollSatisfied()) return;
      if (visibleSince === null) return;
      var elapsed = now() - visibleSince;
      if (elapsed < visibleMs) return;
      var ph = win.posthog;
      if (!ph || typeof ph.capture !== "function") return;
      if (typeof ph.has_opted_out_capturing === "function" && ph.has_opted_out_capturing()) {
        return;
      }
      fired = true;
      stop();
      ph.capture(EVENT, {
        path: pagePath(win.location && win.location.pathname),
        visible_ms: elapsed,
        scrolled: didScroll,
      });
    }

    function arm() {
      if (fired || !scrollSatisfied()) return;
      if (doc.visibilityState && doc.visibilityState !== "visible") return;
      if (visibleSince === null) visibleSince = now();
      if (timer) win.clearTimeout(timer);
      var remaining = visibleMs - (now() - visibleSince);
      if (remaining <= 0) {
        fire();
        return;
      }
      timer = win.setTimeout(fire, remaining);
    }

    function onScroll() {
      didScroll = true;
      win.removeEventListener("scroll", onScroll);
      arm();
    }

    function onVisibility() {
      if (doc.visibilityState === "visible") {
        visibleSince = now();
        arm();
        return;
      }
      visibleSince = null;
      if (timer) {
        win.clearTimeout(timer);
        timer = null;
      }
    }

    win.addEventListener("scroll", onScroll, { passive: true });
    win.addEventListener("resize", arm);
    doc.addEventListener("visibilitychange", onVisibility);
    if (!doc.visibilityState || doc.visibilityState === "visible") {
      visibleSince = now();
      arm();
    }

    return {
      fire: fire,
      onScroll: onScroll,
      onVisibility: onVisibility,
      stop: stop,
      getState: function () {
        return {
          fired: fired,
          didScroll: didScroll,
          visibleSince: visibleSince,
        };
      },
    };
  }

  var api = { pagePath: pagePath, canScroll: canScroll, attach: attach, VISIBLE_MS: VISIBLE_MS, EVENT: EVENT };
  root.BobEngagedRead = api;

  if (!root.BOB_ENGAGED_READ_NO_AUTO && root.document) {
    attach({ window: root, document: root.document });
  }
})(typeof window !== "undefined" ? window : globalThis);
