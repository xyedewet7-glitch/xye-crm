// Lets the Lead finder and Marketing desk pages, first made as Claude artifacts, run inside the CRM.
// It answers the parts of window.claude they use with the CRM's own routes under /api/tools.
(() => {
  const tool = location.pathname.split("/").pop().replace(".html", "");
  const problem = (message, code) => Object.assign(new Error(message), { code });

  async function api(path, options) {
    let r;
    try {
      r = await fetch("/api/tools/" + path, options);
    } catch {
      throw problem("You seem to be offline. Try again.", "offline");
    }
    if (r.redirected) throw problem("You have been signed out. Sign in to the CRM again.", "signed_out");
    const body = await r.json().catch(() => null);
    if (!r.ok) throw problem(body?.error || "That did not work. Try again.", body?.code || "failed");
    return body;
  }
  const send = (path, body, method = "POST") =>
    api(path, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

  let status;
  const switches = () => (status ||= api("status").catch((e) => { status = null; throw e; }));

  const db = {
    doc(path) {
      const at = path.indexOf("/"), collection = path.slice(0, at), id = path.slice(at + 1);
      return {
        set: (data) => send("docs", { tool, collection, id, data }, "PUT"),
        delete: () => api("docs?" + new URLSearchParams({ tool, collection, id }), { method: "DELETE" }),
      };
    },
    collection: (collection) => ({
      async get() {
        const docs = await api("docs?" + new URLSearchParams({ tool, collection }));
        return { docs: docs.map((d) => ({ id: d.id, data: () => d.data })) };
      },
    }),
  };
  const assets = {
    upload: (blob) => api("files", { method: "POST", headers: { "Content-Type": blob.type }, body: blob }),
    delete: (id) => api("files/" + id, { method: "DELETE" }),
  };
  const downloads = {
    async save({ filename, data }) {
      const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(data), download: filename });
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    },
  };
  const sample = {
    async json(prompt) {
      const { text } = await send("write", { prompt });
      return JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1));
    },
  };
  const mcp = { callTool: (_server, _tool, input) => send("search", input) };

  window.claude = {
    async use(name) {
      if (name === "sample") {
        if (tool !== "marketing-desk" || !(await switches()).write) throw problem("Not switched on", "disabled");
        return sample;
      }
      return { db, assets, downloads, mcp }[name];
    },
  };
  window.northdeskCrm = {
    leads: async (action, p) => (await send("leads", { action, p })).result,
    canSearch: async () => (await switches().catch(() => null))?.search === true,
  };

  // Follow the CRM's light or dark setting.
  try {
    const crm = parent.document.documentElement;
    const follow = () => { document.documentElement.dataset.theme = crm.classList.contains("dark") ? "dark" : "light"; };
    follow();
    if (parent !== window) new MutationObserver(follow).observe(crm, { attributes: true, attributeFilter: ["class"] });
  } catch {}
})();
