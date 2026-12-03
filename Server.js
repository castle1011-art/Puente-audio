const express = require("express");
const cors = require("cors");

const app = express();
app.use(cors());

const PORT = process.env.PORT || 3000;

app.get("/descargar", async (req, res) => {
  const { url, nombre } = req.query;
  if (!url) return res.status(400).json({ error: "Falta el enlace." });

  try {
    const response = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0" }
    });
    const contentType = response.headers.get("content-type") || "";

    let audioUrl = url;

    if (contentType.includes("text/html")) {
      const html = await response.text();
      const ogAudioMatch =
        html.match(/property="og:audio"\s+content="([^"]+)"/i) ||
        html.match(/content="([^"]+)"\s+property="og:audio"/i) ||
        html.match(/https:\/\/[^"'\\\s]+\.mp3/i);

      if (!ogAudioMatch) {
        return res.status(404).json({ error: "No se encontró un archivo de audio público en ese enlace." });
      }
      audioUrl = ogAudioMatch[1] || ogAudioMatch[0];
    }

    const audioRes = await fetch(audioUrl);
    if (!audioRes.ok) throw new Error("No se pudo obtener el audio.");

    const safeName = (nombre || "cancion").replace(/[^a-zA-Z0-9-_ ]/g, "").trim() || "cancion";
    res.setHeader("Content-Disposition", `attachment; filename="${safeName}.mp3"`);
    res.setHeader("Content-Type", "audio/mpeg");

    const buffer = Buffer.from(await audioRes.arrayBuffer());
    res.send(buffer);
  } catch (err) {
    res.status(500).json({ error: "Error al procesar el enlace: " + err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Servidor puente activo en puerto ${PORT}`);
});
