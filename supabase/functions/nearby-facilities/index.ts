// Supabase Edge Function
// File: supabase/functions/nearby-facilities/index.ts
// Deploy: supabase functions deploy nearby-facilities

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const OVERPASS_ENDPOINTS = [
  "https://lz4.overpass-api.de/api/interpreter",
  "https://z.overpass-api.de/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
];

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function buildQuery(
  latitude: number,
  longitude: number,
  radius: number,
  category: string,
) {
  const around = `(around:${radius},${latitude},${longitude})`;

  if (category === "psychologist") {
    return `
      [out:json][timeout:25];
      (
        nwr${around}["healthcare"~"^(psychologist|psychotherapist|psychology)$",i];
        nwr${around}["healthcare:speciality"~"psycholog",i];
        nwr${around}["healthcare:specialty"~"psycholog",i];
        nwr${around}["name"~"psikolog|psychologist|psychology clinic",i];
      );
      out center tags;
    `;
  }

  if (category === "psychiatrist") {
    return `
      [out:json][timeout:25];
      (
        nwr${around}["healthcare"="psychiatrist"];
        nwr${around}["healthcare:speciality"~"psychiatr",i];
        nwr${around}["healthcare:specialty"~"psychiatr",i];
        nwr${around}["name"~"psikiater|psychiatrist",i];
      );
      out center tags;
    `;
  }

  // Cari RSJ berdasarkan nama dan tag spesialisasi kesehatan jiwa.
  // Tidak memasukkan semua rumah sakit umum agar hasil tidak menyesatkan.
  return `
    [out:json][timeout:25];
    (
      nwr${around}["name"~"rumah sakit jiwa|\\bRSJ\\b|mental hospital|psychiatric hospital|psychiatric center|psychiatric centre",i];
      nwr${around}["amenity"="hospital"]["healthcare:speciality"~"psychiatr|mental_health",i];
      nwr${around}["amenity"="hospital"]["healthcare:specialty"~"psychiatr|mental_health",i];
      nwr${around}["healthcare"="hospital"]["healthcare:speciality"~"psychiatr|mental_health",i];
      nwr${around}["healthcare"="hospital"]["healthcare:specialty"~"psychiatr|mental_health",i];
      nwr${around}["healthcare"~"^(psychiatry|mental_health|psychiatric)$",i];
    );
    out center tags;
  `;
}

async function queryOverpass(query: string) {
  let lastError =
    "Tidak ada server OpenStreetMap Overpass yang dapat dihubungi.";

  for (const endpoint of OVERPASS_ENDPOINTS) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 28000);

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: `data=${encodeURIComponent(query)}`,
        signal: controller.signal,
      });

      const responseText = (await response.text()).trim();

      if (!response.ok) {
        lastError = `Server Overpass mengembalikan HTTP ${response.status}.`;
        continue;
      }

      let parsed: { elements?: unknown[]; remark?: string };
      try {
        parsed = JSON.parse(responseText);
      } catch {
        lastError = "Server Overpass mengirim respons yang bukan JSON.";
        continue;
      }

      if (!Array.isArray(parsed.elements)) {
        lastError =
          parsed.remark || "Respons Overpass tidak memiliki data fasilitas.";
        continue;
      }

      return parsed.elements;
    } catch (error) {
      lastError =
        error instanceof Error
          ? error.name === "AbortError"
            ? "Pencarian ke OpenStreetMap melewati batas waktu."
            : error.message
          : "Gagal menghubungi server Overpass.";
    } finally {
      clearTimeout(timeout);
    }
  }

  throw new Error(lastError);
}

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (request.method !== "POST") {
    return jsonResponse({ success: false, error: "Gunakan metode POST." }, 405);
  }

  try {
    const body = await request.json();

    const latitude = Number(body.latitude);
    const longitude = Number(body.longitude);
    const category = String(body.category || "");
    const requestedRadius = Number(body.radius || 20000);

    if (
      !Number.isFinite(latitude) ||
      latitude < -90 ||
      latitude > 90 ||
      !Number.isFinite(longitude) ||
      longitude < -180 ||
      longitude > 180
    ) {
      return jsonResponse(
        {
          success: false,
          error: "Koordinat latitude/longitude tidak valid.",
        },
        400,
      );
    }

    if (!["hospital", "psychologist", "psychiatrist"].includes(category)) {
      return jsonResponse(
        {
          success: false,
          error: "Kategori fasilitas tidak dikenal.",
        },
        400,
      );
    }

    const radius = Math.min(Math.max(requestedRadius, 1000), 20000);
    const query = buildQuery(latitude, longitude, radius, category);
    const elements = await queryOverpass(query);

    // Penting: frontend memeriksa data.success === true.
    return jsonResponse({
      success: true,
      elements,
      total: elements.length,
      radius,
      category,
      source: "OpenStreetMap / Overpass API",
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Terjadi kesalahan pada server pencarian.";

    return jsonResponse(
      {
        success: false,
        error: message,
      },
      502,
    );
  }
});
