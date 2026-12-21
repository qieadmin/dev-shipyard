import { createIsomorphicFn } from "@tanstack/react-start";
import { getRequest, getRequestHeader } from "@tanstack/react-start/server";
import { PUBLIC_SITE_URL } from "@/lib/site-hosts";

/** https origin of the current request, for canonical tags and absolute SEO URLs. */
export const seoOrigin = createIsomorphicFn()
  .server(() => {
    const host = getRequestHeader("host") || new URL(getRequest().url).host;
    const local = /^(localhost|127\.|\[::1\])/.test(host);
    return `${local ? "http:" : "https:"}//${host}`;
  })
  .client(() => window.location.origin);

/** Path of the current page, without search or hash. */
export const seoPath = createIsomorphicFn()
  .server(() => new URL(getRequest().url).pathname)
  .client(() => window.location.pathname);

export function canonicalHref(pathname: string, origin = PUBLIC_SITE_URL): string {
  const base = origin.replace(/\/+$/, "");
  if (!pathname || pathname === "/") return `${base}/`;
  const path = pathname.startsWith("/") ? pathname : `/${pathname}`;
  const clean = path.length > 1 && path.endsWith("/") ? path.slice(0, -1) : path;
  return `${base}${clean}`;
}
