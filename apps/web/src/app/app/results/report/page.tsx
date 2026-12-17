import { redirect } from "next/navigation";

// The parent report screen was removed together with the old (paid, family) model.
export default function ReportRemoved() {
  redirect("/app/results");
}
