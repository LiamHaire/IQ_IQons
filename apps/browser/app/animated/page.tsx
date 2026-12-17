import { Browser } from "../../components/Browser";
import { loadAnimated, loadManifest, loadRequired } from "../../lib/load";
import { loadPhosphor } from "../../lib/phosphor";

export default async function Page() {
  const required = loadRequired();
  return <Browser icons={loadManifest()} required={required} phosphor={await loadPhosphor(required)} animated={loadAnimated()} initialTab="animated" />;
}
