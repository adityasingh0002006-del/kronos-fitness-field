import { redirect } from "next/navigation";

export default function AdminLoginEntryPage() {
  redirect("http://127.0.0.1:8000/admin/login");
}
