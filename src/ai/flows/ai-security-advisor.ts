// 'use server';

/**
 * @fileOverview An AI Security Advisor tool that analyzes the output of a cybersecurity tool and recommends next steps using chain-of-thought reasoning.
 *
 * - aiSecurityAdvisor - A function that handles the security analysis and recommendation process.
 * - AiSecurityAdvisorInput - The input type for the aiSecurityAdvisor function.
 * - AiSecurityAdvisorOutput - The return type for the aiSecurityAdvisor function.
 */

'use server';

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const AiSecurityAdvisorInputSchema = z.object({
  toolOutput: z.string().describe('The output from a cybersecurity tool.'),
  toolName: z.string().describe('The name of the cybersecurity tool that generated the output.'),
  systemDescription: z.string().optional().describe('A description of the system being secured.'),
});
export type AiSecurityAdvisorInput = z.infer<typeof AiSecurityAdvisorInputSchema>;

const AiSecurityAdvisorOutputSchema = z.object({
  analysis: z.string().describe('An analysis of the cybersecurity tool output.'),
  recommendations: z.string().describe('Recommended next steps based on the analysis.'),
  chainOfThought: z.string().describe('The chain of thought reasoning used to arrive at the recommendations.'),
});
export type AiSecurityAdvisorOutput = z.infer<typeof AiSecurityAdvisorOutputSchema>;

export async function aiSecurityAdvisor(input: AiSecurityAdvisorInput): Promise<AiSecurityAdvisorOutput> {
  return aiSecurityAdvisorFlow(input);
}

const prompt = ai.definePrompt({
  name: 'aiSecurityAdvisorPrompt',
  input: {schema: AiSecurityAdvisorInputSchema},
  output: {schema: AiSecurityAdvisorOutputSchema},
  prompt: `You are an AI Security Advisor, skilled in analyzing the output of cybersecurity tools and recommending next steps using chain-of-thought reasoning.

  Analyze the output from the cybersecurity tool and provide an analysis, recommendations, and the chain of thought reasoning used to arrive at the recommendations.

  Tool Name: {{{toolName}}}
  Tool Output: {{{toolOutput}}}
  System Description: {{{systemDescription}}}

  Respond in the following format:

  Analysis: [Analysis of the tool output]
  Recommendations: [Recommended next steps based on the analysis]
  Chain of Thought: [The chain of thought reasoning used to arrive at the recommendations]
  `,
});

const aiSecurityAdvisorFlow = ai.defineFlow(
  {
    name: 'aiSecurityAdvisorFlow',
    inputSchema: AiSecurityAdvisorInputSchema,
    outputSchema: AiSecurityAdvisorOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
