import { Tabs as Primitive } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "../../lib/utils.ts";

export const Tabs = Primitive.Root;

export function TabsList({
  className,
  ...props
}: ComponentProps<typeof Primitive.List>) {
  return (
    <Primitive.List
      className={cn(
        "tabs flex w-full gap-2 overflow-x-auto px-0.5 pt-0.5 pb-1.5 sm:inline-flex sm:w-auto",
        className,
      )}
      {...props}
    />
  );
}

export function TabsTrigger({
  className,
  value,
  panelId,
  ...props
}: ComponentProps<typeof Primitive.Trigger> & { panelId: string }) {
  return (
    <Primitive.Trigger
      value={value}
      id={`tab-${value}`}
      aria-controls={panelId}
      className={cn(
        "inline-flex h-9 flex-1 cursor-pointer items-center justify-center rounded-full bg-card px-2 text-xs font-medium whitespace-nowrap text-foreground shadow-lift transition-colors hover:bg-muted data-[state=active]:bg-foreground data-[state=active]:text-background data-[state=active]:shadow-none sm:px-4 sm:text-sm",
        className,
      )}
      {...props}
    />
  );
}

export function TabsContent({
  value,
  selected,
  ...props
}: ComponentProps<typeof Primitive.Content> & { selected: string }) {
  return (
    <Primitive.Content
      value={value}
      forceMount
      hidden={value !== selected}
      aria-labelledby={`tab-${value}`}
      tabIndex={-1}
      {...props}
    />
  );
}
