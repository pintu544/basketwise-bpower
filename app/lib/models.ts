export type Role = "customer" | "vendor" | "admin";
export type VendorStatus = "pending" | "approved" | "rejected";
export type OrderStatus = "placed" | "confirmed" | "packed" | "delivered";

export interface Account {
  id: string;
  email: string;
  name: string;
  role: Role;
}

export interface Vendor {
  id: string;
  ownerId: string;
  name: string;
  description: string;
  status: VendorStatus;
  commissionBps: number;
}

export interface Category {
  id: string;
  name: string;
}

export interface Product {
  id: string;
  vendorId: string;
  categoryId: string;
  name: string;
  pack: string;
  description: string;
  art: string;
  pricePaise: number;
  stock: number;
  archived: boolean;
}

export interface ProductView extends Product {
  vendorName: string;
  categoryName: string;
}

export interface CartLine {
  productId: string;
  quantity: number;
}

export interface OrderItem extends CartLine {
  name: string;
  pack: string;
  unitPricePaise: number;
  totalPaise: number;
}

export interface VendorOrder {
  id: string;
  orderId: string;
  vendorId: string;
  vendorName: string;
  status: OrderStatus;
  items: OrderItem[];
  subtotalPaise: number;
  commissionBps: number;
  commissionPaise: number;
  payoutPaise: number;
}

export interface Order {
  id: string;
  customerId: string;
  customerName: string;
  address: string;
  createdAt: string;
  totalPaise: number;
  paymentMethod: "demo";
  vendorOrders: VendorOrder[];
}

export interface VendorFulfillment extends VendorOrder {
  address: string;
  customerName: string;
  createdAt: string;
}
