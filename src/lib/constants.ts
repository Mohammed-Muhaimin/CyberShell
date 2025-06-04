
export interface Tool {
  id: string;
  name: string;
  description: string;
  // Placeholder for future parameters structure
  // params: Array<{ name: string; type: 'string' | 'number' | 'boolean'; description: string }>;
}

export const CYBERSECURITY_TOOLS: Tool[] = Array.from({ length: 54 }, (_, i) => ({
  id: `tool_${i + 1}`,
  name: `Tool ${i + 1}`,
  description: `This is a placeholder description for Cybersecurity Tool ${i + 1}. It performs advanced cyber operations.`,
}));

export const APP_NAME = "CyberShell";
