import { Metadata } from "next"
import { redirect } from "next/navigation"

export const metadata: Metadata = {
  title: "Portal de Trámites - OSPRERA",
  description: "Gestione sus trámites de salud de forma online",
}

export default function HomePage() {
  redirect("/tramites")
}
