import type { Metadata } from "next";
import "./globals.css";
import Sidebar from "@/components/Sidebar";
import AutoBackup from "@/components/AutoBackup";
import AuthGate from "@/components/AuthGate";
import CloseButton from "@/components/CloseButton";
import MainLayoutWrapper from "@/components/MainLayoutWrapper";
import prisma from "@/lib/prisma";

export async function generateMetadata(): Promise<Metadata> {
  let businessName = "FINLEDGER";
  try {
    const setting = await prisma.settings.findUnique({ where: { key: 'businessName' } });
    if (setting && setting.value) businessName = setting.value;
  } catch (error) {}
  
  return {
    title: `${businessName} - Money Lending`,
    description: "Money Lending & Customer Ledger Management System",
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  let businessName = "FINLEDGER";
  try {
    const setting = await prisma.settings.findUnique({ where: { key: 'businessName' } });
    if (setting && setting.value) businessName = setting.value;
  } catch (error) {}
  return (
    <html lang="en">
      <body className="font-sans antialiased text-slate-900">
            <div className="flex flex-col h-screen bg-slate-50 overflow-hidden">
                <AuthGate>
                    <AutoBackup />
                    <Sidebar initialBusinessName={businessName} />
                    <CloseButton />
                    <MainLayoutWrapper>
                        {children}
                    </MainLayoutWrapper>
                </AuthGate>
            </div>
      </body>
    </html>
  );
}
