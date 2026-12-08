import { PageIntro } from "../../components/common";

export const metadata = { title: "Architecture" };

export default function Page() {
  return <section className="wrap content-page architecture">
    <PageIntro title="Architecture"><p>How Basketwise compares prices and routes marketplace orders.</p></PageIntro>
    <article className="panel stack">
      <h2>Price comparison</h2>
      <p>The comparison adapter provides a fixed catalog with Blinkit and Zepto mock offers. Every offer records the platform, source type and fetched timestamp. Available prices determine the lowest highlight and the sort order.</p>
      <p>A live adapter would use an official API, partner feed, licensed data provider, or automation covered by the source’s terms. Match products by brand, pack and region, cache each permitted snapshot, respect rate limits, and show stale timestamps during upstream outages.</p>
      <h2>Marketplace</h2>
      <p>Next.js serves the pages and REST API. The server checks signed session cookies and evaluates role and ownership on each protected request. The cart lives in the browser. Checkout revalidates inventory and prices on the server, creates a sub-order per vendor and snapshots each commission rate and payout.</p>
      <h2>Storage</h2>
      <p>One Node.js process holds seeded demo state. Restarting the process resets accounts created during the demo, inventory and orders. The Postgres schema describes the persistent version, including inventory, fulfillment, payments, commissions and offer provenance.</p>
    </article>
  </section>;
}
