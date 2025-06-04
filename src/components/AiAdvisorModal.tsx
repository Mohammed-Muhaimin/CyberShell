"use client";

import { useState, useEffect } from 'react';
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, type SubmitHandler } from "react-hook-form";
import { z } from "zod";
import { Loader2, Sparkles, Info, FileText, ShieldAlert } from 'lucide-react';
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
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useToast } from '@/hooks/use-toast';
import { aiSecurityAdvisor, type AiSecurityAdvisorInput, type AiSecurityAdvisorOutput } from '@/ai/flows/ai-security-advisor';

interface AiAdvisorModalProps {
  isOpen: boolean;
  onClose: () => void;
  toolName: string;
  toolOutput: string;
}

const formSchema = z.object({
  toolName: z.string(),
  toolOutput: z.string().min(1, "Tool output cannot be empty."),
  systemDescription: z.string().optional(),
});

type FormData = z.infer<typeof formSchema>;

export function AiAdvisorModal({ isOpen, onClose, toolName, toolOutput }: AiAdvisorModalProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [aiResult, setAiResult] = useState<AiSecurityAdvisorOutput | null>(null);
  const { toast } = useToast();

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      toolName: toolName,
      toolOutput: toolOutput,
      systemDescription: "",
    },
  });
  
  useEffect(() => {
    if (isOpen) {
      form.reset({
        toolName: toolName,
        toolOutput: toolOutput,
        systemDescription: "",
      });
      setAiResult(null);
    }
  }, [isOpen, toolName, toolOutput, form]);


  const onSubmit: SubmitHandler<FormData> = async (data) => {
    setIsLoading(true);
    setAiResult(null);
    try {
      const result = await aiSecurityAdvisor(data as AiSecurityAdvisorInput);
      setAiResult(result);
    } catch (error) {
      console.error("AI Advisor Error:", error);
      toast({
        title: "Error",
        description: "Failed to get AI advice. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center font-headline">
            <Sparkles className="mr-2 h-5 w-5 text-accent" />
            AI Security Advisor
          </DialogTitle>
          <DialogDescription>
            Get AI-powered analysis and recommendations based on the tool's output.
          </DialogDescription>
        </DialogHeader>
        
        <ScrollArea className="flex-grow pr-6 -mr-6"> {/* Added pr-6 and -mr-6 for scrollbar spacing */}
          {!aiResult ? (
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <Label htmlFor="toolName">Tool Name</Label>
                <Input id="toolName" {...form.register("toolName")} readOnly className="mt-1 bg-muted" />
              </div>
              <div>
                <Label htmlFor="toolOutput">Tool Output</Label>
                <Textarea
                  id="toolOutput"
                  {...form.register("toolOutput")}
                  rows={8}
                  className="mt-1 font-code"
                  readOnly
                />
                {form.formState.errors.toolOutput && (
                  <p className="text-sm text-destructive mt-1">{form.formState.errors.toolOutput.message}</p>
                )}
              </div>
              <div>
                <Label htmlFor="systemDescription">System Description (Optional)</Label>
                <Textarea
                  id="systemDescription"
                  {...form.register("systemDescription")}
                  rows={3}
                  placeholder="e.g., Production web server running Apache on Ubuntu 22.04, hosting a PHP application."
                  className="mt-1"
                />
              </div>
              <Button type="submit" disabled={isLoading} className="w-full bg-primary hover:bg-primary/90">
                {isLoading ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="mr-2 h-4 w-4" />
                )}
                Get AI Advice
              </Button>
            </form>
          ) : (
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center font-headline text-lg">
                    <Info className="mr-2 h-5 w-5 text-primary" />
                    Analysis
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-foreground/80">{aiResult.analysis}</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center font-headline text-lg">
                    <ShieldAlert className="mr-2 h-5 w-5 text-accent" />
                    Recommendations
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-foreground/80">{aiResult.recommendations}</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center font-headline text-lg">
                    <FileText className="mr-2 h-5 w-5 text-muted-foreground" />
                    Chain of Thought
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <pre className="font-code text-xs bg-muted p-3 rounded-md text-muted-foreground whitespace-pre-wrap">
                    {aiResult.chainOfThought}
                  </pre>
                </CardContent>
              </Card>
            </div>
          )}
        </ScrollArea>

        <DialogFooter className="mt-4">
          {aiResult && (
             <Button variant="outline" onClick={() => { form.handleSubmit(onSubmit)(); }} disabled={isLoading}>
             {isLoading ? (
               <Loader2 className="mr-2 h-4 w-4 animate-spin" />
             ) : (
               <Sparkles className="mr-2 h-4 w-4" />
             )}
             Regenerate
           </Button>
          )}
          <Button variant="outline" onClick={onClose}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
