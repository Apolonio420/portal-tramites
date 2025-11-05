import { type NextRequest, NextResponse } from "next/server"
import { getSupabaseClient } from "@/lib/supabase"

export async function GET(request: NextRequest) {
  try {
    const supabase = getSupabaseClient()

    console.log("🔍 Investigando farmacias de Necochea...")

    // 1. Buscar todas las farmacias que contengan "necochea" en cualquier campo
    const { data: farmaciasPorNombre, error: error1 } = await supabase
      .from("Red de Farmacias")
      .select("*")
      .or("Nombre.ilike.%necochea%,Zona.ilike.%necochea%,Region.ilike.%necochea%,Domicilio.ilike.%necochea%")

    console.log("📋 Farmacias con 'necochea' en cualquier campo:", farmaciasPorNombre?.length || 0)
    if (farmaciasPorNombre) {
      farmaciasPorNombre.forEach((f, i) => {
        console.log(`${i + 1}. ${f.Nombre} - Zona: ${f.Zona} - Region: ${f.Region} - Domicilio: ${f.Domicilio}`)
      })
    }

    // 2. Buscar todas las farmacias que contengan "quequen"
    const { data: farmaciasPorQuequen, error: error2 } = await supabase
      .from("Red de Farmacias")
      .select("*")
      .or("Nombre.ilike.%quequen%,Zona.ilike.%quequen%,Region.ilike.%quequen%,Domicilio.ilike.%quequen%")

    console.log("📋 Farmacias con 'quequen' en cualquier campo:", farmaciasPorQuequen?.length || 0)
    if (farmaciasPorQuequen) {
      farmaciasPorQuequen.forEach((f, i) => {
        console.log(`${i + 1}. ${f.Nombre} - Zona: ${f.Zona} - Region: ${f.Region} - Domicilio: ${f.Domicilio}`)
      })
    }

    // 3. Buscar farmacias en un rango de coordenadas aproximado de Necochea
    // Necochea está aproximadamente en -38.58, -58.72
    const { data: farmaciasPorCoordenadas, error: error3 } = await supabase
      .from("Red de Farmacias")
      .select("*")
      .gte("Latitud", -39.0)
      .lte("Latitud", -38.0)
      .gte("Longitud", -59.5)
      .lte("Longitud", -58.0)

    console.log("📋 Farmacias en rango de coordenadas de Necochea:", farmaciasPorCoordenadas?.length || 0)
    if (farmaciasPorCoordenadas) {
      farmaciasPorCoordenadas.forEach((f, i) => {
        console.log(`${i + 1}. ${f.Nombre} - Zona: ${f.Zona} - Lat: ${f.Latitud}, Lon: ${f.Longitud}`)
      })
    }

    // 4. Buscar todas las zonas únicas que contengan "necochea" o términos similares
    const { data: zonasUnicas, error: error4 } = await supabase
      .from("Red de Farmacias")
      .select("Zona")
      .not("Zona", "is", null)

    const zonasConNecochea = zonasUnicas
      ?.map((z) => z.Zona)
      .filter((zona) => zona && zona.toLowerCase().includes("necochea"))
      .filter((zona, index, arr) => arr.indexOf(zona) === index) // únicos

    console.log("📋 Zonas únicas que contienen 'necochea':", zonasConNecochea)

    // 5. Verificar estructura de la tabla
    const { data: sample, error: error5 } = await supabase.from("Red de Farmacias").select("*").limit(3)

    console.log("📋 Muestra de estructura de tabla:")
    if (sample) {
      sample.forEach((f, i) => {
        console.log(`${i + 1}. Columnas disponibles:`, Object.keys(f))
        console.log(`   Ejemplo: ${f.Nombre} - ${f.Zona} - ${f.Region}`)
      })
    }

    return NextResponse.json({
      success: true,
      debug: {
        farmaciasPorNombre: farmaciasPorNombre?.length || 0,
        farmaciasPorQuequen: farmaciasPorQuequen?.length || 0,
        farmaciasPorCoordenadas: farmaciasPorCoordenadas?.length || 0,
        zonasConNecochea: zonasConNecochea || [],
      },
      data: {
        farmaciasPorNombre: farmaciasPorNombre || [],
        farmaciasPorQuequen: farmaciasPorQuequen || [],
        farmaciasPorCoordenadas: farmaciasPorCoordenadas || [],
        sampleStructure: sample || [],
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
