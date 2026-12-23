// Serves the staging copy on Cloudflare Pages.
// - Same addresses as the live site: /page.html stays /page.html.
// - Every response says noindex, and the browser is told to refuse Google
//   Analytics and the live form service even if a page script tries them.

const POLICY = [
  "script-src 'self' 'unsafe-inline' blob:",
  "connect-src 'self' blob: data: https://raw.githubusercontent.com",
  "form-action 'self'"
].join("; ");

async function findAsset(request, env) {
  let url = new URL(request.url);
  // Pages redirects /page.html to /page. Follow that here so the address stays.
  for (let hop = 0; hop < 3; hop += 1) {
    const headers = new Headers(request.headers);
    headers.delete("range");
    const response = await env.ASSETS.fetch(new Request(url, { method: request.method, headers }));
    const next = response.headers.get("location");
    if (response.status < 300 || response.status > 399 || !next) return response;
    const target = new URL(next, url);
    const addsSlash = target.pathname === `${new URL(request.url).pathname}/`;
    if (target.origin !== url.origin || addsSlash) return response;
    url = target;
  }
  return new Response("Not found", { status: 404 });
}

// iPhones only play video from servers that answer partial requests.
async function partial(request, response) {
  const match = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get("range") || "");
  if (!match || (!match[1] && !match[2]) || response.status !== 200 || request.method !== "GET") return response;

  const body = await response.arrayBuffer();
  const size = body.byteLength;
  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
  const headers = new Headers(response.headers);
  headers.delete("content-length");
  if (start > end) {
    headers.set("content-range", `bytes */${size}`);
    return new Response(null, { status: 416, headers });
  }
  headers.set("content-range", `bytes ${start}-${end}/${size}`);
  return new Response(body.slice(start, end + 1), { status: 206, headers });
}

export default {
  async fetch(request, env) {
    const found = await partial(request, await findAsset(request, env));
    const response = new Response(found.body, found);
    response.headers.set("x-robots-tag", "noindex, nofollow");
    response.headers.set("content-security-policy", POLICY);
    response.headers.set("accept-ranges", "bytes");
    // Always show the newest version of an idea on reload.
    response.headers.set("cache-control", "no-cache");
    return response;
  }
};
