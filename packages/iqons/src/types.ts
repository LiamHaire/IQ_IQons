import type { ComponentPropsWithoutRef, ForwardRefExoticComponent, RefAttributes } from "react";

export type IconWeight = "thin" | "light" | "regular" | "bold" | "fill" | "duotone";

export interface IconProps extends ComponentPropsWithoutRef<"svg">, RefAttributes<SVGSVGElement> {
  alt?: string;
  color?: string;
  size?: string | number;
  weight?: IconWeight;
  mirrored?: boolean;
}

export type Icon = ForwardRefExoticComponent<IconProps>;

export interface AnimatedIconProps extends IconProps {
  /** Plays the animation once when set to true. Set it back to false (e.g. from onAnimationEnd) to allow a replay. */
  playing?: boolean;
}

export type AnimatedIcon = ForwardRefExoticComponent<AnimatedIconProps>;
