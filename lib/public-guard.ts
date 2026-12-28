import { jsonError } from "./http";
import { rateLimit } from "./rate-limit";
import { sameOrigin } from "./session";

export function clientIp(request: Request) {
  // Cloudflare sets this header. A visitor can forge the first x-forwarded-for value.
  const connecting = request.headers.get("cf-connecting-ip");
  if (connecting) return connecting.trim().slice(0, 80);
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim().slice(0, 80);
  return "local";
}

export function guardPublicWrite(request: Request, bucket: string, limit = 20) {
  if (!sameOrigin(request)) return jsonError("That request was blocked.", 403);
  if (!rateLimit(`${bucket}:${clientIp(request)}`, limit, 15 * 60 * 1000)) {
    return jsonError("Please wait a few minutes and try again.", 429);
  }
  return null;
}

export function isSpam(value: FormDataEntryValue | null | undefined) {
  return typeof value === "string" && value.trim().length > 0;
}
