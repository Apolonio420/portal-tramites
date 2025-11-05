import { Metadata } from "next"

export const metadata: Metadata = {
  title: "Mis Trámites - OSPRERA",
  description: "Consulte el estado de sus trámites y expedientes. Adjunte documentos faltantes para trámites observados.",
}

export default function MisTramitesLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return children
}


