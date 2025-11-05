-- Función para buscar farmacias en un radio específico
CREATE OR REPLACE FUNCTION farmacias_en_radio(
  lat_centro FLOAT,
  lng_centro FLOAT,
  radio_km INTEGER DEFAULT 50
)
RETURNS TABLE (
  id INTEGER,
  "Nombre" TEXT,
  "Zona" TEXT,
  "Localidad" TEXT,
  "Region" TEXT,
  "Domicilio" TEXT,
  "Latitud" FLOAT,
  "Longitud" FLOAT,
  distancia_km FLOAT
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    f.id,
    f."Nombre",
    f."Zona",
    f."Localidad", 
    f."Region",
    f."Domicilio",
    f."Latitud",
    f."Longitud",
    -- Calcular distancia usando fórmula haversine
    (6371 * acos(
      cos(radians(lat_centro)) * 
      cos(radians(f."Latitud")) * 
      cos(radians(f."Longitud") - radians(lng_centro)) + 
      sin(radians(lat_centro)) * 
      sin(radians(f."Latitud"))
    ))::FLOAT as distancia_km
  FROM "Farmacias" f
  WHERE f."Latitud" IS NOT NULL 
    AND f."Longitud" IS NOT NULL
    AND (6371 * acos(
      cos(radians(lat_centro)) * 
      cos(radians(f."Latitud")) * 
      cos(radians(f."Longitud") - radians(lng_centro)) + 
      sin(radians(lat_centro)) * 
      sin(radians(f."Latitud"))
    )) <= radio_km
  ORDER BY distancia_km;
END;
$$ LANGUAGE plpgsql;
