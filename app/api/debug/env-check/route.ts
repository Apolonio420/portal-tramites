import { NextResponse } from "next/server"

export async function GET() {
  try {
    // Check all Supabase-related environment variables
    const envVars = {
      // Standard Supabase vars
      SUPABASE_NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL
        ? "Set"
        : 'MissingSUPABASE_POSTGRES_URL_NEXT_PUBLIC_SUPABASE_ANON_KEY_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ? "Set" : "Missing',

      // Project-specific Supabase vars
      SUPABASE_NEXT_PUBLIC_SUPABASE_URL: process.env.SUPABASE_NEXT_PUBLIC_SUPABASE_URL ? "Set" : "Missing",
      SUPABASE_SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SUPABASE_SERVICE_ROLE_KEY ? "Set" : "Missing",

      // Postgres URL variants
      SUPABASE_POSTGRES_URL_SUPABASE_URL: process.env.SUPABASE_POSTGRES_URL_SUPABASE_URL ? "Set" : "Missing",
      SUPABASE_POSTGRES_URL_SUPABASE_ANON_KEY: process.env.SUPABASE_POSTGRES_URL_SUPABASE_ANON_KEY ? "Set" : "Missing",
      SUPABASE_POSTGRES_URL_NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env
        .SUPABASE_POSTGRES_URL_NEXT_PUBLIC_SUPABASE_ANON_KEY
        ? "Set"
        : "Missing",

      // Database URL
      DATABASE_URL: process.env.DATABASE_URL ? "Set" : "Missing",
    }

    // Try to determine the correct configuration
    let workingConfig = null

    if (process.env.SUPABASE_NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_POSTGRES_URL_SUPABASE_ANON_KEY) {
      workingConfig = {
        url: process.env.SUPABASE_NEXT_PUBLIC_SUPABASE_URL,
        anon: process.env.SUPABASE_POSTGRES_URL_SUPABASE_ANON_KEY,
        source: "Project-specific Supabase vars",
      }
    } else if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      workingConfig = {
        url: process.env.NEXT_PUBLIC_SUPABASE_URL,
        anon: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
        source: "Standard Supabase vars",
      }
    }

    return NextResponse.json({
      environmentVariables: envVars,
      workingConfig,
      recommendation: workingConfig ? `Use ${workingConfig.source}` : "No valid Supabase configuration found",
    })
  } catch (error: any) {
    return NextResponse.json(
      {
        error: error.message,
        stack: error.stack,
      },
      { status: 500 },
    )
  }
}
