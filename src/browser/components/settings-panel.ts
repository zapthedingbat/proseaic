import { BaseHtmlElement } from "./base-html-element";
import { Model, getModelIdentifier } from "../lib/models/model";
import { Provider, ProviderFormat } from "../lib/platform/provider";
import { Configuration } from "../lib/configuration/configuration-service";

const FORMATS: Array<{ format: ProviderFormat; label: string; urlPlaceholder: string }> = [
  { format: "openai",    label: "OpenAI compatible (chat completions)", urlPlaceholder: "https://api.openai.com" },
  { format: "anthropic", label: "Anthropic",                            urlPlaceholder: "https://api.anthropic.com" },
  { format: "gemini",    label: "Gemini",                               urlPlaceholder: "https://generativelanguage.googleapis.com" },
  { format: "mistral",   label: "Mistral",                              urlPlaceholder: "https://api.mistral.ai" },
  { format: "ollama",    label: "Ollama",                               urlPlaceholder: "http://localhost:11434" },
];

const css = `
ui-settings-panel {
  background: #252526;
  border: 1px solid #555;
  border-radius: 8px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.6);
  color: #ccc;
  font-family: var(--font-family, system-ui, sans-serif);
  font-size: 13px;
  padding: 0;
  width: 400px;
  max-width: calc(100vw - 32px);
  margin: auto;
}

ui-settings-panel:popover-open {
  display: flex;
  flex-direction: column;
  max-height: calc(100vh - 64px);
}

ui-settings-panel::backdrop {
  background: rgba(0, 0, 0, 0.45);
}

.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 16px 12px;
  border-bottom: 1px solid #3a3a3a;
}

.panel-title {
  font-size: 0.95rem;
  font-weight: 600;
  opacity: 0.9;
}

.close-btn {
  background: transparent;
  border: none;
  color: #999;
  cursor: pointer;
  font-size: 1.1rem;
  line-height: 1;
  padding: 2px 4px;
  border-radius: 4px;
}

.close-btn:hover {
  background: rgba(255,255,255,0.08);
  color: #ccc;
}

.panel-body {
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  overflow-y: auto;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.field label {
  font-size: 0.8rem;
  opacity: 0.7;
  font-weight: 500;
  letter-spacing: 0.02em;
}

.input-row {
  display: flex;
  gap: 4px;
}

.field input[type="password"],
.field input[type="text"] {
  flex: 1;
  background: #333;
  border: 1px solid #555;
  border-radius: 4px;
  color: #fff;
  font-family: monospace;
  font-size: 0.85rem;
  min-width: 0;
  padding: 5px 8px;
}

.field input:focus {
  border-color: #08f;
  outline: none;
}

.field input.saved {
  border-color: #4a4;
  transition: border-color 0.15s;
}

.show-btn {
  background: #333;
  border: 1px solid #555;
  border-radius: 4px;
  color: #aaa;
  cursor: pointer;
  font-size: 0.85rem;
  padding: 5px 8px;
  white-space: nowrap;
}

.show-btn:hover {
  background: #3a3a3a;
  color: #ccc;
}

.field select {
  flex: 1;
  background: #333;
  border: 1px solid #555;
  border-radius: 4px;
  color: #fff;
  font-family: var(--font-family, system-ui, sans-serif);
  font-size: 0.85rem;
  padding: 5px 8px;
}

.field select:focus {
  border-color: #08f;
  outline: none;
}

.section-divider {
  border: none;
  border-top: 1px solid #3a3a3a;
  margin: 2px 0;
}

.platform-section {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.platform-label {
  font-size: 0.8rem;
  font-weight: 600;
  opacity: 0.5;
  letter-spacing: 0.05em;
  text-transform: uppercase;
}

.field label .optional {
  font-weight: 400;
  opacity: 0.6;
}

.toggle-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.toggle-row label {
  font-size: 0.85rem;
  opacity: 0.8;
  cursor: pointer;
  user-select: none;
}

.toggle-row input[type="checkbox"] {
  accent-color: #08f;
  width: 14px;
  height: 14px;
  cursor: pointer;
  flex-shrink: 0;
}

.field-hint {
  font-size: 0.75rem;
  opacity: 0.5;
  margin-top: -2px;
}
`;

export class SettingsPanel extends BaseHtmlElement {
  private _models: Model[] = [];
  private _providers: Provider[] = [];
  private _completionModel = "";
  private _completionEnabled = true;
  private _sentryEnabled = false;

