import Link from "next/link";

export function Logo({ dark, height = 24 }: { dark: boolean; height?: number }) {
  return (
    <Link href="/" aria-label="IQons home" className="inline-flex">
      <img
        src="/iqons-logo.svg"
        alt="IQons"
        width={Math.round(height * 4.5)}
        height={height}
        style={{ height, width: "auto", filter: dark ? "invert(1) hue-rotate(180deg)" : undefined }}
      />
    </Link>
  );
}
