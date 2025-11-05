import { type NextRequest, NextResponse } from "next/server"
// NO importes actions aquí arriba si usan `supabase` globalmente

export async function GET(request: NextRequest) {
  try {
    // Importa las actions AQUÍ DENTRO para asegurar que `supabase`
    // (importado por las actions) se resuelva en runtime.
    const { verificarAutenticacion } = await import("@/app/actions/auth-actions")
    const { verificarDatosValidados } = await import("@/app/actions/validation-actions")

    const usuario = await verificarAutenticacion()

    if (!usuario) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 })
    }

    const validado = await verificarDatosValidados(usuario.dni)

    return NextResponse.json({
      validated: validado,
      dni: usuario.dni,
    })
  } catch (error) {
    console.error("Error en /api/auth/check-validation:", error)
    const errorMessage = error instanceof Error ? error.message : "Error interno del servidor"
    // Devuelve el mensaje de error para más claridad en el cliente si es necesario
    return NextResponse.json({ error: "Error interno verificando validación", details: errorMessage }, { status: 500 })
  }
}
