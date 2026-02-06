import cors from "cors";
import express from "express";
import { spawn } from "node:child_process";
import { constants } from "node:fs";
import { access } from "node:fs/promises";
import path from "node:path";

const PORT = Number.parseInt(process.env.PORT || "8080", 10);
const SCRIPT_DIR = process.env.SCRIPT_DIR || "/opt/bunyfm";
const BUNY_SAY_SCRIPT = process.env.BUNY_SAY_SCRIPT || "buny-say.sh";
const CORS_ORIGIN = process.env.CORS_ORIGIN || "*";
const MAX_TEXT_LENGTH = Number.parseInt(process.env.MAX_TEXT_LENGTH || "0", 10);

const app = express();
app.use(express.json({ limit: "64kb" }));
app.use(cors(buildCorsOptions(CORS_ORIGIN)));

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

app.post("/api/bunny-say", async (req, res) => {
  const { text, ava, noSignoff } = req.body ?? {};

  if (typeof text !== "string" || text.trim().length === 0) {
    return res.status(400).json({ ok: false, error: "text is required" });
  }

  if (MAX_TEXT_LENGTH > 0 && text.length > MAX_TEXT_LENGTH) {
    return res
      .status(413)
      .json({ ok: false, error: `text exceeds ${MAX_TEXT_LENGTH} characters` });
  }

  const scriptPath = path.join(SCRIPT_DIR, BUNY_SAY_SCRIPT);

  try {
    await access(scriptPath, constants.F_OK);
  } catch {
    return res
      .status(500)
      .json({ ok: false, error: `script not found: ${scriptPath}` });
  }

  const args = [scriptPath, text];
  if (ava) args.push("--ava");
  if (noSignoff) args.push("--no-signoff");

  let responded = false;
  const child = spawn("bash", args, {
    cwd: SCRIPT_DIR,
    env: process.env,
  });

  let stdout = "";
  let stderr = "";

  child.stdout.on("data", (chunk) => {
    stdout += chunk.toString();
  });

  child.stderr.on("data", (chunk) => {
    stderr += chunk.toString();
  });

  child.on("error", (error) => {
    if (responded) return;
    responded = true;
    res.status(500).json({ ok: false, error: error.message });
  });

  child.on("close", (code) => {
    if (responded) return;
    responded = true;

    if (code === 0) {
      res.json({ ok: true, code, stdout, stderr });
    } else {
      res.status(500).json({ ok: false, code, stdout, stderr });
    }
  });
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`bunyfm backend listening on :${PORT}`);
  console.log(`script dir: ${SCRIPT_DIR}`);
  console.log(`bunny-say script: ${BUNY_SAY_SCRIPT}`);
});

function buildCorsOptions(value) {
  if (value === "*") {
    return { origin: "*" };
  }

  const origins = value
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  if (origins.length === 0) {
    return { origin: false };
  }

  return { origin: origins };
}
