// src/swept-hit-test.ts
function lineSegmentIntersectsRect(x0, y0, x1, y1, rect) {
  const [enterX, exitX] = lineSlabRange(x0, x1, rect.left, rect.right);
  const [enterY, exitY] = lineSlabRange(y0, y1, rect.top, rect.bottom);
  const enter = Math.max(enterX, enterY);
  const exit = Math.min(exitX, exitY);
  if (enter >= exit) return null;
  const clampedEnter = Math.max(0, Math.min(1, enter));
  if (exit < 0 || enter > 1) return null;
  return clampedEnter;
}
function lineSlabRange(start, end, min, max) {
  const delta = end - start;
  if (delta === 0) {
    if (start < min || start > max) return [1, 0];
    return [0, 1];
  }
  let enter = (min - start) / delta;
  let exit = (max - start) / delta;
  if (enter > exit) [enter, exit] = [exit, enter];
  return [enter, exit];
}
function movingRectContainsPointTime(px, py, prev, curr) {
  const [enterX, exitX] = movingRangeContainsPointTime(
    px,
    prev.left,
    prev.right,
    curr.left,
    curr.right
  );
  const [enterY, exitY] = movingRangeContainsPointTime(
    py,
    prev.top,
    prev.bottom,
    curr.top,
    curr.bottom
  );
  const enter = Math.max(enterX, enterY);
  const exit = Math.min(exitX, exitY);
  if (enter > exit) return null;
  if (exit < 0 || enter > 1) return null;
  return Math.max(0, Math.min(1, enter));
}
function movingRangeContainsPointTime(point, prevMin, prevMax, currMin, currMax) {
  const deltaMin = currMin - prevMin;
  const deltaMax = currMax - prevMax;
  const [enterMin, exitMin] = movingBoundaryLessThanOrEqualPointTime(
    prevMin,
    deltaMin,
    point
  );
  const [enterMax, exitMax] = movingBoundaryGreaterThanOrEqualPointTime(
    prevMax,
    deltaMax,
    point
  );
  return [Math.max(enterMin, enterMax), Math.min(exitMin, exitMax)];
}
function movingBoundaryLessThanOrEqualPointTime(start, delta, point) {
  if (delta === 0) return start <= point ? [0, 1] : [1, 0];
  const t = (point - start) / delta;
  return delta > 0 ? [0, t] : [t, 1];
}
function movingBoundaryGreaterThanOrEqualPointTime(start, delta, point) {
  if (delta === 0) return start >= point ? [0, 1] : [1, 0];
  const t = (point - start) / delta;
  return delta > 0 ? [t, 1] : [0, t];
}
function elementsCrossedBySegment(x0, y0, x1, y1, candidates, currentRects, previousRects) {
  const hits = [];
  for (const element of candidates) {
    const currRect = currentRects.get(element);
    if (!currRect) continue;
    let enter = lineSegmentIntersectsRect(x0, y0, x1, y1, currRect);
    if (enter === null) {
      const prev = previousRects?.get(element);
      if (prev) enter = lineSegmentIntersectsRect(x0, y0, x1, y1, prev);
    }
    if (enter === null) continue;
    hits.push({ element, enter });
  }
  return hits.sort((a, b) => a.enter - b.enter).map((hit) => hit.element);
}
function elementsCrossedByPointerMotion(px, py, candidates, previousRects, currentRects) {
  const hits = [];
  for (const element of candidates) {
    const prev = previousRects.get(element);
    const currRect = currentRects.get(element);
    if (!prev || !currRect) continue;
    const moved = prev.top !== currRect.top || prev.bottom !== currRect.bottom || prev.left !== currRect.left || prev.right !== currRect.right;
    if (!moved) continue;
    const enter = movingRectContainsPointTime(px, py, prev, currRect);
    if (enter === null) continue;
    hits.push({ element, enter });
  }
  hits.sort((a, b) => a.enter - b.enter);
  return hits.map((hit) => hit.element);
}
function readRects(candidates) {
  const rects = /* @__PURE__ */ new Map();
  for (const element of candidates) {
    const rect = element.getBoundingClientRect();
    rects.set(element, {
      left: rect.left,
      right: rect.right,
      top: rect.top,
      bottom: rect.bottom
    });
  }
  return rects;
}
function candidatesNearPointer(candidates, px, py, previousRects, currentRects, margin) {
  const near = [];
  for (const element of candidates) {
    const curr = currentRects.get(element);
    const prev = previousRects.get(element);
    const currNear = curr !== void 0 && curr.right >= px - margin && curr.left <= px + margin && curr.bottom >= py - margin && curr.top <= py + margin;
    const prevNear = prev !== void 0 && prev.right >= px - margin && prev.left <= px + margin && prev.bottom >= py - margin && prev.top <= py + margin;
    if (currNear || prevNear) near.push(element);
  }
  return near;
}

