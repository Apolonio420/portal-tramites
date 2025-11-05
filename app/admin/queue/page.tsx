import { Metadata } from "next"
import { redirect } from "next/navigation"
import { getCurrentUser, isStaff } from "@/src/lib/supabase-server"
import AdminQueueClient from "./AdminQueueClient"

export const metadata: Metadata = {
  title: "Cola de Revisión - Admin OSPRERA",
  description: "Gestión de solicitudes pendientes y observadas",
}

export default async function AdminQueuePage() {
  const user = await getCurrentUser()
  if (!user) {
    redirect("/")
  }

  const staff = await isStaff()
  if (!staff) {
    redirect("/")
  }

  return <AdminQueueClient />
}
