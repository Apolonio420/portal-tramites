import { Metadata } from "next"
import { notFound } from "next/navigation"
import { Layout } from "@/src/components/Layout"
import { TramiteWizard } from "@/src/components/TramiteWizard"
import { getTramiteConfig, TRAMITES_CATEGORIAS, type TramiteCategoria, isCategoriaValida } from "@/src/config/tramites"
import { Card, CardContent } from "@/components/ui/card"

interface TramiteCategoriaPageProps {
  params: Promise<{ categoria: string }>
}

export async function generateMetadata({ params }: TramiteCategoriaPageProps): Promise<Metadata> {
  const resolvedParams = await params
  const categoriaNormalizada = resolvedParams.categoria.toUpperCase().replace(/\s+/g, "_") as TramiteCategoria
  
  if (!isCategoriaValida(categoriaNormalizada)) {
    return {
      title: "Categoría no encontrada - OSPRERA",
      description: "La categoría de trámite solicitada no existe.",
    }
  }

  const config = getTramiteConfig(categoriaNormalizada)
  
  return {
    title: `${config.titulo} - Portal de Trámites OSPRERA`,
    description: config.descripcion,
  }
}

export default async function TramiteCategoriaPage({ params }: TramiteCategoriaPageProps) {
  const resolvedParams = await params
  const categoriaParam = resolvedParams.categoria

  // Normalizar y validar categoría
  const categoriaNormalizada = categoriaParam.toUpperCase().replace(/\s+/g, "_") as TramiteCategoria
  
  if (!isCategoriaValida(categoriaNormalizada)) {
    notFound()
  }

  const config = getTramiteConfig(categoriaNormalizada)

  return (
    <Layout>
      <main className="flex min-h-[calc(100vh-200px)] flex-col p-4 sm:p-6 md:p-8 bg-gray-50">
        <div className="max-w-4xl mx-auto w-full">
          {/* Header */}
          <div className="bg-[#00613c] text-white p-6 sm:p-8 rounded-t-lg mb-6 sm:mb-8">
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-2">
              {config.titulo}
            </h1>
            <p className="text-base sm:text-lg text-gray-200">
              {config.descripcion}
            </p>
          </div>

          {/* Wizard */}
          <div className="bg-white p-4 sm:p-6 md:p-8 rounded-b-lg shadow-sm">
            <TramiteWizard
              categoria={categoriaNormalizada}
              onComplete={(solicitudId, numeroExpediente) => {
                // La redirección se maneja en el componente
              }}
            />
          </div>
        </div>
      </main>
    </Layout>
  )
}

// Generar rutas estáticas para todas las categorías
export async function generateStaticParams() {
  return TRAMITES_CATEGORIAS.map((categoria) => ({
    categoria: categoria.toLowerCase(),
  }))
}
