import { AccountScreen } from "../../components/account";
export const metadata = { title: "Account" };
export default async function Page({ searchParams }: PageProps<"/login">) {
  const { next } = await searchParams;
  return <AccountScreen next={typeof next === "string" ? next : undefined} />;
}
