// Script para analizar la estructura real de datos de reclamos
import { createClient } from "@supabase/supabase-js"

const supabaseUrl = process.env.SUPABASE_SUPABASE_NEXT_PUBLIC_SUPABASE_URL!
const supabaseKey = process.env.SUPABASE_SUPABASE_SERVICE_ROLE_KEY!

const supabase = createClient(supabaseUrl, supabaseKey)

async function analyzeReclamosData() {
  try {
    console.log("🔍 Analizando estructura de datos de reclamos...")

    // Obtener muestra de datos
    const { data: sample, error: sampleError } = await supabase.from("Reclamos").select("*").limit(10)

    if (sampleError) {
      console.error("❌ Error obteniendo muestra:", sampleError)
      return
    }

    console.log("📊 Muestra de datos:", sample)

    // Analizar categorías
    const { data: categorias, error: catError } = await supabase
      .from("Reclamos")
      .select("categoria")
      .not("categoria", "is", null)

    if (!catError && categorias) {
      const uniqueCategorias = [...new Set(categorias.map((r) => r.categoria))]
      console.log("📋 Categorías encontradas:", uniqueCategorias)
    }

    // Analizar subcategorías por categoría
    const { data: subcategorias, error: subError } = await supabase
      .from("Reclamos")
      .select("categoria, subcategoria")
      .not("subcategoria", "is", null)

    if (!subError && subcategorias) {
      const subByCategory = subcategorias.reduce(
        (acc, item) => {
          if (!acc[item.categoria]) acc[item.categoria] = new Set()
          acc[item.categoria].add(item.subcategoria)
          return acc
        },
        {} as Record<string, Set<string>>,
      )

      console.log("🔗 Subcategorías por categoría:")
      Object.entries(subByCategory).forEach(([cat, subs]) => {
        console.log(`  ${cat}: ${Array.from(subs).join(", ")}`)
      })
    }

    // Analizar estados
    const { data: estados, error: estadoError } = await supabase
      .from("Reclamos")
      .select("estado")
      .not("estado", "is", null)

    if (!estadoError && estados) {
      const uniqueEstados = [...new Set(estados.map((r) => r.estado))]
      console.log("🏷️ Estados encontrados:", uniqueEstados)
    }

    // Contar totales
    const { count } = await supabase.from("Reclamos").select("*", { count: "exact", head: true })

    console.log("📈 Total de reclamos:", count)
  } catch (error) {
    console.error("❌ Error en análisis:", error)
  }
}

analyzeReclamosData()
