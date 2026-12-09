"use client";

import Link from "next/link";
import { useResource } from "../lib/client";
import { displayDate, money } from "../lib/format";
import type { Account, Order, VendorFulfillment, VendorOrder } from "../lib/models";
import { CheckoutProgress, LoadState, PageIntro, StatusPill } from "./common";

export function VendorOrderDetails({ part, heading: Heading = "h3" }: { part: VendorOrder; heading?: "h3" | "h4" }) {
  return <div className="vendor-part">
    <div className="spread"><Heading className="vendor-part-heading">{part.vendorName}</Heading><StatusPill status={part.status} /></div>
    <ul className="line-list">
      {part.items.map((item) => <li key={item.productId}>
        <div><span className="order-line-name">{item.name}</span><p className="muted order-line-units">Qty {item.quantity} · {money(item.unitPricePaise)} each</p></div>
        <strong>{money(item.totalPaise)}</strong>
      </li>)}
    </ul>
    <dl className="order-totals">
      <div><dt>Vendor subtotal</dt><dd>{money(part.subtotalPaise)}</dd></div>
      <div><dt>Commission ({part.commissionBps / 100}%)</dt><dd>{money(part.commissionPaise)}</dd></div>
      <div><dt>Vendor payout</dt><dd>{money(part.payoutPaise)}</dd></div>
    </dl>
  </div>;
}

export function OrderDetail({ order, heading: Heading = "h2" }: { order: Order; heading?: "h2" | "h3" }) {
  const PartHeading = Heading === "h2" ? "h3" : "h4";
  const count = order.vendorOrders.reduce((total, part) =>
    total + part.items.reduce((sum, item) => sum + item.quantity, 0), 0);
  return <div className="panel stack order-detail">
    <div className="spread order-heading">
      <div><Heading className="order-id">Order #{order.id.slice(0, 8)}</Heading><time className="muted" dateTime={order.createdAt}>{displayDate(order.createdAt)}</time></div>
      <div className="order-grand-total"><span className="muted">Order total</span><strong className="market-price">{money(order.totalPaise)}</strong></div>
    </div>
    <p>{count} {count === 1 ? "item" : "items"} · {order.vendorOrders.length} {order.vendorOrders.length === 1 ? "vendor sub-order" : "vendor sub-orders"} · Demo payment</p>
    <p className="muted">{order.customerName} · {order.address}</p>
    {order.vendorOrders.map((part) => <VendorOrderDetails key={part.id} part={part} heading={PartHeading} />)}
  </div>;
}

function LoadedOrder({ order }: { order: Order }) {
  const { data } = useResource<{ user: Account | null }>("auth/me");
  return <>
    {data?.user?.role === "customer" && data.user.id === order.customerId && <CheckoutProgress step="Done" />}
    <OrderDetail order={order} />
  </>;
}

export function Orders({ id }: { id?: string }) {
  const resource = useResource<{ orders?: Order[]; order?: Order; vendorOrders?: VendorFulfillment[] }>(
    id ? `orders/${encodeURIComponent(id)}` : "orders");
  const vendorOrders = resource.data?.vendorOrders;
  return <section className="wrap content-page">
    {id && <Link href="/orders" className="back-link">← Orders</Link>}
    <PageIntro title={id ? "Order detail" : vendorOrders ? "Vendor orders" : "Order history"} />
    {!resource.data ? <LoadState {...resource} retry={resource.reload} /> : resource.data.order ? <LoadedOrder order={resource.data.order} /> :
      vendorOrders ? vendorOrders.length === 0 ?
        <div className="empty stack"><h2>No vendor orders yet</h2><p className="muted">Orders that include your listings will show up here.</p><Link className="button" href="/vendor">Open vendor dashboard</Link></div> :
        <div className="stack">
          {vendorOrders.map((part) => <article className="panel stack fulfillment-panel" key={part.id}>
            <div><h2 className="order-id">Order #{part.orderId.slice(0, 8)}</h2>
              <p className="muted">{displayDate(part.createdAt)} · {part.customerName} · {part.address}</p></div>
            <VendorOrderDetails part={part} heading="h3" />
          </article>)}
          <p className="text-link-row"><Link href="/vendor">Update fulfillment in the vendor dashboard</Link></p>
        </div> :
      !resource.data.orders?.length ? <div className="empty stack"><h2>No orders yet</h2><Link className="button" href="/marketplace">Shop the marketplace</Link></div> :
        <ul className="panel line-list order-list">{resource.data.orders.map((order) => <li key={order.id}>
          <div><Link href={`/orders/${order.id}`}><strong>Order #{order.id.slice(0, 8)}</strong></Link><p className="muted">{displayDate(order.createdAt)} · {order.vendorOrders.length} {order.vendorOrders.length === 1 ? "vendor" : "vendors"}</p></div>
          <strong>{money(order.totalPaise)}</strong>
        </li>)}</ul>}
  </section>;
}
