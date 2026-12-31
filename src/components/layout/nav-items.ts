import {
  LayoutDashboard,
  Users,
  KanbanSquare,
  CheckSquare,
  StickyNote,
  CalendarDays,
  Sparkles,
  Settings,
  PhoneCall,
  Radar,
  Megaphone,
  Inbox,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

export const NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Customers", href: "/customers", icon: Users },
  { label: "Sales", href: "/sales", icon: PhoneCall },
  { label: "Lead finder", href: "/lead-finder", icon: Radar },
  { label: "Marketing desk", href: "/marketing-desk", icon: Megaphone },
  { label: "Client leads", href: "/client-leads", icon: Inbox },
  { label: "Deals", href: "/deals", icon: KanbanSquare },
  { label: "Tasks", href: "/tasks", icon: CheckSquare },
  { label: "Notes", href: "/notes", icon: StickyNote },
  { label: "Calendar", href: "/calendar", icon: CalendarDays },
  { label: "AI Assistant", href: "/assistant", icon: Sparkles },
  { label: "Settings", href: "/settings", icon: Settings },
];
