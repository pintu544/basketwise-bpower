"use client";

import Link from "next/link";
import { useResource } from "../lib/client";
import { displayDate, money } from "../lib/format";
import type { Order, VendorOrder } from "../lib/models";
import { LoadState, PageIntro } from "./common";

export function OrderStatus({ status }: { status: VendorOrder["status"] }) {
  return <span className={`state-pill state-${status}`}>{status}</span>;
}

export function VendorOrderDetails({ part }: { part: VendorOrder }) {
  return <div className="vendor-part">
    <div className="spread"><h3>{part.vendorName}</h3><OrderStatus status={part.status} /></div>
    <ul className="line-list">
      {part.items.map((item) => <li key={item.productId}><span>{item.name} <span className="muted">× {item.quantity} · {money(item.unitPricePaise)} each</span></span><strong>{money(item.totalPaise)}</strong></li>)}
    </ul>
    <dl className="order-totals">
      <div><dt>Vendor subtotal</dt><dd>{money(part.subtotalPaise)}</dd></div>
      <div><dt>Commission ({part.commissionBps / 100}%)</dt><dd>{money(part.commissionPaise)}</dd></div>
      <div><dt>Vendor payout</dt><dd>{money(part.payoutPaise)}</dd></div>
    </dl>
  </div>;
}

export function OrderDetail({ order }: { order: Order }) {
  return <div className="panel stack order-detail">
    <div className="spread"><div><h2>Order #{order.id.slice(0, 8)}</h2><time className="muted" dateTime={order.createdAt}>{displayDate(order.createdAt)}</time></div><strong className="market-price">{money(order.totalPaise)}</strong></div>
    <p>{order.vendorOrders.length} {order.vendorOrders.length === 1 ? "vendor sub-order" : "vendor sub-orders"} · Demo payment</p>
    <p className="muted">{order.customerName} · {order.address}</p>
    {order.vendorOrders.map((part) => <VendorOrderDetails key={part.id} part={part} />)}
  </div>;
}

export function Orders({ id }: { id?: string }) {
  const resource = useResource<{ orders?: Order[]; order?: Order }>(id ? `orders/${encodeURIComponent(id)}` : "orders");
  return <section className="wrap content-page">
    {id && <Link href="/orders" className="back-link">← Orders</Link>}
    <PageIntro title={id ? "Order detail" : "Order history"} />
    {!resource.data ? <LoadState {...resource} retry={resource.reload} /> : resource.data.order ? <OrderDetail order={resource.data.order} /> :
      !resource.data.orders?.length ? <div className="empty stack"><h2>No orders yet</h2><Link className="button" href="/marketplace">Shop the marketplace</Link></div> :
        <ul className="panel line-list order-list">{resource.data.orders.map((order) => <li key={order.id}>
          <div><Link href={`/orders/${order.id}`}><strong>Order #{order.id.slice(0, 8)}</strong></Link><p className="muted">{displayDate(order.createdAt)} · {order.vendorOrders.length} {order.vendorOrders.length === 1 ? "vendor" : "vendors"}</p></div>
          <strong>{money(order.totalPaise)}</strong>
        </li>)}</ul>}
  </section>;
}
