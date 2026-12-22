import { currentUser } from "@/lib/auth";
import { route } from "@/lib/http";
import { aiConfigured, MODEL } from "@/lib/ai";
import { purgeSometimes } from "@/lib/live";
import { brandForUser, getSchool, schoolBlock } from "@/lib/school";

export const GET = route(async () => {
  const user = await currentUser();
  if (!user) return { user: null };
  await purgeSometimes();
  const school = await getSchool(user.school_id);
  return {
    user,
    brand: await brandForUser(user),
    school: school
      ? { id: school.id, name: school.name, board: school.board, pilot_ends: school.pilot_ends, status: school.status, blocked: schoolBlock(school) }
      : null,
    ai: { configured: aiConfigured(), model: MODEL },
  };
});
