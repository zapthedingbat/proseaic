// @vitest-environment node
import { describe, it, expect } from "vitest";
import { initialProviders } from "../../../../src/browser/lib/platform/provider";
import { getModelIdentifier } from "../../../../src/browser/lib/models/model";

const legacy = (values: Record<string, string>) => (key: string) => values[key];

describe("initialProviders", () => {
  it("starts with only Ollama at the default URL when nothing was saved", () => {
    expect(initialProviders(legacy({}), "/ollama")).toEqual([
      { name: "Ollama", format: "ollama", url: "/ollama", apiKey: "" },
    ]);
  });

  it("keeps a saved Ollama endpoint and API key", () => {
    const providers = initialProviders(legacy({
      "ai.platform.ollama.endpoint": "http://homelab:11434",
      "ai.platform.ollama.api_key": "ollama-key",
    }), "/ollama");
    expect(providers).toEqual([
      { name: "Ollama", format: "ollama", url: "http://homelab:11434", apiKey: "ollama-key" },
    ]);
  });

  it("adds a provider for each platform that had an API key saved", () => {
    const providers = initialProviders(legacy({
      "ai.platform.anthropic.api_key": "anthropic-key",
      "ai.platform.openai.api_key": "openai-key",
      "ai.platform.openai.endpoint": "/openai",
      "ai.platform.gemini.endpoint": "https://unused.example",
    }), "/ollama");
    expect(providers.slice(1)).toEqual([
      { name: "Anthropic", format: "anthropic", url: "https://api.anthropic.com", apiKey: "anthropic-key" },
      { name: "OpenAI", format: "openai", url: "/openai", apiKey: "openai-key" },
    ]);
  });
});

describe("getModelIdentifier", () => {
  it("tells apart the same model served by two providers", () => {
    expect(getModelIdentifier({ name: "qwen3", platform: "Local" })).toBe("Local/qwen3");
    expect(getModelIdentifier({ name: "qwen3", platform: "Homelab" })).toBe("Homelab/qwen3");
  });
});
