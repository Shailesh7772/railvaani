import type React from "react"
import Image from "next/image"
import type { Metadata } from "next"
import { GeistSans } from "geist/font/sans"
import { GeistMono } from "geist/font/mono"
import { Analytics } from "@vercel/analytics/next"
import { AuthProvider } from "@/lib/auth"
import { Suspense } from "react"
import LanguageSwitcher from "@/components/language-switcher"
import HeaderUser from "@/components/header-user"
import "./globals.css"
import Link from "next/link"

export const metadata: Metadata = {
  title: "RailVaani",
  description: "RailVaani – Multi-language railway announcements and information system",
  generator: "v0.app",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <body className={`font-sans ${GeistSans.variable} ${GeistMono.variable}`}>
        <AuthProvider>
        <header className="sticky top-0 z-50 w-full bg-white shadow-sm border-b border-gray-200">
          <div className="max-w-7xl mx-auto px-6 py-4">
            <div className="flex items-center justify-between">
              <Link href="/" className="flex items-center gap-3">
                <div className="relative h-12 w-12 rounded-full overflow-hidden shadow-lg">
                  <Image
                    src="/image.png"
                    alt="RailVaani logo"
                    fill
                    sizes="48px"
                    className="object-cover"
                    priority
                  />
                </div>
                <div className="flex flex-col">
                  <span className="text-2xl font-bold gradient-text">RailVaani</span>
                  <span className="text-sm text-gray-500">Railway Announcements</span>
                </div>
              </Link>
              
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center">
                    <svg className="w-5 h-5 text-gray-600" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                    </svg>
                  </div>

                  {/* Client language switcher */}
                  <span suppressHydrationWarning>
                    <LanguageSwitcher />
                  </span>
                </div>
                <HeaderUser />
              </div>
            </div>
          </div>
        </header>
        <Suspense fallback={<div>Loading...</div>}>
          {children}
        </Suspense>
        
        {/* Footer (minimal) */}
        <footer className="bg-white border-t border-gray-200 mt-16">
          <div className="max-w-7xl mx-auto px-6 py-8">
            <div className="flex items-center">
              <div className="relative h-8 w-8 rounded-full overflow-hidden">
                <Image
                  src="/image.png"
                  alt="RailVaani logo"
                  fill
                  sizes="32px"
                  className="object-cover"
                />
              </div>
              <span className="ml-3 text-lg font-semibold text-gray-700">RailVaani</span>
            </div>
          </div>
        </footer>
        
        <Analytics />
        </AuthProvider>
      </body>
    </html>
  )
}
