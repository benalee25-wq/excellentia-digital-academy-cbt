// Paste your NEW Supabase project values (Project Settings > API).
// Use the "anon / public" key ONLY. Never put the service_role key here.
window.APP_CONFIG = {
  SUPABASE_URL: "https://hskbqlkpmyvppgkqkovm.supabase.co",
  SUPABASE_ANON_KEY: "sb_publishable_cHQMJ6Zsg4ENd2tIkx9NWg_SqOwCHZo",
};

window.sb = window.supabase.createClient(
  window.APP_CONFIG.SUPABASE_URL,
  window.APP_CONFIG.SUPABASE_ANON_KEY
);

window.esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// Refuse to run inside someone else's page (clickjacking protection)
if (window.top !== window.self) { document.documentElement.style.display = "none"; try { window.top.location = window.self.location; } catch (e) {} }
