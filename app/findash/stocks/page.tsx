import { redirect } from "next/navigation";

type Props = { searchParams: Promise<{ ticker?: string }> };

export default async function StocksRedirect({ searchParams }: Props) {
  const { ticker } = await searchParams;
  if (ticker) redirect(`/findash/stocks/${ticker.toUpperCase()}`);
  redirect("/findash");
}
