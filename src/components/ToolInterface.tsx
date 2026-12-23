"use client";

import { useState, useEffect } from 'react';
import { useForm, type SubmitHandler, type FieldValues } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import {
  Play,
  Sparkles,
  Loader2,
  Upload,
  Download,
  Copy,
  Check,
  ArrowLeft,
  Search,
  ArrowUpRight,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { SyntaxHighlighter } from '@/components/SyntaxHighlighter';
import { AiAdvisorModal } from '@/components/AiAdvisorModal';
import type { Tool, ToolCategory, ToolParameter } from '@/lib/constants';
import { CYBERSECURITY_TOOLS, TOOL_CATEGORIES } from '@/lib/constants';
import { runClientTool } from '@/lib/clientTools';
import { useToast } from '@/hooks/use-toast';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { cn } from '@/lib/utils';

interface ToolInterfaceProps {
  selectedTool: Tool | null;
  onSelectTool: (tool: Tool | null) => void;
  activeCategory: ToolCategory | 'All';
  onSelectCategory: (cat: ToolCategory | 'All') => void;
}

const buildZodSchema = (parameters: ToolParameter[]) => {
  const schemaShape: Record<string, z.ZodTypeAny> = {};
  parameters.forEach((param) => {
    let fieldSchema: z.ZodTypeAny;
    switch (param.type) {
      case 'number':
        fieldSchema = z.coerce.number();
        if (param.validation?.min !== undefined) {
          fieldSchema = (fieldSchema as z.ZodNumber).min(param.validation.min);
        }
        if (param.validation?.max !== undefined) {
          fieldSchema = (fieldSchema as z.ZodNumber).max(param.validation.max);
        }
        break;
      case 'boolean':
        fieldSchema = z.boolean().default(param.defaultValue ?? false);
        break;
      case 'choice':
        if (param.options && param.options.length > 0) {
          const values = param.options.map((o) => o.value) as [string, ...string[]];
          fieldSchema = z.enum(values);
        } else {
          fieldSchema = z.string();
        }
        if (param.defaultValue !== undefined) fieldSchema = fieldSchema.default(param.defaultValue);
        break;
      case 'list_string':
      case 'list_number':
        fieldSchema = z.string().transform((val) =>
          val
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        );
        if (param.type === 'list_number') {
          fieldSchema = (fieldSchema as z.ZodEffects<z.ZodString, string[], string>)
            .refine((arr) => arr.every((s) => !Number.isNaN(Number(s))), {
              message: 'All items must be valid numbers.',
            })
            .transform((arr) => arr.map((s) => Number(s)));
        }
        break;
      default:
        fieldSchema = z.string();
    }

    if (param.required) {
      if (param.type === 'boolean') {
        // valid
      } else if (param.type === 'list_string' || param.type === 'list_number') {
        fieldSchema = z
          .string()
          .min(1, `${param.label} is required.`)
          .transform((val) =>
            val
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean)
          );
        if (param.type === 'list_number') {
          fieldSchema = (fieldSchema as z.ZodEffects<z.ZodString, string[], string>)
            .refine((arr) => arr.length > 0 && arr.every((s) => !Number.isNaN(Number(s))), {
              message: 'Provide at least one valid number.',
            })
            .transform((arr) => arr.map((s) => Number(s)));
        }
      } else if (param.type !== 'number' && param.defaultValue === undefined) {
        fieldSchema = z.string().min(1, `${param.label} is required.`);
      }
    } else {
      fieldSchema = fieldSchema.optional().nullable();
    }
    schemaShape[param.name] = fieldSchema;
  });
  return z.object(schemaShape);
};

function runtimeLabel(runtime: Tool['runtime']) {
  if (runtime === 'client') return 'Browser';
  if (runtime === 'server') return 'Server';
  return 'Local Only';
}

