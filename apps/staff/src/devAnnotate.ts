/**
 * Dev-only annotation and inline text-edit overlay, activated via `?annotate=1`
 * when running `apps/staff` in Vite dev mode (`import.meta.env.DEV`).
 */

interface AnnotationItem {
  id: string;
  type: "pin" | "box";
  x: number;
  y: number;
  w?: number;
  h?: number;
  route?: string;
  selector: string;
  text?: string;
  note: string;
}

const STORAGE_KEY = "__pw_annotations_v1";

function getElementLabel(el: Element | null): string {
  if (!el || el.nodeType !== 1) return "";
  const aria = el.getAttribute("aria-label")?.trim();
  const heading = el.querySelector("h1, h2, h3, h4")?.textContent?.trim();
  const raw = (aria || heading || el.textContent || "").replace(/\s+/g, " ").trim();
  return raw.slice(0, 80);
}

function getBoxTarget(
  host: HTMLElement,
  x: number,
  y: number,
  w: number,
  h: number,
): { selector: string; text: string } {
  const cx = x + w / 2 - window.scrollX;
  const cy = y + h / 2 - window.scrollY;
  const prev = host.style.display;
  host.style.display = "none";
  const centerEl = document.elementFromPoint(cx, cy);
  host.style.display = prev;

  // Walk up to a meaningful card/section/container if possible
  const container =
    centerEl?.closest("section, article, header, aside, nav, form, dialog, table, [class*='card'], [class*='panel']") ||
    centerEl;
  return {
    selector: getSelector(container),
    text: getElementLabel(container),
  };
}

function getSelector(el: Element | null): string {
  if (!el || el.nodeType !== 1) return "";
  if (el.id) return `#${el.id}`;
  const parts: string[] = [];
  let cur: Element | null = el;
  for (let i = 0; i < 4 && cur && cur.nodeType === 1; i++) {
    let part = cur.tagName.toLowerCase();
    if (typeof cur.className === "string" && cur.className.trim()) {
      const cls = cur.className.trim().split(/\s+/).filter(Boolean).slice(0, 2);
      if (cls.length) part += `.${cls.join(".")}`;
    }
    parts.unshift(part);
    cur = cur.parentElement;
  }
  return parts.join(" > ");
}

