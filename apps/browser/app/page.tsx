import { Landing } from "../components/Landing";
import { loadAnimated, loadManifest } from "../lib/load";

export default function Page() {
  return <Landing manifest={loadManifest()} animated={loadAnimated()} />;
}
