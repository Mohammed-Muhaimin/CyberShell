"use client";

import { useState } from 'react';
import { SidebarNav } from '@/components/SidebarNav';
import { ToolInterface } from '@/components/ToolInterface';
import { Header } from '@/components/Header';
import { SidebarInset } from '@/components/ui/sidebar';
import type { Tool, ToolCategory } from '@/lib/constants';

export default function DashboardPage() {
  const [selectedTool, setSelectedTool] = useState<Tool | null>(null);
  const [activeCategory, setActiveCategory] = useState<ToolCategory | 'All'>('All');

  return (
    <>
      <SidebarNav selectedTool={selectedTool} setSelectedTool={setSelectedTool} />
      <SidebarInset className="flex flex-col min-h-svh min-w-0 bg-black">
        <Header
          onHome={() => setSelectedTool(null)}
          activeCategory={activeCategory}
          onSelectCategory={setActiveCategory}
          hasSelectedTool={Boolean(selectedTool)}
        />
        <main className="flex-1 bg-black">
          <ToolInterface
            selectedTool={selectedTool}
            onSelectTool={setSelectedTool}
            activeCategory={activeCategory}
            onSelectCategory={setActiveCategory}
          />
        </main>
        <footer className="border-t border-border bg-black px-4 py-5 text-center text-xs text-muted-foreground">
          Built by{' '}
          <a
            href="https://mohammedmuhaimin.com"
            target="_blank"
            rel="noreferrer"
            className="font-bold text-white underline underline-offset-4 hover:opacity-80 transition-opacity"
          >
            Mohammed Muhaimin
          </a>{' '}
          in 2 days for a 3rd semester Intro to Cybersecurity project.
        </footer>
      </SidebarInset>
    </>
  );
}
