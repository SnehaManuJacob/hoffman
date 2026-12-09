// TEMPORARY: puts the whole site behind the browser's username/password prompt.
// Works on Netlify's free plan. The login lives in Netlify environment
// variables (SITE_USER, SITE_PASSWORD), never in this public repo.
// To reopen the site, delete this file and redeploy.

const REALM = 'Basic realm="Decoding Fire", charset="UTF-8"';

function sameText(a, b) {
  // Compare in constant time so the password can't be guessed by timing.
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export default async (request, context) => {
  const user = Netlify.env.get("SITE_USER");
  const pass = Netlify.env.get("SITE_PASSWORD");

  // Fail closed: if the login isn't set up yet, keep the site hidden.
  if (!user || !pass) {
    return new Response("This site is temporarily offline.", {
      status: 503,
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
    });
  }

  const header = request.headers.get("authorization") || "";
  if (header.startsWith("Basic ")) {
    try {
      const decoded = atob(header.slice(6));
      const split = decoded.indexOf(":");
      if (split !== -1 && sameText(decoded.slice(0, split), user) && sameText(decoded.slice(split + 1), pass)) {
        return context.next();
      }
    } catch {
      // Malformed header: fall through to the login prompt.
    }
  }

  return new Response("Login required.", {
    status: 401,
    headers: {
      "WWW-Authenticate": REALM,
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
};

export const config = { path: "/*" };
