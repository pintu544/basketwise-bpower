import { Orders } from "../../../components/orders";
export const metadata = { title: "Order detail" };
export default async function Page({ params }: PageProps<"/orders/[id]">) {
  return <Orders id={(await params).id} />;
}
