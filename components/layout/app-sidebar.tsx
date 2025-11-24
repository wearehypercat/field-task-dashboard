"use client"

import type React from "react"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  LayoutDashboard,
  Briefcase,
  CalendarDays,
  Users,
  Clock,
  Tags,
  MapPin,
  Calculator,
  ChevronDown,
  Zap,
  MessageSquare,
  Repeat,
  ClipboardList,
  Building,
  HomeIcon,
  Settings,
  FileText,
  type LucideIcon,
} from "lucide-react"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

interface NavItemProps {
  href?: string
  icon: LucideIcon
  label: string
  subItems?: { href: string; label: string; icon: LucideIcon }[]
  isActive?: boolean
}

const NavItem: React.FC<NavItemProps> = ({ href, icon: Icon, label, subItems, isActive }) => {
  const commonButtonClasses = "w-full justify-start text-sidebar-foreground hover:bg-sidebar-hover hover:text-white"
  const activeClasses = isActive ? "bg-sidebar-active text-sidebar-active-foreground hover:bg-sky-600" : ""

  if (subItems && subItems.length > 0) {
    return (
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="ghost" className={cn(commonButtonClasses, activeClasses, "group")}>
            <Icon
              className={cn(
                "h-5 w-5 mr-3",
                isActive ? "text-sidebar-active-foreground" : "text-sidebar-foreground group-hover:text-white",
              )}
            />
            <span className="flex-1 text-left">{label}</span>
            <ChevronDown
              className={cn(
                "h-4 w-4 transition-transform group-data-[state=open]:rotate-180",
                isActive ? "text-sidebar-active-foreground" : "text-sidebar-foreground group-hover:text-white",
              )}
            />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          side="right"
          align="start"
          className="ml-2 p-1 w-56 bg-background shadow-xl rounded-md border border-border" // Use bg-background for consistency
        >
          {subItems.map((item) => (
            <Link href={item.href} key={item.label} legacyBehavior passHref>
              <a className="flex items-center px-3 py-2.5 text-sm rounded-md text-foreground hover:bg-muted transition-colors">
                <item.icon className="h-4 w-4 mr-2.5 text-muted-foreground" />
                {item.label}
              </a>
            </Link>
          ))}
        </PopoverContent>
      </Popover>
    )
  }

  return (
    <Link href={href || "#"} legacyBehavior passHref>
      <Button variant="ghost" className={cn(commonButtonClasses, activeClasses)} asChild={!subItems}>
        <a>
          <Icon
            className={cn(
              "h-5 w-5 mr-3",
              isActive ? "text-sidebar-active-foreground" : "text-sidebar-foreground group-hover:text-white",
            )}
          />
          {label}
        </a>
      </Button>
    </Link>
  )
}

export function AppSidebar() {
  const pathname = usePathname()

  const navItems: NavItemProps[] = [
    { href: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
    {
      icon: Briefcase,
      label: "Jobs",
      subItems: [
        { href: "/dashboard/jobs", label: "Jobs", icon: Briefcase },
        { href: "/dashboard/chats", label: "Chats", icon: MessageSquare },
        { href: "/dashboard/recurring-jobs", label: "Recurring Jobs", icon: Repeat },
      ],
    },
    {
      icon: CalendarDays,
      label: "Schedule",
      subItems: [
        { href: "/dashboard/calendar", label: "Calendar", icon: CalendarDays },
        { href: "/dashboard/dispatch", label: "Dispatch Board", icon: ClipboardList },
      ],
    },
    {
      icon: Users,
      label: "Customers",
      subItems: [
        { href: "/dashboard/customers", label: "Customers", icon: Users },
        { href: "/dashboard/organizations", label: "Organizations", icon: Building },
        { href: "/dashboard/properties", label: "Properties", icon: HomeIcon },
      ],
    },
    { href: "/dashboard/timesheets", icon: Clock, label: "Timesheets" },
    { href: "/dashboard/price-book", icon: Tags, label: "Price Book" },
    { href: "/dashboard/quotes", icon: FileText, label: "Quotes" },
    { href: "/dashboard/map", icon: MapPin, label: "Map" },
    { href: "/dashboard/calculator", icon: Calculator, label: "Calculator" },
    { href: "/dashboard/settings", icon: Settings, label: "Settings" },
  ]

  return (
    <aside className="fixed inset-y-0 left-0 z-10 flex w-64 flex-col border-r border-border bg-sidebar-background p-4 space-y-2">
      <Link href="/dashboard" className="flex items-center gap-2 px-2 pt-4 pb-6 mb-2 border-b border-sidebar-hover">
        <Zap className="h-8 w-8 text-sky-500" /> {/* Use a specific color for the logo icon */}
        <span className="text-xl font-semibold text-white">Service Task Pro</span>
      </Link>
      <nav className="flex flex-col space-y-1 mt-2">
        {navItems.map((item) => (
          <NavItem
            key={item.label}
            {...item}
            isActive={item.href ? pathname === item.href : item.subItems?.some((sub) => pathname.startsWith(sub.href))}
          />
        ))}
      </nav>
    </aside>
  )
}
