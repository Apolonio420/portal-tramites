import { NextResponse } from "next/server"
import { supabase } from "@/lib/supabase"

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const type = searchParams.get("type") || "provincias"

    console.log("🔍 Debug - Verificando datos:", { type })

    if (type === "provincias") {
      // Obtener TODAS las provincias únicas usando RANGE para forzar más datos
      const { data: geograficaData, error: geograficaError } = await supabase
        .from("Base Geografica")
        .select("Provincia")
        .not("Provincia", "is", null)
        .range(0, 4999) // Forzar rango de 0 a 4999 (5000 registros)

      if (geograficaError) {
        console.error("Error en Base Geográfica:", geograficaError)
        throw geograficaError
      }

      console.log("🏙️ Total de registros obtenidos:", geograficaData?.length || 0)

      // Obtener provincias únicas
      const provincias = [...new Set(geograficaData?.map((item) => item["Provincia"]).filter(Boolean))].sort()

      console.log("🌍 Provincias encontradas:", provincias)

      // Si aún son pocas, intentar obtener MÁS datos
      if (provincias.length < 10) {
        console.log("🔄 Pocas provincias encontradas, intentando obtener más datos...")

        const { data: masData, error: masError } = await supabase
          .from("Base Geografica")
          .select("Provincia")
          .not("Provincia", "is", null)
          .range(5000, 9999) // Siguiente lote

        if (!masError && masData) {
          const masProvincias = [...new Set(masData.map((item) => item["Provincia"]).filter(Boolean))]
          const todasProvincias = [...new Set([...provincias, ...masProvincias])].sort()

          console.log("🌍 Provincias después del segundo lote:", todasProvincias)

          return NextResponse.json({
            success: true,
            type: "provincias",
            data: todasProvincias,
            total: todasProvincias.length,
            totalRegistros: (geograficaData?.length || 0) + (masData?.length || 0),
            lotes: 2,
          })
        }
      }

      return NextResponse.json({
        success: true,
        type: "provincias",
        data: provincias,
        total: provincias.length,
        totalRegistros: geograficaData?.length || 0,
        lotes: 1,
      })
    }

    if (type === "localidades") {
      // Buscar específicamente localidades que contengan "parana"
      const { data: geograficaData, error: geograficaError } = await supabase
        .from("Base Geografica")
        .select("*")
        .or("Localidad.ilike.%parana%,Localidad.ilike.%paraná%,Partido.ilike.%parana%,Partido.ilike.%paraná%")
        .range(0, 99) // Primeros 100 resultados

      if (geograficaError) {
        console.error("Error buscando Paraná:", geograficaError)
        throw geograficaError
      }

      console.log("🏙️ Localidades con 'parana' encontradas:", geograficaData?.length || 0)

      return NextResponse.json({
        success: true,
        type: "localidades",
        paranaResults: geograficaData,
        total: geograficaData?.length || 0,
      })
    }

    if (type === "entrerios") {
      // Ya sabemos que existe como "ENTRE RIOS"
      const { data: geograficaData, error: geograficaError } = await supabase
        .from("Base Geografica")
        .select("*")
        .eq("Provincia", "ENTRE RIOS")
        .range(0, 9) // Primeros 10 resultados

      if (geograficaError) {
        console.error("Error buscando Entre Ríos:", geograficaError)
        throw geograficaError
      }

      console.log("🌍 Registros de Entre Ríos:", geograficaData?.length || 0)

      return NextResponse.json({
        success: true,
        type: "entrerios",
        data: geograficaData,
        total: geograficaData?.length || 0,
      })
    }

    if (type === "sample") {
      // Obtener una muestra de diferentes rangos para ver la distribución
      const muestras = []

      for (let i = 0; i < 5; i++) {
        const inicio = i * 1000
        const fin = inicio + 99 // 100 registros por muestra

        const { data, error } = await supabase.from("Base Geografica").select("Provincia, Localidad").range(inicio, fin)

        if (!error && data) {
          const provinciasEnMuestra = [...new Set(data.map((item) => item.Provincia).filter(Boolean))]
          muestras.push({
            rango: `${inicio}-${fin}`,
            registros: data.length,
            provincias: provinciasEnMuestra,
            primeraLocalidad: data[0]?.Localidad,
            ultimaLocalidad: data[data.length - 1]?.Localidad,
          })
        }
      }

      return NextResponse.json({
        success: true,
        type: "sample",
        muestras: muestras,
      })
    }

    return NextResponse.json({
      success: true,
      message: "Especifica type=provincias, type=localidades, type=entrerios o type=sample",
    })
  } catch (error) {
    console.error("❌ Error en debug:", error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Error desconocido",
      },
      { status: 500 },
    )
  }
}
