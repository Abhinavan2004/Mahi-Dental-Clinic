"use client";

import {
  createElement,
  useLayoutEffect,
  useEffect,
  useRef,
  type CSSProperties,
} from "react";

export type DentalSceneProps = {
  mode?: "hero" | "mouth" | "procedure" | "single";
  tooth?: number;
  toothlabel?: string;
  jaw?: "both" | "upper" | "lower";
  open?: number;
  section?: boolean;
  condition?: string;
  procedure?: string;
  progress?: number;
  rotation?: number;
  zoom?: number;
  paused?: boolean;
  focus?: boolean;
  family?: string;
  className?: string;
  style?: CSSProperties;
  onSelect?: (number: number) => void;
  onReady?: () => void;
};

let pending: Promise<void> | null = null;
function loadViewer() {
  if (customElements.get("dental-scene")) return Promise.resolve();
  if (!pending)
    pending = new Promise<void>((resolve, reject) => {
      const tag = document.createElement("script");
      tag.src = "/models/dental-scene.js";
      tag.async = true;
      tag.onload = () => resolve();
      tag.onerror = () => {
        tag.remove();
        pending = null;
        reject(new Error("Could not load the 3D viewer."));
      };
      document.head.appendChild(tag);
    });
  return pending;
}

export default function DentalScene({
  mode = "hero",
  onSelect,
  onReady,
  className,
  style,
  ...props
}: DentalSceneProps) {
  const host = useRef<HTMLElement | null>(null);
  const callbacks = useRef({ onSelect, onReady });
  useEffect(() => {
    callbacks.current = { onSelect, onReady };
  }, [onSelect, onReady]);
  useEffect(() => {
    const node = host.current;
    if (!node) return;
    const onPick = (event: Event) =>
      callbacks.current.onSelect?.(
        (event as CustomEvent<{ number: number }>).detail.number,
      );
    const onLoad = () => callbacks.current.onReady?.();
    node.addEventListener("toothselect", onPick);
    node.addEventListener("modelready", onLoad);
    const load = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        load.disconnect();
        loadViewer().catch(() => {
          if (!node.isConnected) return;
          const button = document.createElement("button");
          button.type = "button";
          button.textContent = "Reload 3D viewer";
          button.onclick = () => {
            loadViewer()
              .then(() => button.remove())
              .catch(() => undefined);
          };
          node.appendChild(button);
        });
      },
      { rootMargin: "200px" },
    );
    load.observe(node);
    return () => {
      load.disconnect();
      node.removeEventListener("toothselect", onPick);
      node.removeEventListener("modelready", onLoad);
    };
  }, []);
  // React's custom-element support may otherwise assign native properties
  // such as focus or a read-only mode accessor instead of updating attributes.
  useLayoutEffect(() => {
    const node = host.current;
    if (!node) return;
    const values: Record<string, string | number | boolean | undefined> = {
      mode,
      ...props,
    };
    for (const name of [
      "mode",
      "tooth",
      "toothlabel",
      "jaw",
      "open",
      "section",
      "condition",
      "procedure",
      "progress",
      "rotation",
      "zoom",
      "paused",
      "focus",
      "family",
    ]) {
      const value = values[name];
      if (value === false || value == null) {
        if (node.hasAttribute(name)) node.removeAttribute(name);
      } else if (node.getAttribute(name) !== String(value)) {
        node.setAttribute(name, String(value));
      }
    }
  });
  return createElement("dental-scene", { ref: host, className, style });
}
