import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth/auth-form";
import { getOptionalCurrentUser } from "@/server/identity/current-user";

export const dynamic = "force-dynamic";

export default async function SignUpPage() {
  const user = await getOptionalCurrentUser();
  if (user) {
    redirect("/");
  }
  return <AuthForm mode="signup" />;
}
