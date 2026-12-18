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
  { label: "Deals", href: "/deals", icon: KanbanSquare },
  { label: "Tasks", href: "/tasks", icon: CheckSquare },
  { label: "Notes", href: "/notes", icon: StickyNote },
  { label: "Calendar", href: "/calendar", icon: CalendarDays },
  { label: "AI Assistant", href: "/assistant", icon: Sparkles },
  { label: "Settings", href: "/settings", icon: Settings },
];
