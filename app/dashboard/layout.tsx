import { AppHeader } from "@/components/layout/app-header"
import { Toaster } from "@/components/ui/sonner"

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="flex min-h-screen w-full flex-col bg-slate-50 font-sans">
      <AppHeader />
      <main className="flex-1 p-4 md:p-6 lg:p-8">
        {children}
      </main>
      <Toaster />
    </div>
  )
}