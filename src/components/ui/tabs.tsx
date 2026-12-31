"use client"

import { Tabs as TabsPrimitive } from "@base-ui/react/tabs"
import { cn } from "cn"

function Tabs({ className, ...props }: TabsPrimitive.Root.Props) {
  return (
    <TabsPrimitive.Root
      data-slot="tabs"
      className={cn("flex min-w-0 flex-col gap-8", className)}
      {...props}
    />
  )
}

function TabsList({ className, ...props }: TabsPrimitive.List.Props) {
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      className={cn(
        "flex gap-1 overflow-x-auto border-b [scrollbar-width:none]",
        className
      )}
      {...props}
    />
  )
}

function TabsTrigger({ className, ...props }: TabsPrimitive.Tab.Props) {
  return (
    <TabsPrimitive.Tab
      data-slot="tabs-trigger"
      className={cn(
        "relative flex h-12 shrink-0 items-center gap-2 rounded-t-lg px-3 font-medium whitespace-nowrap text-muted-foreground transition-colors duration-150 outline-none after:absolute after:inset-x-3 after:bottom-0 after:h-1 after:rounded-t-full hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset data-active:text-foreground data-active:after:bg-brand-text sm:px-4 sm:after:inset-x-4",
        className
      )}
      {...props}
    />
  )
}

function TabsContent({ className, ...props }: TabsPrimitive.Panel.Props) {
  return (
    <TabsPrimitive.Panel
      data-slot="tabs-content"
      className={cn(
        "flex min-w-0 flex-col gap-10 rounded-sm outline-none focus-visible:ring-3 focus-visible:ring-ring",
        className
      )}
      {...props}
    />
  )
}

export { Tabs, TabsList, TabsTrigger, TabsContent }
