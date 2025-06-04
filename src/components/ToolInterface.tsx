
"use client";

import { useState, useEffect, useCallback } from 'react';
import { useForm, Controller, SubmitHandler, FieldValues } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Terminal, Play, Sparkles, Loader2, Info, FileText, ChevronDown, ChevronUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { SyntaxHighlighter } from '@/components/SyntaxHighlighter';
import { AiAdvisorModal } from '@/components/AiAdvisorModal';
import type { Tool, ToolParameter, ToolParameterChoiceOption } from '@/lib/constants';
import { useToast } from '@/hooks/use-toast';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

interface ToolInterfaceProps {
  selectedTool: Tool | null;
}

// Helper to build Zod schema dynamically
const buildZodSchema = (parameters: ToolParameter[]) => {
  const schemaShape: Record<string, z.ZodTypeAny> = {};
  parameters.forEach(param => {
    let fieldSchema: z.ZodTypeAny;
    switch (param.type) {
      case 'number':
        fieldSchema = z.coerce.number();
        if (param.validation?.min !== undefined) fieldSchema = fieldSchema.min(param.validation.min);
        if (param.validation?.max !== undefined) fieldSchema = fieldSchema.max(param.validation.max);
        break;
      case 'boolean':
        fieldSchema = z.boolean().default(param.defaultValue ?? false);
        break;
      case 'choice':
        fieldSchema = z.string();
        if (param.options && param.options.length > 0) {
            const enumValues = param.options.map(opt => opt.value) as [string, ...string[]];
            if (enumValues.length > 0) {
                 fieldSchema = z.enum(enumValues);
            }
        }
        if(param.defaultValue) fieldSchema = fieldSchema.default(param.defaultValue);
        break;
      case 'list_string':
      case 'list_number':
        // The input is a string, transformed into an array.
        // If required, the string input itself should be non-empty.
        let baseListSchema = z.string();
        if (param.required && param.defaultValue === undefined) {
          // This makes the input string itself required
          // The .min(1) on the array (later) will ensure the list isn't empty
        }
        fieldSchema = baseListSchema.transform(val => val.split(',').map(s => s.trim()).filter(s => s !== ''));
        if (param.type === 'list_number') {
          fieldSchema = fieldSchema.refine(arr => arr.every(s => !isNaN(Number(s))), {
            message: "All items in the list must be valid numbers.",
          });
          // Note: transform to actual numbers might be desired later, e.g., .transform(arr => arr.map(Number))
          // For simulation, keeping as string array from split is fine.
        }
        break;
      default: // string, text, file_path, url, ip_address, domain, etc.
        fieldSchema = z.string();
        if (param.validation?.minLength !== undefined) fieldSchema = fieldSchema.min(param.validation.minLength);
        if (param.validation?.maxLength !== undefined) fieldSchema = fieldSchema.max(param.validation.maxLength);
        if (param.validation?.pattern !== undefined) fieldSchema = fieldSchema.regex(param.validation.pattern);
    }

    if (param.required) {
      if (param.type === 'boolean') {
        // Booleans are inherently "provided" (true/false)
      } else if (param.type === 'choice' && param.defaultValue !== undefined) {
        // Choices with defaults are fine
      } else if ( (param.type === 'list_string' || param.type === 'list_number') && param.defaultValue === undefined) {
        // For required lists, ensure the resulting array is not empty.
        // And the input string itself should be non-empty if there's no default.
        // The input string requirement:
        if (!schemaShape[param.name]) { // if not already set by specific logic for lists
            const baseStringSchema = z.string().min(1, `${param.label} is required.`);
            if (param.type.startsWith('list_')) {
                 fieldSchema = baseStringSchema.transform(val => val.split(',').map(s => s.trim()).filter(s => s !== '')).pipe(z.array(z.string()).min(1, `${param.label} requires at least one item.`));
            } else {
                 fieldSchema = baseStringSchema;
            }
        } else { // fieldSchema was already z.string().transform(...)
             fieldSchema = fieldSchema.pipe(z.array(z.string()).min(1, `${param.label} requires at least one item.`));
        }

      } else if (param.defaultValue === undefined) {
        // For other required types without a default, ensure they are non-empty.
        // Check if minLength is already set to avoid conflict
        if (!param.validation?.minLength) {
          fieldSchema = (fieldSchema as z.ZodString).min(1, `${param.label} is required.`);
        }
      }
    } else { // Optional fields
      fieldSchema = fieldSchema.optional().nullable();
    }
    schemaShape[param.name] = fieldSchema;
  });
  return z.object(schemaShape);
};


