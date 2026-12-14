"use client";

import { useLayoutEffect } from "react";

export function ScrollbarWidth() {
  useLayoutEffect(() => {
    const probe = document.createElement("div");
    probe.className = "custom-scroll";
    probe.style.cssText = "position:absolute;visibility:hidden;width:100px;height:100px;overflow-y:scroll;scrollbar-gutter:auto";
    document.body.appendChild(probe);
    const width = probe.offsetWidth - probe.clientWidth;
    probe.remove();
    document.documentElement.style.setProperty("--sbw", `${width}px`);
  }, []);
  return null;
}
