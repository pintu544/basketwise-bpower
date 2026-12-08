import { ProductDetail } from "../../../components/marketplace";
export const metadata = { title: "Product" };
export default async function Page({ params }: PageProps<"/product/[id]">) {
  return <ProductDetail id={(await params).id} />;
}
