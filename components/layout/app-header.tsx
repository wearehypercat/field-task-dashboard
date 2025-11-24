"use client"
import { useState } from "react"
import { useRouter, usePathname } from "next/navigation"
import Link from "next/link"
import {
  Search,
  ChevronDown,
  PlusCircle,
  Briefcase,
  UserPlus,
  FileText,
  Settings,
  LayoutDashboard,
  CalendarDays,
  Users,
  Clock,
  Tags,
  MapPin,
  Calculator,
  MessageSquare,
  Repeat,
  ClipboardList,
  Building,
  HomeIcon,
  Zap,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from "@/components/ui/dropdown-menu"
import { AddJobDialog } from "@/components/jobs/add-job-dialog"
import { AddCustomerDialog } from "@/components/customers/add-customer-dialog"
import { cn } from "@/lib/utils"

export function AppHeader() {
  const router = useRouter()
  const pathname = usePathname()
  const [isAddJobOpen, setIsAddJobOpen] = useState(false)
  const [isAddCustomerOpen, setIsAddCustomerOpen] = useState(false)

  const isActivePath = (path: string) => pathname === path || pathname.startsWith(path + '/')

  return (
    <>
      <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b bg-background px-4 lg:px-6">
        {/* Logo */}
        <Link href="/dashboard" className="flex items-center gap-2 mr-4">
          <Zap className="h-5 w-5 text-sky-500" />
          <span className="font-semibold text-base lg:text-lg whitespace-nowrap">Service Task Pro</span>
        </Link>

        {/* Main Navigation - Desktop */}
        <nav className="hidden lg:flex items-center gap-1 flex-1">
          <Link href="/dashboard">
            <Button
              variant="ghost"
              size="sm"
              className={cn(
                "gap-1.5",
                isActivePath("/dashboard") && !pathname.includes("/dashboard/") && "bg-accent"
              )}
            >
              <LayoutDashboard className="h-4 w-4" />
              Dashboard
            </Button>
          </Link>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className={cn(
                  "gap-1.5",
                  (pathname.includes("/jobs") || pathname.includes("/chats") || pathname.includes("/recurring-jobs")) && "bg-accent"
                )}
              >
                <Briefcase className="h-4 w-4" />
                Jobs
                <ChevronDown className="h-3 w-3 opacity-50" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuItem onClick={() => router.push('/dashboard/jobs')}>
                <Briefcase className="mr-2 h-4 w-4" />
                Jobs
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => router.push('/dashboard/chats')}>
                <MessageSquare className="mr-2 h-4 w-4" />
                Chats
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => router.push('/dashboard/recurring-jobs')}>
                <Repeat className="mr-2 h-4 w-4" />
                Recurring Jobs
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className={cn(
                  "gap-1.5",
                  (pathname.includes("/calendar") || pathname.includes("/dispatch")) && "bg-accent"
                )}
              >
                <CalendarDays className="h-4 w-4" />
                Schedule
                <ChevronDown className="h-3 w-3 opacity-50" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuItem onClick={() => router.push('/dashboard/calendar')}>
                <CalendarDays className="mr-2 h-4 w-4" />
                Calendar
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => router.push('/dashboard/dispatch')}>
                <ClipboardList className="mr-2 h-4 w-4" />
                Dispatch Board
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className={cn(
                  "gap-1.5",
                  (pathname.includes("/customers") || pathname.includes("/organizations") || pathname.includes("/properties")) && "bg-accent"
                )}
              >
                <Users className="h-4 w-4" />
                Customers
                <ChevronDown className="h-3 w-3 opacity-50" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuItem onClick={() => router.push('/dashboard/customers')}>
                <Users className="mr-2 h-4 w-4" />
                Customers
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => router.push('/dashboard/organizations')}>
                <Building className="mr-2 h-4 w-4" />
                Organizations
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => router.push('/dashboard/properties')}>
                <HomeIcon className="mr-2 h-4 w-4" />
                Properties
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" className="gap-1.5">
                More
                <ChevronDown className="h-3 w-3 opacity-50" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuItem onClick={() => router.push('/dashboard/timesheets')}>
                <Clock className="mr-2 h-4 w-4" />
                Timesheets
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => router.push('/dashboard/price-book')}>
                <Tags className="mr-2 h-4 w-4" />
                Price Book
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => router.push('/dashboard/quotes')}>
                <FileText className="mr-2 h-4 w-4" />
                Quotes
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => router.push('/dashboard/map')}>
                <MapPin className="mr-2 h-4 w-4" />
                Map
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => router.push('/dashboard/calculator')}>
                <Calculator className="mr-2 h-4 w-4" />
                Calculator
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => router.push('/dashboard/settings')}>
                <Settings className="mr-2 h-4 w-4" />
                Settings
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </nav>

        {/* Mobile Menu */}
        <div className="flex lg:hidden">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm">
                Menu
                <ChevronDown className="ml-1 h-3 w-3" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-56">
              <DropdownMenuItem onClick={() => router.push('/dashboard')}>
                <LayoutDashboard className="mr-2 h-4 w-4" />
                Dashboard
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuSub>
                <DropdownMenuSubTrigger>
                  <Briefcase className="mr-2 h-4 w-4" />
                  Jobs
                </DropdownMenuSubTrigger>
                <DropdownMenuSubContent>
                  <DropdownMenuItem onClick={() => router.push('/dashboard/jobs')}>
                    <Briefcase className="mr-2 h-4 w-4" />
                    Jobs
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => router.push('/dashboard/chats')}>
                    <MessageSquare className="mr-2 h-4 w-4" />
                    Chats
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => router.push('/dashboard/recurring-jobs')}>
                    <Repeat className="mr-2 h-4 w-4" />
                    Recurring Jobs
                  </DropdownMenuItem>
                </DropdownMenuSubContent>
              </DropdownMenuSub>
              <DropdownMenuSub>
                <DropdownMenuSubTrigger>
                  <CalendarDays className="mr-2 h-4 w-4" />
                  Schedule
                </DropdownMenuSubTrigger>
                <DropdownMenuSubContent>
                  <DropdownMenuItem onClick={() => router.push('/dashboard/calendar')}>
                    <CalendarDays className="mr-2 h-4 w-4" />
                    Calendar
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => router.push('/dashboard/dispatch')}>
                    <ClipboardList className="mr-2 h-4 w-4" />
                    Dispatch Board
                  </DropdownMenuItem>
                </DropdownMenuSubContent>
              </DropdownMenuSub>
              <DropdownMenuSub>
                <DropdownMenuSubTrigger>
                  <Users className="mr-2 h-4 w-4" />
                  Customers
                </DropdownMenuSubTrigger>
                <DropdownMenuSubContent>
                  <DropdownMenuItem onClick={() => router.push('/dashboard/customers')}>
                    <Users className="mr-2 h-4 w-4" />
                    Customers
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => router.push('/dashboard/organizations')}>
                    <Building className="mr-2 h-4 w-4" />
                    Organizations
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => router.push('/dashboard/properties')}>
                    <HomeIcon className="mr-2 h-4 w-4" />
                    Properties
                  </DropdownMenuItem>
                </DropdownMenuSubContent>
              </DropdownMenuSub>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => router.push('/dashboard/timesheets')}>
                <Clock className="mr-2 h-4 w-4" />
                Timesheets
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => router.push('/dashboard/price-book')}>
                <Tags className="mr-2 h-4 w-4" />
                Price Book
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => router.push('/dashboard/quotes')}>
                <FileText className="mr-2 h-4 w-4" />
                Quotes
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => router.push('/dashboard/map')}>
                <MapPin className="mr-2 h-4 w-4" />
                Map
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => router.push('/dashboard/calculator')}>
                <Calculator className="mr-2 h-4 w-4" />
                Calculator
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => router.push('/dashboard/settings')}>
                <Settings className="mr-2 h-4 w-4" />
                Settings
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Right Side Actions */}
        <div className="flex items-center gap-2 ml-auto">
          {/* New Dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="gap-1.5">
                <PlusCircle className="h-4 w-4" />
                <span className="hidden sm:inline">New</span>
                <ChevronDown className="h-3 w-3 opacity-50" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => setIsAddJobOpen(true)}>
                <Briefcase className="mr-2 h-4 w-4" />
                <span>New Job</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setIsAddCustomerOpen(true)}>
                <UserPlus className="mr-2 h-4 w-4" />
                <span>New Customer</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => router.push('/dashboard/calculator')}>
                <FileText className="mr-2 h-4 w-4" />
                <span>New Invoice</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Search - Hidden on mobile */}
          <div className="relative hidden md:block">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search..."
              className="w-[180px] lg:w-[240px] h-9 rounded-lg bg-background border border-input pl-8 focus-visible:ring-offset-0 focus-visible:ring-1 focus-visible:ring-ring"
            />
          </div>

          {/* Settings */}
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9"
            onClick={() => router.push('/dashboard/settings')}
          >
            <Settings className="h-4 w-4" />
            <span className="sr-only">Settings</span>
          </Button>
        </div>
      </header>

      <AddJobDialog open={isAddJobOpen} onOpenChange={setIsAddJobOpen} />
      <AddCustomerDialog open={isAddCustomerOpen} onOpenChange={setIsAddCustomerOpen} />
    </>
  )
}
