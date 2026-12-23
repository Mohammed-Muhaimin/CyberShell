"use client";

import { useState, useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, type SubmitHandler } from 'react-hook-form';
import { z } from 'zod';
import { Loader2, Sparkles, Eye, EyeOff, KeyRound, ExternalLink, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useToast } from '@/hooks/use-toast';
import {
  aiSecurityAdvisor,
  type AiSecurityAdvisorOutput,
} from '@/ai/flows/ai-security-advisor';

const STORAGE_KEY = 'cybershell_gemini_api_key';

interface AiAdvisorModalProps {
  isOpen: boolean;
  onClose: () => void;
  toolName: string;
  toolOutput: string;
}

const formSchema = z.object({
  toolName: z.string(),
  toolOutput: z.string().min(1, 'Tool output cannot be empty.'),
  systemDescription: z.string().optional(),
  apiKey: z.string().optional(),
});

type FormData = z.infer<typeof formSchema>;

export function AiAdvisorModal({ isOpen, onClose, toolName, toolOutput }: AiAdvisorModalProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [aiResult, setAiResult] = useState<AiSecurityAdvisorOutput | null>(null);
  const [showKey, setShowKey] = useState(false);
  const { toast } = useToast();

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      toolName,
      toolOutput,
      systemDescription: '',
      apiKey: '',
    },
  });

  useEffect(() => {
    if (isOpen) {
      let savedKey = '';
      try {
        savedKey = localStorage.getItem(STORAGE_KEY) || '';
      } catch {
        savedKey = '';
      }
      form.reset({
        toolName,
        toolOutput,
        systemDescription: '',
        apiKey: savedKey,
      });
      setAiResult(null);
      setShowKey(false);
    }
  }, [isOpen, toolName, toolOutput, form]);

  const handleClearKey = () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    form.setValue('apiKey', '');
    toast({ title: 'API key removed from this browser' });
  };

  const onSubmit: SubmitHandler<FormData> = async (data) => {
    setIsLoading(true);
    setAiResult(null);
    const trimmedKey = (data.apiKey || '').trim();
    if (trimmedKey) {
      try {
        localStorage.setItem(STORAGE_KEY, trimmedKey);
      } catch {
        // ignore storage errors
      }
    }
    try {
      const result = await aiSecurityAdvisor({
        toolName: data.toolName,
        toolOutput: data.toolOutput,
        systemDescription: data.systemDescription,
        apiKey: trimmedKey || undefined,
      });
      setAiResult(result);
    } catch (error: any) {
      toast({
        title: 'AI Advisor Error',
        description: error?.message || 'Failed to get AI advice. Check your API key and try again.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] flex flex-col border-border bg-black text-white">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg font-bold text-white">
            <Sparkles className="h-5 w-5" />
            AI Security Advisor
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Powered by Gemini 3.8 Flash (free tier). Your API key is stored locally in this browser.
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="flex-grow pr-3 -mr-3">
          {!aiResult ? (
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-1">
              <div className="space-y-1.5 rounded-xl border border-border bg-neutral-950 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="apiKey" className="flex items-center gap-1.5 text-sm font-bold text-white">
                    <KeyRound className="h-4 w-4" />
                    Gemini API Key
                  </Label>
                  <a
                    href="https://aistudio.google.com/apikey"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-bold text-neutral-300 hover:text-white underline underline-offset-4"
                  >
                    Get free key
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <Input
                      id="apiKey"
                      type={showKey ? 'text' : 'password'}
                      autoComplete="off"
                      placeholder="AIza..."
                      {...form.register('apiKey')}
                      className="h-10 rounded-xl border-border bg-black pr-10 text-sm text-white placeholder:text-neutral-600 focus-visible:ring-white"
                    />
                    <button
                      type="button"
                      onClick={() => setShowKey((s) => !s)}
                      aria-label={showKey ? 'Hide API key' : 'Show API key'}
                      className="absolute right-3 top-2.5 text-muted-foreground hover:text-white"
                    >
                      {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {form.watch('apiKey') && (
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={handleClearKey}
                      aria-label="Clear saved API key"
                      className="h-10 w-10 shrink-0 rounded-xl border-border bg-transparent text-neutral-400 hover:bg-neutral-900 hover:text-white"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Saved only in your browser localStorage and sent only with your request to Gemini 3.8 Flash.
                </p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="toolName" className="text-sm font-bold text-white">
                  Tool Name
                </Label>
                <Input
                  id="toolName"
                  {...form.register('toolName')}
                  readOnly
                  className="h-10 rounded-xl border-border bg-neutral-950 text-sm text-neutral-300"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="toolOutput" className="text-sm font-bold text-white">
                  Tool Output
                </Label>
                <Textarea
                  id="toolOutput"
                  {...form.register('toolOutput')}
                  rows={6}
                  readOnly
                  className="rounded-xl border-border bg-neutral-950 text-xs text-neutral-300"
                />
                {form.formState.errors.toolOutput && (
                  <p className="text-xs text-white/80">{form.formState.errors.toolOutput.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="systemDescription" className="text-sm font-bold text-white">
                  System Context (Optional)
                </Label>
                <Textarea
                  id="systemDescription"
                  {...form.register('systemDescription')}
                  rows={2}
                  placeholder="e.g., Production web app on Ubuntu running Nginx behind Cloudflare."
                  className="rounded-xl border-border bg-neutral-950 text-sm text-white placeholder:text-neutral-600 focus-visible:ring-white"
                />
              </div>

              <Button
                type="submit"
                disabled={isLoading}
                className="h-11 w-full rounded-full bg-white text-sm font-bold text-black hover:bg-neutral-200"
              >
                {isLoading ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="mr-2 h-4 w-4" />
                )}
                Analyze with Gemini 3.8 Flash
              </Button>
            </form>
          ) : (
            <div className="space-y-4 py-1">
              <div className="rounded-xl border border-border bg-neutral-950 p-4 space-y-1.5">
                <h3 className="text-sm font-bold text-white">Analysis</h3>
                <p className="text-sm text-neutral-300 leading-relaxed whitespace-pre-wrap">
                  {aiResult.analysis}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-neutral-950 p-4 space-y-1.5">
                <h3 className="text-sm font-bold text-white">Recommendations</h3>
                <p className="text-sm text-neutral-300 leading-relaxed whitespace-pre-wrap">
                  {aiResult.recommendations}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-neutral-950 p-4 space-y-1.5">
                <h3 className="text-sm font-bold text-white">Reasoning</h3>
                <p className="text-xs text-neutral-400 leading-relaxed whitespace-pre-wrap">
                  {aiResult.chainOfThought}
                </p>
              </div>
            </div>
          )}
        </ScrollArea>

        <DialogFooter className="mt-2 gap-2">
          {aiResult && (
            <Button
              variant="outline"
              onClick={() => setAiResult(null)}
              disabled={isLoading}
              className="rounded-full border-border bg-transparent text-xs font-bold text-white hover:bg-white hover:text-black"
            >
              Ask Again / Change Key
            </Button>
          )}
          <Button
            variant="outline"
            onClick={onClose}
            className="rounded-full border-border bg-transparent text-xs font-bold text-white hover:bg-white hover:text-black"
          >
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
