"use client";

import { useState } from 'react';
import { SidebarNav } from '@/components/SidebarNav';
import { ToolInterface } from '@/components/ToolInterface';
import type { Tool } from '@/lib/constants';

export default function DashboardPage() {
  const [selectedTool, setSelectedTool] = useState<Tool | null>(null);

  return (
    <>
      <SidebarNav selectedTool={selectedTool} setSelectedTool={setSelectedTool} />
      <main className="flex flex-1 flex-col">
        <ToolInterface selectedTool={selectedTool} />
      </main>
    </>
  );
}
