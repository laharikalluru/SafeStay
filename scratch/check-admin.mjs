import { createClient } from "@supabase/supabase-js";
import fs from "fs";

// Load .env.local
const envFile = fs.readFileSync(".env.local", "utf8");
const envVars = {};
envFile.split("\n").forEach(line => {
  const match = line.match(/^([^=]+)=(.*)$/);
  if (match) {
    envVars[match[1].trim()] = match[2].trim();
  }
});

const url = envVars["NEXT_PUBLIC_SUPABASE_URL"];
const key = envVars["NEXT_PUBLIC_SUPABASE_ANON_KEY"];
// Use service role if available for full access
const serviceKey = envVars["SUPABASE_SERVICE_ROLE_KEY"] || key;

const supabase = createClient(url, serviceKey);

async function check() {
  const { data: profiles, error: pErr } = await supabase.from("profiles").select("*").eq("role", "admin");
  console.log("Admin Profiles:", profiles);
  console.log("Profile Error:", pErr);
}

check();
