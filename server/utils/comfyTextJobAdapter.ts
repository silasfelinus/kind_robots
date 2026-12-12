// Offline ComfyUI text-job adapter for the pinned llama.cpp node suite.
// Source: Setmaster/comfyui-llamacpp@f330463e2d077707b73082c7717dd23803ff5f58
// nodes/{start_server,messages,generate,structured_output,prompt_output}.py.
// No I/O or GPU authorization here. Only the shared relay may submit this
// graph after exclusive ownership and host fixture validation (t-012/t-017).
import {
  TEXT_JOB_MAX_RESULT_CHARS,
  TextJobContractError,
  type TextJobRequest,
} from './textJobContract'

type Node = { class_type: string; inputs: Record<string, unknown> }
type Job = { provider: string; model: string; request: TextJobRequest }

const CONTEXT = 4096
const OUTPUT_NODE = '5'
const MODEL_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]{0,194}\.gguf$/i
const PROMPT_ID =
  /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i

function refuse(message: string): never {
  throw new TextJobContractError(message, 409)
}

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return {}
  }
  return value as Record<string, unknown>
}

/**
 * Construct a fixed candidate API graph, never accept graphs, URLs, binary
 * paths, or command-line arguments from a job. installedModels is the trusted
 * relay's verified local GGUF inventory, not user-supplied capabilities.
 * The final user turn is separate from prior turns, as required by Generate.
 */
export function buildComfyTextJobRequest(
  job: Job,
  installedModels: readonly string[],
) {
  if (job.provider !== 'comfy') refuse('Not a Comfy TextJob.')
  if (!MODEL_NAME.test(job.model) || !installedModels.includes(job.model)) {
    refuse('Comfy model is not a verified local GGUF.')
  }
  const { messages, maxTokens, temperature, format } = job.request
  const current = messages.at(-1)
  if (current?.role !== 'user' || !current.content.trim()) {
    refuse('Comfy generation requires a final nonempty user turn.')
  }
  if (!Number.isInteger(maxTokens) || maxTokens < 1 || maxTokens >= CONTEXT) {
    refuse('Comfy output budget must fit the isolated context.')
  }
  if (
    temperature !== null &&
    (!Number.isFinite(temperature) || temperature < 0 || temperature > 2)
  ) {
    refuse('Invalid Comfy temperature.')
  }
  if (format !== 'text' && format !== 'json') refuse('Invalid Comfy format.')

  const prompt: Record<string, Node> = {
    '1': {
      class_type: 'StartLlamaCppServer',
      inputs: {
        model: job.model,
        context_size: CONTEXT,
        gpu_layers: 'auto',
        main_gpu: 0,
        host: '127.0.0.1',
        port: 8191,
        binary_path: 'D:/comfy-text-benchmark/llama.cpp-b9957/llama-server.exe',
        timeout: '60',
        unload_comfy_models_before_start: false,
        extra_args: '',
      },
    },
    '2': {
      class_type: 'LlamaCppMessages',
      inputs: {
        messages_json: JSON.stringify({
          schema_version: 1,
          messages: messages.slice(0, -1),
        }),
      },
    },
    '3': {
      class_type: 'LlamaCppGenerate',
      inputs: {
        prompt: current.content,
        messages: ['2', 0],
        server_url: ['1', 0],
        model: '(use running model)',
        max_tokens: maxTokens,
        sampling_mode: temperature === null ? 'default' : 'custom',
        ...(temperature === null ? {} : { temperature }),
        thinking_mode: 'off',
        request_timeout: 300,
        budget_policy: 'enforce',
        release_after_generation: true,
        partial_output_policy: 'raise_error',
        image_amount: 0,
        ...(format === 'json' ? { structured_output: ['4', 0] } : {}),
      },
    },
    [OUTPUT_NODE]: {
      class_type: 'LlamaCppPromptOutput',
      inputs: { text: ['3', 0], plaintext: false },
    },
  }
  if (format === 'json') {
    prompt['4'] = {
      class_type: 'LlamaCppStructuredOutput',
      inputs: { mode: 'json_object', constraint: '', enable: true },
    }
  }
  return { method: 'POST' as const, path: '/prompt', body: { prompt } }
}

/** A worker must poll only the prompt ID returned by this submission. */
export function parseComfyTextJobPromptId(raw: unknown): string {
  const response = record(raw)
  if (
    typeof response.prompt_id !== 'string' ||
    !PROMPT_ID.test(response.prompt_id) ||
    Object.keys(record(response.node_errors)).length
  ) {
    refuse('Comfy rejected the text prompt or returned an invalid prompt ID.')
  }
  return response.prompt_id
}

/** Accept only the expected terminal successful history entry and output
 * node. Never mistake partial, failed, or unrelated execution for a result.
 * GPU release still requires independent relay-side observation.
 */
export function parseComfyTextJobHistory(
  job: Job,
  promptId: string,
  raw: unknown,
) {
  if (job.provider !== 'comfy' || !PROMPT_ID.test(promptId)) {
    refuse('Invalid Comfy history identity.')
  }
  const entry = record(record(raw)[promptId])
  const status = record(entry.status)
  if (status.completed !== true || status.status_str !== 'success') {
    refuse('Comfy history is not a successful terminal execution.')
  }
  const output = record(record(entry.outputs)[OUTPUT_NODE]).text
  if (
    !Array.isArray(output) ||
    output.length !== 1 ||
    typeof output[0] !== 'string' ||
    !output[0].trim() ||
    output[0].length > TEXT_JOB_MAX_RESULT_CHARS
  ) {
    refuse('Comfy history has no valid text output.')
  }
  const text = output[0]
  if (job.request.format === 'json') {
    try {
      JSON.parse(text)
    } catch {
      refuse('Comfy returned invalid JSON.')
    }
  }
  return {
    provider: 'comfy' as const,
    model: job.model,
    text,
    finishReason: null,
    usage: { promptTokens: null, completionTokens: null },
    durationMs: null,
  }
}
