import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = "0.0.0.0";
const STATIC_ROOT = process.env.STATIC_ROOT ? path.resolve(__dirname, process.env.STATIC_ROOT) : __dirname;

app.use(express.static(STATIC_ROOT, {
  extensions: ["html"],
  dotfiles: "ignore",
  setHeaders(res, filePath) {
    if (/\.(html|js|css|json)$/i.test(filePath)) {
      res.setHeader("Cache-Control", "no-store");
    }
  }
}));

app.get("/", (_req, res) => {
  res.sendFile(path.join(STATIC_ROOT, "index.html"));
});

app.listen(PORT, HOST, () => {
  console.log(`Baba Sultan QR Menu serving at http://${HOST}:${PORT}`);
});
