export function layoutProblems(): string[] {
  const MIN_GAP = 4;
  const problems: string[] = [];
  const describe = (el: Element): string => {
    const id = el.id ? `#${el.id}` : "";
    const text = (el.textContent ?? "").trim().replace(/\s+/g, " ");
    const label = el.getAttribute("aria-label") ?? text.slice(0, 30);
    return `${el.tagName.toLowerCase()}${id}${label ? ` "${label}"` : ""}`;
  };
  const shown = (el: Element): boolean => {
    if (el.closest('[aria-hidden="true"], [inert]')) {
      return false;
    }
    for (let at: Element | null = el; at; at = at.parentElement) {
      const style = getComputedStyle(at);
      if (style.visibility === "hidden" || Number(style.opacity) === 0) {
        return false;
      }
    }
    const box = el.getBoundingClientRect();
    return box.width >= 4 && box.height >= 4;
  };
  const looksLikeControl = (el: Element): boolean => {
    if (el.tagName !== "A") {
      return true;
    }
    const style = getComputedStyle(el);
    return (
      style.display.endsWith("flex") ||
      parseFloat(style.paddingLeft) >= 8 ||
      style.borderTopWidth !== "0px" ||
      style.backgroundColor !== "rgba(0, 0, 0, 0)"
    );
  };
  const pinned = (el: Element): boolean => {
    for (let at: Element | null = el; at; at = at.parentElement) {
      const position = getComputedStyle(at).position;
      if (position === "fixed" || position === "sticky") {
        return true;
      }
    }
    return false;
  };

  const controls = [
    ...document.querySelectorAll(
      'button, select, textarea, input:not([type="hidden"]), [role="tab"], [role="switch"], a[href]',
    ),
  ]
    .filter((el) => shown(el) && looksLikeControl(el))
    .map((el) => ({
      el,
      box: el.getBoundingClientRect(),
      group: el.closest('[role="group"]'),
      exempt: el.closest("[data-overlay]") !== null || pinned(el),
    }))
    .sort((a, b) => a.box.top - b.box.top);

  for (let i = 0; i < controls.length; i++) {
    const a = controls[i]!;
    for (let j = i + 1; j < controls.length; j++) {
      const b = controls[j]!;
      if (b.box.top > a.box.bottom + MIN_GAP) {
        break;
      }
      if (
        a.exempt ||
        b.exempt ||
        (a.group !== null && a.group === b.group) ||
        a.el.contains(b.el) ||
        b.el.contains(a.el)
      ) {
        continue;
      }
      const overlapX =
        Math.min(a.box.right, b.box.right) - Math.max(a.box.left, b.box.left);
      const overlapY =
        Math.min(a.box.bottom, b.box.bottom) - Math.max(a.box.top, b.box.top);
      const pair = `${describe(a.el)} and ${describe(b.el)}`;
      if (overlapX > 1 && overlapY > 1) {
        problems.push(`overlap: ${pair}`);
      } else if (overlapY > 1 && overlapX > -MIN_GAP) {
        problems.push(
          `flush: ${pair} are ${Math.round(-overlapX)}px apart side by side`,
        );
      } else if (overlapX > 1 && overlapY > -MIN_GAP) {
        problems.push(
          `flush: ${pair} are ${Math.round(-overlapY)}px apart stacked`,
        );
      }
    }
  }

  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const words = (node.textContent ?? "").trim().split(/\s+/);
    const parent = node.parentElement;
    if (words.length < 4 || !parent || !shown(parent)) {
      continue;
    }
    const range = document.createRange();
    range.selectNodeContents(node);
    const lines = new Set(
      [...range.getClientRects()].map((r) => Math.round(r.top)),
    ).size;
    if (lines >= 4 && lines >= words.length * 0.75) {
      problems.push(
        `squeezed text: ${describe(parent)} wraps ${words.length} words over ${lines} lines`,
      );
    }
  }
  return problems;
}
