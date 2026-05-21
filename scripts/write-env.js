const { writeFileSync } = require("node:fs");

const config = {
  supabaseUrl: process.env.SUPABASE_URL || "",
  supabaseAnonKey: process.env.SUPABASE_ANON_KEY || "",
};

writeFileSync(
  "env.js",
  `window.APP_CONFIG = ${JSON.stringify(config, null, 2)};\n`,
  "utf8",
);

console.log("Wrote env.js for Netlify build.");
