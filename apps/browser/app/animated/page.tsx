import { Browser } from "../../components/Browser";
import { loadAnimated, loadManifest, loadRequired } from "../../lib/load";

export default function Page() {
  return <Browser icons={loadManifest()} required={loadRequired()} animated={loadAnimated()} initialTab="animated" />;
}
