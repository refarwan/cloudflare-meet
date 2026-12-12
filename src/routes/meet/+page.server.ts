import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ locals }) => {
  return {
    user: locals.user,
    isAdmin: Boolean(locals.user && locals.user.role === "admin")
  };
};
