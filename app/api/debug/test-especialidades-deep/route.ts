import { type NextRequest, NextResponse } from "next/server"
import { supabase } from "@/lib/supabase"

export async function GET(request: NextRequest) {
  try {
    console.log("🔍 ===== TEST PROFUNDO ESPECIALIDADES =====")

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
    let paginasObtenidas = 0

    while (hayMasRegistros && paginasObtenidas < 20) {
      // Límite de seguridad
      console.log(
        `🔍 Obteniendo página ${paginasObtenidas + 1}, registros desde ${desde} hasta ${desde + tamañoPagina - 1}`,
      )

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
        console.log(`✅ Página ${paginasObtenidas + 1}: ${paginaData.length} registros obtenidos`)

        desde += tamañoPagina
        paginasObtenidas++

        // Si obtuvimos menos registros que el tamaño de página, ya no hay más
        if (paginaData.length < tamañoPagina) {
          console.log("🏁 Última página alcanzada")
          hayMasRegistros = false
        }
      } else {
        console.log("🏁 No hay más registros")
        hayMasRegistros = false
      }
    }

    console.log("🔍 Total registros obtenidos con paginación:", todasLasEspecialidades.length)
    console.log("🔍 Páginas obtenidas:", paginasObtenidas)

    // Test 3: Crear Set de especialidades únicas de TODOS los registros
    const especialidadesUnicas = new Set<string>()
    todasLasEspecialidades.forEach((item) => {
      if (item.ESPECIALIDAD && typeof item.ESPECIALIDAD === "string" && item.ESPECIALIDAD.trim()) {
        especialidadesUnicas.add(item.ESPECIALIDAD.trim())
      }
    })

    console.log("🔍 Especialidades únicas REALES:", especialidadesUnicas.size)

    // Test 4: Convertir a array y ordenar
    const especialidadesArray = Array.from(especialidadesUnicas).sort()
    console.log("🔍 TODAS las especialidades encontradas:", especialidadesArray)

    // Test 5: Contar frecuencia de cada especialidad
    const frecuenciaEspecialidades: Record<string, number> = {}
    todasLasEspecialidades.forEach((item) => {
      if (item.ESPECIALIDAD && typeof item.ESPECIALIDAD === "string" && item.ESPECIALIDAD.trim()) {
        const esp = item.ESPECIALIDAD.trim()
        frecuenciaEspecialidades[esp] = (frecuenciaEspecialidades[esp] || 0) + 1
      }
    })

    const especialidadesPorFrecuencia = Object.entries(frecuenciaEspecialidades).sort(
      ([, a], [, b]) => (b as number) - (a as number),
    )

    console.log("🔍 Especialidades por frecuencia:", especialidadesPorFrecuencia)

    // Test 6: Buscar especialidades específicas que podrían estar faltando
    const especialidadesBuscadas = [
      "PEDIATRIA",
      "Pediatria",
      "pediatria",
      "MEDICINA INTERNA",
      "Medicina Interna",
      "medicina interna",
      "CIRUGIA GENERAL",
      "Cirugia General",
      "cirugia general",
      "PSIQUIATRIA",
      "Psiquiatria",
      "psiquiatria",
      "RADIOLOGIA",
      "Radiologia",
      "radiologia",
      "LABORATORIO",
      "Laboratorio",
      "laboratorio",
      "KINESIOLOGIA",
      "Kinesiologia",
      "kinesiologia",
      "ODONTOLOGIA",
      "Odontologia",
      "odontologia",
      "PSICOLOGIA",
      "Psicologia",
      "psicologia",
      "FONOAUDIOLOGIA",
      "Fonoaudiologia",
      "fonoaudiologia",
    ]

    const especialidadesEncontradas: Record<string, number> = {}
    especialidadesBuscadas.forEach((esp) => {
      const count = frecuenciaEspecialidades[esp] || 0
      if (count > 0) {
        especialidadesEncontradas[esp] = count
      }
    })

    return NextResponse.json({
      success: true,
      debug: {
        totalRegistrosCartilla: totalRegistros,
        registrosObtenidos: todasLasEspecialidades.length,
        especialidadesUnicas: especialidadesUnicas.size,
        paginasObtenidas: paginasObtenidas,
        tamañoPaginaUsado: tamañoPagina,
        porcentajeObtenido: totalRegistros ? Math.round((todasLasEspecialidades.length / totalRegistros) * 100) : 0,
      },
      estadisticas: {
        totalEspecialidades: especialidadesUnicas.size,
        todasLasEspecialidades: especialidadesArray,
        especialidadesPorFrecuencia: especialidadesPorFrecuencia,
        especialidadesEncontradas: especialidadesEncontradas,
        primeras20: especialidadesArray.slice(0, 20),
        ultimas20: especialidadesArray.slice(-20),
      },
      errors: {
        countError: countError?.message,
      },
    })
  } catch (error) {
    console.error("❌ Error en test profundo:", error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Error desconocido",
        stack: error instanceof Error ? error.stack : undefined,
      },
      { status: 500 },
    )
  }
}
