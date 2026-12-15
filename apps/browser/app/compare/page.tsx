import { AnimationCompare } from "../../components/AnimationCompare";
import { loadAnimated } from "../../lib/load";

export default function Page() {
  return <AnimationCompare icons={loadAnimated()} />;
}
