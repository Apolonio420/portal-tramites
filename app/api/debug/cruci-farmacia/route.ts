import { type NextRequest, NextResponse } from "next/server"
import { getSupabaseClient } from "@/lib/supabase"

export async function GET(request: NextRequest) {
  try {
    const supabase = getSupabaseClient()

    console.log("🔍 Investigando farmacia CRUCI específicamente...")

    // 1. Buscar CRUCI directamente
    const { data: cruciDirecto, error: error1 } = await supabase
      .from("Red de Farmacias")
      .select("*")
      .ilike("Nombre", "%cruci%")

    console.log("📋 Búsqueda directa de CRUCI:", cruciDirecto?.length || 0)
    if (cruciDirecto) {
      cruciDirecto.forEach((f, i) => {
        console.log(`${i + 1}. ${f.Nombre} - Zona: ${f.Zona} - Código: ${f.Cod}`)
      })
    }

    // 2. Buscar por código específico
    const { data: cruciPorCodigo, error: error2 } = await supabase.from("Red de Farmacias").select("*").eq("Cod", 96672)

    console.log("📋 Búsqueda por código 96672:", cruciPorCodigo?.length || 0)
    if (cruciPorCodigo) {
      cruciPorCodigo.forEach((f, i) => {
        console.log(`${i + 1}. ${f.Nombre} - Zona: ${f.Zona} - Código: ${f.Cod}`)
      })
    }

    // 3. Simular la búsqueda que está fallando
    console.log("🔍 Simulando búsqueda que está fallando...")

    const { data: simulacionBusqueda, error: error3 } = await supabase
      .from("Red de Farmacias")
      .select("Region, Zona, Cod, Nombre, Domicilio, Latitud, Longitud")
      .ilike("Nombre", "%a%") // Buscar nombres que contengan 'a'
      .or("Zona.ilike.%necochea%,Region.ilike.%necochea%")
      .limit(100)
      .order("Nombre")

    console.log("📋 Simulación de búsqueda con 'a' y zona necochea:", simulacionBusqueda?.length || 0)
    const farmaciasCruci = simulacionBusqueda?.filter((f) => f.Nombre?.toLowerCase().includes("cruci"))
    console.log("📋 CRUCI en simulación:", farmaciasCruci?.length || 0)

    // 4. Buscar todas las farmacias de Necochea sin filtro de nombre
    const { data: todasNecochea, error: error4 } = await supabase
      .from("Red de Farmacias")
      .select("Region, Zona, Cod, Nombre, Domicilio, Latitud, Longitud")
      .or("Zona.ilike.%necochea%,Region.ilike.%necochea%")
      .order("Nombre")

    console.log("📋 Todas las farmacias de Necochea (sin filtro nombre):", todasNecochea?.length || 0)
    if (todasNecochea) {
      todasNecochea.forEach((f, i) => {
        console.log(`${i + 1}. ${f.Nombre} - ¿Contiene 'a'? ${f.Nombre?.toLowerCase().includes("a") ? "SÍ" : "NO"}`)
      })
    }

    return NextResponse.json({
      success: true,
      debug: {
        cruciDirecto: cruciDirecto?.length || 0,
        cruciPorCodigo: cruciPorCodigo?.length || 0,
        simulacionBusqueda: simulacionBusqueda?.length || 0,
        cruciEnSimulacion: farmaciasCruci?.length || 0,
        todasNecochea: todasNecochea?.length || 0,
      },
      data: {
        cruciDirecto: cruciDirecto || [],
        cruciPorCodigo: cruciPorCodigo || [],
        simulacionBusqueda: simulacionBusqueda || [],
        todasNecochea: todasNecochea || [],
      },
    })
  } catch (error) {
    console.error("❌ Error en debug:", error)
    return NextResponse.json(
      {
        error: "Error en debug",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}
