import { Comparison } from "../components/comparison";
import { MockAdapter } from "../lib/adapters/mock-adapter";

export default async function Home() {
  return <Comparison products={await new MockAdapter().list()} />;
}
