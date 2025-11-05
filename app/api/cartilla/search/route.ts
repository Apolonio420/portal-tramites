import { type NextRequest, NextResponse } from "next/server"
import { supabase } from "@/lib/supabase"
import { GeoService } from "@/app/lib/services/geo-service"
import { sanitizeSearchParam } from "@/app/lib/utils/sanitization"

// Función para calcular distancia entre dos puntos (fórmula de Haversine)
function calcularDistancia(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371 // Radio de la Tierra en km
  const dLat = ((lat2 - lat1) * Math.PI) / 180
  const dLon = ((lon2 - lon1) * Math.PI) / 180
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) * Math.sin(dLon / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return R * c
}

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
    "buenos aires", // Added back for CABA providers stored as "Buenos Aires"
  ]

  // Si el texto contiene alguna variación de CABA, devolver todas las variaciones
  if (cabaVariations.some((variation) => normalized.includes(variation))) {
    return cabaVariations
  }

  return [normalized]
}

// Función para obtener el partido de una localidad
async function obtenerPartidoDeLocalidad(localidad: string): Promise<string | null> {
  try {
    const { data, error } = await supabase
      .from("Base Geografica")
      .select("Partido")
      .ilike("Localidad", `%${localidad}%`)
      .limit(1)

    if (error || !data || data.length === 0) {
      return null
    }

    const partido = data[0].Partido
    return partido
  } catch (error) {
    console.error("❌ Error obteniendo partido:", error)
    return null
  }
}

