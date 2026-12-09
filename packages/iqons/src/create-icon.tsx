import { forwardRef } from "react";
import type { ReactNode } from "react";
import type { Icon, IconProps, IconWeight } from "./types.js";

export type IconWeights = Partial<Record<IconWeight, ReactNode>> & { regular: ReactNode };

export function createIcon(displayName: string, weights: IconWeights): Icon {
  const Component = forwardRef<SVGSVGElement, IconProps>(function IqonIcon(
    { alt, color = "currentColor", size = "1em", weight = "regular", mirrored = false, ...rest },
    ref,
  ) {
    return (
      <svg
        ref={ref}
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 256 256"
        width={size}
        height={size}
        fill={color}
        transform={mirrored ? "scale(-1, 1)" : undefined}
        {...rest}
      >
        {alt ? <title>{alt}</title> : null}
        {weights[weight] ?? weights.regular}
      </svg>
    );
  });
  Component.displayName = displayName;
  return Component;
}
