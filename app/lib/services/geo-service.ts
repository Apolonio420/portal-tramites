import { supabase } from "@/lib/supabase"

interface Coordenadas {
  latitud: number
  longitud: number
  fuente: string
}

export class GeoService {
  // Coordenadas hardcodeadas para localidades conocidas
  private static coordenadasHardcodeadas: Record<string, Coordenadas> = {
    tolosa: { latitud: -34.8983953, longitud: -57.9714229, fuente: "Hardcodeado" },
    "la plata": { latitud: -34.9214948, longitud: -57.9544015, fuente: "Hardcodeado" },
    berisso: { latitud: -34.8719, longitud: -57.8797, fuente: "Hardcodeado" },
    ensenada: { latitud: -34.8569, longitud: -57.9036, fuente: "Hardcodeado" },
    necochea: { latitud: -38.5545, longitud: -58.7394, fuente: "Hardcodeado" },
    "mar del plata": { latitud: -38.0055, longitud: -57.5426, fuente: "Hardcodeado" },
    "buenos aires": { latitud: -34.6118, longitud: -58.396, fuente: "Hardcodeado" },
    caba: { latitud: -34.6118, longitud: -58.396, fuente: "Hardcodeado" },
    "capital federal": { latitud: -34.6118, longitud: -58.396, fuente: "Hardcodeado" },
  }

  static normalizeString(str: string): string {
    return str
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim()
  }

  static async obtenerCoordenadasLocalidad(localidad: string): Promise<Coordenadas | null> {
    const localidadNormalizada = this.normalizeString(localidad)
    console.log("🔍 Localidad normalizada:", localidadNormalizada)
    console.log("🌍 Buscando coordenadas para localidad:", localidad)

    // Primero verificar coordenadas hardcodeadas
    if (this.coordenadasHardcodeadas[localidadNormalizada]) {
      const coords = this.coordenadasHardcodeadas[localidadNormalizada]
      console.log("✅ Coordenadas hardcodeadas encontradas:", coords)
      return coords
    }

    try {
      // Buscar en la base de datos con el nombre correcto de la tabla
      const { data, error } = await supabase
        .from("Base Geografica")
        .select("Localidad, Partido, Latitud, Longitud")
        .ilike("Localidad", `%${localidad}%`)
        .limit(10)

      if (error) {
        console.error("❌ Error consultando Base Geografica:", error)
        return null
      }

      console.log("🔍 Resultados de búsqueda en Base Geografica:", data)

      if (!data || data.length === 0) {
        console.log("⚠️ No se encontraron coordenadas para:", localidad)
        return null
      }

      // Buscar coincidencia exacta primero
      const coincidenciaExacta = data.find((item) => this.normalizeString(item.Localidad) === localidadNormalizada)

      if (coincidenciaExacta) {
        const coords = {
          latitud: Number.parseFloat(coincidenciaExacta.Latitud),
          longitud: Number.parseFloat(coincidenciaExacta.Longitud),
          fuente: "Base Geografica (coincidencia exacta)",
        }
        console.log("✅ Coincidencia exacta encontrada:", coincidenciaExacta)
        return coords
      }

      // Si no hay coincidencia exacta, tomar la primera
      const primera = data[0]
      const coords = {
        latitud: Number.parseFloat(primera.Latitud),
        longitud: Number.parseFloat(primera.Longitud),
        fuente: "Base Geografica (primera coincidencia)",
      }
      console.log("✅ Primera coincidencia encontrada:", primera)
      return coords
    } catch (error) {
      console.error("❌ Error obteniendo coordenadas:", error)
      return null
    }
  }

  static parseCoordinate(coord: any): number {
    if (typeof coord === "number") return coord
    if (typeof coord === "string") {
      const parsed = Number.parseFloat(coord)
      return isNaN(parsed) ? 0 : parsed
    }
    return 0
  }

  static calcularDistancia(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371 // Radio de la Tierra en km
    const dLat = ((lat2 - lat1) * Math.PI) / 180
    const dLon = ((lon2 - lon1) * Math.PI) / 180
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) * Math.sin(dLon / 2)
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
    return R * c
  }
}
