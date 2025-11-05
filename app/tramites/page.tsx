import { Metadata } from "next"
import { Layout } from "@/src/components/Layout"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { TRAMITES_CATEGORIAS, TRAMITES_CONFIG } from "@/src/config/tramites"
import Link from "next/link"
import { ArrowRight, FileText } from "lucide-react"

export const metadata: Metadata = {
  title: "Portal de Trámites - OSPRERA",
  description: "Gestione sus trámites de salud de forma online. Diabetes, Discapacidad, Salud Sexual, Prótesis, Enfermedades Crónicas y Tratamientos Especiales.",
}

export default function TramitesPage() {
  return (
    <Layout>
      <main className="flex min-h-[calc(100vh-200px)] flex-col p-4 sm:p-6 md:p-8 bg-gray-50">
        <div className="max-w-7xl mx-auto w-full">
          {/* Header */}
          <div className="text-center mb-8 sm:mb-12">
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-[#00613c] mb-3 sm:mb-4">
              Portal de Trámites
            </h1>
            <p className="text-base sm:text-lg text-gray-700 max-w-2xl mx-auto">
              Seleccione el tipo de trámite que desea realizar. Complete el formulario
              y suba los documentos requeridos para iniciar su solicitud.
            </p>
          </div>

          {/* Tarjetas de Categorías */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 mb-12">
            {TRAMITES_CATEGORIAS.map((categoria) => {
              const config = TRAMITES_CONFIG[categoria]
              const docsCount = config.documentos.filter((d) => d.obligatorio).length
              
              return (
                <Card
                  key={categoria}
                  className="hover:shadow-lg transition-all duration-200 border-2 hover:border-[#00613c] flex flex-col"
                >
                  <CardHeader className="flex-1">
                    <CardTitle className="text-xl sm:text-2xl text-[#00613c] mb-2">
                      {config.titulo}
                    </CardTitle>
                    <CardDescription className="text-sm sm:text-base leading-relaxed">
                      {config.descripcion}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center gap-2 text-sm text-gray-700">
                      <FileText className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
                      <span>{docsCount} documento{docsCount !== 1 ? "s" : ""} requerido{docsCount !== 1 ? "s" : ""}</span>
                    </div>
                    <Link href={`/tramites/${categoria.toLowerCase()}`} className="block">
                      <Button className="w-full group focus-visible:ring-2 focus-visible:ring-[#00613c] focus-visible:ring-offset-2" size="lg">
                        Iniciar Trámite
                        <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" aria-hidden="true" />
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
              )
            })}
          </div>

          {/* Sección de Ayuda */}
          <Card className="bg-[#00613c] text-white border-none">
            <CardHeader className="text-center">
              <CardTitle className="text-2xl sm:text-3xl mb-3">¿Necesita ayuda?</CardTitle>
              <CardDescription className="text-white/90 text-base sm:text-lg">
                Si tiene dudas sobre qué trámite realizar o qué documentos necesita,
                contacte con nuestra Mesa de Ayuda
              </CardDescription>
            </CardHeader>
            <CardContent className="text-center">
              <a
                href="tel:01143122500"
                className="text-xl sm:text-2xl font-semibold hover:text-[#ffd100] transition-colors focus:outline-none focus:ring-2 focus:ring-[#ffd100] focus:ring-offset-2 focus:ring-offset-[#00613c] rounded-md px-2 py-1 inline-block"
                aria-label="Llamar a (011) 4312-2500"
              >
                (011) 4312-2500
              </a>
            </CardContent>
          </Card>
        </div>
      </main>
    </Layout>
  )
}
