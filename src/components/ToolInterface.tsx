"use client";

import { useState, useEffect } from 'react';
import { Terminal, Play, Sparkles, Loader2, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { SyntaxHighlighter } from '@/components/SyntaxHighlighter';
import { AiAdvisorModal } from '@/components/AiAdvisorModal';
import type { Tool } from '@/lib/constants';
import { useToast } from '@/hooks/use-toast';

interface ToolInterfaceProps {
  selectedTool: Tool | null;
}

export function ToolInterface({ selectedTool }: ToolInterfaceProps) {
  const [toolArguments, setToolArguments] = useState('');
  const [output, setOutput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isAdvisorModalOpen, setIsAdvisorModalOpen] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    // Reset state when tool changes
    setToolArguments('');
    setOutput('');
    setIsLoading(false);
  }, [selectedTool]);

  const handleExecuteTool = async () => {
    if (!selectedTool) return;

    setIsLoading(true);
    setOutput(''); // Clear previous output

    // Simulate API call / tool execution
    await new Promise(resolve => setTimeout(resolve, 1500));

    const mockOutput = `[INFO] Executing ${selectedTool.name}...\n` +
                       `[ARGS] ${toolArguments || 'No arguments provided'}\n` +
                       `--------------------------------------------------\n` +
                       `Simulated output for ${selectedTool.name}:\n` +
                       `Target: example.com\n` +
                       `Status: Scan initiated\n` +
                       `...\n` +
                       `[VULN] SQL Injection vulnerability found at /api/login\n` +
                       `   Severity: High\n` +
                       `   Parameter: username\n` +
                       `   Payload: ' OR 1=1 --\n` +
                       `[VULN] Cross-Site Scripting (XSS) at /search?q=<script>alert(1)</script>\n` +
                       `   Severity: Medium\n` +
                       `   Details: Reflected XSS\n` +
                       `...\n` +
                       `Scan completed. Found 2 critical, 3 high, 5 medium vulnerabilities.\n` +
                       `--------------------------------------------------\n` +
                       `[INFO] ${selectedTool.name} execution finished.`;
    
    setOutput(mockOutput);
    setIsLoading(false);
    toast({
      title: `${selectedTool.name} Executed`,
      description: "Tool simulation completed.",
    });
  };

  if (!selectedTool) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <Card className="w-full max-w-md text-center shadow-xl">
          <CardHeader>
            <CardTitle className="font-headline text-2xl">Welcome to CyberShell</CardTitle>
          </CardHeader>
          <CardContent>
            <Info className="mx-auto h-16 w-16 text-primary mb-4" />
            <p className="text-muted-foreground">
              Select a tool from the sidebar to get started.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
      <Card className="flex-1 flex flex-col shadow-xl">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="font-headline text-2xl flex items-center">
                <Terminal className="mr-3 h-6 w-6 text-primary" />
                {selectedTool.name}
              </CardTitle>
              <CardDescription>{selectedTool.description}</CardDescription>
            </div>
            <Button 
              onClick={() => setIsAdvisorModalOpen(true)} 
              disabled={!output || isLoading}
              className="bg-accent text-accent-foreground hover:bg-accent/90"
            >
              <Sparkles className="mr-2 h-4 w-4" />
              AI Security Advisor
            </Button>
          </div>
        </CardHeader>
        <CardContent className="flex-1 flex flex-col gap-4 overflow-hidden">
          <div className="space-y-1">
            <Label htmlFor="toolArguments" className="text-sm">Tool Arguments / Command</Label>
            <Textarea
              id="toolArguments"
              placeholder={`Enter arguments for ${selectedTool.name}... e.g., -t example.com -p 80,443`}
              value={toolArguments}
              onChange={(e) => setToolArguments(e.target.value)}
              className="font-code min-h-[80px]"
              rows={3}
            />
          </div>
          
          <Button onClick={handleExecuteTool} disabled={isLoading} className="w-full sm:w-auto bg-primary hover:bg-primary/90 self-start">
            {isLoading ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Play className="mr-2 h-4 w-4" />
            )}
            Execute {selectedTool.name}
          </Button>

          {output && (
            <div className="space-y-1 flex-1 flex flex-col overflow-hidden min-h-[200px]">
              <Label htmlFor="toolOutput" className="text-sm">Output</Label>
              <ScrollArea className="flex-grow rounded-md border bg-muted/50">
                <SyntaxHighlighter code={output} />
              </ScrollArea>
            </div>
          )}
          {isLoading && !output && (
             <div className="flex flex-col items-center justify-center rounded-md border border-dashed p-8 text-center animate-pulse min-h-[200px] flex-1">
                <Loader2 className="h-10 w-10 text-primary animate-spin mb-4" />
                <p className="text-sm font-medium text-muted-foreground">
                  Executing {selectedTool.name}...
                </p>
                <p className="text-xs text-muted-foreground">
                  Please wait while the tool processes your request.
                </p>
            </div>
          )}
        </CardContent>
        <CardFooter className="text-xs text-muted-foreground">
          Note: Tool execution is simulated for demonstration purposes.
        </CardFooter>
      </Card>

      {isAdvisorModalOpen && (
        <AiAdvisorModal
          isOpen={isAdvisorModalOpen}
          onClose={() => setIsAdvisorModalOpen(false)}
          toolName={selectedTool.name}
          toolOutput={output}
        />
      )}
    </div>
  );
}
