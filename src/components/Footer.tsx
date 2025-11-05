import Image from "next/image"
import Link from "next/link"
import { Phone, Mail, MapPin, Youtube, Instagram } from "lucide-react"

export function Footer() {
  return (
    <footer className="bg-[#00613c] text-white" role="contentinfo">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-12">
          {/* Logo y Descripción */}
          <div className="flex flex-col">
            <div className="mb-4">
              <Image
                src="/images/osprera-logo-blanco.png"
                alt="OSPRERA"
                width={300}
                height={80}
                className="h-12 sm:h-16 w-auto"
              />
            </div>
            <p className="text-sm sm:text-base leading-relaxed">
              Obra Social del Personal Rural y Estibadores de la República Argentina
            </p>
          </div>

          {/* Espacio intermedio en desktop */}
          <div className="hidden md:block"></div>

          {/* Contacto y Redes */}
          <div className="flex flex-col">
            <div className="bg-[#00613c] border border-white rounded-lg p-4 sm:p-6 mb-6">
              <h3 className="text-lg sm:text-xl font-bold mb-4">Contacto</h3>
              <div className="space-y-3 text-sm sm:text-base">
                <address className="flex items-start not-italic">
                  <MapPin className="mr-2 h-4 w-4 sm:h-5 sm:w-5 mt-0.5 flex-shrink-0" aria-hidden="true" />
                  <span>Reconquista 630 - (1003) Capital Federal</span>
                </address>
                <a
                  href="tel:01143122500"
                  className="flex items-center hover:text-[#ffd100] transition-colors focus:outline-none focus:ring-2 focus:ring-[#ffd100] focus:ring-offset-2 focus:ring-offset-[#00613c] rounded-md px-1 py-1"
                >
                  <Phone className="mr-2 h-4 w-4 sm:h-5 sm:w-5 flex-shrink-0" aria-hidden="true" />
                  <span>(011) 4312-2500</span>
                </a>
                <a
                  href="mailto:consultas@osprera.org.ar"
                  className="flex items-center hover:text-[#ffd100] transition-colors focus:outline-none focus:ring-2 focus:ring-[#ffd100] focus:ring-offset-2 focus:ring-offset-[#00613c] rounded-md px-1 py-1"
                >
                  <Mail className="mr-2 h-4 w-4 sm:h-5 sm:w-5 flex-shrink-0" aria-hidden="true" />
                  <span>consultas@osprera.org.ar</span>
                </a>
              </div>
            </div>

            {/* Redes Sociales */}
            <div className="flex items-center space-x-4">
              <a
                href="https://www.youtube.com/@osprera"
                target="_blank"
                rel="noopener noreferrer"
                className="text-white hover:text-[#ffd100] transition-colors focus:outline-none focus:ring-2 focus:ring-[#ffd100] focus:ring-offset-2 focus:ring-offset-[#00613c] rounded-md p-2"
                aria-label="Canal de YouTube de OSPRERA"
              >
                <Youtube className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden="true" />
              </a>
              <a
                href="https://www.instagram.com/osprera"
                target="_blank"
                rel="noopener noreferrer"
                className="text-white hover:text-[#ffd100] transition-colors focus:outline-none focus:ring-2 focus:ring-[#ffd100] focus:ring-offset-2 focus:ring-offset-[#00613c] rounded-md p-2"
                aria-label="Perfil de Instagram de OSPRERA"
              >
                <Instagram className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>

        {/* Copyright */}
        <div className="mt-8 sm:mt-12 pt-6 border-t border-white/20 text-sm text-center">
          <p>Copyright © {new Date().getFullYear()} OSPRERA. Todos los derechos reservados.</p>
        </div>
      </div>
    </footer>
  )
}


