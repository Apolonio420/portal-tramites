import { type NextRequest, NextResponse } from "next/server"
import { supabase } from "@/lib/supabase"

export async function GET(request: NextRequest) {
  try {
    console.log("🔍 ===== TEST DIRECTO ESPECIALIDADES =====")

    // Test 1: Obtener el total de registros
    const { count: totalRegistros, error: countError } = await supabase
      .from("Cartilla")
      .select("*", { count: "exact", head: true })

    console.log("🔍 Total registros en Cartilla:", totalRegistros)

    // Test 2: Obtener TODAS las especialidades sin límite usando paginación
    let todasLasEspecialidades: any[] = []
    let desde = 0
    const tamañoPagina = 1000
    let hayMasRegistros = true

    while (hayMasRegistros) {
      console.log(`🔍 Obteniendo registros desde ${desde} hasta ${desde + tamañoPagina}`)

      const { data: paginaData, error: paginaError } = await supabase
        .from("Cartilla")
        .select("ESPECIALIDAD")
        .not("ESPECIALIDAD", "is", null)
        .range(desde, desde + tamañoPagina - 1)

      if (paginaError) {
        console.error("❌ Error en paginación:", paginaError)
        break
      }

      if (paginaData && paginaData.length > 0) {
        todasLasEspecialidades = todasLasEspecialidades.concat(paginaData)
        desde += tamañoPagina

        // Si obtuvimos menos registros que el tamaño de página, ya no hay más
        if (paginaData.length < tamañoPagina) {
          hayMasRegistros = false
        }
      } else {
        hayMasRegistros = false
      }

      // Límite de seguridad para evitar bucles infinitos
      if (desde > 20000) {
        console.log("🛑 Límite de seguridad alcanzado")
        break
      }
    }

    console.log("🔍 Total registros obtenidos con paginación:", todasLasEspecialidades.length)

    // Test 3: Crear Set de especialidades únicas de TODOS los registros
    const especialidadesUnicas = new Set()
    todasLasEspecialidades.forEach((item) => {
      if (item.ESPECIALIDAD && item.ESPECIALIDAD.trim()) {
        especialidadesUnicas.add(item.ESPECIALIDAD.trim())
      }
    })

    console.log("🔍 Especialidades únicas REALES:", especialidadesUnicas.size)

    // Test 4: Convertir a array y ordenar
    const especialidadesArray = Array.from(especialidadesUnicas).sort()
    console.log("🔍 TODAS las especialidades encontradas:", especialidadesArray)

    // Test 5: Contar frecuencia de cada especialidad
    const frecuenciaEspecialidades = {}
    todasLasEspecialidades.forEach((item) => {
      if (item.ESPECIALIDAD && item.ESPECIALIDAD.trim()) {
        const esp = item.ESPECIALIDAD.trim()
        frecuenciaEspecialidades[esp] = (frecuenciaEspecialidades[esp] || 0) + 1
      }
    })

    const top50PorFrecuencia = Object.entries(frecuenciaEspecialidades)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 50)

    console.log("🔍 Top 50 especialidades por frecuencia:", top50PorFrecuencia)

    return NextResponse.json({
      success: true,
      debug: {
        totalRegistrosCartilla: totalRegistros,
        registrosObtenidos: todasLasEspecialidades.length,
        especialidadesUnicas: especialidadesUnicas.size,
        paginasObtenidas: Math.ceil(todasLasEspecialidades.length / tamañoPagina),
      },
      estadisticas: {
        totalEspecialidades: especialidadesUnicas.size,
        todasLasEspecialidades: especialidadesArray,
        top50PorFrecuencia: top50PorFrecuencia,
        primeras20: especialidadesArray.slice(0, 20),
      },
      errors: {
        countError: countError?.message,
      },
    })
  } catch (error) {
    console.error("❌ Error en test directo:", error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Error desconocido",
      },
      { status: 500 },
    )
  }
}
