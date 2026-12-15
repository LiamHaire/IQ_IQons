import { forwardRef } from "react";
import type { IconWeights } from "./create-icon.js";
import type { AnimatedIcon, AnimatedIconProps } from "./types.js";

// Same props as createIcon plus `playing`. The animation CSS ships inside the svg, scoped to data-iqon-animated="<id>", so
// consuming apps need no stylesheet. The animation never starts by itself: the app decides when `playing` is true.
export function createAnimatedIcon(displayName: string, id: string, css: string, weights: IconWeights): AnimatedIcon {
  const Component = forwardRef<SVGSVGElement, AnimatedIconProps>(function IqonAnimatedIcon(
    { alt, color = "currentColor", size = "1em", weight = "regular", mirrored = false, playing = false, ...rest },
    ref,
  ) {
    return (
      <svg
        ref={ref}
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        width={size}
        height={size}
        color={color}
        transform={mirrored ? "scale(-1, 1)" : undefined}
        data-iqon-animated={id}
        data-playing={playing ? "true" : "false"}
        {...rest}
      >
        <style dangerouslySetInnerHTML={{ __html: css }} />
        {alt ? <title>{alt}</title> : null}
        {weights[weight] ?? weights.regular}
      </svg>
    );
  });
  Component.displayName = displayName;
  return Component;
}
