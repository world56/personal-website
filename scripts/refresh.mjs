const port = env("PORT") || "3000";
const base = `http://127.0.0.1:${port}`;

await waitUntilReady();
await revalidate();

const pages = ["/", "/life", "/notes", "/projects", "/message", "/sitemap.xml"];
let sitemap = "";
for (const path of pages) {
  const body = await fetchPath(path);
  if (path === "/sitemap.xml") sitemap = body;
}

const paths = new Set();
for (const match of sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)) {
  try {
    const pathname = new URL(match[1]).pathname;
    if (pathname && pathname !== "/") paths.add(pathname);
  } catch {
    continue;
  }
}
for (const path of paths) {
  await fetchPath(path);
}

function env(name) {
  const values = process.env;
  return values[name];
}

async function waitUntilReady() {
  for (let attempt = 1; attempt <= 30; attempt += 1) {
    try {
      const response = await fetch(`${base}/`);
      await response.arrayBuffer();
      return;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
  }
  throw new Error("Server did not accept requests");
}

async function revalidate() {
  const response = await fetch(`${base}/api/revalidate`, {
    method: "POST",
    headers: { "x-revalidate-key": env("SECRET") || "" },
  });
  console.log(`revalidate ${response.status}`);
  if (!response.ok) {
    throw new Error("Revalidate failed");
  }
}

async function fetchPath(path) {
  const response = await fetch(`${base}${path}`);
  console.log(`refresh ${response.status} ${path}`);
  return response.text();
}
