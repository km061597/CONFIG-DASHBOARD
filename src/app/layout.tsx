import "./globals.css";
import type { ReactNode } from "react";

export const metadata = {
  title: "Claude Code Config Dashboard",
  description: "Inspect and manage Claude Code configuration across scopes",
};

export default function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
