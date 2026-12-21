import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import DashboardShell from "@/components/DashboardShell";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  let companyBranding = { companyName: "AEVAN Cleaning", brandName: "GOOD TOUCH" };
  try {
    const config = await prisma.companyConfig.findUnique({
      where: { id: "default" },
      select: { companyName: true, brandName: true },
    });
    if (config) {
      companyBranding = {
        companyName: config.companyName,
        brandName: config.brandName,
      };
    }
  } catch {
    // Fallback to defaults if DB is unreachable
  }

  return (
    <DashboardShell user={user} companyBranding={companyBranding}>
      {children}
    </DashboardShell>
  );
}
