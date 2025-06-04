import { Shield } from 'lucide-react';
import { APP_NAME } from '@/lib/constants';
import { SidebarTrigger } from '@/components/ui/sidebar';

export function Header() {
  return (
    <header className="sticky top-0 z-50 flex h-16 items-center gap-4 border-b bg-background/80 px-4 backdrop-blur md:px-6">
      <div className="md:hidden">
        <SidebarTrigger />
      </div>
      <Shield className="h-8 w-8 text-primary" />
      <h1 className="font-headline text-xl font-semibold text-foreground">{APP_NAME}</h1>
    </header>
  );
}
