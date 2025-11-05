import { NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

// Función de normalización EXACTA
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

  // Usar las mismas variables que funcionan
  const supabaseUrl = process.env.SUPABASE_POSTGRES_URL_SUPABASE_URL
  const supabaseKey = process.env.SUPABASE_POSTGRES_URL_SUPABASE_ANON_KEY

  if (!supabaseUrl || !supabaseKey) {
    return NextResponse.json({ success: false, error: "Faltan variables de entorno" }, { status: 500 })
  }

  const supabase = createClient(supabaseUrl, supabaseKey)

  console.log(`🔍 DEBUG DETALLADO - Buscando: "${query}"`)

  try {
    // PASO 1: Obtener TODOS los datos
    const { data: allData, error } = await supabase.from("Base Geografica").select("*").range(0, 3651)

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 })
    }

    const normalizedQuery = normalize(query)
    console.log(`📝 Query normalizado: "${normalizedQuery}"`)

    // PASO 2: Análisis detallado de cada registro
    const analisisDetallado: any[] = []
    const coincidencias: any[] = []

    for (let i = 0; i < (allData?.length || 0); i++) {
      const item = allData![i]
      const localidad = (item.Localidad || "").toString()
      const localidadNorm = normalize(localidad)

      // Verificar si coincide
      const coincide = localidadNorm.includes(normalizedQuery)

      if (coincide || localidadNorm.includes("parana") || localidad.toLowerCase().includes("parana")) {
        const analisis = {
          indice: i,
          localidad_original: localidad,
          localidad_normalizada: localidadNorm,
          partido: item.Partido,
          provincia: item.Provincia,
          coincide_con_query: coincide,
          contiene_parana: localidadNorm.includes("parana"),
          razon_inclusion: coincide ? "coincide_con_query" : "contiene_parana",
          link_indec: item.LinkIndec,
        }

        analisisDetallado.push(analisis)

        if (coincide) {
          coincidencias.push({
            nombre: localidad,
            partido: item.Partido,
            provincia: item.Provincia,
            normalizado: localidadNorm,
          })
        }
      }
    }

    // PASO 3: Simular el filtrado de la API de localidades
    console.log(`🎯 Simulando filtrado de API de localidades...`)

    const filtradoSimulado = (allData || []).filter((item) => {
      const localidad = (item.Localidad || "").toString()
      const localidadNorm = normalize(localidad)

      // EXACTAMENTE la misma lógica que la API
      const matchesQuery = query === "*" || query.length < 2 || localidadNorm.includes(normalizedQuery)

      return matchesQuery
    })

    // PASO 4: Mapear resultados como la API
    const resultadosSimulados = filtradoSimulado
      .map((item) => {
        const localidad = item.Localidad || ""
        const partido = item.Partido || ""
        const localidadNorm = normalize(localidad)
        const partidoNorm = normalize(partido)

        const esCiudadGrande =
          localidadNorm === partidoNorm ||
          ["parana", "rosario", "cordoba"].some((ciudad) => localidadNorm.includes(ciudad))

        return {
          nombre: localidad,
          provincia: item.Provincia || "",
          partido: partido,
          tipo: esCiudadGrande ? "ciudad" : "localidad",
          normalizado: localidadNorm,
        }
      })
      .slice(0, 50)

    // PASO 5: Comparar con la API real
    console.log(`📊 Haciendo llamada a API real...`)
    let apiRealResultados: any = null
    try {
      const apiResponse = await fetch(
        `${request.url.split("/api/")[0]}/api/localidades/search?q=${encodeURIComponent(query)}`,
      )
      apiRealResultados = await apiResponse.json()
    } catch (e) {
      console.error("Error llamando API real:", e)
    }

    return NextResponse.json({
      success: true,
      query,
      normalizedQuery,
      totalRegistros: allData?.length || 0,

      // Análisis detallado
      analisisDetallado: analisisDetallado.slice(0, 10), // Primeros 10 para no saturar
      totalAnalizado: analisisDetallado.length,

      // Coincidencias encontradas
      coincidenciasDirectas: coincidencias,
      totalCoincidencias: coincidencias.length,

      // Simulación de la API
      filtradoSimulado: filtradoSimulado.length,
      resultadosSimulados: resultadosSimulados.slice(0, 10),

      // Comparación con API real
      apiReal: apiRealResultados,

      // Debug específico para Paraná
      debugParana: {
        busquedaExacta: allData
          ?.filter((item) => normalize(item.Localidad || "").includes("parana"))
          .map((item) => ({
            localidad: item.Localidad,
            partido: item.Partido,
            provincia: item.Provincia,
            normalizado: normalize(item.Localidad || ""),
          })),

        // Verificar si "Parana" exacto existe
        paranaExacto: allData?.find((item) => normalize(item.Localidad || "") === "parana"),
      },

      // Muestra de los primeros registros
      muestra: allData?.slice(0, 5).map((item) => ({
        localidad: item.Localidad,
        normalizado: normalize(item.Localidad || ""),
        partido: item.Partido,
        provincia: item.Provincia,
      })),
    })
  } catch (error) {
    console.error("❌ Error en debug detallado:", error)
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : "Error desconocido" },
      { status: 500 },
    )
  }
}
