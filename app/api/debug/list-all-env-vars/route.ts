import { NextResponse } from "next/server"

export async function GET() {
  try {
    // Obtener TODAS las variables de entorno que empiecen con SUPABASE
    const allEnvVars = Object.keys(process.env)
      .filter((key) => key.includes("SUPABASE"))
      .reduce(
        (acc, key) => {
          acc[key] = process.env[key]?.substring(0, 50) + "..." // Solo mostrar los primeros 50 caracteres
          return acc
        },
        {} as Record<string, string>,
      )

    // También mostrar algunas otras variables relevantes
    const otherVars = Object.keys(process.env)
      .filter((key) => key.includes("DATABASE") || key.includes("POSTGRES"))
      .reduce(
        (acc, key) => {
          acc[key] = process.env[key]?.substring(0, 50) + "..."
          return acc
        },
        {} as Record<string, string>,
      )

    return NextResponse.json({
      supabaseVars: allEnvVars,
      databaseVars: otherVars,
      totalEnvVars: Object.keys(process.env).length,
      allVarNames: Object.keys(process.env).sort(),
    })
  } catch (error: any) {
    return NextResponse.json({
      error: error.message,
      stack: error.stack,
    })
  }
}
