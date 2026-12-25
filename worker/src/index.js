/**
 * Cincin Vespera — Collaborative Atlas Cloud API (Cloudflare Workers + D1 SQLite)
 * Open group editing (editor name tracked + full edit_history snapshots for safe rollback).
 */

const ALLOWED_ORIGINS = new Set([
  "https://azurakey07-ux.github.io",
  "http://localhost:8787",
  "http://127.0.0.1:8787",
  "http://localhost:8080",
  "http://127.0.0.1:8080"
]);

const MAX_PAYLOAD_BYTES = 450_000; // Generous cap (~450 KB) to support compressed custom city artwork

function corsHeaders(request) {
  const origin = request.headers.get("Origin") || "";
  const allowOrigin = ALLOWED_ORIGINS.has(origin) ? origin : "*";
  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Methods": "GET, PUT, POST, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, X-Editor-Name",
    "Access-Control-Max-Age": "86400",
    "Cache-Control": "no-store"
  };
}

function jsonResponse(request, data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...corsHeaders(request)
    }
  });
}

function sanitizeEditorName(raw) {
  const clean = String(raw || "").trim().slice(0, 48);
  return clean || "Kartografer Tamu";
}

function sanitizeLocationPayload(id, body) {
  if (!body || typeof body !== "object") {
    throw new Error("Payload lokasi tidak valid.");
  }
  const name = String(body.name || "").trim().slice(0, 120);
  const code = String(body.code || id).trim().toUpperCase().slice(0, 10);
  if (!name) throw new Error("Nama lokasi wajib diisi.");

  const toStringList = (arr, maxItems = 40, maxLen = 280) =>
    Array.isArray(arr)
      ? arr.map((v) => String(v || "").trim().slice(0, maxLen)).filter(Boolean).slice(0, maxItems)
      : [];

  const clean = {
    id,
    code,
    name,
    mapLabel: body.mapLabel ? String(body.mapLabel).trim().slice(0, 60) : undefined,
    epithet: String(body.epithet || "").trim().slice(0, 140),
    polity: String(body.polity || "").trim().slice(0, 160),
    continent: String(body.continent || "").trim().slice(0, 120),
    category: ["empire", "kingdom", "elf", "extreme", "mystery"].includes(body.category)
      ? body.category
      : "kingdom",
    danger: ["Rendah", "Sedang", "Tinggi", "EXTREME"].includes(body.danger)
      ? body.danger
      : "Rendah",
    techLevel: Math.max(0, Math.min(5, Number(body.techLevel) || 0)),
    population: String(body.population || "").trim().slice(0, 120),
    climate: String(body.climate || "").trim().slice(0, 120),
    economy: String(body.economy || "").trim().slice(0, 140),
    x: Math.max(0, Math.min(2000, Math.round(Number(body.x) || 1000))),
    y: Math.max(0, Math.min(1500, Math.round(Number(body.y) || 750))),
    summary: String(body.summary || "").trim().slice(0, 420),
    lore: String(body.lore || "").trim().slice(0, 4000),
    artifacts: toStringList(body.artifacts, 15, 360),
    highlights: toStringList(body.highlights, 20, 260),
    sublistTitle: String(body.sublistTitle || "").trim().slice(0, 140),
    sublist: toStringList(body.sublist, 40, 260)
  };

  if (typeof body.image === "string") {
    const img = body.image.trim();
    if (
      img.startsWith("assets/") ||
      img.startsWith("https://") ||
      img.startsWith("http://") ||
      img.startsWith("data:image/jpeg;base64,") ||
      img.startsWith("data:image/webp;base64,") ||
      img.startsWith("data:image/png;base64,")
    ) {
      clean.image = img;
    }
  }
  if (body.labelAbove) clean.labelAbove = true;

  return clean;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(request) });
    }

    try {
      // Health check
      if (request.method === "GET" && (path === "/" || path === "/api/health")) {
        return jsonResponse(request, { ok: true, service: "vespera-atlas-api", storage: "cloudflare-d1" });
      }

      // GET /api/atlas — load all cloud locations + world_meta
      if (request.method === "GET" && path === "/api/atlas") {
        const locRows = await env.DB.prepare(
          "SELECT id, payload, updated_by, updated_at, version, deleted FROM locations ORDER BY updated_at ASC"
        ).all();

        const metaRows = await env.DB.prepare(
          "SELECT key, value, updated_by, updated_at FROM world_meta"
        ).all();

        const locations = [];
        const deletedIds = [];
        let latestUpdate = null;

        for (const row of locRows.results || []) {
          if (!latestUpdate || row.updated_at > latestUpdate) latestUpdate = row.updated_at;
          if (row.deleted) {
            deletedIds.push(row.id);
            continue;
          }
          try {
            const parsed = JSON.parse(row.payload);
            parsed._meta = {
              updatedBy: row.updated_by,
              updatedAt: row.updated_at,
              version: row.version
            };
            locations.push(parsed);
          } catch {
            // Skip malformed row safely
          }
        }

        const meta = {};
        for (const m of metaRows.results || []) {
          if (!latestUpdate || m.updated_at > latestUpdate) latestUpdate = m.updated_at;
          meta[m.key] = {
            value: m.value,
            updatedBy: m.updated_by,
            updatedAt: m.updated_at
          };
        }

        return jsonResponse(request, {
          ok: true,
          locations,
          deletedIds,
          meta,
          latestUpdate
        });
      }

      // PUT /api/locations/:id — upsert edited or newly created location
      const locMatch = path.match(/^\/api\/locations\/([A-Za-z0-9_-]{1,48})$/);
      if (locMatch && request.method === "PUT") {
        const locId = locMatch[1];
        const rawText = await request.text();
        if (rawText.length > MAX_PAYLOAD_BYTES) {
          return jsonResponse(request, { ok: false, error: "Ukuran data/gambar melebihi batas (maks 450 KB)." }, 413);
        }

        let parsedBody;
        try {
          parsedBody = JSON.parse(rawText);
        } catch {
          return jsonResponse(request, { ok: false, error: "Format JSON tidak valid." }, 400);
        }

        const editorName = sanitizeEditorName(parsedBody.editorName || request.headers.get("X-Editor-Name"));
        const locData = sanitizeLocationPayload(locId, parsedBody.location || parsedBody);
        const now = new Date().toISOString();
        const payloadStr = JSON.stringify(locData);

        const existing = await env.DB.prepare(
          "SELECT version, payload FROM locations WHERE id = ?"
        ).bind(locId).first();

        const nextVersion = existing ? (existing.version || 0) + 1 : 1;
        const action = existing ? "update" : "create";

        await env.DB.batch([
          env.DB.prepare(
            `INSERT INTO locations (id, payload, updated_by, updated_at, version, deleted)
             VALUES (?, ?, ?, ?, ?, 0)
             ON CONFLICT(id) DO UPDATE SET
               payload = excluded.payload,
               updated_by = excluded.updated_by,
               updated_at = excluded.updated_at,
               version = excluded.version,
               deleted = 0`
          ).bind(locId, payloadStr, editorName, now, nextVersion),
          env.DB.prepare(
            `INSERT INTO edit_history (location_id, editor_name, action, snapshot, created_at)
             VALUES (?, ?, ?, ?, ?)`
          ).bind(locId, editorName, action, payloadStr, now)
        ]);

        console.log(JSON.stringify({ event: "location_saved", locId, action, editorName, version: nextVersion }));
        return jsonResponse(request, {
          ok: true,
          id: locId,
          version: nextVersion,
          updatedBy: editorName,
          updatedAt: now,
          location: {
            ...locData,
            _meta: { updatedBy: editorName, updatedAt: now, version: nextVersion }
          }
        });
      }

      // DELETE /api/locations/:id — soft delete with history backup
      if (locMatch && request.method === "DELETE") {
        const locId = locMatch[1];
        const editorName = sanitizeEditorName(request.headers.get("X-Editor-Name"));
        const now = new Date().toISOString();

        const existing = await env.DB.prepare(
          "SELECT payload, version FROM locations WHERE id = ?"
        ).bind(locId).first();

        const snapshot = existing ? existing.payload : JSON.stringify({ id: locId });
        const nextVersion = existing ? (existing.version || 0) + 1 : 1;

        await env.DB.batch([
          env.DB.prepare(
            `INSERT INTO locations (id, payload, updated_by, updated_at, version, deleted)
             VALUES (?, ?, ?, ?, ?, 1)
             ON CONFLICT(id) DO UPDATE SET
               updated_by = excluded.updated_by,
               updated_at = excluded.updated_at,
               version = excluded.version,
               deleted = 1`
          ).bind(locId, snapshot, editorName, now, nextVersion),
          env.DB.prepare(
            `INSERT INTO edit_history (location_id, editor_name, action, snapshot, created_at)
             VALUES (?, ?, 'delete', ?, ?)`
          ).bind(locId, editorName, snapshot, now)
        ]);

        console.log(JSON.stringify({ event: "location_deleted", locId, editorName }));
        return jsonResponse(request, { ok: true, id: locId, deleted: true, updatedAt: now });
      }

      // GET /api/history/:id — last 12 revisions for safe audit / restore
      const histMatch = path.match(/^\/api\/history\/([A-Za-z0-9_-]{1,48})$/);
      if (histMatch && request.method === "GET") {
        const locId = histMatch[1];
        const rows = await env.DB.prepare(
          "SELECT id, editor_name, action, snapshot, created_at FROM edit_history WHERE location_id = ? ORDER BY id DESC LIMIT 12"
        ).bind(locId).all();

        return jsonResponse(request, {
          ok: true,
          locationId: locId,
          history: (rows.results || []).map((r) => ({
            revisionId: r.id,
            editorName: r.editor_name,
            action: r.action,
            createdAt: r.created_at,
            snapshot: (() => { try { return JSON.parse(r.snapshot); } catch { return null; } })()
          }))
        });
      }

      // PUT /api/meta/outer-notes — collaborative Outer Expanse notes
      if (request.method === "PUT" && path === "/api/meta/outer-notes") {
        const rawText = await request.text();
        if (rawText.length > 60_000) {
          return jsonResponse(request, { ok: false, error: "Catatan terlalu panjang." }, 413);
        }
        const parsed = JSON.parse(rawText);
        const value = String(parsed.value || "").slice(0, 12000);
        const editorName = sanitizeEditorName(parsed.editorName || request.headers.get("X-Editor-Name"));
        const now = new Date().toISOString();

        await env.DB.prepare(
          `INSERT INTO world_meta (key, value, updated_by, updated_at)
           VALUES ('outer_notes', ?, ?, ?)
           ON CONFLICT(key) DO UPDATE SET
             value = excluded.value,
             updated_by = excluded.updated_by,
             updated_at = excluded.updated_at`
        ).bind(value, editorName, now).run();

        console.log(JSON.stringify({ event: "outer_notes_saved", editorName }));
        return jsonResponse(request, { ok: true, updatedBy: editorName, updatedAt: now });
      }

      return jsonResponse(request, { ok: false, error: "Endpoint tidak ditemukan." }, 404);
    } catch (err) {
      console.error(JSON.stringify({ event: "worker_error", message: err?.message || String(err) }));
      return jsonResponse(request, { ok: false, error: err?.message || "Kesalahan server." }, 500);
    }
  }
};
