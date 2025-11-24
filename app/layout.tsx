import type { Metadata } from 'next'
import './globals.css'
import { AppProvider } from '@/contexts/app-context'
import { AuthProvider } from '@/contexts/auth-context'
import { HighLevelAuthProvider } from '@/contexts/highlevel-auth-context'

export const metadata: Metadata = {
  title: 'Service Task Pro - Field Task Management',
  description: 'Professional field service management dashboard',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          <HighLevelAuthProvider>
            <AppProvider>
              {children}
            </AppProvider>
          </HighLevelAuthProvider>
        </AuthProvider>
      </body>
    </html>
  )
}
