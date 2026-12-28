import { redirect } from "next/navigation";

// The shop app has no public home page; the dashboard sends signed-out users to login.
export default function Home() {
  redirect("/dashboard");
}
