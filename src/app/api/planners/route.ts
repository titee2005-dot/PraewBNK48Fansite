import { planners } from "@/content/planners";
import { mergePlanners } from "@/lib/content";
import { readContent } from "@/lib/store";

// The rounds of every event for a page that stays open. Kept ready, and made anew when the admin
// page saves something.
export const dynamic = "force-static";
export const revalidate = 86400;
export async function GET() {
  return Response.json(mergePlanners(planners, (await readContent()).planners));
}
