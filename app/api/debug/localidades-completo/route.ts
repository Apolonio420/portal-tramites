import { NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

function normalize(text?: string | null) {
  return (text ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/gi, "")
    .trim()
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const query = searchParams.get("q") || "parana"

  const supabaseUrl = process.env.SUPABASE_POSTGRES_URL_SUPABASE_URL
  const supabaseKey = process.env.SUPABASE_POSTGRES_URL_SUPABASE_ANON_KEY

  if (!supabaseUrl || !supabaseKey) {
    return NextResponse.json({ success: false, error: "Faltan variables de entorno" }, { status: 500 })
  }

  const supabase = createClient(supabaseUrl, supabaseKey)

  try {
    console.log(`🔍 Obteniendo TODOS los registros en múltiples lotes...`)

    // Estrategia: Múltiples consultas para obtener TODOS los datos
    const allData: any[] = []
    const batchSize = 1000
    let batch = 0
    let hasMore = true

    while (hasMore && batch < 10) {
      // Máximo 10 lotes para evitar timeout
      const start = batch * batchSize
      const end = start + batchSize - 1

      console.log(`📦 Obteniendo lote ${batch + 1}: registros ${start}-${end}`)

      const { data, error } = await supabase.from("Base Geografica").select("*").range(start, end)

      if (error) {
        console.error(`❌ Error en lote ${batch}:`, error)
        break
      }

      if (!data || data.length === 0) {
        console.log(`✅ No hay más datos en lote ${batch}`)
        hasMore = false
        break
      }

      allData.push(...data)
      console.log(`📊 Lote ${batch + 1}: ${data.length} registros. Total acumulado: ${allData.length}`)

      batch++
      hasMore = data.length === batchSize // Si devuelve menos de 1000, es el último lote
    }

    console.log(`🎯 Total de registros obtenidos: ${allData.length}`)

    // Ahora buscar "parana" en TODOS los datos
    const normalizedQuery = normalize(query)
    const todasLasCoincidencias: any[] = []

    for (const item of allData) {
      const localidad = (item.Localidad || "").toString()
      const localidadNorm = normalize(localidad)

      if (localidadNorm.includes(normalizedQuery)) {
        todasLasCoincidencias.push({
          localidad: localidad,
          partido: item.Partido,
          provincia: item.Provincia,
          normalizado: localidadNorm,
          link_indec: item.LinkIndec,
          region_macro: item["Region Macro"],
          region_micro: item["Region Micro"],
        })
      }
    }

    // Ordenar por relevancia
    todasLasCoincidencias.sort((a, b) => {
      // Prioridad 1: Coincidencia exacta
      if (a.normalizado === normalizedQuery && b.normalizado !== normalizedQuery) return -1
      if (b.normalizado === normalizedQuery && a.normalizado !== normalizedQuery) return 1

      // Prioridad 2: Empieza con el término
      const aStartsWith = a.normalizado.startsWith(normalizedQuery)
      const bStartsWith = b.normalizado.startsWith(normalizedQuery)
      if (aStartsWith && !bStartsWith) return -1
      if (bStartsWith && !aStartsWith) return 1

      // Prioridad 3: Alfabético
      return a.localidad.localeCompare(b.localidad)
    })

    // Análisis por provincia
    const porProvincia = new Map<string, number>()
    todasLasCoincidencias.forEach((item) => {
      const provincia = item.provincia || "SIN PROVINCIA"
      porProvincia.set(provincia, (porProvincia.get(provincia) || 0) + 1)
    })

    return NextResponse.json({
      success: true,
      query,
      normalizedQuery,
      totalRegistrosObtenidos: allData.length,
      lotesProcesados: batch,

      // Todas las coincidencias encontradas
      todasLasCoincidencias,
      totalCoincidencias: todasLasCoincidencias.length,

      // Análisis por provincia
      distribucionPorProvincia: Array.from(porProvincia.entries()).map(([provincia, count]) => ({
        provincia,
        count,
      })),

      // Los primeros 5 resultados más relevantes
      mejoresResultados: todasLasCoincidencias.slice(0, 5),

      // Verificación específica de "Parana" exacto
      paranaExacto: todasLasCoincidencias.find((item) => item.normalizado === "parana"),

      // Estadísticas de los lotes
      estadisticasLotes: Array.from({ length: batch }, (_, i) => ({
        lote: i + 1,
        rango: `${i * batchSize}-${(i + 1) * batchSize - 1}`,
        registros: i < batch - 1 ? batchSize : allData.length - i * batchSize,
      })),
    })
  } catch (error) {
    console.error("❌ Error en debug completo:", error)
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : "Error desconocido" },
      { status: 500 },
    )
  }
}
