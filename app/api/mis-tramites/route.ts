import { NextRequest, NextResponse } from "next/server"
import { createSupabaseServerClient } from "@/src/lib/supabase-server"

export async function GET(request: NextRequest) {
  try {
    const supabase = await createSupabaseServerClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 })
    }

    // Obtener persona del usuario
    const { data: persona } = await supabase
      .from("personas")
      .select("id")
      .eq("user_id", user.id)
      .single()

    if (!persona) {
      return NextResponse.json({ solicitudes: [] })
    }

    // Obtener solicitudes
    const { data, error } = await supabase
      .from("solicitudes")
      .select(
        `
        id,
        numero_expediente,
        categoria,
        estado,
        created_at,
        updated_at,
        documentos (
          id,
          codigo_documento,
          nombre_archivo,
          estado,
          created_at
        )
      `,
      )
      .eq("persona_id", persona.id)
      .order("created_at", { ascending: false })

    if (error) {
      console.error("Error cargando solicitudes:", error)
      return NextResponse.json({ error: "Error al cargar solicitudes" }, { status: 500 })
    }

    return NextResponse.json({ solicitudes: data || [] })
  } catch (error: any) {
    console.error("Error en GET /api/mis-tramites:", error)
    return NextResponse.json(
      { error: error.message || "Error interno del servidor" },
      { status: 500 },
    )
  }
}


