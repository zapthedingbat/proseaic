export type Model = {
  name: string;
  platform: string;
  version?: string;
  capabilities?: Array<string>;
  supportsStreamingToolCalls?: boolean;
};

// Two providers can serve a model with the same name, so a model is identified by its provider and name together.
export function getModelIdentifier(model: Model): string {
  return `${model.platform}/${model.name}`;
}
