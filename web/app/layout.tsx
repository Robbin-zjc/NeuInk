import type { Metadata } from "next";
import "./globals.css";
import { AppInitializer, PageRegistrar } from "@/components/AppInitializer";
import { AuthProvider } from "@/contexts/AuthContext";
import { AppProvider } from "@/contexts/AppContext";
import { LoginModalProvider } from "@/contexts/LoginModalContext";
import { PermissionProvider } from "@/contexts/PermissionContext";
import AppLayout from "@/components/layout/AppLayout";
import { QueryProvider } from "@/contexts/QueryContext";
import { LoginDialog } from "@/components/auth/LoginDialog";
import { Toaster } from "sonner";
import { TooltipProvider } from "@/components/ui/tooltip";

export const metadata: Metadata = {
  title: "论文管理系统",
  description: "专业的论文管理和阅读平台",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" suppressHydrationWarning className="h-full">
      <body className="h-full overflow-hidden">
        <TooltipProvider delayDuration={200}>
          <AppInitializer>
            <QueryProvider>
              <AuthProvider>
                <LoginModalProvider>
                  <AppProvider>
                    <PermissionProvider>
                      <PageRegistrar />
                      <AppLayout>
                        {children}
                        <LoginDialog />
                        <Toaster position="bottom-right" />
                      </AppLayout>
                    </PermissionProvider>
                  </AppProvider>
                </LoginModalProvider>
              </AuthProvider>
            </QueryProvider>
          </AppInitializer>
        </TooltipProvider>
      </body>
    </html>
  );
}