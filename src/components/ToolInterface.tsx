
"use client";

import { useState, useEffect, useCallback } from 'react';
import { useForm, Controller, SubmitHandler, FieldValues } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Terminal, Play, Sparkles, Loader2, Info, FileText, ChevronDown, ChevronUp, Upload } from 'lucide-react';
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
import EXIF from 'exif-js';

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
        let baseListSchema = z.string();
        if (param.required && param.defaultValue === undefined) {
        }
        fieldSchema = baseListSchema.transform(val => val.split(',').map(s => s.trim()).filter(s => s !== ''));
        if (param.type === 'list_number') {
          fieldSchema = fieldSchema.refine(arr => arr.every(s => !isNaN(Number(s))), {
            message: "All items in the list must be valid numbers.",
          }).transform(arr => arr.map(s => Number(s)));
        }
        break;
      default: 
        fieldSchema = z.string();
        if (param.validation?.minLength !== undefined) fieldSchema = fieldSchema.min(param.validation.minLength);
        if (param.validation?.maxLength !== undefined) fieldSchema = fieldSchema.max(param.validation.maxLength);
        if (param.validation?.pattern !== undefined) fieldSchema = fieldSchema.regex(param.validation.pattern);
    }

    if (param.required) {
      if (param.type === 'boolean') {
      } else if (param.type === 'choice' && param.defaultValue !== undefined) {
      } else if ( (param.type === 'list_string' || param.type === 'list_number') && param.defaultValue === undefined) {
        if (!schemaShape[param.name]) { 
            const baseStringSchema = z.string().min(1, `${param.label} is required.`);
            if (param.type.startsWith('list_')) {
                 fieldSchema = baseStringSchema.transform(val => val.split(',').map(s => s.trim()).filter(s => s !== '')).pipe(z.array(param.type === 'list_number' ? z.number() : z.string()).min(1, `${param.label} requires at least one item.`));
            } else {
                 fieldSchema = baseStringSchema;
            }
        } else { 
             fieldSchema = fieldSchema.pipe(z.array(param.type === 'list_number' ? z.number() : z.string()).min(1, `${param.label} requires at least one item.`));
        }

      } else if (param.defaultValue === undefined) {
        if (!param.validation?.minLength && fieldSchema instanceof z.ZodString) {
          fieldSchema = fieldSchema.min(1, `${param.label} is required.`);
        }
      }
    } else { 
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
  const [imageFile, setImageFile] = useState<File | null>(null);
  const { toast } = useToast();

  const currentSchema = selectedTool ? buildZodSchema(selectedTool.parameters) : z.object({});
  
  const form = useForm<z.infer<typeof currentSchema>>({
    resolver: zodResolver(currentSchema),
    defaultValues: {}, 
  });

  useEffect(() => {
    if (selectedTool) {
      const defaultValues: FieldValues = {};
      selectedTool.parameters.forEach(param => {
         if (param.type === 'boolean') {
            defaultValues[param.name] = param.defaultValue ?? false;
         } else if ((param.type === 'number' || param.type === 'string' || param.type === 'text' || param.type === 'url' || param.type === 'ip_address' || param.type === 'domain' || param.type === 'subnet' || param.type === 'target_hash') ) {
             defaultValues[param.name] = param.defaultValue ?? ''; 
         } else if (param.type === 'list_string' || param.type === 'list_number') {
            defaultValues[param.name] = Array.isArray(param.defaultValue) ? param.defaultValue.join(', ') : (param.defaultValue ?? '');
         }
         else {
            defaultValues[param.name] = param.defaultValue ?? '';
         }
      });
      form.reset(defaultValues);
      setOutput('');
      setIsLoading(false);
      setShowAdvanced(false);
      setImageFile(null); // Reset image file when tool changes
    }
  }, [selectedTool, form]);

  const onSubmit: SubmitHandler<z.infer<typeof currentSchema>> = async (data) => {
    if (!selectedTool) return;

    setIsLoading(true);
    setOutput(''); 

    console.log(`Executing ${selectedTool.name} with parameters:`, data);
    
    let mockOutput = `[INFO] Executing ${selectedTool.name}...\n`;
    if (selectedTool.id !== 'tool_40') { // Don't log params for image extractor as it has no form params
      mockOutput += `[ARGS]\n`;
      for (const [key, value] of Object.entries(data)) {
        const paramDef = selectedTool.parameters.find(p => p.name === key);
        if (value !== undefined && value !== '' && !(Array.isArray(value) && value.length === 0)) {
           mockOutput += `  ${paramDef?.label || key}: ${Array.isArray(value) ? value.join(', ') : String(value)}\n`;
        } else if (value === '' && paramDef?.type !== 'boolean') {
           mockOutput += `  ${paramDef?.label || key}: (empty/default)\n`;
        } else if (paramDef?.type === 'boolean') {
           mockOutput += `  ${paramDef?.label || key}: ${String(value)}\n`;
        }
      }
    }
    mockOutput += `--------------------------------------------------\n\n`;
    
    let specificToolGeneratedOutput = '';

    if (selectedTool.id === 'tool_1') { 
        const text = data.text as string || '';
        const shift = data.shift as number; 
        const mode = data.mode as string || '';
        specificToolGeneratedOutput += `Original Text: "${text || 'Not specified'}"\n`;
        specificToolGeneratedOutput += `Shift: ${shift ?? 'Not specified'}\n`;
        specificToolGeneratedOutput += `Mode: ${mode || 'Not specified'}\n\n`;

        if (text && shift !== undefined && mode) {
            const alphabet = "abcdefghijklmnopqrstuvwxyz";
            let resultText = "";
            const shiftVal = shift % 26;

            for (let char of text) {
                const lowerChar = char.toLowerCase();
                if (alphabet.includes(lowerChar)) {
                    let index = alphabet.indexOf(lowerChar);
                    if (mode === 'encrypt') {
                        index = (index + shiftVal + 26) % 26;
                    } else { 
                        index = (index - shiftVal + 26) % 26;
                    }
                    resultText += char === lowerChar ? alphabet[index] : alphabet[index].toUpperCase();
                } else {
                    resultText += char; 
                }
            }
            specificToolGeneratedOutput += `Result of ${mode}ion: "${resultText}"\n`;
        } else {
            specificToolGeneratedOutput += `[INFO] Caesar cipher not performed due to missing parameters.\n`;
        }
    } else if (selectedTool.id === 'tool_2') { 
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
            specificToolGeneratedOutput += `[INFO] Base64 operation not performed due to missing text or mode.\n`;
        }
    } else if (selectedTool.id === 'tool_3') { 
        const text = data.text as string || '';
        specificToolGeneratedOutput += `Text to Hash: "${text || 'Not specified'}"\n\n`;
        if (text) {
            try {
                const encoder = new TextEncoder();
                const dataBuffer = encoder.encode(text);
                const hashBuffer = await crypto.subtle.digest('SHA-256', dataBuffer);
                const hashArray = Array.from(new Uint8Array(hashBuffer));
                const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
                specificToolGeneratedOutput += `SHA-256 Hash: ${hashHex}\n`;
            } catch (e: any) {
                specificToolGeneratedOutput += `[ERROR] SHA-256 hashing failed: ${e.message}\n`;
            }
        } else {
            specificToolGeneratedOutput += `[INFO] SHA-256 Hashing not performed due to missing text.\n`;
        }
    } else if (selectedTool.id === 'tool_4') { 
        const password = data.password as string || '';
        specificToolGeneratedOutput += `Password to Check: "${'*'.repeat(password.length)}"\n\n`;
        if (password) {
            let score = 0;
            let feedback = [];
            if (password.length >= 8) score++; else feedback.push("Too short (ideally 8+ chars).");
            if (password.length >= 12) score++;
            if (/[a-z]/.test(password)) score++; else feedback.push("Missing lowercase letter.");
            if (/[A-Z]/.test(password)) score++; else feedback.push("Missing uppercase letter.");
            if (/[0-9]/.test(password)) score++; else feedback.push("Missing number.");
            if (/[^a-zA-Z0-9]/.test(password)) score++; else feedback.push("Missing special character.");
            
            let strength = "Very Weak";
            if (score <= 2) strength = "Weak";
            else if (score <= 4) strength = "Moderate";
            else if (score <= 5) strength = "Strong";
            else strength = "Very Strong";

            specificToolGeneratedOutput += `Strength Score: ${score}/6\n`;
            specificToolGeneratedOutput += `Assessed Strength: ${strength}\n`;
            if (feedback.length > 0) {
                specificToolGeneratedOutput += `Suggestions:\n${feedback.map(f => `  - ${f}`).join('\n')}\n`;
            }
        } else {
            specificToolGeneratedOutput += `[INFO] Password strength not checked due to missing password.\n`;
        }
    } else if (selectedTool.id === 'tool_5') { 
        const contentToVerify = data.file_content as string || '';
        const knownHash = data.known_hash as string || '';
        specificToolGeneratedOutput += `Content to Verify (first 100 chars): "${contentToVerify.substring(0,100)}${contentToVerify.length > 100 ? '...' : ''}"\n`;
        specificToolGeneratedOutput += `Known SHA-256 Hash: ${knownHash || 'Not specified'}\n\n`;

        if (contentToVerify && knownHash) {
            try {
                const encoder = new TextEncoder();
                const dataBuffer = encoder.encode(contentToVerify);
                const hashBuffer = await crypto.subtle.digest('SHA-256', dataBuffer);
                const hashArray = Array.from(new Uint8Array(hashBuffer));
                const computedHash = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
                
                specificToolGeneratedOutput += `Computed SHA-256 Hash: ${computedHash}\n`;
                if (computedHash.toLowerCase() === knownHash.toLowerCase()) {
                    specificToolGeneratedOutput += `Result: MATCH - The content integrity is verified.\n`;
                } else {
                    specificToolGeneratedOutput += `Result: MISMATCH - The content integrity could NOT be verified.\n`;
                }
            } catch (e: any) {
                specificToolGeneratedOutput += `[ERROR] Hashing or comparison failed: ${e.message}\n`;
            }
        } else {
            specificToolGeneratedOutput += `[INFO] File integrity verification not performed due to missing content or known hash.\n`;
        }
    } else if (selectedTool.id === 'tool_6') { 
        const text = data.text as string || '';
        const key = data.key as number; 
        const mode = data.mode as string || '';
        specificToolGeneratedOutput += `Original Text: "${text || 'Not specified'}"\n`;
        specificToolGeneratedOutput += `XOR Key: ${key ?? 'Not specified'}\n`;
        specificToolGeneratedOutput += `Mode: ${mode || 'Not specified'}\n\n`;

        if (text && key !== undefined && (key >=0 && key <=255) && mode) {
            let resultText = "";
            for (let i = 0; i < text.length; i++) {
                resultText += String.fromCharCode(text.charCodeAt(i) ^ key);
            }
            specificToolGeneratedOutput += `Result of ${mode}ion: "${resultText}"\n`;
        } else {
            specificToolGeneratedOutput += `[INFO] XOR cipher not performed due to missing/invalid parameters (Key must be 0-255).\n`;
        }
    } else if (selectedTool.id === 'tool_7') { 
        const inputText = data.text as string || '';
        const useCustomMap = data.custom_map_enabled as boolean;
        const customMapStr = data.custom_map as string || '';
        specificToolGeneratedOutput += `Original Text: "${inputText}"\n`;
        specificToolGeneratedOutput += `Use Custom Map: ${useCustomMap}\n`;

        let substitutionMap: Record<string, string> = {};
        let mapSuccessfullyCreated = false;
        let mapSource = "";

        if (useCustomMap && customMapStr) {
            specificToolGeneratedOutput += `Provided Custom Map String: "${customMapStr}"\n`;
            try {
                const pairs = customMapStr.split(',').map(p => p.trim()).filter(p => p.includes(':'));
                if (pairs.length === 0 && customMapStr.length > 0) throw new Error("No valid key:value pairs found.");
                for (const pair of pairs) {
                    const [key, value] = pair.split(':', 2).map(s => s.trim());
                     if (key && value) {
                        substitutionMap[key] = value;
                    } else {
                        throw new Error(`Invalid pair: "${pair}". Each pair must be 'key:value'.`);
                    }
                }
                if (Object.keys(substitutionMap).length > 0) {
                    specificToolGeneratedOutput += `[INFO] Using provided custom substitution map.\n`;
                    mapSuccessfullyCreated = true;
                    mapSource = "custom";
                } else if (customMapStr) { 
                    specificToolGeneratedOutput += `[ERROR] Custom map string "${customMapStr}" resulted in an empty map. Generating random map instead.\n`;
                }
            } catch (e: any) {
                specificToolGeneratedOutput += `[ERROR] Could not parse custom map: ${e.message}. Generating random map instead.\n`;
            }
        }

        if (!mapSuccessfullyCreated) {
            const alphabet = "abcdefghijklmnopqrstuvwxyz".split('');
            const shuffledAlphabet = [...alphabet].sort(() => Math.random() - 0.5);
            alphabet.forEach((char, index) => {
                substitutionMap[char] = shuffledAlphabet[index];
            });
            specificToolGeneratedOutput += `[INFO] Generated Random Substitution Map (lowercase alphabet only):\n`;
            for(const key of alphabet){ 
                 specificToolGeneratedOutput += `  ${key} -> ${substitutionMap[key]}\n`;
            }
            mapSuccessfullyCreated = true;
            mapSource = "random";
        }
        specificToolGeneratedOutput += "\n";

        if (inputText && mapSuccessfullyCreated) {
            let resultText = "";
            for (let char of inputText) {
                const lowerChar = char.toLowerCase();
                const originalCharIsUpperCase = char !== lowerChar;
                let processedChar = char; 

                if (mapSource === "custom") {
                    if (substitutionMap[char] !== undefined) { 
                        processedChar = substitutionMap[char];
                    } else if (substitutionMap[lowerChar] !== undefined) {
                        processedChar = substitutionMap[lowerChar];
                        if (originalCharIsUpperCase && processedChar.length === 1) { 
                            processedChar = processedChar.toUpperCase();
                        }
                    }
                } else { 
                    if (substitutionMap[lowerChar] !== undefined) {
                        processedChar = substitutionMap[lowerChar];
                         if (originalCharIsUpperCase && processedChar.length === 1) {
                            processedChar = processedChar.toUpperCase();
                        }
                    }
                }
                resultText += processedChar;
            }
            specificToolGeneratedOutput += `Encrypted Text: "${resultText}"\n`;
        } else if (!inputText){
            specificToolGeneratedOutput += `[INFO] Substitution cipher not performed due to missing input text.\n`;
        } else if (!mapSuccessfullyCreated) {
             specificToolGeneratedOutput += `[ERROR] Substitution cipher not performed due to map creation failure.\n`;
        }
    } else if (selectedTool.id === 'tool_8') { 
        const password = data.password as string || '';
        const algorithm = data.algorithm as string || 'sha256';
        specificToolGeneratedOutput += `Password to Hash: "${'*'.repeat(password.length)}"\n`;
        specificToolGeneratedOutput += `Algorithm: ${algorithm.toUpperCase()}\n\n`;

        if (password) {
            try {
                const cryptoAlgo = algorithm === 'sha512' ? 'SHA-512' : 'SHA-256';
                const encoder = new TextEncoder();
                const dataBuffer = encoder.encode(password);
                const hashBuffer = await crypto.subtle.digest(cryptoAlgo, dataBuffer);
                const hashArray = Array.from(new Uint8Array(hashBuffer));
                const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
                specificToolGeneratedOutput += `${cryptoAlgo} Hash: ${hashHex}\n`;
            } catch (e: any) {
                specificToolGeneratedOutput += `[ERROR] ${algorithm.toUpperCase()} hashing failed: ${e.message}\n`;
            }
        } else {
            specificToolGeneratedOutput += `[INFO] Password hashing not performed due to missing password.\n`;
        }
    } else if (selectedTool.id === 'tool_9') { 
        const password = data.password as string || '';
        const rounds = data.rounds as number ?? 12;
        specificToolGeneratedOutput += `Password to Hash: "${'*'.repeat(password.length)}"\n`;
        specificToolGeneratedOutput += `Rounds: ${rounds} (Simulated)\n\n`;
        
        specificToolGeneratedOutput += `[SIMULATION] bcrypt is computationally intensive and typically a server-side operation.\n`;
        specificToolGeneratedOutput += `This is a simulated bcrypt-like hash format:\n`;
        const pseudoSaltChars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789./";
        let fakeSalt = "";
        for (let i = 0; i < 22; i++) {
            fakeSalt += pseudoSaltChars.charAt(Math.floor(Math.random() * pseudoSaltChars.length));
        }
        let fakeHashPart = "";
         for (let i = 0; i < 31; i++) {
            fakeHashPart += pseudoSaltChars.charAt(Math.floor(Math.random() * pseudoSaltChars.length));
        }
        specificToolGeneratedOutput += `$2b$${String(rounds).padStart(2, '0')}$${fakeSalt}${fakeHashPart}\n`;
        specificToolGeneratedOutput += `Note: This is for illustrative purposes only and not a real bcrypt hash.\n`;

    } else if (selectedTool.id === 'tool_10') { 
        const length = data.length as number || 16;
        const includeUppercase = data.include_uppercase as boolean;
        const includeLowercase = data.include_lowercase as boolean;
        const includeNumbers = data.include_numbers as boolean;
        const includeSpecial = data.include_special as boolean;

        specificToolGeneratedOutput += `Requested Length: ${length}\n`;
        specificToolGeneratedOutput += `Include Uppercase: ${includeUppercase}\n`;
        specificToolGeneratedOutput += `Include Lowercase: ${includeLowercase}\n`;
        specificToolGeneratedOutput += `Include Numbers: ${includeNumbers}\n`;
        specificToolGeneratedOutput += `Include Special: ${includeSpecial}\n\n`;

        const lowerChars = "abcdefghijklmnopqrstuvwxyz";
        const upperChars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
        const numberChars = "0123456789";
        const specialChars = "!@#$%^&*()_+-=[]{};':\",./<>?";
        
        let charPool = "";
        if (includeLowercase) charPool += lowerChars;
        if (includeUppercase) charPool += upperChars;
        if (includeNumbers) charPool += numberChars;
        if (includeSpecial) charPool += specialChars;

        if (charPool === "") {
            specificToolGeneratedOutput += `[ERROR] No character types selected. Cannot generate password.\n`;
        } else if (length < 4 || length > 128) {
            specificToolGeneratedOutput += `[ERROR] Password length must be between 4 and 128.\n`;
        }
        else {
            let password = "";
            let guaranteedChars = "";
            if (includeLowercase && length > 0) guaranteedChars += lowerChars.charAt(Math.floor(Math.random() * lowerChars.length));
            if (includeUppercase && length > guaranteedChars.length) guaranteedChars += upperChars.charAt(Math.floor(Math.random() * upperChars.length));
            if (includeNumbers && length > guaranteedChars.length) guaranteedChars += numberChars.charAt(Math.floor(Math.random() * numberChars.length));
            if (includeSpecial && length > guaranteedChars.length) guaranteedChars += specialChars.charAt(Math.floor(Math.random() * specialChars.length));
            
            for (let i = guaranteedChars.length; i < length; i++) {
                password += charPool.charAt(Math.floor(Math.random() * charPool.length));
            }

            password = (guaranteedChars + password);
            password = password.split('').sort(() => Math.random() - 0.5).join(''); // Shuffle
            password = password.substring(0, length); // Ensure exact length

            specificToolGeneratedOutput += `Generated Password: ${password}\n`;
        }
    } else if (selectedTool.id === 'tool_12') { 
        const url = data.url as string || '';
        specificToolGeneratedOutput += `Target URL: ${url}\n\n`;
        if (url) {
            specificToolGeneratedOutput += `Attempting to fetch headers (limited by browser CORS policy)...\n`;
            try {
                const response = await fetch(url, { method: 'HEAD', mode: 'cors' }); 
                specificToolGeneratedOutput += `Status: ${response.status} ${response.statusText}\n`;
                specificToolGeneratedOutput += `Headers (Exposed by Browser):\n`;
                let count = 0;
                response.headers.forEach((value, name) => {
                    specificToolGeneratedOutput += `  ${name}: ${value}\n`;
                    count++;
                });
                if (count === 0) {
                     specificToolGeneratedOutput += `  (No headers directly exposed by the browser for this cross-origin request. This is common.)\n`;
                }
                specificToolGeneratedOutput += `\nNote: Browsers restrict access to many response headers for cross-origin requests due to CORS. The headers shown are those explicitly allowed by the server's 'Access-Control-Expose-Headers' or are considered 'CORS-safelisted response headers'. Full header extraction usually requires server-side tools or a CORS proxy.\n`;
            } catch (e: any) {
                specificToolGeneratedOutput += `[ERROR] Could not fetch headers: ${e.message}\n`;
                if (e.name === 'TypeError' && e.message.includes('Failed to fetch')) {
                    specificToolGeneratedOutput += `  This is often due to CORS (Cross-Origin Resource Sharing) policy blocking the request from the browser.\n`;
                    specificToolGeneratedOutput += `  The target server (${url}) likely does not allow requests from this origin or does not expose headers.\n`;
                } else {
                    specificToolGeneratedOutput += `  An unexpected error occurred during the fetch operation.\n`;
                }
            }
        } else {
            specificToolGeneratedOutput += `[INFO] HTTP Header extraction not performed due to missing URL.\n`;
        }
    } else if (selectedTool.id === 'tool_23') { 
        const inputStr = data.input_str as string || '';
        specificToolGeneratedOutput += `Original String: "${inputStr}"\n\n`;
        if (inputStr) {
            const sanitizedStr = inputStr
                .replace(/&/g, "&amp;")
                .replace(/</g, "&lt;")
                .replace(/>/g, "&gt;")
                .replace(/"/g, "&quot;")
                .replace(/'/g, "&#039;");
            specificToolGeneratedOutput += `Sanitized String: "${sanitizedStr}"\n`;
        } else {
            specificToolGeneratedOutput += `[INFO] XSS Sanitization not performed due to empty input.\n`;
        }
    }
    else if (selectedTool.id === 'tool_11') { 
        const target = data.target as string || '';
        const ports = data.ports as string[] || []; 
        specificToolGeneratedOutput += `Target: ${target || 'Not specified'}\n`;
        specificToolGeneratedOutput += `Ports: ${ports.length > 0 ? (ports as number[]).join(', ') : 'Not specified'}\n\n`;
        if (target && ports.length > 0) {
            specificToolGeneratedOutput += `Scanning ${target} for ports: ${(ports as number[]).join(', ')}...\n`;
            specificToolGeneratedOutput += `[SIMULATION] Port scanning from a browser is not directly possible due to security restrictions.\n`;
            specificToolGeneratedOutput += `Attempting to "connect" to common web ports on the target as a rough indicator (this is not a true port scan):\n`;
            
            const commonWebPorts = [80, 443];
            const portsToTry = Array.from(new Set([...(ports as number[]).filter(p => commonWebPorts.includes(p)), ...commonWebPorts]));

            for (const port of portsToTry) {
                if ((ports as number[]).includes(port) || commonWebPorts.includes(port)) { // only simulate for requested or common web ports
                    const protocol = port === 443 ? 'https' : 'http';
                    const testUrl = `${protocol}://${target}:${port}`;
                    try {
                        await Promise.race([
                            fetch(testUrl, { mode: 'no-cors', signal: AbortSignal.timeout(500) }), 
                            new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout')), 500))
                        ]);
                        specificToolGeneratedOutput += `  Port ${port}: Possibly Open (Simulated - HTTP/S check attempted)\n`;
                    } catch (e: any) {
                        if (e.message.includes('Timeout')) {
                             specificToolGeneratedOutput += `  Port ${port}: Likely Closed/Filtered (Simulated - Timeout on HTTP/S check)\n`;
                        } else {
                             specificToolGeneratedOutput += `  Port ${port}: Likely Closed/Filtered (Simulated - Error on HTTP/S check: ${e.message})\n`;
                        }
                    }
                } else if ((ports as number[]).includes(port)) { 
                     specificToolGeneratedOutput += `  Port ${port}: ${Math.random() > 0.5 ? 'Open (Simulated - Generic)' : 'Closed/Filtered (Simulated - Generic)'}\n`;
                }
            }
             specificToolGeneratedOutput += "Note: 'Possibly Open' is a very rough guess based on HTTP/S reachability and not a reliable port status.\n";
        } else {
            specificToolGeneratedOutput += `[INFO] Port scan not fully performed due to missing target or ports.\n`;
        }
    } else if (selectedTool.id === 'tool_40') {
        specificToolGeneratedOutput += `Attempting to extract metadata from uploaded image...\n\n`;
        if (imageFile) {
            specificToolGeneratedOutput += `File: ${imageFile.name}\n`;
            specificToolGeneratedOutput += `Type: ${imageFile.type}\n`;
            specificToolGeneratedOutput += `Size: ${imageFile.size} bytes\n\n`;

            setOutput(mockOutput + `--- TOOL OUTPUT START ---\n${specificToolGeneratedOutput}Processing EXIF data...\n--- TOOL OUTPUT END ---\n`);

            EXIF.getData(imageFile, function(this: any) {
                const allTags = EXIF.getAllTags(this);
                let extractedMetaOutput = "EXIF Metadata:\n";
                if (Object.keys(allTags).length === 0) {
                    extractedMetaOutput += "  No EXIF data found or image type not supported by exif-js for full metadata.\n";
                     extractedMetaOutput += "  (Ensure you are uploading a JPEG image with EXIF data for best results).\n";
                } else {
                    for (const tag in allTags) {
                        if (tag.toLowerCase() === 'jpegthumbnail' || tag.toLowerCase() === 'tiffthumbnail' || tag === 'MakerNote' || tag === 'UserComment') {
                            continue;
                        }
                        let value = allTags[tag];
                        if (typeof value === 'object') {
                            if (value.numerator && value.denominator) {
                                value = `${value.numerator}/${value.denominator}`;
                            } else if (value instanceof Date) {
                                value = value.toISOString();
                            } else if (value.length && typeof value[0] === 'number' && value.length > 30) { // Likely an array of bytes
                                value = `[Byte array, length: ${value.length}]`;
                            }
                             else {
                                try {
                                   value = JSON.stringify(value);
                                   if (value.length > 100) value = value.substring(0, 100) + "...";
                                } catch (e) {
                                    value = "[Unserializable Object]";
                                }
                            }
                        } else if (typeof value === 'string' && value.length > 150) {
                             value = value.substring(0, 150) + "...";
                        }

                        extractedMetaOutput += `  ${tag}: ${String(value)}\n`;
                    }
                }
                const finalOutput = mockOutput + `--- TOOL OUTPUT START ---\n${specificToolGeneratedOutput}${extractedMetaOutput}\n--- TOOL OUTPUT END ---\n` + `\n--------------------------------------------------\n[INFO] ${selectedTool.name} execution finished.`;
                setOutput(finalOutput);
                setIsLoading(false);
                toast({
                  title: `${selectedTool.name} Executed`,
                  description: "Image metadata extraction completed.",
                });
            });
            return; // EXIF.getData is async, so return early
        } else {
            specificToolGeneratedOutput += `[ERROR] No image file uploaded. Please select an image.\n`;
        }
    }
    else { 
        specificToolGeneratedOutput += `Simulated output for ${selectedTool.name}:\n`;
        specificToolGeneratedOutput += `This is a generic simulated result. Input parameters were processed (as shown in [ARGS] above).\n`;
        specificToolGeneratedOutput += `Actual browser-compatible logic for this tool is not yet implemented, or the tool's nature (e.g., file system access, raw network requests) makes it unsuitable for direct client-side execution.\n`;
    }
    
    const finalFullOutput = mockOutput + `--- TOOL OUTPUT START ---\n${specificToolGeneratedOutput}\n--- TOOL OUTPUT END ---\n` + `\n--------------------------------------------------\n[INFO] ${selectedTool.name} execution finished.`;
    setOutput(finalFullOutput);
    setIsLoading(false);
    toast({
      title: `${selectedTool.name} Executed`,
      description: "Tool processing completed.",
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
            <FormLabel htmlFor={param.name}>{param.label} {param.required && (param.defaultValue === undefined || param.defaultValue === '') && <span className="text-destructive">*</span>}</FormLabel>
            {param.description && <FormDescription>{param.description}</FormDescription>}
            <FormControl>
              {(() => {
                const commonProps = { ...field, id: param.name, placeholder: param.placeholder };
                
                if (param.type !== 'boolean' && typeof field.value === 'undefined') {
                   commonProps.value = ''; 
                }
                if (param.type === 'boolean') {
                   commonProps.checked = !!field.value;
                   delete commonProps.value;
                }


                switch (param.type) {
                  case 'text':
                    return <Textarea {...commonProps} value={field.value ?? ''} />;
                  case 'number':
                    return <Input type="number" {...commonProps} value={field.value ?? ''} />;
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
                    return <Input type="text" {...commonProps} value={field.value ?? ''} />;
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
  
  const basicParameters = selectedTool.parameters.filter(p => p.required || (p.defaultValue !== undefined && ['string', 'number', 'boolean', 'choice', 'text', 'target_hash'].includes(p.type) && !p.name.includes('path') && !p.name.includes('file') && !p.name.includes('url') && !p.name.includes('target') && !(p.name.includes('content') && p.type === 'text')));
  const advancedParameters = selectedTool.parameters.filter(p => !basicParameters.includes(p) || (p.name.includes('content') && p.type === 'text'));


  return (
    <div className="flex flex-col gap-6 p-4 md:p-6 w-full max-w-7xl mx-auto"> {/* Removed flex-1 here */}
      <Card className="flex flex-col shadow-xl overflow-hidden">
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
        <ScrollArea className="flex-grow"> {/* Ensure ScrollArea itself can grow if Card becomes very tall */}
        <CardContent className="flex flex-col gap-4 pt-0">  {/* Removed flex-1 from CardContent */}
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3">
                {basicParameters.map(renderParameter)}

                {advancedParameters.length > 0 && (
                  <Accordion type="single" collapsible className="w-full" value={showAdvanced ? "advanced-options" : undefined} onValueChange={(value) => setShowAdvanced(value === "advanced-options")}>
                    <AccordionItem value="advanced-options">
                      <AccordionTrigger onClick={() => setShowAdvanced(prev => !prev)} className="text-sm hover:no-underline">
                        <div className="flex items-center">
                           {showAdvanced ? <ChevronUp className="h-4 w-4 mr-2" /> : <ChevronDown className="h-4 w-4 mr-2" />}
                           Advanced Options / Content Inputs
                        </div>
                      </AccordionTrigger>
                      <AccordionContent className="pt-4 space-y-3">
                        {advancedParameters.map(renderParameter)}
                      </AccordionContent>
                    </AccordionItem>
                  </Accordion>
                )}
                
                {selectedTool.id === 'tool_40' && (
                  <div className="mt-4 pt-4 border-t">
                    <Label htmlFor="imageUpload" className="flex items-center mb-2">
                        <Upload className="mr-2 h-4 w-4" />
                        Upload Image for Metadata Extraction
                    </Label>
                    <Input
                      id="imageUpload"
                      type="file"
                      accept="image/jpeg,image/png,image/tiff" // exif-js primarily supports JPEG
                      onChange={(e) => setImageFile(e.target.files ? e.target.files[0] : null)}
                      className="mt-1 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-primary/10 file:text-primary hover:file:bg-primary/20"
                    />
                    {imageFile && <p className="text-sm text-muted-foreground mt-2">Selected: {imageFile.name} ({ (imageFile.size / 1024).toFixed(2) } KB)</p>}
                  </div>
                )}

                <Button type="submit" disabled={isLoading} className="w-full sm:w-auto bg-primary hover:bg-primary/90 self-start mt-4">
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
            <div className="space-y-1 flex flex-col overflow-hidden min-h-[150px] mt-6"> {/* Removed flex-1 */}
              <Label htmlFor="toolOutput" className="text-sm font-medium">Output</Label>
              <ScrollArea className="flex-grow rounded-md border bg-muted/50 max-h-[300px] lg:max-h-[calc(100vh-650px)]"> {/* Adjusted max-h slightly */}
                <SyntaxHighlighter code={output} />
              </ScrollArea>
            </div>
          )}
          {isLoading && !output && (
             <div className="flex flex-col items-center justify-center rounded-md border border-dashed p-8 text-center animate-pulse min-h-[150px] mt-6"> 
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
          Note: Tool execution is a mix of functional JS and simulation. Some tools are browser-incompatible.
        </CardFooter>
      </Card>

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
