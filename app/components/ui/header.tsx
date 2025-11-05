"use client"

import type React from "react"

import Image from "next/image"
import { Phone } from "lucide-react"
import { useRouter } from "next/navigation"

export function Header() {
  const router = useRouter()

  const handleLogoClick = (e: React.MouseEvent) => {
    e.preventDefault()
    router.push("/")
  }

  return (
    <header className="w-full">
      <div className="bg-white border-b">
        <div className="container mx-auto px-4 py-3 flex justify-center items-center">
          <button onClick={handleLogoClick} className="flex items-center">
            <Image
              src="/images/osprera-logo.png"
              alt="OSPRERA - Obra Social del Personal Rural y Estibadores de la República Argentina"
              width={350}
              height={70}
              className="h-14 w-auto"
              priority
            />
          </button>
        </div>
      </div>
      <div className="bg-[#ffd100] py-2">
        <div className="container mx-auto px-4 flex justify-center items-center">
          <div className="flex items-center text-[#00613c] font-bold">
            <Phone className="mr-2 h-5 w-5" />
            <span>0800-77-RURAL (78725)</span>
          </div>
        </div>
      </div>
    </header>
  )
}
