interface SyntaxHighlighterProps {
  code: string;
  language?: string; // language is not used for now, but good for future extension
}

export function SyntaxHighlighter({ code }: SyntaxHighlighterProps) {
  return (
    <pre className="font-code rounded-md bg-muted p-4 text-sm text-muted-foreground overflow-auto max-h-96">
      <code>{code}</code>
    </pre>
  );
}
