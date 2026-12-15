import * as library from "@iq/iqons";
import type { Icon } from "@iq/iqons";
import * as animatedLibrary from "@iq/iqons/animated";
import type { AnimatedIcon } from "@iq/iqons/animated";

export const icons = library as unknown as Record<string, Icon>;
export const animatedIcons = animatedLibrary as unknown as Record<string, AnimatedIcon>;
