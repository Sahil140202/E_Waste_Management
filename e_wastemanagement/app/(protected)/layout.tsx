// app/(protected)/layout.tsx
import AppLayout from "@/components/AppLayout";
import { ReactNode } from "react";

export default function ProtectedLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <AppLayout>{children}</AppLayout>;
}