import type * as maplibregl from "maplibre-gl";

export const OPENFREEMAP_POSITRON = "https://tiles.openfreemap.org/styles/positron";

export const OSM_YEDEK_STIL: maplibregl.StyleSpecification = {
  version: 8,
  sources: {
    osm: {
      type: "raster",
      tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
      tileSize: 256,
      maxzoom: 19,
      attribution: "&copy; OpenStreetMap",
    },
  },
  layers: [
    {
      id: "osm-zemin",
      type: "raster",
      source: "osm",
      paint: {
        "raster-opacity": 1,
        "raster-saturation": -0.75,
        "raster-contrast": -0.05,
        "raster-brightness-min": 0.04,
      },
    },
  ],
};

const TURKCE_ETIKET: maplibregl.ExpressionSpecification = [
  "coalesce",
  ["get", "name:tr"],
  ["get", "name"],
  ["get", "name:latin"],
  ["get", "name_en"],
];

function paint(
  map: maplibregl.Map,
  id: string,
  prop: Parameters<maplibregl.Map["setPaintProperty"]>[1],
  val: Parameters<maplibregl.Map["setPaintProperty"]>[2]
) {
  if (!map.getLayer(id)) return;
  try {
    map.setPaintProperty(id, prop, val);
  } catch {
    // Katman tipi desteklemiyorsa yoksay
  }
}

function layout(
  map: maplibregl.Map,
  id: string,
  prop: Parameters<maplibregl.Map["setLayoutProperty"]>[1],
  val: Parameters<maplibregl.Map["setLayoutProperty"]>[2]
) {
  if (!map.getLayer(id)) return;
  try {
    map.setLayoutProperty(id, prop, val);
  } catch {
    // Katman tipi desteklemiyorsa yoksay
  }
}

function zoomAraligi(map: maplibregl.Map, id: string, min: number, max = 24) {
  if (!map.getLayer(id)) return;
  try {
    map.setLayerZoomRange(id, min, max);
  } catch {
    // yoksay
  }
}

/**
 * OpenFreeMap Positron vektör stilini Uber Eats referansındaki pastel gri-yeşil zemine,
 * arduvaz otoyollara, açık yeşil parklara ve Türkçe öncelikli okunaklı sokak isimlerine uyarlar.
 */
