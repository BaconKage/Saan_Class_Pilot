import { route } from "@/lib/http";
import { brandForHost } from "@/lib/school";

export const GET = route(async (req: Request) => {
  return brandForHost(req.headers.get("x-forwarded-host") ?? req.headers.get("host"));
});
