import { Landing } from "../components/Landing";
import { loadManifest } from "../lib/load";

export default function Page() {
  return <Landing manifest={loadManifest()} />;
}
