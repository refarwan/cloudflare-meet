import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ locals }) => {
  return {
    isAdmin: Boolean(locals.user && locals.user.role === "admin")
  };
};
