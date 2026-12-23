"use client";

import { useState, type Dispatch, type SetStateAction } from 'react';
import { Search, X } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Input } from '@/components/ui/input';
import type { Tool } from '@/lib/constants';
import { CYBERSECURITY_TOOLS, TOOL_CATEGORIES } from '@/lib/constants';
import {
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarFooter,
  useSidebar,
} from '@/components/ui/sidebar';

interface SidebarNavProps {
  selectedTool: Tool | null;
  setSelectedTool: Dispatch<SetStateAction<Tool | null>>;
}

export function SidebarNav({ selectedTool, setSelectedTool }: SidebarNavProps) {
  const [query, setQuery] = useState('');
  const { isMobile, setOpenMobile } = useSidebar();
  const trimmed = query.trim().toLowerCase();

  const handleSelect = (tool: Tool) => {
    setSelectedTool(tool);
    if (isMobile) {
      setOpenMobile(false);
    }
  };

  return (
    <Sidebar collapsible="offcanvas" variant="sidebar" side="left" className="border-r border-border bg-black">
      <SidebarHeader className="p-4 space-y-3 border-b border-border/70">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-white tracking-tight">All Tools</h2>
          <span className="text-xs text-muted-foreground">{CYBERSECURITY_TOOLS.length}</span>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tools..."
            className="h-9 pl-9 pr-8 rounded-full border-border bg-neutral-950 text-sm text-white placeholder:text-muted-foreground focus-visible:ring-white"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-2.5 text-muted-foreground hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </SidebarHeader>

      <SidebarContent className="bg-black">
        <ScrollArea className="h-full">
          <div className="py-2">
            {TOOL_CATEGORIES.map((category) => {
              const tools = CYBERSECURITY_TOOLS.filter(
                (t) =>
                  t.category === category &&
                  (!trimmed ||
                    t.name.toLowerCase().includes(trimmed) ||
                    t.description.toLowerCase().includes(trimmed) ||
                    t.category.toLowerCase().includes(trimmed))
              );
              if (tools.length === 0) return null;

              return (
                <SidebarGroup key={category} className="px-3 py-2">
                  <SidebarGroupLabel className="px-2 pb-1 text-xs font-bold text-white/90 tracking-normal">
                    {category}
                  </SidebarGroupLabel>
                  <SidebarMenu className="gap-0.5">
                    {tools.map((tool) => {
                      const active = selectedTool?.id === tool.id;
                      return (
                        <SidebarMenuItem key={tool.id}>
                          <SidebarMenuButton
                            onClick={() => handleSelect(tool)}
                            isActive={active}
                            className={
                              active
                                ? 'h-9 rounded-lg bg-white text-black font-bold hover:bg-white hover:text-black'
                                : 'h-9 rounded-lg text-neutral-300 hover:bg-neutral-900 hover:text-white'
                            }
                          >
                            <span className="truncate text-sm">{tool.name}</span>
                            {tool.runtime === 'local-only' && (
                              <span
                                className={
                                  active
                                    ? 'ml-auto text-[10px] font-bold opacity-70'
                                    : 'ml-auto text-[10px] text-neutral-500'
                                }
                              >
                                Local
                              </span>
                            )}
                          </SidebarMenuButton>
                        </SidebarMenuItem>
                      );
                    })}
                  </SidebarMenu>
                </SidebarGroup>
              );
            })}
          </div>
        </ScrollArea>
      </SidebarContent>

      <SidebarFooter className="p-4 border-t border-border/70">
        <p className="text-xs text-muted-foreground">
          50 live on web · 5 local OS only
        </p>
      </SidebarFooter>
    </Sidebar>
  );
}