// src/index.ts
var DEFAULT_SELECTOR = "[data-super-hover]";
var DEFAULT_ACTIVE = "data-super-hover-active";
var DEFAULT_ENTER_EVENT = "superhoverenter";
var DEFAULT_LEAVE_EVENT = "superhoverleave";
var DEFAULT_MOVE_EVENT = "superhovermove";
var DEFAULT_POINTER_TYPES = [
  "mouse",
  "pen"
];
var DEFAULT_SWEPT_HIT_TEST_MARGIN = 320;
var DOCUMENT_NODE = 9;
function getScopeDocument(root) {
  if (!root) return document;
  if (root.nodeType === DOCUMENT_NODE) return root;
  return root.ownerDocument ?? document;
}
function rootContains(root, el) {
  if (!root) return true;
  if (root.nodeType === DOCUMENT_NODE) {
    const html = root.documentElement;
    return html ? html.contains(el) : false;
  }
  return root.contains(el);
}
function queryCandidates(root, selector) {
  const scope = root ?? document;
  const list = scope.nodeType === DOCUMENT_NODE ? scope.querySelectorAll(selector) : scope.querySelectorAll(selector);
  return Array.from(list).filter((el) => rootContains(root, el));
}
function createSuperHover(options = {}) {
  const selector = options.selector ?? DEFAULT_SELECTOR;
  const activeAttribute = options.activeAttribute ?? DEFAULT_ACTIVE;
  const enabledEvents = new Set(
    options.events === true ? ["enter", "leave"] : Array.isArray(options.events) ? options.events : []
  );
  const enterEventName = enabledEvents.has("enter") ? options.enterEventType ?? DEFAULT_ENTER_EVENT : null;
  const leaveEventName = enabledEvents.has("leave") ? options.leaveEventType ?? DEFAULT_LEAVE_EVENT : null;
  const moveEventName = enabledEvents.has("move") ? options.moveEventType ?? DEFAULT_MOVE_EVENT : null;
  const root = options.root;
  const scopeDoc = getScopeDocument(root);
  const scopeWin = scopeDoc.defaultView ?? window;
  const allowedPointerTypes = new Set(
    options.pointerTypes ?? [...DEFAULT_POINTER_TYPES]
  );
  const disableWhilePointerDown = options.disableWhilePointerDown ?? false;
  const sweptHitTest = options.sweptHitTest ?? false;
  const sweptHitTestMargin = options.sweptHitTestMargin ?? DEFAULT_SWEPT_HIT_TEST_MARGIN;
  let running = options.enabled ?? true;
  let destroyed = false;
  let lastX = 0;
  let lastY = 0;
  let sampleX = 0;
  let sampleY = 0;
  let hasPointer = false;
  let pointerDown = false;
  let current = null;
  let previousRects = /* @__PURE__ */ new Map();
  let cachedCandidates = null;
  const candidateObserver = sweptHitTest ? new scopeWin.MutationObserver(invalidateCandidates) : null;
  let flashCleanupId = 0;
  let rafId = 0;
  let pending = false;
  function cancelPendingFrame() {
    if (rafId !== 0) {
      scopeWin.cancelAnimationFrame(rafId);
      rafId = 0;
      pending = false;
    }
  }
  function deactivate(prev, next) {
    prev.removeAttribute(activeAttribute);
    if (leaveEventName !== null) {
      prev.dispatchEvent(
        new CustomEvent(leaveEventName, {
          bubbles: true,
          cancelable: false,
          detail: { x: lastX, y: lastY, previous: prev, current: next }
        })
      );
    }
  }
  function clearActive() {
    if (!current) return;
    const prev = current;
    current = null;
    deactivate(prev, null);
  }
  function flashElement(el) {
    if (el.hasAttribute(activeAttribute)) return;
    el.setAttribute(activeAttribute, "");
    if (enterEventName !== null) {
      el.dispatchEvent(
        new CustomEvent(enterEventName, {
          bubbles: true,
          cancelable: false,
          detail: {
            x: lastX,
            y: lastY,
            previous: null,
            current: el
          }
        })
      );
    }
  }
  function scheduleFlashCleanup(toDeactivate) {
    if (toDeactivate.length === 0) return;
    const cleanupId = ++flashCleanupId;
    scopeWin.requestAnimationFrame(() => {
      if (destroyed || cleanupId !== flashCleanupId) return;
      for (const el of toDeactivate) {
        if (el === current) continue;
        if (!el.hasAttribute(activeAttribute)) continue;
        deactivate(el, current);
      }
    });
  }
  function flashCrossed(crossed, next, previousElement) {
    const toDeactivate = [];
    for (const el of crossed) {
      if (el === next || el === previousElement) continue;
      flashElement(el);
      toDeactivate.push(el);
    }
    scheduleFlashCleanup(toDeactivate);
  }
  function resolveTarget() {
    if (!running || !hasPointer) return null;
    if (disableWhilePointerDown && pointerDown) return null;
    const hit = scopeDoc.elementFromPoint(lastX, lastY);
    if (!hit) return null;
    const el = hit.closest(selector);
    if (!el) return null;
    if (!rootContains(root, el)) return null;
    return el;
  }
  function getCandidates() {
    if (cachedCandidates === null) {
      cachedCandidates = queryCandidates(root, selector);
    }
    return cachedCandidates;
  }
  function invalidateCandidates() {
    cachedCandidates = null;
  }
  function observeCandidateChanges() {
    if (!candidateObserver) return;
    const target = root?.nodeType === DOCUMENT_NODE ? root.documentElement : root ?? scopeDoc.documentElement;
    if (!target) return;
    candidateObserver.observe(target, {
      childList: true,
      subtree: true
    });
  }
  function resolveCrossedElements(candidates, currentRects) {
    const sweepCandidates = previousRects.size > 0 ? candidatesNearPointer(
      candidates,
      lastX,
      lastY,
      previousRects,
      currentRects,
      sweptHitTestMargin
    ) : candidates;
    const segment = lastX !== sampleX || lastY !== sampleY ? elementsCrossedBySegment(
      sampleX,
      sampleY,
      lastX,
      lastY,
      sweepCandidates,
      currentRects,
      previousRects
    ) : [];
    const scroll = previousRects.size > 0 ? elementsCrossedByPointerMotion(
      lastX,
      lastY,
      sweepCandidates,
      previousRects,
      currentRects
    ) : [];
    const seen = /* @__PURE__ */ new Set();
    const merged = [];
    for (const element of [...segment, ...scroll]) {
      if (seen.has(element)) continue;
      seen.add(element);
      merged.push(element);
    }
    return merged;
  }
  function apply() {
    if (destroyed || !running) {
      clearActive();
      return;
    }
    const candidates = sweptHitTest ? getCandidates() : [];
    const currentRects = sweptHitTest ? readRects(candidates) : previousRects;
    const next = resolveTarget();
    const crossed = sweptHitTest ? resolveCrossedElements(candidates, currentRects) : [];
    if (next === current && crossed.length === 0) {
      sampleX = lastX;
      sampleY = lastY;
      if (sweptHitTest) previousRects = currentRects;
      return;
    }
    if (next === current && crossed.length > 0) {
      flashCrossed(crossed, current, null);
      sampleX = lastX;
      sampleY = lastY;
      previousRects = currentRects;
      return;
    }
    const previousElement = current;
    if (current) {
      const prev = current;
      current = null;
      deactivate(prev, next);
    }
    if (sweptHitTest && crossed.length > 0) {
      flashCrossed(crossed, next, previousElement);
    }
    current = next;
    if (current) {
      current.setAttribute(activeAttribute, "");
      if (enterEventName !== null) {
        current.dispatchEvent(
          new CustomEvent(enterEventName, {
            bubbles: true,
            cancelable: false,
            detail: {
              x: lastX,
              y: lastY,
              previous: previousElement,
              current
            }
          })
        );
      }
    }
    sampleX = lastX;
    sampleY = lastY;
    if (sweptHitTest) previousRects = currentRects;
  }
  function schedule() {
    if (destroyed || pending) return;
    pending = true;
    rafId = scopeWin.requestAnimationFrame(() => {
      rafId = 0;
      pending = false;
      if (destroyed) return;
      if (!running || !hasPointer) {
        clearActive();
        return;
      }
      apply();
      if (moveEventName !== null && current !== null) {
        current.dispatchEvent(
          new CustomEvent(moveEventName, {
            bubbles: true,
            cancelable: false,
            detail: { x: lastX, y: lastY, current }
          })
        );
      }
    });
  }
  function onPointerMove(e) {
    if (destroyed) return;
    if (!allowedPointerTypes.has(e.pointerType)) return;
    if (!hasPointer) {
      sampleX = e.clientX;
      sampleY = e.clientY;
    }
    lastX = e.clientX;
    lastY = e.clientY;
    hasPointer = true;
    if (disableWhilePointerDown) {
      pointerDown = e.buttons !== 0;
    }
    if (running) schedule();
  }
  function onPointerLeaveDocument() {
    hasPointer = false;
    pointerDown = false;
    schedule();
  }
  function onPointerDown(e) {
    if (destroyed) return;
    if (!disableWhilePointerDown) return;
    if (!allowedPointerTypes.has(e.pointerType)) return;
    lastX = e.clientX;
    lastY = e.clientY;
    hasPointer = true;
    pointerDown = true;
    if (running) schedule();
  }
  function onPointerUp(e) {
    if (destroyed) return;
    if (!disableWhilePointerDown) return;
    if (allowedPointerTypes.has(e.pointerType)) {
      lastX = e.clientX;
      lastY = e.clientY;
      hasPointer = true;
    }
    pointerDown = false;
    if (running) schedule();
  }
  function onPointerOut(e) {
    if (!e.relatedTarget) onPointerLeaveDocument();
  }
  function onVisibilityChange() {
    if (scopeDoc.visibilityState === "hidden") {
      hasPointer = false;
      schedule();
    }
  }
  observeCandidateChanges();
  scopeWin.addEventListener("pointermove", onPointerMove, { passive: true });
  scopeWin.addEventListener("pointerdown", onPointerDown, { passive: true });
  scopeWin.addEventListener("pointerup", onPointerUp, { passive: true });
  scopeDoc.addEventListener("scroll", schedule, {
    capture: true,
    passive: true
  });
  scopeWin.addEventListener("resize", schedule, { passive: true });
  scopeWin.addEventListener("blur", onPointerLeaveDocument);
  scopeDoc.addEventListener("pointerleave", onPointerLeaveDocument);
  scopeDoc.addEventListener("pointercancel", onPointerLeaveDocument);
  scopeDoc.addEventListener("pointerout", onPointerOut);
  scopeDoc.addEventListener("visibilitychange", onVisibilityChange);
  schedule();
  return {
    pause() {
      if (destroyed) return;
      running = false;
      cancelPendingFrame();
      clearActive();
    },
    resume() {
      if (destroyed) return;
      running = true;
      schedule();
    },
    refresh() {
      if (destroyed) return;
      invalidateCandidates();
      schedule();
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      flashCleanupId += 1;
      candidateObserver?.disconnect();
      scopeWin.removeEventListener("pointermove", onPointerMove);
      scopeWin.removeEventListener("pointerdown", onPointerDown);
      scopeWin.removeEventListener("pointerup", onPointerUp);
      scopeDoc.removeEventListener("scroll", schedule, { capture: true });
      scopeWin.removeEventListener("resize", schedule);
      scopeWin.removeEventListener("blur", onPointerLeaveDocument);
      scopeDoc.removeEventListener("pointerleave", onPointerLeaveDocument);
      scopeDoc.removeEventListener("pointercancel", onPointerLeaveDocument);
      scopeDoc.removeEventListener("pointerout", onPointerOut);
      scopeDoc.removeEventListener("visibilitychange", onVisibilityChange);
      cancelPendingFrame();
      hasPointer = false;
      pointerDown = false;
      clearActive();
    }
  };
}

export { createSuperHover };
//# sourceMappingURL=index.js.map
//# sourceMappingURL=index.js.map