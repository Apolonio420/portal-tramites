import { NextResponse } from "next/server"
import { supabase } from "@/lib/supabase"
import { sanitizeSearchParam } from "@/app/lib/utils/sanitization"

// Función para normalizar nombres de CABA
function normalizeCABA(text: string): string[] {
  const normalized = text.toLowerCase().trim()

  const cabaVariations = [
    "caba",
    "ciudad autonoma de buenos aires",
    "ciudad autónoma de buenos aires",
    "capital federal",
    "c.a.b.a.",
    "c.a.b.a",
    "ciudad de buenos aires",
  ]

  // Si el texto contiene alguna variación de CABA, devolver todas las variaciones
  if (cabaVariations.some((variation) => normalized.includes(variation))) {
    return cabaVariations
  }

  return [normalized]
}

// Función de normalización mejorada
const normalizeText = (text: string): string => {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/gi, "")
    .trim()
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const query = sanitizeSearchParam(searchParams.get("q") || "")
    const provincia = sanitizeSearchParam(searchParams.get("provincia") || "")
    const especialidad = sanitizeSearchParam(searchParams.get("especialidad") || "")
    const prestador = sanitizeSearchParam(searchParams.get("prestador") || "")
    const region = sanitizeSearchParam(searchParams.get("region") || "")

    console.log("🔍 API Localidades - Parámetros:", {
      query,
      provincia,
      especialidad,
      prestador,
      region,
    })

    const localidadesConEspecialidad: Set<string> = new Set()

    // Si hay especialidad seleccionada, obtener localidades que tienen esa especialidad
    if (especialidad) {
      console.log(`🔍 Buscando localidades con especialidad: ${especialidad}`)

      let cartillaQuery = supabase
        .from("Cartilla")
        .select("LOCALIDAD, NOMBRE_COMPLETO, ESPECIALIDAD, PROVINCIA")
        .ilike("ESPECIALIDAD", `%${especialidad}%`)
        .not("LOCALIDAD", "is", null)

      // Apply CABA normalization for provincia filter
      const provinciaFiltro = provincia || region
      if (provinciaFiltro) {
        const provinciaVariations = normalizeCABA(provinciaFiltro)
        console.log("🔍 LocalidadSearch - Variaciones de provincia:", provinciaVariations)

        if (provinciaVariations.length > 1) {
          // Es CABA, buscar en todas las variaciones
          const provinciaConditions = provinciaVariations.map((variation) => `PROVINCIA.ilike.%${variation}%`).join(",")
          cartillaQuery = cartillaQuery.or(provinciaConditions)
        } else {
          cartillaQuery = cartillaQuery.ilike("PROVINCIA", `%${provinciaFiltro}%`)
        }
      }

      const { data: prestadoresData, error: prestadoresError } = await cartillaQuery

      console.log(`🔍 Cartilla query - Especialidad: "${especialidad}", Provincia: "${provinciaFiltro}"`)

      if (prestadoresError) {
        console.error("❌ Error al buscar prestadores por especialidad:", prestadoresError)
        return NextResponse.json(
          {
            success: false,
            localidades: [],
            error: `Error en Cartilla: ${prestadoresError.message}`,
          },
          { status: 500 },
        )
      }

      if (prestadoresData) {
        console.log(`📋 Prestadores encontrados en Cartilla: ${prestadoresData.length}`)

        prestadoresData.slice(0, 10).forEach((item, index) => {
          console.log(`📍 Prestador ${index + 1}: "${item.NOMBRE_COMPLETO}" en "${item.LOCALIDAD}" (${item.PROVINCIA})`)
        })

        prestadoresData.forEach((item) => {
          if (item.LOCALIDAD) {
            const normalizedLocalidad = normalizeText(item.LOCALIDAD)
            localidadesConEspecialidad.add(normalizedLocalidad)
          }
        })

        console.log(`✅ Encontradas ${localidadesConEspecialidad.size} localidades únicas con ${especialidad}`)
        console.log(`🔍 Primeras 10 localidades normalizadas:`, Array.from(localidadesConEspecialidad).slice(0, 10))
      } else {
        console.log("⚠️ No se encontraron prestadores en Cartilla")
      }
    }

    const normalizedQuery = normalizeText(query)
    console.log(`🔍 Buscando: "${query}" (normalizado: "${normalizedQuery}")`)

    // PASO 1: Buscar primero en Red de Farmacias (más específico)
    console.log("🏥 Buscando en Red de Farmacias...")
    const { data: farmaciaData, error: farmaciaError } = await supabase
      .from("Red Farmacias")
      .select("Zona, Region")
      .or(`Zona.ilike.%${query}%,Region.ilike.%${query}%`)
      .limit(100)

    let localidadesDeFarmacias: any[] = []
    if (!farmaciaError && farmaciaData) {
      // Crear localidades únicas de farmacias
      const zonasUnicas = new Set<string>()
      farmaciaData.forEach((item) => {
        if (item.Zona) zonasUnicas.add(item.Zona)
        if (item.Region) zonasUnicas.add(item.Region)
      })

      localidadesDeFarmacias = Array.from(zonasUnicas)
        .filter((zona) => {
          const matchesQuery = normalizeText(zona).includes(normalizedQuery)
          const matchesEspecialidad = !especialidad || localidadesConEspecialidad.has(normalizeText(zona))
          return matchesQuery && matchesEspecialidad
        })
        .map((zona) => ({
          id: `farmacia-${Math.random()}`,
          nombre: zona,
          provincia: "BUENOS AIRES", // Asumir Buenos Aires para farmacias
          partido: zona,
          region_macro: "BUENOS AIRES",
          region_micro: zona,
          fuente: "red_farmacias",
          tipo: "localidad" as const,
          prioridad: 2000, // Alta prioridad para farmacias
        }))
    }

    console.log(`🏥 Localidades de farmacias encontradas: ${localidadesDeFarmacias.length}`)

    // PASO 2: Buscar en Base Geográfica con búsqueda flexible
    console.log("🌍 Buscando en Base Geográfica...")

    let baseGeoQuery = supabase.from("Base Geografica").select("*").limit(2000)

    // Apply CABA normalization for provincia filter
    const provinciaFiltro = provincia || region
    if (provinciaFiltro) {
      const provinciaVariations = normalizeCABA(provinciaFiltro)
      console.log("🔍 Base Geografica - Variaciones de provincia:", provinciaVariations)

      if (provinciaVariations.length > 1) {
        // Es CABA, buscar en todas las variaciones
        const provinciaConditions = provinciaVariations.map((variation) => `Provincia.ilike.%${variation}%`).join(",")
        baseGeoQuery = baseGeoQuery.or(provinciaConditions)
      } else {
        baseGeoQuery = baseGeoQuery.ilike("Provincia", `%${provinciaFiltro}%`)
      }
    }

    const { data: allData, error: geoError } = await baseGeoQuery

    if (geoError) {
      console.error("❌ Error al consultar Base Geográfica:", geoError)
      return NextResponse.json(
        {
          success: false,
          localidades: [],
          error: `Error en Base Geográfica: ${geoError.message}`,
        },
        { status: 500 },
      )
    }

    if (!allData) {
      console.log("⚠️ No se encontraron datos en Base Geográfica")
      return NextResponse.json({
        success: true,
        localidades: localidadesDeFarmacias.map(({ prioridad, ...rest }) => rest),
        total: localidadesDeFarmacias.length,
        query: query,
        filters: { provincia, especialidad, prestador, region },
      })
    }

    console.log(`🌍 Total registros geográficos obtenidos: ${allData.length}`)

    allData.slice(0, 10).forEach((item, index) => {
      console.log(`🌍 Geo ${index + 1}: "${item.Localidad}" (${item.Provincia})`)
    })

    let matchedByQuery = 0
    let matchedByProvincia = 0
    let matchedByEspecialidad = 0
    let finalMatches = 0

    // Filtrar con búsqueda flexible (incluye palabras parciales)
    const localidadesGeograficas = allData
      .filter((item) => {
        const localidad = (item.Localidad || "").toString()
        const partido = (item.Partido || "").toString()
        const itemProvincia = (item.Provincia || "").toString()

        const localidadNorm = normalizeText(localidad)
        const partidoNorm = normalizeText(partido)

        // Búsqueda flexible: si busco "necochea", encuentra "necochea - quequen"
        const matchesQuery =
          query === "*" ||
          query.length < 2 ||
          localidadNorm.includes(normalizedQuery) ||
          partidoNorm.includes(normalizedQuery) ||
          localidad
            .toLowerCase()
            .split(/[\s-]+/)
            .some((word) => normalizeText(word).includes(normalizedQuery))

        if (matchesQuery) matchedByQuery++

        if (!matchesQuery) return false

        // but keeping it for additional validation
        if (provinciaFiltro) {
          const provinciaVariations = normalizeCABA(provinciaFiltro)
          const matchesProvincia = provinciaVariations.some((variation) =>
            normalizeText(itemProvincia).includes(normalizeText(variation)),
          )
          if (!matchesProvincia) {
            return false
          }
        }

        matchedByProvincia++

        if (especialidad && !localidadesConEspecialidad.has(localidadNorm)) {
          if (
            localidadNorm.includes("tandil") ||
            localidadNorm.includes("necochea") ||
            localidadNorm.includes("bahia")
          ) {
            console.log(
              `🚫 Especialidad mismatch: "${localidad}" (normalizado: "${localidadNorm}") - no está en Set de especialidades`,
            )
          }
          return false
        }

        matchedByEspecialidad++
        finalMatches++

        return true
      })
      .map((item) => {
        const localidad = item.Localidad || ""
        const partido = item.Partido || ""
        const localidadNorm = normalizeText(localidad)

        // Determinar prioridad
        let prioridad = 1000
        if (localidadNorm === normalizedQuery) {
          prioridad = 1500
        } else if (localidadNorm.startsWith(normalizedQuery)) {
          prioridad = 1300
        } else if (
          localidad
            .toLowerCase()
            .split(/[\s-]+/)
            .some((word) => normalizeText(word) === normalizedQuery)
        ) {
          prioridad = 1200 // Para casos como "Necochea - Quequen" cuando busco "necochea"
        }

        return {
          id: item.LinkIndec || `geo-${Math.random()}`,
          nombre: localidad,
          provincia: item.Provincia || "",
          partido: partido,
          region_macro: item["Region Macro"] || "",
          region_micro: item["Region Micro"] || "",
          fuente: "base_geografica",
          tipo: "localidad" as const,
          prioridad,
        }
      })

    console.log(`📊 Estadísticas de filtrado:`)
    console.log(`   - Coincidencias por query: ${matchedByQuery}`)
    console.log(`   - Coincidencias por provincia: ${matchedByProvincia}`)
    console.log(`   - Coincidencias por especialidad: ${matchedByEspecialidad}`)
    console.log(`   - Matches finales: ${finalMatches}`)

    console.log(`🌍 Localidades geográficas encontradas: ${localidadesGeograficas.length}`)

    // PASO 3: Combinar y ordenar resultados
    const todasLasLocalidades = [...localidadesDeFarmacias, ...localidadesGeograficas]
      .sort((a, b) => b.prioridad - a.prioridad)
      .slice(0, 50)

    console.log("🎯 Resultados finales combinados:", todasLasLocalidades.length)
    if (especialidad) {
      console.log(`🔍 Filtrado por especialidad ${especialidad}: ${todasLasLocalidades.length} localidades`)
    }
    todasLasLocalidades.slice(0, 5).forEach((l, i) => {
      console.log(`${i + 1}. ${l.nombre} (${l.fuente}) - ${l.provincia}`)
    })

    return NextResponse.json({
      success: true,
      localidades: todasLasLocalidades.map(({ prioridad, ...rest }) => rest),
      total: todasLasLocalidades.length,
      query: query,
      filters: { provincia, especialidad, prestador, region },
      debug: {
        farmaciaResults: localidadesDeFarmacias.length,
        geograficaResults: localidadesGeograficas.length,
        totalCombined: todasLasLocalidades.length,
        normalizedQuery,
        especialidadFilter: especialidad
          ? `${localidadesConEspecialidad.size} localidades con ${especialidad}`
          : "sin filtro",
        filteringStats: {
          matchedByQuery,
          matchedByProvincia,
          matchedByEspecialidad,
          finalMatches,
        },
      },
    })
  } catch (error) {
    console.error("❌ Error en búsqueda de localidades:", error)
    return NextResponse.json(
      {
        success: false,
        localidades: [],
        error: error instanceof Error ? error.message : "Error desconocido",
      },
      { status: 500 },
    )
  }
}
