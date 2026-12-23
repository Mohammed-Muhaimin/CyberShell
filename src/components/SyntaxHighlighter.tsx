interface SyntaxHighlighterProps {
  code: string;
  language?: string;
}

export function SyntaxHighlighter({ code }: SyntaxHighlighterProps) {
  return (
    <pre className="font-body p-4 text-sm leading-relaxed text-foreground whitespace-pre-wrap break-words overflow-auto max-h-[420px]">
      <code>{code}</code>
    </pre>
  );
}