export function uberStilUygula(map: maplibregl.Map) {
  // 1. Pastel gri-yeşil zemin, parklar, su ve hafif binalar
  paint(map, "background", "background-color", "#EAF0EC");
  paint(map, "landuse_residential", "fill-color", "#E4ECE6");
  paint(map, "park", "fill-color", "#C7E7C9");
  paint(map, "landcover_wood", "fill-color", "#CBE8CD");
  paint(map, "water", "fill-color", "#B9D7EA");
  paint(map, "waterway", "line-color", "#B9D7EA");
  paint(map, "building", "fill-color", "#DCE4DF");
  paint(map, "building", "fill-opacity", 0.55);

  // 2. İnce açık ara sokaklar, belirgin ana caddeler, koyu arduvaz otoyollar
  paint(map, "highway_path", "line-color", "#DFE7E2");
  paint(map, "highway_minor", "line-color", "#FFFFFF");
  paint(map, "highway_major_casing", "line-color", "#C2D0C8");
  paint(map, "highway_major_inner", "line-color", "#F8FBF9");
  paint(map, "highway_major_subtle", "line-color", "#D9E3DD");

  paint(map, "highway_motorway_casing", "line-color", "#466A85");
  paint(map, "highway_motorway_inner", "line-color", "#6C93B0");
  paint(map, "highway_motorway_subtle", "line-color", "#7FA2BD");
  paint(map, "tunnel_motorway_casing", "line-color", "#466A85");
  paint(map, "tunnel_motorway_inner", "line-color", "#6289A6");
  paint(map, "highway_motorway_bridge_casing", "line-color", "#466A85");
  paint(map, "highway_motorway_bridge_inner", "line-color", "#6C93B0");

  // 3. Gereksiz US kalkanları & POI'leri gizle
  for (const layer of map.getStyle()?.layers ?? []) {
    const lid = layer.id.toLowerCase();
    if (lid.includes("poi") || lid === "road_shield_us" || lid === "highway-shield-us-interstate") {
      layout(map, layer.id, "visibility", "none");
    }
    // Tüm symbol katmanlarında Türkçe isim önceliği (name:tr -> name -> name:latin)
    if (layer.type === "symbol" && layer.layout && "text-field" in layer.layout && !lid.includes("shield")) {
      layout(map, layer.id, "text-field", TURKCE_ETIKET);
    }
  }

  // 4. Sokak ve cadde isimleri: yön boyunca hizalı, yüksek kontrastlı, çakışmasız
  if (map.getLayer("highway-name-major")) {
    try {
      map.setFilter("highway-name-major", [
        "match",
        ["get", "class"],
        ["motorway", "trunk", "primary", "secondary", "tertiary"],
        true,
        false,
      ]);
    } catch {
      // yoksay
    }
  }
  zoomAraligi(map, "highway-name-major", 11);
  layout(map, "highway-name-major", "symbol-placement", "line");
  layout(map, "highway-name-major", "symbol-spacing", 180);
  layout(map, "highway-name-major", "text-max-angle", 50);
  layout(map, "highway-name-major", "text-padding", 2);
  layout(map, "highway-name-major", "text-allow-overlap", false);
  layout(map, "highway-name-major", "text-ignore-placement", false);
  layout(map, "highway-name-major", "text-size", [
    "interpolate",
    ["linear"],
    ["zoom"],
    11,
    11,
    14,
    13,
    16,
    14.5,
    18,
    16,
  ]);
  paint(map, "highway-name-major", "text-color", "#1B4332");
  paint(map, "highway-name-major", "text-halo-color", "rgba(255, 255, 255, 0.98)");
  paint(map, "highway-name-major", "text-halo-width", 1.7);
  paint(map, "highway-name-major", "text-halo-blur", 0);

  zoomAraligi(map, "highway-name-minor", 13);
  layout(map, "highway-name-minor", "symbol-placement", "line");
  layout(map, "highway-name-minor", "symbol-spacing", 130);
  layout(map, "highway-name-minor", "text-max-angle", 60);
  layout(map, "highway-name-minor", "text-padding", 1);
  layout(map, "highway-name-minor", "text-allow-overlap", false);
  layout(map, "highway-name-minor", "text-ignore-placement", false);
  layout(map, "highway-name-minor", "text-size", [
    "interpolate",
    ["linear"],
    ["zoom"],
    13,
    10,
    15,
    11.5,
    17,
    13,
    18,
    14,
  ]);
  paint(map, "highway-name-minor", "text-color", "#2C4A3E");
  paint(map, "highway-name-minor", "text-halo-color", "rgba(255, 255, 255, 0.96)");
  paint(map, "highway-name-minor", "text-halo-width", 1.5);
  paint(map, "highway-name-minor", "text-halo-blur", 0);

  zoomAraligi(map, "highway-name-path", 15);
  layout(map, "highway-name-path", "symbol-placement", "line");
  layout(map, "highway-name-path", "symbol-spacing", 120);
  layout(map, "highway-name-path", "text-max-angle", 60);
  layout(map, "highway-name-path", "text-padding", 1);
  layout(map, "highway-name-path", "text-allow-overlap", false);
  layout(map, "highway-name-path", "text-ignore-placement", false);
  layout(map, "highway-name-path", "text-size", [
    "interpolate",
    ["linear"],
    ["zoom"],
    15,
    10,
    17,
    12,
    18,
    13,
  ]);
  paint(map, "highway-name-path", "text-color", "#456356");
  paint(map, "highway-name-path", "text-halo-color", "rgba(255, 255, 255, 0.94)");
  paint(map, "highway-name-path", "text-halo-width", 1.3);
  paint(map, "highway-name-path", "text-halo-blur", 0);

  // Semt / mahalle / ilçe etiketleri
  for (const id of ["label_other", "label_village", "label_town", "label_city"]) {
    paint(map, id, "text-color", "#1B4332");
    paint(map, id, "text-halo-color", "rgba(255, 255, 255, 0.96)");
    paint(map, id, "text-halo-width", 1.6);
    paint(map, id, "text-halo-blur", 0);
  }
}
