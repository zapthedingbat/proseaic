export type ProviderFormat = "ollama" | "anthropic" | "openai" | "gemini" | "mistral";

// A user-configured AI provider. The name is unique and identifies the provider in the model list.
export type Provider = {
  name: string;
  format: ProviderFormat;
  url: string;
  apiKey: string;
};

const LEGACY_PLATFORMS: Array<{ name: string; format: ProviderFormat; url: string }> = [
  { name: "Anthropic", format: "anthropic", url: "https://api.anthropic.com" },
  { name: "OpenAI", format: "openai", url: "https://api.openai.com" },
  { name: "Gemini", format: "gemini", url: "https://generativelanguage.googleapis.com" },
  { name: "Mistral", format: "mistral", url: "https://api.mistral.ai" },
];

// Builds the initial provider list from the settings saved by versions that had one fixed entry per platform.
// Ollama is always included; the others only when an API key was saved.
export function initialProviders(getLegacy: (key: string) => string | undefined, ollamaUrl: string): Provider[] {
  const providers: Provider[] = [{
    name: "Ollama",
    format: "ollama",
    url: getLegacy("ai.platform.ollama.endpoint") || ollamaUrl,
    apiKey: getLegacy("ai.platform.ollama.api_key") ?? "",
  }];

  for (const { name, format, url } of LEGACY_PLATFORMS) {
    const apiKey = getLegacy(`ai.platform.${format}.api_key`);
    if (apiKey) {
      providers.push({ name, format, url: getLegacy(`ai.platform.${format}.endpoint`) || url, apiKey });
    }
  }

  return providers;
}
