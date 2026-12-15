import { existsSync, readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { WorkerReply, WorkerRequest } from '../../src/onDeviceModel/model.worker';

// The worker must run the model on the adapter it chose: ONNX Runtime's WebGPU
// EP ignores env.webgpu.adapter and requests its own adapter unless the EP
// options carry a device. It reports the adapter before reading any model file.
const runtime = vi.hoisted(() => ({ fromPretrained: vi.fn(), tokenizer: vi.fn() }));
vi.mock('@huggingface/transformers', () => {
  class LogitsProcessor {
    _call(_inputIds: bigint[][], logits: unknown) { return logits; }
  }
  class LogitsProcessorList {
    processors: LogitsProcessor[] = [];
    push(item: LogitsProcessor) { this.processors.push(item); }
  }
  return {
    env: { backends: { onnx: { wasm: {}, webgpu: {} } } },
    AutoTokenizer: { from_pretrained: runtime.tokenizer },
    AutoModelForCausalLM: { from_pretrained: runtime.fromPretrained },
    LogitsProcessor,
    LogitsProcessorList,
  };
});

function adapter(architecture: string) {
  const device = { lost: new Promise(() => {}) };
  return {
    info: { vendor: 'nvidia', architecture, description: '', isFallbackAdapter: false },
    limits: { maxBufferSize: 4_294_967_296, maxStorageBufferBindingSize: 2_147_483_648, label: 'not a number' },
    features: new Set(['shader-f16', 'timestamp-query']),
    requestDevice: vi.fn(async () => device), device,
  };
}
const request: WorkerRequest = { directory: 'model', files: [], messages: [{ role: 'user', content: 'Delete the arrow' }],
  maxNewTokens: 8, maxInputTokens: 64, requireArchitecture: 'ampere' };

describe('on-device model worker adapter', () => {
  let posted: WorkerReply[];
  let getDirectory: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    vi.resetModules();
    posted = [];
    vi.stubGlobal('postMessage', (reply: WorkerReply) => posted.push(reply));
    vi.spyOn(self, 'postMessage').mockImplementation(((reply: WorkerReply) => { posted.push(reply); }) as typeof self.postMessage);
    getDirectory = vi.fn(async () => { throw new Error('stop after the adapter check'); });
    runtime.fromPretrained.mockReset();
  });
  afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

  const run = async (chosen: ReturnType<typeof adapter>) => {
    vi.stubGlobal('navigator', { gpu: { requestAdapter: vi.fn(async () => chosen) }, storage: { getDirectory } });
    await import('../../src/onDeviceModel/model.worker');
    await (self.onmessage as (event: MessageEvent<WorkerRequest>) => Promise<void>)({ data: request } as MessageEvent<WorkerRequest>);
  };

  it('reports the adapter, then refuses one the run does not allow before reading any model file', async () => {
    const quadro = adapter('maxwell');
    await run(quadro);
    expect(posted[0]).toEqual({ type: 'adapter', adapter: { vendor: 'nvidia', architecture: 'maxwell', description: '' } });
    expect(posted[1]).toMatchObject({ type: 'result', result: { status: 'error', code: 'gpu-adapter',
      adapter: { architecture: 'maxwell' } } });
    expect(quadro.requestDevice).not.toHaveBeenCalled();
    expect(getDirectory).not.toHaveBeenCalled();
    expect(runtime.fromPretrained).not.toHaveBeenCalled();
  });

  it('creates the device from its own adapter, with every limit and feature, before reading model files', async () => {
    const ampere = adapter('ampere');
    await run(ampere);
    expect(posted[0]).toEqual({ type: 'adapter', adapter: { vendor: 'nvidia', architecture: 'ampere', description: '' } });
    expect(ampere.requestDevice).toHaveBeenCalledWith({
      requiredLimits: { maxBufferSize: 4_294_967_296, maxStorageBufferBindingSize: 2_147_483_648 },
      requiredFeatures: ['shader-f16', 'timestamp-query'] });
    expect(getDirectory).toHaveBeenCalled();
  });

  it('asks for the GPU chosen in Preferences and refuses another before reading any model file', async () => {
    const ampere = adapter('ampere');
    const requestAdapter = vi.fn(async () => ampere);
    vi.stubGlobal('navigator', { gpu: { requestAdapter }, storage: { getDirectory } });
    await import('../../src/onDeviceModel/model.worker');
    const chosen = { ...request, requireArchitecture: undefined, gpu: { powerPreference: 'low-power' as const, vendor: 'intel', architecture: 'xe' } };
    await (self.onmessage as (event: MessageEvent<WorkerRequest>) => Promise<void>)({ data: chosen } as MessageEvent<WorkerRequest>);
    expect(requestAdapter).toHaveBeenCalledWith({ powerPreference: 'low-power' });
    expect(posted[1]).toMatchObject({ type: 'result', result: { status: 'error', code: 'gpu-changed',
      message: 'This browser now offers NVIDIA · Ampere instead of Intel · Xe.' } });
    expect(ampere.requestDevice).not.toHaveBeenCalled();
    expect(getDirectory).not.toHaveBeenCalled();
  });

  it('hands that device to ONNX Runtime in the WebGPU EP options', async () => {
    const ampere = adapter('ampere');
    const file = { getSize: () => 4, read: () => 0, close: vi.fn() };
    const handle = { createSyncAccessHandle: async () => file, getFile: async () => new Blob() };
    getDirectory.mockImplementation(async () => ({ getDirectoryHandle: async () => ({ getFileHandle: async () => handle }) }));
    runtime.tokenizer.mockResolvedValue({ apply_chat_template: () => ({ input_ids: { data: [1, 2] } }), eos_token_id: 2 });
    runtime.fromPretrained.mockRejectedValue(new Error('no model in a unit test'));
    request.files = [{ path: 'onnx/model_q4.onnx_data', bytes: 4, sha256: '' }];
    await run(ampere);
    const options = runtime.fromPretrained.mock.calls[0][1] as { session_options: { executionProviders: { name: string; device: unknown }[] } };
    expect(options.session_options.executionProviders[0]).toMatchObject({ name: 'webgpu', device: ampere.device });
    expect(posted.at(-1)).toMatchObject({ type: 'result', result: { status: 'error', adapter: { architecture: 'ampere' } } });
  });

  it('passes opening-quote logit processor to generate unless the user prompt quotes a leading space', async () => {
    const ampere = adapter('ampere');
    const tokJson = JSON.stringify({
      decoder: { type: 'Sequence', decoders: [{ type: 'ByteLevel' }] },
      model: { vocab: { '\u0120ship': 3, ship: 4, '"': 5 } },
      added_tokens: [],
    });
    const file = { getSize: () => 4, read: () => 0, close: vi.fn() };
    const handle = { createSyncAccessHandle: async () => file, getFile: async () => ({ text: async () => tokJson }) };
    getDirectory.mockImplementation(async () => ({ getDirectoryHandle: async () => ({ getFileHandle: async () => handle }) }));
    const generate = vi.fn(async () => ({ data: [1, 2, 4, 2] }));
    runtime.tokenizer.mockResolvedValue({
      apply_chat_template: () => ({ input_ids: { data: [1, 2] } }),
      decode: () => 'delete e1<|im_end|>',
      eos_token_id: 2,
    });
    runtime.fromPretrained.mockResolvedValue({ generation_config: { eos_token_id: [2] }, config: { vocab_size: 10 }, generate });
    vi.stubGlobal('navigator', { gpu: { requestAdapter: vi.fn(async () => ampere) }, storage: { getDirectory } });
    await import('../../src/onDeviceModel/model.worker');
    const baseReq: WorkerRequest = {
      ...request,
      files: [{ path: 'onnx/model_q4.onnx_data', bytes: 4, sha256: '' }],
      openingQuoteNoSpace: true,
    };

    await (self.onmessage as (event: MessageEvent<WorkerRequest>) => Promise<void>)({ data: baseReq } as MessageEvent<WorkerRequest>);
    expect(generate.mock.calls[0][0]).toHaveProperty('logits_processor');

    generate.mockClear();
    await (self.onmessage as (event: MessageEvent<WorkerRequest>) => Promise<void>)({
      data: { ...baseReq, messages: [{ role: 'user', content: 'rename ship to " padded"' }] },
    } as MessageEvent<WorkerRequest>);
    expect(generate.mock.calls[0][0]).not.toHaveProperty('logits_processor');
  });
});

