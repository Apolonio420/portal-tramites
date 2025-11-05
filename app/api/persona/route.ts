import { NextRequest, NextResponse } from "next/server"
import { createSupabaseServerClient, getCurrentUser } from "@/src/lib/supabase-server"

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 })
    }

    const supabase = await createSupabaseServerClient()
    const { data: persona, error } = await supabase
      .from("personas")
      .select("id, dni, nombre, apellido, telefono, email")
      .eq("user_id", user.id)
      .single()

    if (error || !persona) {
      return NextResponse.json({ persona: null })
    }

    return NextResponse.json({ persona })
  } catch (error: any) {
    console.error("Error en GET /api/persona:", error)
    return NextResponse.json(
      { error: error.message || "Error interno del servidor" },
      { status: 500 },
    )
  }
}