export function ToolInterface({
  selectedTool,
  onSelectTool,
  activeCategory,
  onSelectCategory,
}: ToolInterfaceProps) {
  const [output, setOutput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isAdvisorModalOpen, setIsAdvisorModalOpen] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [downloadName, setDownloadName] = useState<string>('output');
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const { toast } = useToast();

  const currentSchema = selectedTool ? buildZodSchema(selectedTool.parameters) : z.object({});

  const form = useForm<FieldValues>({
    resolver: zodResolver(currentSchema),
    defaultValues: {},
  });

  useEffect(() => {
    return () => {
      if (downloadUrl) URL.revokeObjectURL(downloadUrl);
    };
  }, [downloadUrl]);

  useEffect(() => {
    if (selectedTool) {
      const defaults: FieldValues = {};
      selectedTool.parameters.forEach((p) => {
        if (p.type === 'boolean') defaults[p.name] = p.defaultValue ?? false;
        else if (p.type === 'list_string' || p.type === 'list_number') {
          defaults[p.name] = Array.isArray(p.defaultValue)
            ? p.defaultValue.join(', ')
            : p.defaultValue ?? '';
        } else {
          defaults[p.name] = p.defaultValue ?? '';
        }
      });
      form.reset(defaults);
      setOutput('');
      setIsLoading(false);
      setUploadedFiles([]);
      setDownloadUrl(null);
      setPreviewImageUrl(null);
      setCopied(false);
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, [selectedTool, form]);

  const handleCopy = async () => {
    if (!output) return;
    await navigator.clipboard.writeText(output);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const onSubmit: SubmitHandler<FieldValues> = async (data) => {
    if (!selectedTool) return;

    setIsLoading(true);
    setOutput('');
    if (downloadUrl) {
      URL.revokeObjectURL(downloadUrl);
      setDownloadUrl(null);
    }
    setPreviewImageUrl(null);

    try {
      if (selectedTool.runtime === 'server') {
        const res = await fetch('/api/tool', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ toolId: selectedTool.id, params: data }),
        });
        const json = await res.json();
        setOutput(
          json.error
            ? JSON.stringify({ error: json.error }, null, 2)
            : JSON.stringify(json.result, null, 2)
        );
      } else {
        const result = await runClientTool(selectedTool.id, data, uploadedFiles);
        setOutput(result.output);
        if (result.downloadUrl) {
          setDownloadUrl(result.downloadUrl);
          setDownloadName(result.downloadName || 'output');
        }
        if (result.previewImageUrl) {
          setPreviewImageUrl(result.previewImageUrl);
        }
      }

      toast({ title: `${selectedTool.name} complete` });
    } catch (e: any) {
      setOutput(JSON.stringify({ error: e?.message || 'Execution failed' }, null, 2));
      toast({
        title: 'Execution failed',
        description: e?.message || 'Something went wrong.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  // =====================================
  // HOME / CATEGORIZED BROWSE VIEW
  // =====================================
  if (!selectedTool) {
    const trimmed = searchQuery.trim().toLowerCase();
    const visibleCategories =
      activeCategory === 'All' ? TOOL_CATEGORIES : [activeCategory];

    return (
      <div className="w-full max-w-5xl mx-auto px-4 py-6 md:px-8 md:py-10 space-y-6">
        <div className="space-y-2">
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-white">
            Security Toolkit
          </h1>
          <p className="text-sm md:text-base text-muted-foreground">
            55 categorized tools. 50 run live on web & server, 5 local OS only.
          </p>
        </div>

        {/* BYOK AI Advisor Notice */}
        <div className="rounded-xl border border-border bg-neutral-950 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <p className="text-sm font-bold text-white">
              AI Security Advisor (Gemini 3.8 Flash)
            </p>
            <p className="text-xs text-muted-foreground">
              Bring your own free Gemini API key to analyze any tool output. Keys are stored only in your browser.
            </p>
          </div>
          <a
            href="https://aistudio.google.com/apikey"
            target="_blank"
            rel="noreferrer"
            className="shrink-0 inline-flex items-center justify-center rounded-full border border-border px-4 py-2 text-xs font-bold text-white hover:bg-white hover:text-black transition-colors"
          >
            Get Free API Key
          </a>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search any tool (e.g. port, hash, exif, ssl, stego)..."
            className="h-11 rounded-full border-border bg-neutral-950 pl-10 pr-10 text-sm text-white placeholder:text-muted-foreground focus-visible:ring-white"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-3.5 top-3 text-muted-foreground hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Desktop category filter pills (mobile already has them in top navbar) */}
        <div className="hidden md:flex flex-wrap items-center gap-2">
          {(['All', ...TOOL_CATEGORIES] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => onSelectCategory(cat)}
              className={cn(
                'rounded-full px-4 py-1.5 text-xs font-bold border transition-colors',
                activeCategory === cat
                  ? 'bg-white text-black border-white'
                  : 'bg-transparent text-neutral-400 border-border hover:text-white hover:border-white/50'
              )}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Categorized grids */}
        <div className="space-y-8 pt-1">
          {visibleCategories.map((category) => {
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
              <section key={category} className="space-y-3">
                <div className="flex items-baseline justify-between border-b border-border pb-2">
                  <h2 className="text-lg font-bold text-white tracking-tight">{category}</h2>
                  <span className="text-xs text-muted-foreground">{tools.length} tools</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {tools.map((tool) => (
                    <button
                      key={tool.id}
                      type="button"
                      onClick={() => onSelectTool(tool)}
                      className="group flex flex-col justify-between rounded-xl border border-border bg-neutral-950 p-4 text-left transition-colors hover:border-white hover:bg-neutral-900 active:scale-[0.99]"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-bold text-white leading-snug">
                            {tool.name}
                          </h3>
                          <ArrowUpRight className="h-4 w-4 shrink-0 text-neutral-600 group-hover:text-white transition-colors" />
                        </div>
                        <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                          {tool.description}
                        </p>
                      </div>
                      <div className="pt-3 flex items-center justify-between">
                        <span
                          className={cn(
                            'rounded-full px-2.5 py-0.5 text-[11px] font-bold border',
                            tool.runtime === 'local-only'
                              ? 'border-neutral-700 text-neutral-500'
                              : 'border-neutral-700 text-neutral-300'
                          )}
                        >
                          {runtimeLabel(tool.runtime)}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    );
  }

  // =====================================
  // ACTIVE TOOL VIEW
  // =====================================
  const renderParameter = (param: ToolParameter) => (
    <FormField
      control={form.control}
      name={param.name}
      key={param.name}
      render={({ field }) => (
        <FormItem className="space-y-1.5">
          <FormLabel htmlFor={param.name} className="text-sm font-bold text-white">
            {param.label}
            {param.required && param.defaultValue === undefined && (
              <span className="ml-1 text-neutral-400">*</span>
            )}
          </FormLabel>
          {param.description && (
            <FormDescription className="text-xs text-muted-foreground">
              {param.description}
            </FormDescription>
          )}
          <FormControl>
            {(() => {
              switch (param.type) {
                case 'text':
                  return (
                    <Textarea
                      id={param.name}
                      placeholder={param.placeholder}
                      value={field.value ?? ''}
                      onChange={field.onChange}
                      onBlur={field.onBlur}
                      name={field.name}
                      rows={4}
                      className="rounded-xl border-border bg-neutral-950 text-sm text-white placeholder:text-neutral-600 focus-visible:ring-white"
                    />
                  );
                case 'number':
                  return (
                    <Input
                      id={param.name}
                      type="number"
                      placeholder={param.placeholder}
                      value={field.value ?? ''}
                      onChange={field.onChange}
                      onBlur={field.onBlur}
                      name={field.name}
                      className="h-11 rounded-xl border-border bg-neutral-950 text-sm text-white placeholder:text-neutral-600 focus-visible:ring-white"
                    />
                  );
                case 'boolean':
                  return (
                    <div className="flex items-center space-x-3 h-11 rounded-xl border border-border bg-neutral-950 px-3.5">
                      <Switch
                        id={param.name}
                        checked={Boolean(field.value)}
                        onCheckedChange={field.onChange}
                      />
                      <Label htmlFor={param.name} className="text-sm text-white font-normal">
                        {field.value ? 'Enabled' : 'Disabled'}
                      </Label>
                    </div>
                  );
                case 'choice':
                  return (
                    <Select
                      onValueChange={field.onChange}
                      value={String(field.value ?? param.defaultValue ?? '')}
                    >
                      <SelectTrigger
                        id={param.name}
                        className="h-11 rounded-xl border-border bg-neutral-950 text-sm text-white focus:ring-white"
                      >
                        <SelectValue placeholder={param.placeholder || 'Select an option'} />
                      </SelectTrigger>
                      <SelectContent className="border-border bg-neutral-950 text-white">
                        {param.options?.map((opt) => (
                          <SelectItem key={opt.value} value={opt.value}>
                            {opt.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  );
                default:
                  return (
                    <Input
                      id={param.name}
                      type="text"
                      placeholder={param.placeholder}
                      value={Array.isArray(field.value) ? field.value.join(', ') : field.value ?? ''}
                      onChange={field.onChange}
                      onBlur={field.onBlur}
                      name={field.name}
                      className="h-11 rounded-xl border-border bg-neutral-950 text-sm text-white placeholder:text-neutral-600 focus-visible:ring-white"
                    />
                  );
              }
            })()}
          </FormControl>
          <FormMessage className="text-xs text-white/80" />
        </FormItem>
      )}
    />
  );

  return (
    <div className="w-full max-w-3xl mx-auto px-4 py-5 md:px-8 md:py-10 space-y-6">
      {/* Back button */}
      <button
        type="button"
        onClick={() => onSelectTool(null)}
        className="inline-flex items-center gap-1.5 text-sm font-bold text-neutral-400 hover:text-white transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        All Tools
      </button>

      {/* Tool heading */}
      <div className="space-y-2 border-b border-border pb-5">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
            {selectedTool.category}
          </span>
          <span className="text-neutral-700">·</span>
          <span className="rounded-full border border-border px-2.5 py-0.5 text-[11px] font-bold text-neutral-300">
            {runtimeLabel(selectedTool.runtime)}
          </span>
        </div>
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white">
          {selectedTool.name}
        </h1>
        <p className="text-sm text-muted-foreground leading-relaxed">
          {selectedTool.description}
        </p>
      </div>

      {/* Local-only notice */}
      {selectedTool.runtime === 'local-only' && (
        <div className="rounded-xl border border-neutral-700 bg-neutral-950 p-4 text-sm text-neutral-300">
          This tool needs local OS/hardware access and cannot run in a browser or on Vercel. Run it locally with{' '}
          <span className="font-bold text-white">python the-ultimate-cybersecurity_toolkit.py</span>.
        </div>
      )}

      {/* Form */}
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          {selectedTool.fileUpload && (
            <div className="space-y-2 rounded-xl border border-dashed border-neutral-700 bg-neutral-950 p-4">
              <Label htmlFor="toolFileUpload" className="flex items-center gap-2 text-sm font-bold text-white">
                <Upload className="h-4 w-4" />
                {selectedTool.fileUpload.label}
                {selectedTool.fileUpload.required && <span className="text-neutral-400">*</span>}
              </Label>
              {selectedTool.fileUpload.hint && (
                <p className="text-xs text-muted-foreground">{selectedTool.fileUpload.hint}</p>
              )}
              <Input
                id="toolFileUpload"
                type="file"
                accept={selectedTool.fileUpload.accept}
                multiple={selectedTool.fileUpload.multiple}
                onChange={(e) => setUploadedFiles(e.target.files ? Array.from(e.target.files) : [])}
                className="h-auto py-2 rounded-xl border-border bg-black text-xs text-neutral-300 file:mr-3 file:py-1.5 file:px-3 file:rounded-full file:border-0 file:text-xs file:font-bold file:bg-white file:text-black hover:file:bg-neutral-200"
              />
              {uploadedFiles.length > 0 && (
                <p className="text-xs text-neutral-400">
                  Selected: {uploadedFiles.map((f) => `${f.name} (${(f.size / 1024).toFixed(1)} KB)`).join(', ')}
                </p>
              )}
            </div>
          )}

          {selectedTool.parameters.map(renderParameter)}

          <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
            <Button
              type="submit"
              disabled={isLoading}
              className="h-11 w-full sm:w-auto rounded-full bg-white px-6 text-sm font-bold text-black hover:bg-neutral-200"
            >
              {isLoading ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Play className="mr-2 h-4 w-4 fill-current" />
              )}
              Run Tool
            </Button>

            {output && (
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsAdvisorModalOpen(true)}
                className="h-11 w-full sm:w-auto rounded-full border-border bg-transparent px-5 text-sm font-bold text-white hover:bg-white hover:text-black"
              >
                <Sparkles className="mr-2 h-4 w-4" />
                AI Advisor
              </Button>
            )}
          </div>
        </form>
      </Form>

      {/* Loading */}
      {isLoading && !output && (
        <div className="flex items-center justify-center rounded-xl border border-border bg-neutral-950 p-10 text-sm text-muted-foreground">
          <Loader2 className="mr-2.5 h-4 w-4 animate-spin text-white" />
          Running {selectedTool.name}...
        </div>
      )}

      {/* Output */}
      {output && (
        <div className="space-y-3 pt-2">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-white">Output</h2>
            <div className="flex items-center gap-2">
              {downloadUrl && (
                <Button
                  asChild
                  size="sm"
                  variant="outline"
                  className="h-8 rounded-full border-border bg-transparent px-3 text-xs font-bold text-white hover:bg-white hover:text-black"
                >
                  <a href={downloadUrl} download={downloadName}>
                    <Download className="mr-1.5 h-3.5 w-3.5" />
                    Download
                  </a>
                </Button>
              )}
              <Button
                onClick={handleCopy}
                size="sm"
                variant="outline"
                className="h-8 rounded-full border-border bg-transparent px-3 text-xs font-bold text-white hover:bg-white hover:text-black"
              >
                {copied ? (
                  <>
                    <Check className="mr-1.5 h-3.5 w-3.5" /> Copied
                  </>
                ) : (
                  <>
                    <Copy className="mr-1.5 h-3.5 w-3.5" /> Copy
                  </>
                )}
              </Button>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-neutral-950 overflow-hidden">
            <SyntaxHighlighter code={output} />
          </div>

          {previewImageUrl && (
            <div className="space-y-2 pt-2">
              <p className="text-xs font-bold text-muted-foreground">Output Image Preview</p>
              <img
                src={previewImageUrl}
                alt="Steganography output"
                className="max-h-72 rounded-xl border border-border bg-neutral-950 object-contain"
              />
            </div>
          )}
        </div>
      )}

      {isAdvisorModalOpen && selectedTool && (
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