describe('opening-quote leading-space logit guard', () => {
  it('checks only user messages for explicit quoted leading spaces', async () => {
    const { userAllowsQuotedSpace } = await import('../../src/onDeviceModel/model.worker');
    expect(userAllowsQuotedSpace([{ role: 'user', content: 'rename ship to escalate case' }])).toBe(false);
    expect(userAllowsQuotedSpace([
      { role: 'system', content: 'n1 process " padded" root' },
      { role: 'user', content: 'rename ship to deliver' },
    ])).toBe(false);
    expect(userAllowsQuotedSpace([{ role: 'user', content: 'rename ship to " padded"' }])).toBe(true);
  });

  it('extracts ByteLevel space masks from tokenizer.json and falls back to decode for other decoders', async () => {
    const { extractOpeningQuoteMasksFromTokenizerJson, extractOpeningQuoteMasksByDecode } =
      await import('../../src/onDeviceModel/model.worker');
    const json = JSON.stringify({
      decoder: { type: 'Sequence', decoders: [{ type: 'ByteLevel' }] },
      model: { vocab: { '\u0120foo': 1, foo: 2, '"\u0120': 3, '\u0120"': 4 } },
      added_tokens: [{ id: 5, content: ' bar' }, { id: 6, content: '" baz' }],
    });
    const masks = extractOpeningQuoteMasksFromTokenizerJson(json)!;
    expect([...masks.spaceIds].sort((a, b) => a - b)).toEqual([1, 4, 5]);
    expect([...masks.openSpaceIds].sort((a, b) => a - b)).toEqual([3, 6]);
    expect(extractOpeningQuoteMasksFromTokenizerJson(JSON.stringify({ decoder: { type: 'Metaspace' }, model: { vocab: {} } }))).toBeNull();
    expect(extractOpeningQuoteMasksFromTokenizerJson('{bad')).toBeNull();

    const vocab = ['a', ' b', '" ', 'c'];
    const fallback = extractOpeningQuoteMasksByDecode({ decode: ([id]) => vocab[id] }, vocab.length);
    expect([...fallback.spaceIds]).toEqual([1]);
    expect([...fallback.openSpaceIds]).toEqual([2]);
  });

  it('enforces exact quote-parity masking across opening quotes, mid-quote spaces, escapes, and newlines', async () => {
    const { createOpeningQuoteNoSpaceProcessor } = await import('../../src/onDeviceModel/model.worker');
    const tokens: Record<number, string> = {
      1: 'label n1 ',
      2: '"',
      3: ' ship',
      4: 'ship',
      5: '\\"',
      6: '\n',
      7: '" ',
    };
    const tok = { decode: (ids: number[]) => ids.map(id => tokens[id] ?? '').join('') };
    const masks = { spaceIds: new Int32Array([3]), openSpaceIds: new Int32Array([7]) };
    const proc = createOpeningQuoteNoSpaceProcessor(tok, 2, masks);
    const runStep = (gen: number[]) => {
      const data = new Float32Array(8).fill(1);
      const logits = Object.assign({ data }, { 0: { data } });
      proc._call([[0n, 0n, ...gen.map(BigInt)]], logits as never);
      return data;
    };

    // Outside quotes (0 quotes): openSpaceIds masked, spaceIds allowed.
    let scores = runStep([1]);
    expect(scores[3]).toBe(1);
    expect(scores[7]).toBe(-Infinity);

    // Directly after opening quote (1 quote, endsWith('"')): spaceIds masked, non-space allowed.
    scores = runStep([1, 2]);
    expect(scores[3]).toBe(-Infinity);
    expect(scores[4]).toBe(1);
    expect(scores[7]).toBe(1);

    // Mid-quote after word (1 quote, does NOT end with '"'): spaces between words are allowed!
    scores = runStep([1, 2, 4]);
    expect(scores[3]).toBe(1);
    expect(scores[7]).toBe(1);

    // Escaped quote inside string does not close the quote (still odd, does not end with unescaped quote? Wait: endsWith('"') IS true on '\"'!).
    // Matches Python test_logit_guard.py: n_q stays 1 (odd), line ends with '"', so leading space after '\"' is masked.
    scores = runStep([1, 2, 4, 5]);
    expect(scores[3]).toBe(-Infinity);

    // Closing quote returns to even parity: openSpaceIds masked again, spaceIds allowed.
    scores = runStep([1, 2, 4, 2]);
    expect(scores[3]).toBe(1);
    expect(scores[7]).toBe(-Infinity);

    // Newline resets quote parity for the next edit line.
    scores = runStep([1, 2, 4, 2, 6, 1, 2]);
    expect(scores[3]).toBe(-Infinity);
    expect(scores[4]).toBe(1);
  });

  const realTokenizerPath = '/mnt/data/worktrees/coralsmol/coral/dev/experiments/coralsmol/local/artifacts/slice-250/exports/lfm230-v312-inline-wise-bal-v2-v4/tokenizer.json';
  it.runIf(existsSync(realTokenizerPath))('extracts exact LFM2.5 ByteLevel masks from the exported tokenizer.json quickly', async () => {
    const { extractOpeningQuoteMasksFromTokenizerJson } = await import('../../src/onDeviceModel/model.worker');
    const raw = readFileSync(realTokenizerPath, 'utf8');
    const t0 = performance.now();
    const masks = extractOpeningQuoteMasksFromTokenizerJson(raw)!;
    const elapsedMs = performance.now() - t0;
    expect(masks).not.toBeNull();
    expect(masks.spaceIds.length).toBe(34146);
    expect(masks.openSpaceIds.length).toBe(0);
    expect(elapsedMs).toBeLessThan(250);
  });
});