export function mountDevAnnotator(): void {
  const win = window as unknown as { __pwAnnotationInjected?: boolean };
  if (win.__pwAnnotationInjected) return;
  win.__pwAnnotationInjected = true;

  let mode: "browse" | "pin" | "box" = "browse";
  let designMode = false;
  let hidden = false;
  let selectedId: string | null = null;
  let annotations: AnnotationItem[] = [];

  try {
    annotations = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  } catch {
    annotations = [];
  }

  const save = () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(annotations));
    } catch {
      // Ignore storage quota errors in dev overlay
    }
  };

  const initUI = () => {
    if (!document.body) {
      requestAnimationFrame(initUI);
      return;
    }
    if (document.getElementById("__pw-annotator-host")) return;

    const host = document.createElement("div");
    host.id = "__pw-annotator-host";
    host.style.cssText =
      "position:fixed;inset:0;pointer-events:none;z-index:2147483647;";
    const shadow = host.attachShadow({ mode: "open" });

    const style = document.createElement("style");
    style.textContent = `
      * { box-sizing: border-box; font-family: system-ui, -apple-system, sans-serif; }
      .toolbar {
        position: fixed; bottom: 16px; right: 16px; pointer-events: auto;
        display: flex; align-items: center; gap: 6px; padding: 8px 10px;
        background: #0f172a; color: #f8fafc; border-radius: 12px;
        box-shadow: 0 10px 30px rgba(0,0,0,0.28); border: 1px solid #334155;
        font-size: 12px;
      }
      .btn {
        background: #1e293b; color: #e2e8f0; border: 1px solid #334155;
        border-radius: 8px; padding: 6px 10px; cursor: pointer; font-weight: 600;
        font-size: 12px; transition: background 0.15s;
      }
      .btn:hover { background: #334155; }
      .btn.active { background: #0072BC; border-color: #38bdf8; color: #fff; }
      .btn.warn { background: #7f1d1d; border-color: #ef4444; color: #fecaca; }
      .btn.ok { background: #14532d; border-color: #22c55e; color: #bbf7d0; }
      .layer { position: fixed; inset: 0; pointer-events: none; }
      .layer.capturing { pointer-events: auto; cursor: crosshair; background: rgba(0, 114, 188, 0.03); }
      .pin {
        position: absolute; transform: translate(-50%, -50%); pointer-events: auto;
        width: 26px; height: 26px; border-radius: 999px; background: #0072BC; color: #fff;
        border: 2px solid #fff; box-shadow: 0 3px 10px rgba(0,0,0,0.3);
        display: flex; align-items: center; justify-content: center;
        font-size: 12px; font-weight: 700; cursor: pointer;
      }
      .pin.selected { background: #14A850; transform: translate(-50%, -50%) scale(1.12); }
      .box {
        position: absolute; pointer-events: auto; cursor: pointer;
        border: 2px solid #0072BC; background: rgba(0, 114, 188, 0.12); border-radius: 4px;
      }
      .box.selected { border-color: #14A850; background: rgba(20, 168, 80, 0.15); }
      .box-badge {
        position: absolute; top: -11px; left: -2px; background: #0072BC; color: #fff;
        font-size: 11px; font-weight: 700; padding: 1px 6px; border-radius: 6px;
      }
      .box.selected .box-badge { background: #14A850; }
      .popover {
        position: fixed; bottom: 68px; right: 16px; width: 320px; pointer-events: auto;
        background: #ffffff; color: #0f172a; border-radius: 12px; padding: 12px;
        box-shadow: 0 12px 32px rgba(0,0,0,0.22); border: 1px solid #cbd5e1;
      }
      .popover h4 { margin: 0 0 6px; font-size: 13px; display: flex; justify-content: space-between; }
      .popover .meta { font-size: 11px; color: #64748b; margin-bottom: 8px; word-break: break-all; }
      .popover textarea {
        width: 100%; min-height: 76px; padding: 8px; border-radius: 8px;
        border: 1px solid #cbd5e1; font-size: 12px; resize: vertical; color: #0f172a;
      }
      .popover-actions { display: flex; justify-content: space-between; margin-top: 8px; gap: 6px; }
      .toast {
        position: fixed; bottom: 70px; left: 50%; transform: translateX(-50%);
        background: #0f172a; color: #fff; padding: 6px 12px; border-radius: 8px;
        font-size: 12px; pointer-events: none; opacity: 0; transition: opacity 0.2s;
      }
      .toast.show { opacity: 1; }
    `;
    shadow.appendChild(style);

    const layer = document.createElement("div");
    layer.className = "layer";
    shadow.appendChild(layer);

    const toolbar = document.createElement("div");
    toolbar.className = "toolbar";
    shadow.appendChild(toolbar);

    const popover = document.createElement("div");
    popover.className = "popover";
    popover.style.display = "none";
    shadow.appendChild(popover);

    const toast = document.createElement("div");
    toast.className = "toast";
    shadow.appendChild(toast);

    const showToast = (msg: string) => {
      toast.textContent = msg;
      toast.classList.add("show");
      setTimeout(() => toast.classList.remove("show"), 1800);
    };

    const render = () => {
      layer.className =
        "layer" + (mode === "pin" || mode === "box" ? " capturing" : "");
      layer.style.display = hidden ? "none" : "block";
      layer.innerHTML = "";

      if (!hidden) {
        annotations.forEach((item, idx) => {
          const num = idx + 1;
          if (item.type === "pin") {
            const el = document.createElement("div");
            el.className = "pin" + (item.id === selectedId ? " selected" : "");
            el.style.left = `${item.x}px`;
            el.style.top = `${item.y}px`;
            el.textContent = String(num);
            el.title = item.note || "Click to edit annotation";
            el.addEventListener("click", (e) => {
              e.stopPropagation();
              selectedId = item.id;
              render();
            });
            layer.appendChild(el);
          } else if (item.type === "box") {
            const el = document.createElement("div");
            el.className = "box" + (item.id === selectedId ? " selected" : "");
            el.style.left = `${item.x}px`;
            el.style.top = `${item.y}px`;
            el.style.width = `${item.w ?? 0}px`;
            el.style.height = `${item.h ?? 0}px`;
            const badge = document.createElement("span");
            badge.className = "box-badge";
            badge.textContent = `#${num}`;
            el.appendChild(badge);
            el.addEventListener("click", (e) => {
              e.stopPropagation();
              selectedId = item.id;
              render();
            });
            layer.appendChild(el);
          }
        });
      }

      toolbar.innerHTML = "";
      const addBtn = (
        label: string,
        active: boolean,
        onClick: () => void,
        extraClass = "",
      ) => {
        const b = document.createElement("button");
        b.className = `btn ${active ? "active" : ""} ${extraClass}`.trim();
        b.textContent = label;
        b.onclick = onClick;
        toolbar.appendChild(b);
      };

      addBtn("Browse", mode === "browse", () => {
        mode = "browse";
        render();
      });
      addBtn("Pin Note", mode === "pin", () => {
        mode = "pin";
        render();
      });
      addBtn("Draw Box", mode === "box", () => {
        mode = "box";
        render();
      });
      addBtn(
        designMode ? "Text Edit: ON" : "Text Edit",
        designMode,
        () => {
          designMode = !designMode;
          document.designMode = designMode ? "on" : "off";
          showToast(
            designMode
              ? "Inline text editing enabled"
              : "Inline text editing disabled",
          );
          render();
        },
        designMode ? "ok" : "",
      );
      addBtn(hidden ? "Show" : "Hide", false, () => {
        hidden = !hidden;
        render();
      });
      addBtn(`Copy (${annotations.length})`, false, async () => {
        const md = annotations
          .map((a, i) => {
            const loc = a.route ? ` (${a.route})` : "";
            const txt = a.text ? ` "${a.text}"` : "";
            return `${i + 1}. [${a.type.toUpperCase()}]${loc} ${a.selector || "page"}${txt} — ${a.note || "(no note)"}`;
          })
          .join("\n");
        try {
          await navigator.clipboard.writeText(md || "No annotations yet.");
          showToast("Annotations copied to clipboard");
        } catch {
          showToast("Clipboard blocked; check console");
          console.log(md);
        }
      });
      addBtn(
        "Clear",
        false,
        () => {
          annotations = [];
          selectedId = null;
          save();
          render();
        },
        "warn",
      );

      const selected = annotations.find((a) => a.id === selectedId);
      if (selected) {
        const idx = annotations.indexOf(selected) + 1;
        popover.style.display = "block";
        popover.innerHTML = `
          <h4><span>Annotation #${idx} (${selected.type})</span></h4>
          <div class="meta"></div>
          <textarea placeholder="Write your edit or feedback note..."></textarea>
          <div class="popover-actions">
            <button class="btn warn" data-act="del">Delete</button>
            <div style="display:flex;gap:6px;">
              <button class="btn" data-act="close">Done</button>
            </div>
          </div>
        `;
        const metaEl = popover.querySelector(".meta");
        if (metaEl) metaEl.textContent = selected.selector || "Page overlay";
        const ta = popover.querySelector("textarea");
        if (ta) {
          ta.value = selected.note || "";
          ta.focus();
          ta.addEventListener("input", () => {
            selected.note = ta.value;
            save();
          });
        }
        const delBtn = popover.querySelector<HTMLButtonElement>('[data-act="del"]');
        if (delBtn) {
          delBtn.onclick = () => {
            annotations = annotations.filter((a) => a.id !== selected.id);
            selectedId = null;
            save();
            render();
          };
        }
        const closeBtn = popover.querySelector<HTMLButtonElement>('[data-act="close"]');
        if (closeBtn) {
          closeBtn.onclick = () => {
            selectedId = null;
            render();
          };
        }
      } else {
        popover.style.display = "none";
      }
    };

    let dragStart: { x: number; y: number } | null = null;
    let previewBox: HTMLDivElement | null = null;

    layer.addEventListener("mousedown", (e) => {
      if (mode === "pin") {
        host.style.display = "none";
        const under = document.elementFromPoint(e.clientX, e.clientY);
        host.style.display = "";
        const item: AnnotationItem = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          type: "pin",
          x: e.pageX,
          y: e.pageY,
          route: window.location.pathname,
          selector: getSelector(under),
          text: getElementLabel(under),
          note: "",
        };
        annotations.push(item);
        selectedId = item.id;
        mode = "browse";
        save();
        render();
      } else if (mode === "box") {
        dragStart = { x: e.pageX, y: e.pageY };
        previewBox = document.createElement("div");
        previewBox.className = "box";
        previewBox.style.left = `${dragStart.x}px`;
        previewBox.style.top = `${dragStart.y}px`;
        layer.appendChild(previewBox);
      }
    });

    layer.addEventListener("mousemove", (e) => {
      if (!dragStart || !previewBox) return;
      const x = Math.min(dragStart.x, e.pageX);
      const y = Math.min(dragStart.y, e.pageY);
      const w = Math.abs(e.pageX - dragStart.x);
      const h = Math.abs(e.pageY - dragStart.y);
      previewBox.style.left = `${x}px`;
      previewBox.style.top = `${y}px`;
      previewBox.style.width = `${w}px`;
      previewBox.style.height = `${h}px`;
    });

    layer.addEventListener("mouseup", (e) => {
      if (!dragStart) return;
      const x = Math.min(dragStart.x, e.pageX);
      const y = Math.min(dragStart.y, e.pageY);
      const w = Math.abs(e.pageX - dragStart.x);
      const h = Math.abs(e.pageY - dragStart.y);
      dragStart = null;
      previewBox?.remove();
      previewBox = null;
      if (w < 8 || h < 8) return;
      const target = getBoxTarget(host, x, y, w, h);
      const item: AnnotationItem = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        type: "box",
        x,
        y,
        w,
        h,
        route: window.location.pathname,
        selector: target.selector || "region",
        text: target.text,
        note: "",
      };
      annotations.push(item);
      selectedId = item.id;
      mode = "browse";
      save();
      render();
    });

    document.body.appendChild(host);
    render();
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initUI);
  } else {
    initUI();
  }
}
