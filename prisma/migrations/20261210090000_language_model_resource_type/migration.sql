-- Append the language model type without changing existing enum ordinals.
-- Enqueue and generic resource mutation remain disabled until verified import.
ALTER TABLE `Resource`
  MODIFY `resourceType` ENUM(
    'CHECKPOINT', 'EMBEDDING', 'LORA', 'LYCORIS', 'HYPERNETWORK', 'SAMPLER',
    'CONTROLNET', 'URL', 'API', 'VAE', 'TEXT_ENCODER', 'DIFFUSION_MODEL',
    'LATENT_UPSCALER', 'UPSCALER', 'LANGUAGE_MODEL'
  ) NOT NULL DEFAULT 'EMBEDDING';

ALTER TABLE `DownloadRequest`
  MODIFY `resourceType` ENUM(
    'CHECKPOINT', 'EMBEDDING', 'LORA', 'LYCORIS', 'HYPERNETWORK', 'SAMPLER',
    'CONTROLNET', 'URL', 'API', 'VAE', 'TEXT_ENCODER', 'DIFFUSION_MODEL',
    'LATENT_UPSCALER', 'UPSCALER', 'LANGUAGE_MODEL'
  ) NOT NULL DEFAULT 'LORA';
