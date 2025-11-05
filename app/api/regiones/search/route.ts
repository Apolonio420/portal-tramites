import { NextResponse } from "next/server"
import { supabase } from "@/lib/supabase"

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const query = searchParams.get("q") || ""

    // Si la consulta es muy corta, devolver vacío
    if (query.length < 2 && query !== "*") {
      return NextResponse.json({ success: true, regiones: [] })
    }

    console.log("🔍 API Regiones/Provincias - Parámetros recibidos:", { query })

    // Función para normalizar texto
    const normalizeText = (text: string): string => {
      return text
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "") // Quitar acentos
        .replace(/[^a-z0-9\s]/g, "") // Quitar caracteres especiales pero mantener espacios
        .replace(/\s+/g, " ") // Normalizar espacios
        .trim()
    }

    const normalizedQuery = normalizeText(query)
    console.log("🔍 Query normalizado:", normalizedQuery)

    // Obtener datos de MÚLTIPLES rangos para cubrir todas las provincias
    const todosLosDatos = []
    const rangos = [
      [0, 999], // Buenos Aires
      [1000, 1999], // Catamarca, Chaco
      [2000, 2999], // Jujuy
      [3000, 3651], // San Luis, Santa Cruz, Santa Fe
    ]

    for (const [inicio, fin] of rangos) {
      const { data, error } = await supabase.from("Base Geografica").select("*").range(inicio, fin)

      if (!error && data) {
        todosLosDatos.push(...data)
      }
    }

    console.log("🏙️ Total de registros obtenidos de todos los rangos:", todosLosDatos.length)

    // Procesar y agrupar regiones Y provincias
    const regionesMap = new Map<string, any>()
    const provinciasMap = new Map<string, any>()

    // Función para verificar coincidencias más flexible
    const matchesQuery = (text: string, query: string): boolean => {
      if (!text || !query) return false

      const normalizedText = normalizeText(text)
      const normalizedQuery = normalizeText(query)

      return (
        normalizedText.includes(normalizedQuery) ||
        normalizedQuery.includes(normalizedText) ||
        text.toLowerCase().includes(query.toLowerCase()) ||
        query.toLowerCase().includes(text.toLowerCase())
      )
    }

    todosLosDatos.forEach((item) => {
      const regionMacro = item["Region Macro"]
      const regionMicro = item["Region Micro"]
      const provincia = item["Provincia"]

      // Procesar Provincias PRIMERO (más importante)
      if (provincia && provincia.trim() !== "" && provincia !== "EMPTY") {
        if (query === "*" || matchesQuery(provincia, query)) {
          const key = `provincia_${provincia}`
          if (!provinciasMap.has(key)) {
            provinciasMap.set(key, {
              id: key,
              nombre: provincia,
              tipo: "provincia",
              localidades_count: 0,
            })
          }
          provinciasMap.get(key).localidades_count++
        }
      }

      // Procesar Region Macro
      if (regionMacro && regionMacro.trim() !== "" && regionMacro !== "EMPTY" && regionMacro !== "SIN CLASIFICAR") {
        if (query === "*" || matchesQuery(regionMacro, query)) {
          const key = `macro_${regionMacro}`
          if (!regionesMap.has(key)) {
            regionesMap.set(key, {
              id: key,
              nombre: regionMacro,
              tipo: "region_macro",
              localidades_count: 0,
            })
          }
          regionesMap.get(key).localidades_count++
        }
      }

      // Procesar Region Micro
      if (regionMicro && regionMicro.trim() !== "" && regionMicro !== "EMPTY" && regionMicro !== "SIN CLASIFICAR") {
        if (query === "*" || matchesQuery(regionMicro, query)) {
          const key = `micro_${regionMicro}`
          if (!regionesMap.has(key)) {
            regionesMap.set(key, {
              id: key,
              nombre: regionMicro,
              tipo: "region_micro",
              localidades_count: 0,
            })
          }
          regionesMap.get(key).localidades_count++
        }
      }
    })

    // Combinar regiones y provincias
    const resultados = [...Array.from(provinciasMap.values()), ...Array.from(regionesMap.values())]
      .sort((a, b) => {
        // Primero por tipo (provincias, luego regiones macro, luego micro)
        const tipoOrder = { provincia: 1, region_macro: 2, region_micro: 3 }
        if (a.tipo !== b.tipo) {
          return tipoOrder[a.tipo] - tipoOrder[b.tipo]
        }
        // Luego por nombre
        return a.nombre.localeCompare(b.nombre)
      })
      .slice(0, 50) // Solo limitar los RESULTADOS finales

    console.log("🎯 Regiones/Provincias encontradas:", resultados.length)
    if (resultados.length > 0) {
      console.log(
        "📝 Primeras 3:",
        resultados.slice(0, 3).map((r) => `${r.nombre} (${r.tipo})`),
      )
    }

    return NextResponse.json({
      success: true,
      regiones: resultados,
      total: resultados.length,
      query: query,
      debug: {
        tablaUsada: "Base Geografica",
        totalRegistrosProcesados: todosLosDatos.length,
        provincias: resultados.filter((r) => r.tipo === "provincia").length,
        regionesMacro: resultados.filter((r) => r.tipo === "region_macro").length,
        regionesMicro: resultados.filter((r) => r.tipo === "region_micro").length,
        normalizedQuery: normalizedQuery,
        rangosUsados: rangos.length,
      },
    })
  } catch (error) {
    console.error("❌ Error general en búsqueda de regiones/provincias:", error)
    return NextResponse.json(
      {
        success: false,
        regiones: [],
        error: error instanceof Error ? error.message : "Error desconocido",
        debug: {
          message: "Error en API de regiones/provincias",
          originalError: error,
        },
      },
      { status: 500 },
    )
  }
}
