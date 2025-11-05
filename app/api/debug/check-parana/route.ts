import { NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

// Normaliza texto (quita tildes, pasa a minúsculas, quita símbolos)
function normalize(text?: string | null) {
  return (text ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/gi, "")
    .trim()
}

export async function GET() {
  // 👉 USAR LAS MISMAS VARIABLES QUE FUNCIONAN EN lib/supabase.ts
  const supabaseUrl = process.env.SUPABASE_POSTGRES_URL_SUPABASE_URL
  const supabaseKey = process.env.SUPABASE_POSTGRES_URL_SUPABASE_ANON_KEY

  console.log("🔍 Variables de entorno:", {
    url: !!supabaseUrl,
    key: !!supabaseKey,
    urlValue: supabaseUrl?.substring(0, 50) + "...",
    keyValue: supabaseKey?.substring(0, 50) + "...",
  })

  if (!supabaseUrl || !supabaseKey) {
    return NextResponse.json(
      {
        success: false,
        error: "Faltan variables SUPABASE_POSTGRES_URL_SUPABASE_URL / SUPABASE_POSTGRES_URL_SUPABASE_ANON_KEY",
        debug: {
          url: !!supabaseUrl,
          key: !!supabaseKey,
        },
      },
      { status: 500 },
    )
  }

  const supabase = createClient(supabaseUrl, supabaseKey)

  // 🐘 2. Búsqueda de "Paraná"
  const searchTerm = "parana"
  const normTerm = normalize(searchTerm)

  console.log(`🔍 Buscando "${searchTerm}" (normalizado: "${normTerm}")`)

  // Traigo hasta 5 000 registros (en lotes de 1000) para no quedarme solo con Bs. As.
  const batchSize = 1000
  const maxRecords = 5000
  let offset = 0
  let fetched: any[] = []
  let keepGoing = true

  while (keepGoing && fetched.length < maxRecords) {
    console.log(`📊 Obteniendo lote ${offset}-${offset + batchSize - 1}`)

    const { data, error } = await supabase
      .from("Base Geografica")
      .select("Localidad, Partido, Provincia")
      .range(offset, offset + batchSize - 1)

    if (error) {
      console.error("❌ Error en consulta:", error)
      return NextResponse.json({ success: false, error: error.message }, { status: 500 })
    }

    if (data?.length) {
      fetched = [...fetched, ...data]
      offset += batchSize
      keepGoing = data.length === batchSize
      console.log(`✅ Lote obtenido: ${data.length} registros, total: ${fetched.length}`)
    } else {
      keepGoing = false
      console.log("🏁 No hay más datos")
    }
  }

  console.log(`📊 Total registros obtenidos: ${fetched.length}`)

  // Buscar coincidencias
  const resultados = fetched.filter((r) => {
    const localidadNorm = normalize(r.Localidad)
    return localidadNorm.includes(normTerm)
  })

  console.log(`🎯 Coincidencias encontradas: ${resultados.length}`)

  // Muestra de los primeros 20 registros para debug
  const muestra = fetched.slice(0, 20).map((r) => ({
    localidad: r.Localidad,
    partido: r.Partido,
    provincia: r.Provincia,
    normalizado: normalize(r.Localidad),
  }))

  return NextResponse.json({
    success: true,
    searchTerm,
    normalizedSearchTerm: normTerm,
    totalRegistrosLeidos: fetched.length,
    coincidencias: resultados.map((r) => ({
      localidad: r.Localidad,
      partido: r.Partido,
      provincia: r.Provincia,
      normalizado: normalize(r.Localidad),
    })),
    muestraPrimeros20: muestra,
  })
}