export function ToolInterface({ selectedTool }: ToolInterfaceProps) {
  const [output, setOutput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isAdvisorModalOpen, setIsAdvisorModalOpen] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const { toast } = useToast();

  const currentSchema = selectedTool ? buildZodSchema(selectedTool.parameters) : z.object({});
  
  const form = useForm<z.infer<typeof currentSchema>>({
    resolver: zodResolver(currentSchema),
    defaultValues: {}, // Default values are set in useEffect
  });

  useEffect(() => {
    if (selectedTool) {
      const defaultValues: FieldValues = {};
      selectedTool.parameters.forEach(param => {
        defaultValues[param.name] = param.defaultValue ?? (param.type === 'boolean' ? false : (param.type === 'number' ? '' : ''));
      });
      form.reset(defaultValues);
      setOutput('');
      setIsLoading(false);
      setShowAdvanced(false);
    }
  }, [selectedTool, form]);

  const onSubmit: SubmitHandler<z.infer<typeof currentSchema>> = async (data) => {
    if (!selectedTool) return;

    setIsLoading(true);
    setOutput(''); 

    console.log(`Executing ${selectedTool.name} with parameters:`, data);
    await new Promise(resolve => setTimeout(resolve, 1500));

    let mockOutput = `[INFO] Executing ${selectedTool.name}...\n`;
    mockOutput += `[ARGS]\n`;
    for (const [key, value] of Object.entries(data)) {
      const paramDef = selectedTool.parameters.find(p => p.name === key);
      if (value !== undefined && value !== '' && !(Array.isArray(value) && value.length === 0)) {
         mockOutput += `  ${paramDef?.label || key}: ${Array.isArray(value) ? value.join(', ') : String(value)}\n`;
      } else if (value === '' && paramDef?.type !== 'boolean') {
         mockOutput += `  ${paramDef?.label || key}: (empty)\n`;
      } else if (paramDef?.type === 'boolean') {
         mockOutput += `  ${paramDef?.label || key}: ${String(value)}\n`;
      }
    }
    mockOutput += `--------------------------------------------------\n`;
    
    let specificToolGeneratedOutput = '';
    if (selectedTool.id === 'tool_11') { // Port Scanner
        const target = data.target as string || '';
        const ports = data.ports as string[] || [];
        specificToolGeneratedOutput += `Target: ${target || 'Not specified'}\n`;
        specificToolGeneratedOutput += `Ports: ${ports.length > 0 ? ports.join(', ') : 'Not specified'}\n\n`;
        if (target && ports.length > 0) {
            specificToolGeneratedOutput += `Scanning ${target} for ports: ${ports.join(', ')}...\n`;
            ports.forEach((port: string) => {
                const portNum = parseInt(port.trim(), 10);
                if (!isNaN(portNum)) {
                    specificToolGeneratedOutput += `  Port ${portNum}: ${Math.random() > 0.3 ? 'Open' : 'Closed/Filtered'}\n`;
                } else {
                    specificToolGeneratedOutput += `  Port '${port}': Invalid port number format\n`;
                }
            });
        } else {
            specificToolGeneratedOutput += `[SIMULATION] Port scan not fully performed due to missing target or ports.\n`;
        }
    } else if (selectedTool.id === 'tool_1') { // Caesar Cipher
        const text = data.text as string || '';
        const shift = data.shift as number; 
        const mode = data.mode as string || '';
        specificToolGeneratedOutput += `Original Text: "${text || 'Not specified'}"\n`;
        specificToolGeneratedOutput += `Shift: ${shift ?? 'Not specified'}\n`;
        specificToolGeneratedOutput += `Mode: ${mode || 'Not specified'}\n\n`;

        if (text && shift !== undefined && mode) {
            const alphabet = "abcdefghijklmnopqrstuvwxyz";
            let resultText = "";
            const shiftVal = shift; 

            for (let char of text) {
                const lowerChar = char.toLowerCase();
                if (alphabet.includes(lowerChar)) {
                    let index = alphabet.indexOf(lowerChar);
                    if (mode === 'encrypt') {
                        index = (index + shiftVal) % 26;
                    } else { // decrypt
                        index = (index - shiftVal + 26) % 26;
                    }
                    resultText += char === lowerChar ? alphabet[index] : alphabet[index].toUpperCase();
                } else {
                    resultText += char; 
                }
            }
            specificToolGeneratedOutput += `Result of ${mode}ion: "${resultText}"\n`;
        } else {
            specificToolGeneratedOutput += `[SIMULATION] Caesar cipher not performed due to missing parameters.\n`;
        }
    } else if (selectedTool.id === 'tool_2') { // Base64 Encode/Decode
        const text = data.text as string || '';
        const mode = data.mode as string || '';
        specificToolGeneratedOutput += `Original Text: "${text || 'Not specified'}"\n`;
        specificToolGeneratedOutput += `Mode: ${mode || 'Not specified'}\n\n`;
        if (text && mode) {
            try {
                if (mode === 'encode') {
                    specificToolGeneratedOutput += `Encoded Text: "${btoa(text)}"\n`;
                } else if (mode === 'decode') {
                    specificToolGeneratedOutput += `Decoded Text: "${atob(text)}"\n`;
                } else {
                    specificToolGeneratedOutput += `[ERROR] Invalid mode specified for Base64 operation.\n`;
                }
            } catch (e: any) {
                 specificToolGeneratedOutput += `[ERROR] Base64 operation failed: ${e.message}\n`;
                 if (mode === 'decode' && e.name === 'InvalidCharacterError') {
                     specificToolGeneratedOutput += `       The input string is not valid Base64.\n`;
                 }
            }
        } else {
            specificToolGeneratedOutput += `[SIMULATION] Base64 operation not performed due to missing text or mode.\n`;
        }
    } else {
        specificToolGeneratedOutput += `Simulated output for ${selectedTool.name}:\n`;
        specificToolGeneratedOutput += `This is a generic simulated result. Input parameters were processed (as shown in [ARGS] above).\n`;
        specificToolGeneratedOutput += `For a real tool, detailed output reflecting its specific actions would appear here.\n`;
    }
    
    mockOutput += `\n--- TOOL OUTPUT START ---\n${specificToolGeneratedOutput}\n--- TOOL OUTPUT END ---\n`;
    mockOutput += `\n--------------------------------------------------\n`;
    mockOutput += `[INFO] ${selectedTool.name} execution finished.`;
    
    setOutput(mockOutput);
    setIsLoading(false);
    toast({
      title: `${selectedTool.name} Executed`,
      description: "Tool simulation completed.",
    });
  };
  
  const renderParameter = (param: ToolParameter) => {
    return (
      <FormField
        control={form.control}
        name={param.name}
        key={param.name}
        render={({ field }) => (
          <FormItem className="mb-4">
            <FormLabel htmlFor={param.name}>{param.label} {param.required && !param.defaultValue && <span className="text-destructive">*</span>}</FormLabel>
            {param.description && <FormDescription>{param.description}</FormDescription>}
            <FormControl>
              {(() => {
                const commonProps = { ...field, id: param.name, placeholder: param.placeholder };
                
                if (param.type !== 'boolean' && typeof commonProps.value === 'undefined') {
                  commonProps.value = ''; 
                }
                if (param.type === 'boolean') {
                  commonProps.checked = !!field.value; 
                }


                switch (param.type) {
                  case 'text':
                    return <Textarea {...commonProps} value={commonProps.value ?? ''} />;
                  case 'number':
                    return <Input type="number" {...commonProps} value={commonProps.value ?? ''} />;
                  case 'boolean':
                    return (
                       <div className="flex items-center space-x-2 h-10">
                        <Switch id={param.name} checked={commonProps.checked} onCheckedChange={field.onChange} />
                        <Label htmlFor={param.name} className="text-sm">
                            {commonProps.checked ? "Enabled" : "Disabled"}
                        </Label>
                       </div>
                    );
                  case 'choice':
                    return (
                      <Select onValueChange={field.onChange} value={field.value || param.defaultValue || ''} >
                        <SelectTrigger id={param.name}>
                          <SelectValue placeholder={param.placeholder || "Select an option"} />
                        </SelectTrigger>
                        <SelectContent>
                          {param.options?.map(opt => (
                            <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    );
                  case 'list_string':
                  case 'list_number':
                     const displayValue = Array.isArray(field.value) ? field.value.join(', ') : (field.value ?? '');
                     return <Input type="text" {...commonProps} value={displayValue} onChange={e => field.onChange(e.target.value)} />;
                  default: 
                    return <Input type="text" {...commonProps} value={commonProps.value ?? ''} />;
                }
              })()}
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    );
  };


  if (!selectedTool) {
    return (
      <div className="flex flex-1 items-center justify-center p-4 md:p-6">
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
  
  const basicParameters = selectedTool.parameters.filter(p => p.required || p.defaultValue !== undefined && ['string', 'number', 'boolean', 'choice'].includes(p.type) && !p.name.includes('path') && !p.name.includes('file') && !p.name.includes('url') && !p.name.includes('target'));
  const advancedParameters = selectedTool.parameters.filter(p => !basicParameters.includes(p));


  return (
    <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
      <Card className="flex-1 flex flex-col shadow-xl overflow-hidden">
        <CardHeader>
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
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
              className="bg-accent text-accent-foreground hover:bg-accent/90 w-full sm:w-auto"
              size="sm"
            >
              <Sparkles className="mr-2 h-4 w-4" />
              AI Security Advisor
            </Button>
          </div>
        </CardHeader>
        <ScrollArea className="flex-grow">
        <CardContent className="flex-1 flex flex-col gap-4 pt-0">
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3">
                {basicParameters.map(renderParameter)}

                {advancedParameters.length > 0 && (
                  <Accordion type="single" collapsible className="w-full">
                    <AccordionItem value="advanced-options">
                      <AccordionTrigger onClick={() => setShowAdvanced(!showAdvanced)} className="text-sm hover:no-underline">
                        <div className="flex items-center">
                           {showAdvanced ? <ChevronUp className="h-4 w-4 mr-2" /> : <ChevronDown className="h-4 w-4 mr-2" />}
                           Advanced Options
                        </div>
                      </AccordionTrigger>
                      <AccordionContent className="pt-4 space-y-3">
                        {advancedParameters.map(renderParameter)}
                      </AccordionContent>
                    </AccordionItem>
                  </Accordion>
                )}
                
                <Button type="submit" disabled={isLoading} className="w-full sm:w-auto bg-primary hover:bg-primary/90 self-start">
                  {isLoading ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Play className="mr-2 h-4 w-4" />
                  )}
                  Execute {selectedTool.name}
                </Button>
              </form>
            </Form>

          {output && (
            <div className="space-y-1 flex-1 flex flex-col overflow-hidden min-h-[200px] mt-6">
              <Label htmlFor="toolOutput" className="text-sm font-medium">Output</Label>
              <ScrollArea className="flex-grow rounded-md border bg-muted/50 max-h-[400px] lg:max-h-[calc(100vh-550px)]">
                <SyntaxHighlighter code={output} />
              </ScrollArea>
            </div>
          )}
          {isLoading && !output && (
             <div className="flex flex-col items-center justify-center rounded-md border border-dashed p-8 text-center animate-pulse min-h-[200px] flex-1 mt-6">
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
        </ScrollArea>
        <CardFooter className="text-xs text-muted-foreground mt-auto py-4">
          Note: Tool execution is simulated for demonstration purposes. Ensure all required (*) fields are filled.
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

