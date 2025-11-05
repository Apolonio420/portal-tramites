"use client"

import type React from "react"
import Image from "next/image"
import { Phone } from "lucide-react"
import { useRouter } from "next/navigation"
import { Footer } from "@/src/components/Footer"
import { cn } from "@/lib/utils"

interface LayoutProps {
  children: React.ReactNode
  className?: string
}

export function Layout({ children, className }: LayoutProps) {
  const router = useRouter()

  const handleLogoClick = (e: React.MouseEvent) => {
    e.preventDefault()
    router.push("/")
  }

  return (
    <div className={cn("min-h-screen flex flex-col", className)}>
      <header className="w-full" role="banner">
        {/* Logo Section */}
        <div className="bg-white border-b">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-3 sm:py-4">
            <div className="flex justify-center items-center">
              <button
                onClick={handleLogoClick}
                className="flex items-center focus:outline-none focus:ring-2 focus:ring-[#00613c] focus:ring-offset-2 rounded-md transition-all"
                aria-label="Ir al inicio"
              >
                <Image
                  src="/images/osprera-logo.png"
                  alt="OSPRERA - Obra Social del Personal Rural y Estibadores de la República Argentina"
                  width={350}
                  height={70}
                  className="h-12 sm:h-14 md:h-16 w-auto"
                  priority
                />
              </button>
            </div>
          </div>
        </div>

        {/* Contact Bar */}
        <div className="bg-[#ffd100] py-2 sm:py-3">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-center items-center">
              <a
                href="tel:08007778725"
                className="flex items-center text-[#00613c] font-bold hover:text-[#004a2d] transition-colors focus:outline-none focus:ring-2 focus:ring-[#00613c] focus:ring-offset-2 rounded-md px-2 py-1"
              >
                <Phone className="mr-2 h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
                <span className="text-sm sm:text-base">0800-77-RURAL (78725)</span>
              </a>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1" role="main">
        {children}
      </main>

      <Footer />
    </div>
  )
}


