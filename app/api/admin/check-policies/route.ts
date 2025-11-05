import { NextResponse } from "next/server"
import { getSupabaseServiceRoleClient } from "@/lib/supabase"

export async function GET() {
  try {
    console.log("🔍 Verificando políticas de seguridad...")

    // Obtener el cliente de servicio
    const supabaseAdmin = getSupabaseServiceRoleClient()

    // Obtener el cliente normal
    const { supabase: supabaseNormal } = await import("@/lib/supabase")

    const tables = ["Cartilla", "Especialidades", "Red de Farmacias", "Base Geografica", "Afiliados"]
    const results: Record<string, any> = {}

    for (const table of tables) {
      console.log(`📋 Verificando tabla: ${table}`)

      try {
        // Verificar acceso normal
        const { data: normalData, error: normalError } = await supabaseNormal
          .from(table)
          .select("*", { count: "exact", head: true })

        // Verificar acceso admin
        const { data: adminData, error: adminError } = await supabaseAdmin
          .from(table)
          .select("*", { count: "exact", head: true })

        results[table] = {
          success: true,
          normalAccess: {
            success: !normalError,
            count: normalError ? 0 : (normalData as any)?.count || 0,
            error: normalError?.message,
          },
          adminAccess: {
            success: !adminError,
            count: adminError ? 0 : (adminData as any)?.count || 0,
            error: adminError?.message,
          },
        }
      } catch (err) {
        console.error(`❌ Error procesando tabla ${table}:`, err)
        results[table] = {
          success: false,
          error: err instanceof Error ? err.message : "Error desconocido",
        }
      }
    }

    return NextResponse.json({
      success: true,
      results,
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    console.error("❌ Error general en check-policies:", error)
    const errorMessage = error instanceof Error ? error.message : "Error desconocido"
    return NextResponse.json({ success: false, error: errorMessage }, { status: 500 })
  }
}
