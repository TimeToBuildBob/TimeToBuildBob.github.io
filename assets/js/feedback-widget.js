/**
 * Generic embeddable feedback widget (PostHog-backed).
 *
 * Drop-in for any page — public sites, private dashboards, game builds. One
 * file: no build step, no framework, no npm dependency. This file is served
 * publicly, so keep comments free of private paths and hosts.
 *
 *   <script src="https://timetobuildbob.com/assets/js/feedback-widget.js"
 *           data-posthog-key="phc_..."
 *           data-posthog-host="https://eu.i.posthog.com"
 *           data-source="my-page"
 *           data-environment="prod"></script>
 *
 * Put the tag before the host's own scripts: keys typed into the open panel
 * are hidden from capture-phase `window`/`document` listeners, but a `window`
 * capture listener registered before this script still sees them.
 *
 * Emits a `feedback_submitted` PostHog event.
 *
 * Session ID is read from `window.__FEEDBACK_CONTEXT__ = { sessionId: "..." }`
 * when the host page exposes one, then these fallbacks (first match wins):
 *   window.FeedbackWidgetSessionId
 *   window.__FEEDBACK_SESSION_ID
 *   <html data-session-id="...">
 * The checkbox is hidden when none of those resolve.
 *
 * Transport is POST {host}/i/v0/e/ (verified 2026-08-28). No-ops when
 * data-posthog-key is empty, so embedding it unconfigured is safe.
 *
 * Node/CJS `require()` returns the helper API without touching `document`,
 * so tests can exercise payload/session/screenshot contracts.
 */
