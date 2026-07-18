import type { Metadata } from "next";
import "./globals.css";
import { getCurrentUser } from "@/lib/auth";
import { AuthProvider } from "@/components/providers/AuthProvider";
import { ToastProvider } from "@/components/providers/ToastProvider";
import { Navbar } from "@/components/Navbar";

export const metadata: Metadata = {
  title: "Digital University — Learn without limits",
  description:
    "A premium online learning platform: browse courses, track your progress, take quizzes, and earn certificates.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await getCurrentUser();

  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col bg-ivory text-ink">
        <AuthProvider initialUser={user}>
          <ToastProvider>
            <Navbar />
            <main className="flex-1">{children}</main>
            <footer className="border-t border-espresso/10 bg-ivory-dim py-8 text-center text-sm text-espresso-soft">
              <p className="font-display text-espresso">Digital University</p>
              <p className="mt-1">Learn without limits. Built for learners, instructors, and administrators alike.</p>
            </footer>
          </ToastProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
