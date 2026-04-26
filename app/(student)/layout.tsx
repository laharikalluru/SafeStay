import { SidebarNav } from "@/components/sidebar-nav";

export default function StudentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-background">
      <SidebarNav userRole="student" />
      <main className="lg:pl-64">
        {children}
      </main>
    </div>
  );
}