  constructor() {
    super();
  }

  setModels(models: Model[]): void {
    this._models = models;
    this._renderCompletionModelSelect();
  }

  load(config: Partial<Configuration>): void {
    this.querySelectorAll<HTMLInputElement>("input[data-storage-key]").forEach(input => {
      input.value = (config[input.dataset.storageKey as keyof Configuration] as string | undefined) ?? "";
      input.classList.remove("saved");
    });
    this._providers = (config["ai.providers"] ?? []).map(provider => ({ ...provider }));
    this._renderProviders();
    this._completionEnabled = config["ai.completion.enabled"] !== "false";
    const toggle = this.querySelector<HTMLInputElement>("#completion-enabled-toggle");
    if (toggle) toggle.checked = this._completionEnabled;
    this._completionModel = config["ai.completion.model"] ?? "";
    this._renderCompletionModelSelect();
    this._sentryEnabled = config["monitoring.sentry.enabled"] === "true";
    const sentryToggle = this.querySelector<HTMLInputElement>("#sentry-enabled-toggle");
    if (sentryToggle) sentryToggle.checked = this._sentryEnabled;
  }

  connectedCallback(): void {
    if (!this.querySelector(".panel-header")) {
      this._render();
    }
    this.querySelector(".close-btn")!.addEventListener("click", () => {
      (this as HTMLElement & { hidePopover(): void }).hidePopover();
    });
  }

  private _render(): void {
    this.innerHTML = `
      <style>${css}</style>
      <div class="panel-header">
        <span class="panel-title">Settings</span>
        <button class="close-btn" type="button" title="Close">✕</button>
      </div>
      <div class="panel-body">
        <div id="providers" class="platform-section"></div>
        <button type="button" class="show-btn" id="add-provider">Add provider</button>
        <hr class="section-divider">
        <div class="toggle-row">
          <input type="checkbox" id="completion-enabled-toggle"${this._completionEnabled ? " checked" : ""} />
          <label for="completion-enabled-toggle">AI autocomplete</label>
        </div>
        <div class="field" id="completion-model-field">
          <label>Completion model</label>
          <select id="completion-model-select">
            <option value="">— same as chat —</option>
          </select>
        </div>
        <hr class="section-divider">
        <div class="platform-section">
          <span class="platform-label">Error monitoring</span>
          <div class="toggle-row">
            <input type="checkbox" id="sentry-enabled-toggle"${this._sentryEnabled ? " checked" : ""} />
            <label for="sentry-enabled-toggle">Enable Sentry error reporting</label>
          </div>
          <div class="field">
            <label>Sentry DSN</label>
            <input type="text" autocomplete="off" spellcheck="false"
                   placeholder="https://…@sentry.io/…"
                   data-storage-key="monitoring.sentry.dsn" />
          </div>
          <div class="field-hint">Changes take effect after a page reload.</div>
        </div>
      </div>
    `;

    // Wire up inputs and show/hide toggles
    this.querySelectorAll<HTMLInputElement>("input[data-storage-key]").forEach(input => {
      input.addEventListener("change", () => this._save(input));
    });

    this.querySelector<HTMLButtonElement>("#add-provider")!.addEventListener("click", () => {
      let number = this._providers.length + 1;
      while (this._providers.some(provider => provider.name === `Provider ${number}`)) number++;
      this._providers.push({ name: `Provider ${number}`, format: "openai", url: "", apiKey: "" });
      this._renderProviders();
      this._saveProviders();
    });

    this.querySelector<HTMLInputElement>("#completion-enabled-toggle")
      ?.addEventListener("change", e => {
        const checked = (e.target as HTMLInputElement).checked;
        this._completionEnabled = checked;
        this.dispatchEvent(new CustomEvent("settings-changed", {
          bubbles: true,
          composed: true,
          detail: { key: "ai.completion.enabled", value: checked ? "true" : "false" },
        }));
      });

    this.querySelector<HTMLSelectElement>("#completion-model-select")
      ?.addEventListener("change", e => {
        const value = (e.target as HTMLSelectElement).value;
        this._completionModel = value;
        this.dispatchEvent(new CustomEvent("settings-changed", {
          bubbles: true,
          composed: true,
          detail: { key: "ai.completion.model", value },
        }));
      });

    this.querySelector<HTMLInputElement>("#sentry-enabled-toggle")
      ?.addEventListener("change", e => {
        const checked = (e.target as HTMLInputElement).checked;
        this._sentryEnabled = checked;
        this.dispatchEvent(new CustomEvent("settings-changed", {
          bubbles: true,
          composed: true,
          detail: { key: "monitoring.sentry.enabled", value: checked ? "true" : "false" },
        }));
      });
  }

