import { type NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  try {
    const { dni } = await request.json()

    console.log("🔍 DEBUG API - Test con DNI:", dni)

    // LOGS EXHAUSTIVOS - Ver TODAS las variables de Supabase
    console.log("🔍 DEBUG API - TODAS las variables de entorno que empiecen con SUPABASE:")
    Object.keys(process.env)
      .filter((key) => key.includes("SUPABASE"))
      .forEach((key) => {
        console.log(`  ${key}: ${process.env[key] ? "✅ EXISTE" : "❌ NO EXISTE"}`)
      })

    // Probar TODOS los nombres posibles
    const possibleUrls = [
      "SUPABASE_POSTGRES_URL_SUPABASE_URL",
      "SUPABASE_POSTGRES_URL_SUPABASE_NEXT_PUBLIC_SUPABASE_URL",
      "SUPABASE_NEXT_PUBLIC_SUPABASE_URL",
      "SUPABASE_SUPABASE_URL",
    ]

    const possibleKeys = [
      "SUPABASE_POSTSUPABASE_POSTGRES_URL_NEXT_PUBLIC_SUPABASE_ANON_KEY_ANON_KEY",
      "SUPABASE_POSTGRES_URL_SUPABASE_ANON_KEY",
      "SUPABASE_NEXT_PUBLIC_SUPABASE_ANON_KEY",
      "SUPABASE_SUPABASE_ANON_KEY",
    ]

    console.log("🔍 DEBUG API - Probando URLs posibles:")
    possibleUrls.forEach((name) => {
      const value = process.env[name]
      console.log(`  ${name}: ${value ? "✅ EXISTE - " + value.substring(0, 50) + "..." : "❌ NO EXISTE"}`)
    })

    console.log("🔍 DEBUG API - Probando KEYS posibles:")
    possibleKeys.forEach((name) => {
      const value = process.env[name]
      console.log(`  ${name}: ${value ? "✅ EXISTE - " + value.substring(0, 50) + "..." : "❌ NO EXISTE"}`)
    })

    // Encontrar la primera URL que funcione
    const supabaseUrl = possibleUrls.find((name) => process.env[name])
    const supabaseKey = possibleKeys.find((name) => process.env[name])

    console.log("🔍 DEBUG API - Variables seleccionadas:")
    console.log(
      `  URL: ${supabaseUrl} = ${supabaseUrl ? process.env[supabaseUrl]?.substring(0, 50) + "..." : "NO ENCONTRADA"}`,
    )
    console.log(
      `  KEY: ${supabaseKey} = ${supabaseKey ? process.env[supabaseKey]?.substring(0, 50) + "..." : "NO ENCONTRADA"}`,
    )

    if (!supabaseUrl || !supabaseKey) {
      return NextResponse.json({
        error: "Variables no encontradas",
        supabaseUrl: !!supabaseUrl,
        supabaseKey: !!supabaseKey,
        urlName: supabaseUrl,
        keyName: supabaseKey,
        allSupabaseVars: Object.keys(process.env).filter((key) => key.includes("SUPABASE")),
      })
    }

    // Crear cliente directamente para debug
    const { createClient } = await import("@supabase/supabase-js")
    const supabase = createClient(process.env[supabaseUrl]!, process.env[supabaseKey]!)

    console.log("🔍 DEBUG API - Cliente creado directamente")

    // Probar búsqueda en Afiliados
    console.log("🔍 DEBUG API - Probando búsqueda en Afiliados...")
    const { data, error } = await supabase.from("Afiliados").select("*").eq("Numero Documento", dni).single()

    console.log("🔍 DEBUG API - Resultado búsqueda específica:", { found: !!data, error: error?.message })

    // También probar obtener algunos registros para verificar la conexión
    const { data: sampleData, error: sampleError } = await supabase.from("Afiliados").select("*").limit(5)

    console.log("🔍 DEBUG API - Muestra de registros:", {
      count: sampleData?.length || 0,
      error: sampleError?.message,
    })

    return NextResponse.json({
      success: true,
      variables: {
        urlName: supabaseUrl,
        keyName: supabaseKey,
        url: process.env[supabaseUrl]?.substring(0, 50) + "...",
        key: process.env[supabaseKey]?.substring(0, 50) + "...",
        urlCorrect: process.env[supabaseUrl]?.includes("uwbyksbspvyodvuuweog"),
      },
      searchResult: {
        data: data,
        error: error,
        found: !!data,
      },
      sampleData: {
        data: sampleData,
        error: sampleError,
        count: sampleData?.length || 0,
      },
    })
  } catch (error: any) {
    console.error("❌ DEBUG API - Error:", error)
    return NextResponse.json({
      error: error.message,
      stack: error.stack,
    })
  }
}
