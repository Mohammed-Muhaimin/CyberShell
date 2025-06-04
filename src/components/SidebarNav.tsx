"use client";

import type { Dispatch, SetStateAction } from 'react';
import { Terminal, ChevronRight } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import type { Tool} from '@/lib/constants';
import { CYBERSECURITY_TOOLS } from '@/lib/constants';
import { cn } from '@/lib/utils';
import {
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarFooter,
} from '@/components/ui/sidebar';

interface SidebarNavProps {
  selectedTool: Tool | null;
  setSelectedTool: Dispatch<SetStateAction<Tool | null>>;
}

export function SidebarNav({ selectedTool, setSelectedTool }: SidebarNavProps) {
  return (
    <Sidebar collapsible="icon" variant="sidebar" side="left" className="border-r">
      <SidebarHeader className="p-4">
        <h2 className="font-headline text-lg font-semibold text-foreground">Toolkit</h2>
      </SidebarHeader>
      <SidebarContent>
        <ScrollArea className="h-full">
          <SidebarMenu>
            {CYBERSECURITY_TOOLS.map((tool) => (
              <SidebarMenuItem key={tool.id}>
                <SidebarMenuButton
                  onClick={() => setSelectedTool(tool)}
                  isActive={selectedTool?.id === tool.id}
                  className="justify-start"
                  tooltip={tool.name}
                >
                  <Terminal className="h-4 w-4" />
                  <span className="truncate">{tool.name}</span>
                  {selectedTool?.id === tool.id && <ChevronRight className="ml-auto h-4 w-4" />}
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </ScrollArea>
      </SidebarContent>
      <SidebarFooter className="p-4">
        <p className="text-xs text-muted-foreground">
          {CYBERSECURITY_TOOLS.length} tools available
        </p>
      </SidebarFooter>
    </Sidebar>
  );
}
