import { NextRequest, NextResponse } from "next/server"
import { obtenerSignedUrl } from "@/src/lib/services/documentos-service"
import { getCurrentUser, isStaff } from "@/src/lib/supabase-server"

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 })
    }

    const staff = await isStaff()
    if (!staff) {
      return NextResponse.json({ error: "No autorizado" }, { status: 403 })
    }

    const resolvedParams = await params
    const documentoId = resolvedParams.id

    if (!documentoId) {
      return NextResponse.json({ error: "ID de documento requerido" }, { status: 400 })
    }

    const signedUrl = await obtenerSignedUrl(documentoId, 3600) // 1 hora de validez

    return NextResponse.json({ url: signedUrl }, { status: 200 })
  } catch (error: any) {
    console.error("Error en GET /api/documentos/:id/signed-url:", error)
    return NextResponse.json(
      { error: error.message || "Error interno del servidor" },
      { status: 500 },
    )
  }
}


