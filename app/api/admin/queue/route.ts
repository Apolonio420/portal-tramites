import { NextRequest, NextResponse } from "next/server"
import { createSupabaseAdminClient, getCurrentUser, isStaff } from "@/src/lib/supabase-server"

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 })
    }

    const staff = await isStaff()
    if (!staff) {
      return NextResponse.json({ error: "No autorizado" }, { status: 403 })
    }

    const adminClient = await createSupabaseAdminClient()
    const { data, error } = await adminClient
      .from("solicitudes")
      .select(
        `
        id,
        numero_expediente,
        categoria,
        estado,
        observaciones,
        datos_adicionales,
        created_at,
        persona_id,
        personas (
          nombre,
          dni,
          email,
          telefono
        ),
        documentos (
          id,
          codigo_documento,
          nombre_archivo,
          estado
        )
      `,
      )
      .in("estado", ["pendiente", "observado"])
      .order("created_at", { ascending: false })

    if (error) {
      console.error("Error cargando solicitudes:", error)
      return NextResponse.json({ error: "Error al cargar solicitudes" }, { status: 500 })
    }

    return NextResponse.json({ solicitudes: data || [] })
  } catch (error: any) {
    console.error("Error en GET /api/admin/queue:", error)
    return NextResponse.json(
      { error: error.message || "Error interno del servidor" },
      { status: 500 },
    )
  }
}

