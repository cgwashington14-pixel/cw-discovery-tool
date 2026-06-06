import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import FindashSidebar from "@/components/findash/Sidebar";

export const metadata = { title: "FINDASH" };

export default async function FindashLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/auth/login");

  return (
    <div className="flex h-screen bg-gray-950 text-white overflow-hidden">
      <FindashSidebar userEmail={user.email ?? ""} />
      <main className="flex-1 overflow-y-auto">{children}</main>
    </div>
  );
}