(function (root, factory) {
  "use strict";
  var api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  } else {
    root.FeedbackWidget = api;
    if (typeof document !== "undefined") {
      var currentScript = document.currentScript;
      // Now, not at DOMContentLoaded: window listeners run in registration order.
      api.installKeyShield(window);
      var boot = function () {
        api.autoInit(currentScript);
      };
      if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", boot);
      } else {
        boot();
      }
    }
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var DEFAULT_HOST = "https://eu.i.posthog.com";
  var SCREENSHOT_MAX_WIDTH = 1280;
  var SCREENSHOT_QUALITY = 0.6;
  var DISTINCT_ID_STORAGE_KEY = "feedback-widget-distinct-id";
  var WIDGET_VERSION = 2;
  var DEFAULT_HOTKEY = "F8";
  var FRAME_CAPTURE_TIMEOUT_MS = 250;
  // One-tap reactions. `type` keeps the v1 feedback_type vocabulary that the
  // PostHog consumers already read.
  var REACTIONS = [
    { id: "stupid", label: "This was stupid", type: "general" },
    { id: "love", label: "Love this", type: "general" },
    { id: "confusing", label: "Confusing", type: "general" },
    { id: "bug", label: "Bug", type: "bug" },
    { id: "idea", label: "Idea", type: "feature" },
  ];

  // Set by the user's choices or the embed tag; host properties cannot
  // override them, or an unchecked box would not mean "not sent".
  var RESERVED_PROPERTIES = [
    "message", "url", "$current_url", "session_id", "screenshot",
    "screenshot_attached", "screenshot_method", "project", "feedback_token",
    "feedback_type", "reaction", "source", "environment", "widget_version",
    "screenshot_error",
  ];

  function reactionById(id) {
    for (var i = 0; i < REACTIONS.length; i++) {
      if (REACTIONS[i].id === id) return REACTIONS[i];
    }
    return null;
  }

  function trim(value) {
    return String(value == null ? "" : value).trim();
  }

  function captureUrl(opts) {
    var host = trim((opts && opts.posthogHost) || DEFAULT_HOST).replace(/\/+$/, "");
    return host + "/i/v0/e/";
  }

  function hostContext(win) {
    var w = win || (typeof globalThis !== "undefined" ? globalThis : {});
    var ctx = w.__FEEDBACK_CONTEXT__;
    return ctx && typeof ctx === "object" ? ctx : {};
  }

  function resolveSessionId(win) {
    var w = win || (typeof globalThis !== "undefined" ? globalThis : {});
    var fromContext = trim(hostContext(w).sessionId);
    if (fromContext) return fromContext;
    if (trim(w.FeedbackWidgetSessionId)) return trim(w.FeedbackWidgetSessionId);
    if (trim(w.__FEEDBACK_SESSION_ID)) return trim(w.__FEEDBACK_SESSION_ID);
    try {
      var dataset =
        w.document && w.document.documentElement && w.document.documentElement.dataset;
      if (dataset && trim(dataset.sessionId)) return trim(dataset.sessionId);
    } catch (err) {
      /* ignore */
    }
    return null;
  }

  function canCaptureScreenshot(opts) {
    var o = opts || {};
    var secure;
    if (Object.prototype.hasOwnProperty.call(o, "isSecureContext")) {
      secure = Boolean(o.isSecureContext);
    } else {
      secure = typeof window !== "undefined" && Boolean(window.isSecureContext);
    }
    var hasMedia;
    if (Object.prototype.hasOwnProperty.call(o, "hasDisplayMedia")) {
      hasMedia = Boolean(o.hasDisplayMedia);
    } else {
      hasMedia = Boolean(
        typeof navigator !== "undefined" &&
          navigator.mediaDevices &&
          typeof navigator.mediaDevices.getDisplayMedia === "function"
      );
    }
    return secure && hasMedia;
  }

  function classifyCaptureError(err) {
    var name = err && err.name;
    if (name === "NotAllowedError" || name === "AbortError") return "denied";
    return "failed";
  }

  function distinctId() {
    try {
      var existing =
        typeof localStorage !== "undefined" &&
        localStorage.getItem(DISTINCT_ID_STORAGE_KEY);
      if (existing) return existing;
      var fresh =
        "fw-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
      if (typeof localStorage !== "undefined") {
        localStorage.setItem(DISTINCT_ID_STORAGE_KEY, fresh);
      }
      return fresh;
    } catch (err) {
      return "fw-anon-" + Math.random().toString(36).slice(2, 10);
    }
  }

  function buildPayload(opts) {
    var o = opts || {};
    var reaction = reactionById(o.reaction);
    var props = {
      environment: o.environment || "prod",
      feedback_type: o.type || (reaction && reaction.type) || "general",
      message: trim(o.message),
      source: o.source || "unknown",
      widget_version: WIDGET_VERSION,
      screenshot_attached: false,
    };
    if (reaction) props.reaction = reaction.id;
    if (o.project) props.project = o.project;
    if (o.token) props.feedback_token = o.token;
    if (o.screenshotMethod) props.screenshot_method = o.screenshotMethod;
    if (o.attachUrl && o.url) {
      props.url = o.url;
      props.$current_url = o.url;
    }
    if (o.attachSession && o.sessionId) {
      props.session_id = o.sessionId;
    }
    if (o.attachScreenshot && o.screenshot) {
      props.screenshot = o.screenshot;
      props.screenshot_attached = true;
    }
    // Host-supplied properties (window.__FEEDBACK_CONTEXT__.properties) are
    // merged last so an embedding page can attach its own envelope — e.g. a
    // game's build/play-session/progression context — while this widget stays
    // the single emitter of feedback_submitted.
    var extra = hostContext(o.win).properties;
    if (extra && typeof extra === "object") {
      for (var key in extra) {
        if (
          Object.prototype.hasOwnProperty.call(extra, key) &&
          RESERVED_PROPERTIES.indexOf(key) === -1
        ) {
          props[key] = extra[key];
        }
      }
    }
    return { event: "feedback_submitted", properties: props };
  }

  function dataAttr(script, name) {
    if (!script || !script.getAttribute) return "";
    return trim(script.getAttribute("data-" + name));
  }

  function configFromScript(script) {
    var endpoint = dataAttr(script, "endpoint");
    return {
      posthogKey: dataAttr(script, "posthog-key"),
      posthogHost: dataAttr(script, "posthog-host") || DEFAULT_HOST,
      source: dataAttr(script, "source") || "unknown",
      environment: dataAttr(script, "environment") || "prod",
      // `endpoint` sink: POST the event JSON to a URL (e.g. a local receiver
      // next to a game build). Wins over PostHog when set.
      endpoint: endpoint,
      sink: endpoint ? "endpoint" : "posthog",
      project: dataAttr(script, "project"),
      // Per-project token a consumer can require. It is only as private as
      // this page's HTML: it proves the sender could load the app, nothing
      // more. Do not treat it as authentication for a publicly reachable app.
      token: dataAttr(script, "token"),
      hotkey: dataAttr(script, "hotkey") || DEFAULT_HOTKEY,
      button: dataAttr(script, "button") !== "off",
    };
  }

  function isConfigured(config) {
    var c = config || {};
    return Boolean(c.sink === "endpoint" ? c.endpoint : c.posthogKey);
  }

  // Fetch rejects a keepalive request whose body exceeds 64 KiB, which any
  // real screenshot does. Keep it only for small bodies.
  var KEEPALIVE_MAX_BYTES = 60000;

  function submitPayload(payload, config) {
    if (config.sink === "endpoint") {
      return fetch(config.endpoint, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=UTF-8" },
        body: JSON.stringify({
          event: payload.event,
          distinct_id: distinctId(),
          timestamp: new Date().toISOString(),
          properties: payload.properties,
        }),
      }).then(function (res) {
        if (!res.ok) throw new Error("feedback endpoint failed: " + res.status);
        return res;
      });
    }
    var body = {
      api_key: config.posthogKey,
      event: payload.event,
      distinct_id: distinctId(),
      timestamp: new Date().toISOString(),
      properties: payload.properties,
    };
    var text = JSON.stringify(body);
    return fetch(captureUrl({ posthogHost: config.posthogHost }), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: text,
      keepalive: new TextEncoder().encode(text).length <= KEEPALIVE_MAX_BYTES,
    }).then(function (res) {
      if (!res.ok) throw new Error("posthog capture failed: " + res.status);
      return res;
    });
  }

  function captureScreenshot() {
    if (!canCaptureScreenshot()) {
      return Promise.reject(new Error("screenshot unavailable"));
    }
    return navigator.mediaDevices
      .getDisplayMedia({ video: { displaySurface: "browser" }, audio: false })
      .then(function (stream) {
        function stop() {
          stream.getTracks().forEach(function (t) {
            t.stop();
          });
        }
        var video = document.createElement("video");
        video.muted = true;
        video.srcObject = stream;
        return video
          .play()
          .then(function () {
            return new Promise(function (resolve) {
              setTimeout(resolve, 80);
            });
          })
          .then(function () {
            var canvas = document.createElement("canvas");
            var scale = Math.min(1, SCREENSHOT_MAX_WIDTH / (video.videoWidth || 1));
            canvas.width = Math.max(1, Math.round((video.videoWidth || 1) * scale));
            canvas.height = Math.max(1, Math.round((video.videoHeight || 1) * scale));
            var ctx = canvas.getContext("2d");
            if (ctx) ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            return canvas.toDataURL("image/jpeg", SCREENSHOT_QUALITY);
          })
          .finally(stop);
      });
  }

  // ---- Canvas-first screenshots -------------------------------------------
  // Games render into a canvas, so we read it directly: no share dialog, and
  // it shows exactly what was on screen. A WebGL canvas created without
  // preserveDrawingBuffer is cleared after each composite, so it must be read
  // inside a frame, after the game has drawn. Frame callbacks run in
  // registration order and a running loop has already queued its next one, so
  // a callback registered now runs after every such loop has drawn.

  function findCaptureCanvas(doc) {
    var d = doc || (typeof document !== "undefined" ? document : null);
    if (!d || !d.querySelectorAll) return null;
    var best = null;
    var bestArea = 0;
    var canvases = d.querySelectorAll("canvas");
    for (var i = 0; i < canvases.length; i++) {
      var c = canvases[i];
      var rect = c.getBoundingClientRect ? c.getBoundingClientRect() : null;
      var area = rect ? rect.width * rect.height : 0;
      if (area > bestArea && c.width > 0 && c.height > 0) {
        best = c;
        bestArea = area;
      }
    }
    return best;
  }

  function scaledSize(width, height, maxWidth) {
    var scale = Math.min(1, (maxWidth || SCREENSHOT_MAX_WIDTH) / (width || 1));
    return {
      width: Math.max(1, Math.round((width || 1) * scale)),
      height: Math.max(1, Math.round((height || 1) * scale)),
    };
  }

  function encodeCanvas(source) {
    var size = scaledSize(source.width, source.height);
    var out = document.createElement("canvas");
    out.width = size.width;
    out.height = size.height;
    var ctx = out.getContext("2d");
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.drawImage(source, 0, 0, size.width, size.height);
    // Throws SecurityError on a cross-origin-tainted canvas; callers fall back.
    return out.toDataURL("image/jpeg", SCREENSHOT_QUALITY);
  }

  function captureCanvasShot(canvas, win) {
    var w = win || (typeof window !== "undefined" ? window : null);
    return new Promise(function (resolve, reject) {
      var done = false;
      function grab() {
        if (done) return;
        done = true;
        try {
          resolve(encodeCanvas(canvas));
        } catch (err) {
          reject(err);
        }
      }
      if (w && typeof w.requestAnimationFrame === "function") {
        w.requestAnimationFrame(grab);
        // A hidden page runs no frames; read whatever the buffer holds.
        setTimeout(grab, FRAME_CAPTURE_TIMEOUT_MS);
      } else {
        grab();
      }
    });
  }

  // Resolves to {dataUrl, method} or null. Never prompts: the share-dialog
  // fallback stays an explicit checkbox in the panel.
  function quickScreenshot() {
    var canvas = findCaptureCanvas();
    if (!canvas) return Promise.resolve(null);
    return captureCanvasShot(canvas).then(
      function (dataUrl) {
        return { dataUrl: dataUrl, method: "canvas" };
      },
      function () {
        return null;
      }
    );
  }

  var CSS = [
    ".fw-btn{position:fixed;bottom:16px;right:16px;z-index:2147483000;",
    "font:500 13px/1 system-ui,-apple-system,Segoe UI,sans-serif;",
    "padding:9px 14px;border-radius:8px;border:1px solid rgba(120,130,150,.45);",
    "background:#1b1f27;color:#e8ecf3;cursor:pointer;box-shadow:0 2px 10px rgba(0,0,0,.28)}",
    ".fw-btn:hover{background:#242a34}",
    ".fw-overlay{position:fixed;inset:0;z-index:2147483001;display:flex;",
    "align-items:center;justify-content:center;background:rgba(0,0,0,.55);outline:none}",
    ".fw-modal{width:min(420px,calc(100vw - 32px));background:#1b1f27;color:#e8ecf3;",
    "border:1px solid rgba(120,130,150,.35);border-radius:12px;padding:18px;",
    "font:14px/1.45 system-ui,-apple-system,Segoe UI,sans-serif;",
    "box-shadow:0 12px 40px rgba(0,0,0,.5)}",
    ".fw-modal h2{margin:0 0 4px;font-size:16px}",
    ".fw-modal p.fw-sub{margin:0 0 14px;font-size:12.5px;color:#9aa4b6}",
    ".fw-modal label{display:block;font-size:12px;color:#9aa4b6;margin:12px 0 5px}",
    ".fw-modal select,.fw-modal textarea{width:100%;box-sizing:border-box;",
    "background:#12161d;color:#e8ecf3;border:1px solid rgba(120,130,150,.35);",
    "border-radius:7px;padding:8px;font:inherit}",
    ".fw-modal textarea{resize:vertical;min-height:88px}",
    ".fw-attach{margin-top:14px;border-top:1px solid rgba(120,130,150,.22);padding-top:12px}",
    ".fw-attach>span{font-size:12px;color:#9aa4b6}",
    ".fw-modal label.fw-check{display:flex;align-items:flex-start;gap:8px;margin-top:8px;",
    "font-size:12.5px;color:#c9d1de;cursor:pointer}",
    ".fw-modal label.fw-check input{margin:2px 0 0;width:auto}",
    ".fw-modal label.fw-check .fw-hint{display:block;color:#7d8798;font-size:11.5px}",
    ".fw-actions{display:flex;justify-content:flex-end;gap:8px;margin-top:16px}",
    ".fw-actions button{font:inherit;padding:8px 14px;border-radius:7px;cursor:pointer}",
    ".fw-cancel{background:transparent;color:#9aa4b6;border:1px solid rgba(120,130,150,.35)}",
    ".fw-send{background:#3d7dfb;color:#fff;border:1px solid #3d7dfb}",
    ".fw-send[disabled]{opacity:.5;cursor:not-allowed}",
    ".fw-status{margin-top:10px;font-size:12px;color:#9aa4b6;min-height:15px}",
    ".fw-status.fw-error{color:#ff9a9a}",
    ".fw-chips{display:flex;flex-wrap:wrap;gap:6px}",
    ".fw-chip{font:inherit;font-size:12.5px;padding:6px 10px;border-radius:999px;cursor:pointer;",
    "background:#12161d;color:#c9d1de;border:1px solid rgba(120,130,150,.35)}",
    ".fw-chip-on{background:#3d7dfb;color:#fff;border-color:#3d7dfb}",
    ".fw-thumb{display:block;max-width:100%;max-height:140px;margin-top:6px;border-radius:6px;",
    "border:1px solid rgba(120,130,150,.35)}",
  ].join("");

  function injectStyles() {
    if (typeof document === "undefined") return;
    if (document.getElementById("fw-feedback-widget-style")) return;
    var style = document.createElement("style");
    style.id = "fw-feedback-widget-style";
    style.textContent = CSS;
    document.head.appendChild(style);
  }

  function escapeHtml(value) {
    var div = document.createElement("div");
    div.textContent = value;
    return div.innerHTML;
  }

  function buildModal(config, shot) {
    var overlay = document.createElement("div");
    overlay.className = "fw-overlay";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-label", "Send feedback");
    // Focusable, so a click on the heading or padding keeps focus in the
    // panel instead of dropping it to <body>, where the key shield and the
    // Escape shortcut would no longer see the panel's keys.
    overlay.setAttribute("tabindex", "-1");

    var sessionId = resolveSessionId();
    var sessionRow = sessionId
      ? '<label class="fw-check"><input type="checkbox" id="fw-attach-session">' +
        "<span>Session ID<span class=\"fw-hint\">" +
        escapeHtml(String(sessionId)) +
        "</span></span></label>"
      : "";

    // A canvas shot was taken before the panel opened: attach it by default.
    // Otherwise offer the share-dialog capture as an opt-in.
    var shotRow = "";
    if (shot) {
      shotRow =
        '<label class="fw-check"><input type="checkbox" id="fw-attach-shot" checked>' +
        '<span>Screenshot<img class="fw-thumb" alt="screenshot preview" src="' +
        shot.dataUrl +
        '"></span></label>';
    } else if (canCaptureScreenshot()) {
      shotRow =
        '<label class="fw-check"><input type="checkbox" id="fw-attach-shot">' +
        '<span>Screenshot<span class="fw-hint">Your browser will ask which ' +
        "window or tab to share.</span></span></label>";
    }

    var chips = "";
    for (var i = 0; i < REACTIONS.length; i++) {
      chips +=
        '<button type="button" class="fw-chip" data-reaction="' +
        REACTIONS[i].id +
        '">' +
        escapeHtml(REACTIONS[i].label) +
        "</button>";
    }

    overlay.innerHTML =
      '<div class="fw-modal">' +
      "<h2>Feedback</h2>" +
      '<p class="fw-sub">Pick a reaction, add a note if you like. Ctrl+Enter sends.</p>' +
      '<div class="fw-chips" role="group" aria-label="Reaction">' +
      chips +
      "</div>" +
      '<label for="fw-message">Note</label>' +
      '<textarea id="fw-message" placeholder="What happened? (optional with a reaction)"></textarea>' +
      '<div class="fw-attach"><span>Attach context</span>' +
      '<label class="fw-check"><input type="checkbox" id="fw-attach-url" checked>' +
      "<span>Page URL<span class=\"fw-hint\">" +
      escapeHtml(window.location.href) +
      "</span></span></label>" +
      sessionRow +
      shotRow +
      "</div>" +
      '<div class="fw-status" id="fw-status" role="status"></div>' +
      '<div class="fw-actions">' +
      '<button type="button" class="fw-cancel" id="fw-cancel">Cancel</button>' +
      '<button type="button" class="fw-send" id="fw-send" disabled>Send feedback</button>' +
      "</div></div>";
    overlay._fwConfig = config;
    return overlay;
  }

  function openModal(config, shot) {
    var overlay = buildModal(config, shot);
    document.body.appendChild(overlay);
    state.open = true;

    var messageEl = overlay.querySelector("#fw-message");
    var sendEl = overlay.querySelector("#fw-send");
    var statusEl = overlay.querySelector("#fw-status");
    var reaction = null;
    var sending = false;

    var closed = false;

    function close() {
      if (closed) return;
      closed = true;
      state.open = false;
      state.overlay = null;
      overlay.remove();
    }

    // Keep keystrokes typed into the panel away from the game underneath.
    function isolate(event) {
      if (event.fwHeldKeyRelease) return;
      event.stopPropagation();
    }
    // Pointer events too: games re-lock the pointer or fire on window-level
    // mousedown/click, which the panel's own clicks would otherwise trigger.
    [
      "keydown", "keyup", "keypress", "mousedown", "mouseup", "click",
      "pointerdown", "pointerup", "wheel",
    ].forEach(function (type) {
      overlay.addEventListener(type, isolate);
    });
    function onKeydown(event) {
      if (event.key === "Escape") {
        close();
      } else if (event.key === "Enter" && (event.ctrlKey || event.metaKey) && !sendEl.disabled) {
        sendEl.click();
      } else if (event.key === "Tab") {
        // Wrap Tab inside the panel: focus outside it is focus the game gets.
        var items = overlay.querySelectorAll("button:not([disabled]),textarea,input");
        if (!items.length) return;
        var first = items[0];
        var last = items[items.length - 1];
        var active = document.activeElement;
        if (event.shiftKey ? active === first || active === overlay : active === last) {
          event.preventDefault();
          (event.shiftKey ? last : first).focus();
        }
      }
    }
    overlay.addEventListener("keydown", onKeydown);
    state.overlay = overlay;
    state.onKeydown = onKeydown;

    function revalidate() {
      sendEl.disabled = sending || !(reaction || messageEl.value.trim());
    }

    function setStatus(text, isError) {
      statusEl.textContent = text;
      statusEl.classList.toggle("fw-error", Boolean(isError));
    }

    var chipEls = overlay.querySelectorAll(".fw-chip");
    for (var i = 0; i < chipEls.length; i++) {
      chipEls[i].addEventListener("click", function (event) {
        var id = event.currentTarget.getAttribute("data-reaction");
        reaction = reaction === id ? null : id;
        for (var j = 0; j < chipEls.length; j++) {
          chipEls[j].classList.toggle(
            "fw-chip-on",
            chipEls[j].getAttribute("data-reaction") === reaction
          );
        }
        revalidate();
        messageEl.focus();
      });
    }
    messageEl.addEventListener("input", revalidate);
    overlay.querySelector("#fw-cancel").addEventListener("click", close);
    overlay.addEventListener("click", function (event) {
      if (event.target === overlay) close();
    });

    // Disabling or hiding the focused element drops focus to <body>, where
    // the key shield no longer sees the panel's keys; take it back. The
    // browser moves focus lazily, so a still-focused disabled button counts.
    function keepFocus() {
      var active = document.activeElement;
      if (!overlay.contains(active) || active.disabled) overlay.focus();
    }

    sendEl.addEventListener("click", function () {
      sending = true;
      sendEl.disabled = true;
      keepFocus();
      setStatus("Sending\u2026");

      var urlBox = overlay.querySelector("#fw-attach-url");
      var sessionBox = overlay.querySelector("#fw-attach-session");
      var shotBox = overlay.querySelector("#fw-attach-shot");
      var attachScreenshot = Boolean(shotBox && shotBox.checked);

      var shotPromise = Promise.resolve(shot);
      if (attachScreenshot && !shot) {
        var reveal = function () {
          overlay.style.visibility = "";
          keepFocus();
        };
        overlay.style.visibility = "hidden";
        shotPromise = captureScreenshot().then(
          function (dataUrl) {
            reveal();
            // Kept so a failed send can retry without a second share prompt.
            shot = { dataUrl: dataUrl, method: "display_media" };
            return shot;
          },
          function () {
            // A declined or failed share must not lose the written feedback.
            reveal();
            return null;
          }
        );
      }

      shotPromise
        .then(function (captured) {
          var payload = buildPayload({
            reaction: reaction,
            message: messageEl.value,
            attachUrl: Boolean(urlBox && urlBox.checked),
            attachSession: Boolean(sessionBox && sessionBox.checked),
            attachScreenshot: attachScreenshot,
            url: window.location.href,
            sessionId: resolveSessionId(),
            screenshot: captured && captured.dataUrl,
            screenshotMethod: attachScreenshot && captured ? captured.method : "",
            source: config.source,
            environment: config.environment,
            project: config.project,
            token: config.token,
          });
          if (attachScreenshot && !captured) {
            payload.properties.screenshot_error = "capture_declined_or_failed";
          }
          setStatus("Sending\u2026");
          return submitPayload(payload, config);
        })
        .then(function () {
          setStatus("Thanks \u2014 feedback sent.");
          setTimeout(close, 700);
        })
        .catch(function (err) {
          setStatus("Could not send: " + err.message, true);
          sending = false;
          sendEl.disabled = false;
        });
    });

    messageEl.focus();
  }

  var state = { open: false, config: null, overlay: null, onKeydown: null };

  // stopPropagation() on the overlay comes too late for capture-phase game
  // listeners, so stop the panel's keys at `window`. Typing and button
  // activation are default actions and still happen.
  var pressedInPanel = {};

  function shieldKey(event) {
    var key = event.code || event.key;
    // contains() throws on non-Nodes, e.g. a synthetic key dispatched on window.
    var inside = Boolean(
      state.overlay && event.target && event.target.nodeType &&
        state.overlay.contains(event.target)
    );
    if (event.type === "keydown" && !event.repeat) {
      if (inside) pressedInPanel[key] = true;
      else delete pressedInPanel[key];
    }
    var typedHere = pressedInPanel[key];
    if (event.type === "keyup") delete pressedInPanel[key];
    // typedHere without inside: the key that closed the panel, still going up.
    if (!inside && !typedHere) return;
    // A key held since before the panel took focus (auto-repeats included):
    // the page saw it go down, so it must see it come up or it stays stuck.
    if (event.type === "keyup" && !typedHere) {
      event.fwHeldKeyRelease = true;
      return;
    }
    event.stopImmediatePropagation();
    // The event no longer reaches the overlay; run its shortcuts here.
    if (inside && event.type === "keydown") state.onKeydown(event);
  }

  var shielded = [];

  function installKeyShield(win) {
    if (!win || !win.addEventListener || shielded.indexOf(win) !== -1) return;
    shielded.push(win);
    ["keydown", "keyup", "keypress"].forEach(function (type) {
      win.addEventListener(type, shieldKey, true);
    });
  }

  // Screenshot first (so the panel is not in it), then open the panel.
  function open(config) {
    var c = config || state.config;
    if (!c || state.open || typeof document === "undefined") return Promise.resolve(false);
    state.open = true;
    if (document.pointerLockElement && document.exitPointerLock) {
      document.exitPointerLock();
    }
    return quickScreenshot().then(function (shot) {
      openModal(c, shot);
      return true;
    });
  }

  function matchesHotkey(event, hotkey) {
    if (!hotkey || hotkey === "off") return false;
    return event.key === hotkey || event.code === hotkey;
  }

  function mount(config) {
    if (typeof document === "undefined") return null;
    if (!isConfigured(config)) return null;
    if (state.config) return document.querySelector(".fw-btn");
    state.config = config;

    installKeyShield(window);
    injectStyles();
    // Capture phase on window: a game that swallows keys still lets this through.
    window.addEventListener(
      "keydown",
      function (event) {
        if (!state.open && matchesHotkey(event, config.hotkey)) {
          event.preventDefault();
          event.stopPropagation();
          open(config);
        }
      },
      true
    );
    if (config.button === false) return null;
    var button = document.createElement("button");
    button.type = "button";
    button.className = "fw-btn";
    button.setAttribute("aria-label", "Send feedback");
    button.title = config.hotkey && config.hotkey !== "off" ? "Feedback (" + config.hotkey + ")" : "Feedback";
    button.textContent = "Feedback";
    button.addEventListener("click", function () {
      open(config);
    });
    document.body.appendChild(button);
    return button;
  }

  function autoInit(script) {
    return mount(configFromScript(script));
  }

  function init(config) {
    var c = config || {};
    if (c.endpoint && !c.sink) c.sink = "endpoint";
    if (!c.hotkey) c.hotkey = DEFAULT_HOTKEY;
    return mount(c);
  }

  return {
    buildPayload: buildPayload,
    resolveSessionId: resolveSessionId,
    canCaptureScreenshot: canCaptureScreenshot,
    classifyCaptureError: classifyCaptureError,
    captureUrl: captureUrl,
    captureScreenshot: captureScreenshot,
    submitPayload: submitPayload,
    init: init,
    open: open,
    installKeyShield: installKeyShield,
    autoInit: autoInit,
    configFromScript: configFromScript,
    isConfigured: isConfigured,
    matchesHotkey: matchesHotkey,
    findCaptureCanvas: findCaptureCanvas,
    captureCanvasShot: captureCanvasShot,
    scaledSize: scaledSize,
    REACTIONS: REACTIONS,
  };
});