// Función para verificar si una localidad es una ciudad de la provincia de Buenos Aires (no CABA)
function isBuenosAiresProvinceCity(localidad: string): boolean {
  const buenosAiresProvinceCities = [
    "villa ramallo",
    "tandil",
    "mercedes",
    "berazategui",
    "bahia blanca",
    "azul",
    "ayacucho",
    "wilde",
    "avellaneda",
    "quilmes",
    "lanus",
    "lomas de zamora",
    "banfield",
    "temperley",
    "adrogué",
    "burzaco",
    "claypole",
    "esteban echeverria",
    "monte grande",
    "ezeiza",
    "canning",
    "san vicente",
    "alejandro korn",
    "la plata",
    "ensenada",
    "berisso",
    "city bell",
    "villa elisa",
    "gonnet",
    "ringuelet",
    "tolosa",
    "hernandez",
    "san carlos",
    "romero",
    "abasto",
    "melchor romero",
    "arturo segui",
    "gorina",
    "jose hernandez",
    "villa elvira",
    "altos de san lorenzo",
    "los hornos",
    "san lorenzo",
    "etcheverry",
    "olmos",
    "lisandro olmos",
    "manuel b gonnet",
    "villa nueva",
    "san antonio de padua",
    "merlo",
    "libertad",
    "pontevedra",
    "ituzaingo",
    "castelar",
    "moron",
    "haedo",
    "ramos mejia",
    "villa sarmiento",
    "ciudadela",
    "caseros",
    "tres de febrero",
    "santos lugares",
    "saenz peña",
    "villa bosch",
    "pablo podesta",
    "villa raffo",
    "loma hermosa",
    "jose ingenieros",
    "villa tesei",
    "hurlingham",
    "william morris",
    "villa santos tesei",
  ]

  const normalizedLocalidad = localidad.toLowerCase().trim()
  return buenosAiresProvinceCities.some(
    (city) => normalizedLocalidad.includes(city) || city.includes(normalizedLocalidad),
  )
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const query = sanitizeSearchParam(searchParams.get("q"))
    const localidad = sanitizeSearchParam(searchParams.get("localidad"))
    const especialidad = sanitizeSearchParam(searchParams.get("especialidad"))
    const provincia = sanitizeSearchParam(searchParams.get("provincia"))
    const limit = Math.min(Number.parseInt(searchParams.get("limit") || "2000"), 5000) // Cap limit for security

    console.log("🔍 API Cartilla - Parámetros recibidos:", {
      query,
      localidad,
      especialidad,
      provincia,
      limit,
    })

    // Si no hay query Y no hay filtros, devolver vacío
    if (!query && !localidad && !especialidad && !provincia) {
      return NextResponse.json({
        success: true,
        prestadores: [],
        message: "No search parameters provided",
      })
    }

    // PASO 1: Búsqueda con filtros
    let supabaseQuery = supabase
      .from("Cartilla")
      .select("NOMBRE_COMPLETO, CUIT, ESPECIALIDAD, DOMICILIO, LOCALIDAD, PROVINCIA, TELEFONO, TELEFONO_2, EMAIL")
      .limit(limit)

    // Solo aplicar filtro de nombre si hay query real (no "*" ni "a")
    if (query && query !== "*" && query.length > 1) {
      supabaseQuery = supabaseQuery.ilike("NOMBRE_COMPLETO", `%${query}%`)
    }

    if (localidad) {
      const localidadVariations = normalizeCABA(localidad)
      console.log("🔍 CartillaSearch - Variaciones de localidad:", localidadVariations)

      if (localidadVariations.length > 1) {
        // Es CABA, buscar en todas las variaciones
        const localidadConditions = localidadVariations.map((variation) => `LOCALIDAD.ilike.%${variation}%`).join(",")
        supabaseQuery = supabaseQuery.or(localidadConditions)
      } else {
        supabaseQuery = supabaseQuery.ilike("LOCALIDAD", `%${localidad}%`)
      }
    }

    if (especialidad) {
      supabaseQuery = supabaseQuery.ilike("ESPECIALIDAD", `%${especialidad}%`)
    }

    if (provincia) {
      const provinciaVariations = normalizeCABA(provincia)
      console.log("🔍 CartillaSearch - Variaciones de provincia:", provinciaVariations)

      if (provinciaVariations.length > 1) {
        // Es CABA, buscar en todas las variaciones
        const provinciaConditions = provinciaVariations.map((variation) => `PROVINCIA.ilike.%${variation}%`).join(",")
        supabaseQuery = supabaseQuery.or(provinciaConditions)
      } else {
        supabaseQuery = supabaseQuery.ilike("PROVINCIA", `%${provincia}%`)
      }
    }

    const { data: prestadores, error } = await supabaseQuery

    if (error) {
      console.error("❌ Supabase error en cartilla/search:", error)
      return NextResponse.json({ success: false, prestadores: [], error: error.message }, { status: 500 })
    }

    let prestadoresFinales = prestadores || []
    let estrategia = "exacta"
    let partidoBuscado = null

    if (provincia && normalizeCABA(provincia).length > 1) {
      // User selected CABA, filter out Buenos Aires province cities
      prestadoresFinales = prestadoresFinales.filter((prestador) => {
        const localidadPrestador = prestador.LOCALIDAD || ""
        return !isBuenosAiresProvinceCity(localidadPrestador)
      })
      console.log(
        `🔍 CartillaSearch - Filtered out Buenos Aires province cities, remaining: ${prestadoresFinales.length}`,
      )
    }

    // PASO 1.5: Si no hay resultados exactos, buscar por partido
    if (prestadoresFinales.length === 0 && localidad) {
      const partido = await obtenerPartidoDeLocalidad(localidad)
      if (partido) {
        partidoBuscado = partido

        let queryPartido = supabase
          .from("Cartilla")
          .select("NOMBRE_COMPLETO, CUIT, ESPECIALIDAD, DOMICILIO, LOCALIDAD, PROVINCIA, TELEFONO, TELEFONO_2, EMAIL")
          .ilike("LOCALIDAD", `%${partido}%`)
          .limit(limit)

        // Solo aplicar filtro de nombre si hay query real
        if (query && query !== "*" && query.length > 1) {
          queryPartido = queryPartido.ilike("NOMBRE_COMPLETO", `%${query}%`)
        }

        if (especialidad) {
          queryPartido = queryPartido.ilike("ESPECIALIDAD", `%${especialidad}%`)
        }

        if (provincia) {
          const provinciaNorm = normalizeCABA(provincia)

          if (provinciaNorm.length > 1) {
            const orConditions = provinciaNorm.map((variacion) => `PROVINCIA.ilike.%${variacion}%`).join(",")
            queryPartido = queryPartido.or(orConditions)
          } else {
            queryPartido = queryPartido.ilike("PROVINCIA", `%${provincia}%`)
          }
        }

        const { data: prestadoresPartido, error: errorPartido } = await queryPartido

        if (!errorPartido && prestadoresPartido && prestadoresPartido.length > 0) {
          // Calcular distancias para los prestadores del partido
          const coordenadasLocalidad = await GeoService.obtenerCoordenadasLocalidad(localidad)

          if (coordenadasLocalidad) {
            const prestadoresConDistancia = []

            for (const prestador of prestadoresPartido) {
              try {
                const coordsPrestador = await GeoService.obtenerCoordenadasLocalidad(prestador.LOCALIDAD || "")

                if (coordsPrestador) {
                  const distancia = calcularDistancia(
                    coordenadasLocalidad.latitud,
                    coordenadasLocalidad.longitud,
                    coordsPrestador.latitud,
                    coordsPrestador.longitud,
                  )

                  prestadoresConDistancia.push({
                    ...prestador,
                    distancia: Math.round(distancia * 10) / 10,
                  })
                } else {
                  prestadoresConDistancia.push(prestador)
                }
              } catch (geoError) {
                prestadoresConDistancia.push(prestador)
              }
            }

            prestadoresFinales = prestadoresConDistancia
          } else {
            prestadoresFinales = prestadoresPartido
          }

          estrategia = "partido"
        }
      }
    }

    // PASO 2: Si aún no hay resultados, buscar por proximidad
    if (prestadoresFinales.length === 0 && localidad) {
      try {
        // Obtener coordenadas de la localidad buscada
        const coordenadas = await GeoService.obtenerCoordenadasLocalidad(localidad)

        if (coordenadas) {
          // Buscar prestadores en la misma provincia para calcular distancias
          let queryProximidad = supabase
            .from("Cartilla")
            .select("NOMBRE_COMPLETO, CUIT, ESPECIALIDAD, DOMICILIO, LOCALIDAD, PROVINCIA, TELEFONO, TELEFONO_2, EMAIL")
            .limit(100)

          // Solo aplicar filtro de nombre si hay query real
          if (query && query !== "*" && query.length > 1) {
            queryProximidad = queryProximidad.ilike("NOMBRE_COMPLETO", `%${query}%`)
          }

          if (especialidad) {
            queryProximidad = queryProximidad.ilike("ESPECIALIDAD", `%${especialidad}%`)
          }

          if (provincia) {
            const provinciaNorm = normalizeCABA(provincia)

            if (provinciaNorm.length > 1) {
              const orConditions = provinciaNorm.map((variacion) => `PROVINCIA.ilike.%${variacion}%`).join(",")
              queryProximidad = queryProximidad.or(orConditions)
            } else {
              queryProximidad = queryProximidad.ilike("PROVINCIA", `%${provincia}%`)
            }
          }

          const { data: prestadoresProximidad, error: errorProximidad } = await queryProximidad

          if (!errorProximidad && prestadoresProximidad) {
            // Calcular distancias y filtrar
            const prestadoresConDistancia = []

            for (const prestador of prestadoresProximidad) {
              try {
                const coordsPrestador = await GeoService.obtenerCoordenadasLocalidad(prestador.LOCALIDAD || "")

                if (coordsPrestador) {
                  const distancia = calcularDistancia(
                    coordenadas.latitud,
                    coordenadas.longitud,
                    coordsPrestador.latitud,
                    coordsPrestador.longitud,
                  )

                  if (distancia <= 5) {
                    prestadoresConDistancia.push({
                      ...prestador,
                      distancia: Math.round(distancia * 10) / 10,
                    })
                  }
                }
              } catch (geoError) {
                // Ignorar errores de geocodificación
              }
            }

            // Ordenar por distancia y tomar los primeros 20
            prestadoresConDistancia.sort((a, b) => a.distancia - b.distancia)
            prestadoresFinales = prestadoresConDistancia.slice(0, 20)
            estrategia = "proximidad"
          }
        }
      } catch (geoError) {
        console.error("❌ Error en búsqueda por proximidad:", geoError)
      }
    }

    const transformedPrestadores = (prestadoresFinales || []).map((prestador) => ({
      id: prestador.CUIT?.toString() || Math.random().toString(),
      nombre: prestador.NOMBRE_COMPLETO || "",
      especialidad: prestador.ESPECIALIDAD || "",
      localidad: prestador.LOCALIDAD || "",
      provincia: prestador.PROVINCIA || "",
      domicilio: prestador.DOMICILIO || "",
      telefono: prestador.TELEFONO || "",
      telefono2: prestador.TELEFONO_2 || "",
      email: prestador.EMAIL || "",
      cuit: prestador.CUIT?.toString() || "",
      distancia: prestador.distancia || undefined,
    }))

    return NextResponse.json({
      success: true,
      prestadores: transformedPrestadores,
      total: transformedPrestadores.length,
      query: query && query !== "*" ? query : null,
      filters: { localidad, especialidad, provincia },
      estrategia,
      partidoBuscado,
      debug: {
        fieldsUsed: [
          "NOMBRE_COMPLETO",
          "CUIT",
          "ESPECIALIDAD",
          "DOMICILIO",
          "LOCALIDAD",
          "PROVINCIA",
          "TELEFONO",
          "TELEFONO_2",
          "EMAIL",
        ],
        searchStrategy: estrategia,
      },
    })
  } catch (error) {
    console.error("❌ API Error en cartilla/search:", error)
    const errorMessage = error instanceof Error ? error.message : "Error desconocido"
    return NextResponse.json({ success: false, prestadores: [], error: errorMessage }, { status: 500 })
  }
}
