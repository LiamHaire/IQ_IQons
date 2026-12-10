// "ArrowDownRightIcon" -> "Arrow Down Right". Display only: never use for lookups, imports or file names.
export const displayName = (name: string): string =>
  name
    .replace(/(?<=.)Icon$/, "")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2");
