"use client";

import { Menu, PanelLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { APP_NAME, TOOL_CATEGORIES, type ToolCategory } from '@/lib/constants';
import { useSidebar } from '@/components/ui/sidebar';
import { cn } from '@/lib/utils';

interface HeaderProps {
  onHome: () => void;
  activeCategory: ToolCategory | 'All';
  onSelectCategory: (cat: ToolCategory | 'All') => void;
  hasSelectedTool: boolean;
}

export function Header({
  onHome,
  activeCategory,
  onSelectCategory,
  hasSelectedTool,
}: HeaderProps) {
  const { toggleSidebar } = useSidebar();

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-black/95 backdrop-blur">
      {/* Primary top bar */}
      <div className="flex h-14 items-center justify-between gap-3 px-4 md:px-6">
        <div className="flex items-center gap-2 min-w-0">
          {/* Desktop sidebar toggle */}
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleSidebar}
            className="hidden md:inline-flex h-9 w-9 text-foreground hover:bg-white/10"
            aria-label="Toggle sidebar"
          >
            <PanelLeft className="h-5 w-5" />
          </Button>

          {/* Brand / Home trigger */}
          <button
            type="button"
            onClick={onHome}
            className="text-lg font-bold tracking-tight text-white hover:opacity-80 transition-opacity truncate"
          >
            {APP_NAME}
          </button>
        </div>

        {/* Mobile actions */}
        <div className="flex items-center gap-2 md:hidden">
          {hasSelectedTool && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onHome}
              className="h-9 px-3 text-xs font-bold text-white hover:bg-white/10"
            >
              All Tools
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={toggleSidebar}
            className="h-9 gap-1.5 rounded-full border-border bg-transparent px-3.5 text-xs font-bold text-white hover:bg-white hover:text-black"
          >
            <Menu className="h-4 w-4" />
            Tools
          </Button>
        </div>

        {/* Desktop quick home link */}
        <div className="hidden md:flex items-center gap-2">
          {hasSelectedTool && (
            <Button
              variant="outline"
              size="sm"
              onClick={onHome}
              className="h-8 rounded-full border-border bg-transparent px-3.5 text-xs font-bold text-white hover:bg-white hover:text-black"
            >
              Browse All Tools
            </Button>
          )}
        </div>
      </div>

      {/* Mobile horizontal category navbar */}
      <nav
        aria-label="Tool categories"
        className="md:hidden flex items-center gap-1.5 overflow-x-auto no-scrollbar border-t border-border/70 px-4 py-2"
      >
        {(['All', ...TOOL_CATEGORIES] as const).map((cat) => {
          const isActive = !hasSelectedTool && activeCategory === cat;
          const shortLabel =
            cat === 'All'
              ? 'All'
              : cat
                  .replace('Cryptography & Encryption', 'Crypto')
                  .replace('Password Security', 'Passwords')
                  .replace('Network Security', 'Network')
                  .replace('Web Security', 'Web')
                  .replace('File System Security', 'Files')
                  .replace('System Security', 'System');

          return (
            <button
              key={cat}
              type="button"
              onClick={() => {
                onSelectCategory(cat);
                onHome();
              }}
              className={cn(
                'shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors border',
                isActive
                  ? 'bg-white text-black border-white'
                  : 'bg-transparent text-muted-foreground border-border hover:text-white hover:border-white/50'
              )}
            >
              {shortLabel}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