  private _renderCompletionModelSelect(): void {
    const select = this.querySelector<HTMLSelectElement>("#completion-model-select");
    if (!select) return;
    select.replaceChildren(
      new Option("— same as chat —", ""),
      ...this._models.map(m => {
        const identifier = getModelIdentifier(m);
        return new Option(`${m.name} (${m.platform})`, identifier, false, identifier === this._completionModel);
      })
    );
  }

  // Provider values are set through the DOM, not interpolated into HTML, because they are free text.
  private _renderProviders(): void {
    const container = this.querySelector<HTMLDivElement>("#providers");
    if (!container) return;

    container.replaceChildren(...this._providers.map(provider => {
      const section = document.createElement("div");
      section.className = "platform-section provider";
      section.innerHTML = `
        <div class="field">
          <label>Name</label>
          <div class="input-row">
            <input type="text" class="provider-name" autocomplete="off" spellcheck="false" />
            <button type="button" class="show-btn provider-remove">Remove</button>
          </div>
        </div>
        <div class="field">
          <label>Format</label>
          <select class="provider-format">
            ${FORMATS.map(({ format, label }) => `<option value="${format}">${label}</option>`).join("")}
          </select>
        </div>
        <div class="field">
          <label>URL</label>
          <input type="text" class="provider-url" autocomplete="off" spellcheck="false" />
        </div>
        <div class="field">
          <label>API key <span class="optional">(optional)</span></label>
          <div class="input-row">
            <input type="password" class="provider-key" autocomplete="off" spellcheck="false" />
            <button type="button" class="show-btn provider-show">Show</button>
          </div>
        </div>
        <hr class="section-divider">
      `;

      const name = section.querySelector<HTMLInputElement>(".provider-name")!;
      const format = section.querySelector<HTMLSelectElement>(".provider-format")!;
      const url = section.querySelector<HTMLInputElement>(".provider-url")!;
      const key = section.querySelector<HTMLInputElement>(".provider-key")!;
      const show = section.querySelector<HTMLButtonElement>(".provider-show")!;
      const setUrlPlaceholder = () => {
        url.placeholder = FORMATS.find(f => f.format === format.value)!.urlPlaceholder;
      };

      name.value = provider.name;
      format.value = provider.format;
      url.value = provider.url;
      key.value = provider.apiKey;
      setUrlPlaceholder();

      name.addEventListener("change", () => {
        const value = name.value.trim();
        // The name identifies the provider, so it must be present and unique.
        if (!value || this._providers.some(other => other !== provider && other.name === value)) {
          name.value = provider.name;
          return;
        }
        provider.name = value;
        this._saveProviders();
      });
      format.addEventListener("change", () => {
        provider.format = format.value as ProviderFormat;
        setUrlPlaceholder();
        this._saveProviders();
      });
      url.addEventListener("change", () => {
        provider.url = url.value.trim().replace(/\/+$/, "");
        this._saveProviders();
      });
      key.addEventListener("change", () => {
        provider.apiKey = key.value.trim();
        this._saveProviders();
      });
      show.addEventListener("click", () => {
        const isHidden = key.type === "password";
        key.type = isHidden ? "text" : "password";
        show.textContent = isHidden ? "Hide" : "Show";
      });
      section.querySelector(".provider-remove")!.addEventListener("click", () => {
        this._providers = this._providers.filter(other => other !== provider);
        this._renderProviders();
        this._saveProviders();
      });

      return section;
    }));
  }

  private _saveProviders(): void {
    this.dispatchEvent(new CustomEvent("settings-changed", {
      bubbles: true,
      composed: true,
      detail: { key: "ai.providers", value: this._providers.map(provider => ({ ...provider })) },
    }));
  }

  private _save(input: HTMLInputElement): void {
    const key = input.dataset.storageKey!;
    const value = input.value.trim();

    input.classList.add("saved");
    setTimeout(() => input.classList.remove("saved"), 1200);

    this.dispatchEvent(new CustomEvent("settings-changed", {
      bubbles: true,
      composed: true,
      detail: { key, value },
    }));
  }
}
