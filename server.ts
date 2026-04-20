import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import dotenv from "dotenv";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Simple API to get OAuth URL
  app.get("/api/auth/url", (req, res) => {
    if (!process.env.SPOTIFY_CLIENT_ID || !process.env.SPOTIFY_CLIENT_SECRET) {
      res.status(400).json({ error: "MISSING_CREDENTIALS" });
      return;
    }

    const redirectUri = `${process.env.APP_URL}/auth/callback`;
    const scopes = [
      "user-read-private",
      "user-read-email",
      "user-library-read",
      "playlist-read-private",
      "streaming",
      "user-modify-playback-state",
      "user-read-playback-state"
    ].join(" ");

    const params = new URLSearchParams({
      client_id: process.env.SPOTIFY_CLIENT_ID || "",
      response_type: "code",
      redirect_uri: redirectUri,
      scope: scopes,
    });

    res.json({ url: `https://accounts.spotify.com/authorize?${params.toString()}` });
  });

  // Proxy route for audio preview to avoid CORS issues with Web Audio API
  app.get("/api/proxy-audio", async (req, res) => {
    const { url } = req.query;
    if (!url || typeof url !== "string") {
      res.status(400).send("No URL provided");
      return;
    }
    
    try {
      const response = await fetch(url);
      if (!response.ok) {
         res.status(response.status).send(response.statusText);
         return;
      }
      
      response.headers.forEach((value, key) => {
        if (key.toLowerCase() === 'content-type' || key.toLowerCase() === 'content-length' || key.toLowerCase() === 'accept-ranges') {
           res.setHeader(key, value);
        }
      });
      // Enable CORS for localhost
      res.setHeader("Access-Control-Allow-Origin", "*");
      
      const buffer = await response.arrayBuffer();
      res.send(Buffer.from(buffer));
    } catch (e) {
      console.error("Proxy error", e);
      res.status(500).send("Proxy error");
    }
  });

  // OAuth Callback Route
  app.get(["/auth/callback", "/auth/callback/"], async (req, res) => {
    const { code } = req.query;
    const redirectUri = `${process.env.APP_URL}/auth/callback`;

    if (!code) {
      res.status(400).send("No code provided.");
      return;
    }

    try {
      const response = await fetch("https://accounts.spotify.com/api/token", {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          Authorization: `Basic ${Buffer.from(`${process.env.SPOTIFY_CLIENT_ID}:${process.env.SPOTIFY_CLIENT_SECRET}`).toString("base64")}`,
        },
        body: new URLSearchParams({
          grant_type: "authorization_code",
          code: code as string,
          redirect_uri: redirectUri,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        console.error("Spotify Auth Error:", data);
        res.status(400).send(`Authentication failed: ${JSON.stringify(data)}`);
        return;
      }

      // Return static HTML with postMessage success to popup
      res.send(`
        <html>
          <body>
            <script>
              if (window.opener) {
                window.opener.postMessage(
                  { type: 'SPOTIFY_OAUTH_SUCCESS', tokens: ${JSON.stringify(data)} }, 
                  '*'
                );
                window.close();
              } else {
                window.location.href = '/';
              }
            </script>
            <p>Authentication successful. This window should close automatically.</p>
          </body>
        </html>
      `);
    } catch (e) {
      console.error(e);
      res.status(500).send("Internal server error during authentication.");
    }
  });

  // Spotify API Proxy Endpoints to avoid CORS if needed
  // ...

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
