import { withAuth } from "next-auth/middleware";

export default withAuth({
  pages: { signIn: "/admin/login" },
  callbacks: {
    authorized: ({ token }) => ["ADMIN", "EDITOR", "MODERATOR"].includes(
      typeof token?.role === "string" ? token.role : ""
    )
  }
});

export const config = {
  matcher: ["/admin/((?!login).*)"]
};