import { type NextRequest, NextResponse } from "next/server"
import { reportesService } from "@/app/lib/services/reportes-service"

export async function POST(request: NextRequest) {
  try {
    const { id, estado } = await request.json()

    if (!id || !estado) {
      return NextResponse.json({ error: "ID y estado son requeridos" }, { status: 400 })
    }

    const estadosPermitidos = ["nuevo", "sin_empezar", "en_proceso", "resuelto", "cerrado"]
    if (!estadosPermitidos.includes(estado)) {
      return NextResponse.json({ error: "Estado no válido" }, { status: 400 })
    }

    const result = await reportesService.actualizarEstadoReclamo(id, estado)

    if (!result.success) {
      return NextResponse.json({ error: result.error || "Error actualizando estado" }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("[v0] Error actualizando estado:", error)
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 })
  }
}
