
import { Header } from "./Header";
import { SidebarNav } from "./SidebarNav";
import { useIsMobile, useSidebar } from "@/hooks/use-mobile";

interface LayoutProps {
  children: React.ReactNode;
}

export function Layout({ children }: LayoutProps) {
  console.log("[Layout] Component rendered with children:", children);
  const isMobile = useIsMobile();
  const { sidebarOpen } = useSidebar();

  return (
    <div className="min-h-screen">
      {/* Fixed Header */}
      <Header />

      {/* Fixed Sidebar for Desktop */}
      {!isMobile && (
        <div className="fixed left-0 top-[94px] w-64 h-[calc(100vh-94px)] border-r bg-background p-4 overflow-y-auto z-20">
          <SidebarNav />
        </div>
      )}

      {/* Mobile Sidebar (overlay) */}
      {isMobile && sidebarOpen && (
        <div className="fixed left-0 top-[94px] w-64 h-[calc(100vh-94px)] border-r bg-background p-4 overflow-y-auto z-30">
          <SidebarNav />
        </div>
      )}

      {/* Overlay when sidebar is open on mobile */}
      {isMobile && sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-20"
          onClick={() => useSidebar().toggleSidebar()}
        />
      )}

      {/* Main Content Area */}
      <main className={`min-h-screen ${!isMobile ? 'ml-64' : ''}`}>
        <div className="pt-[110px] px-4 pb-4 md:pt-[120px] md:px-6 md:pb-6">
          {console.log("[Layout] Rendering children in main content area")}
          {children}
        </div>
      </main>
    </div>
  );
}
