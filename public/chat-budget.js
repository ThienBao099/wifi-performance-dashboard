// Leave room for the model's chat template, whose control tokens are added by WebLLM.
export const CONTEXT_SIZE = 4096;
export const RESPONSE_LIMIT = 2048;
const TEMPLATE_RESERVE = 96;
const MESSAGE_OVERHEAD = 12;
const MIN_RESPONSE = 128;

export async function buildPrompt(tokenize, system, history, responseLimit = RESPONSE_LIMIT) {
  if (!history.length || history.at(-1).role !== 'user') throw new Error('A user message is required.');
  async function cost(message) {
    return (await tokenize(message.content)).length + MESSAGE_OVERHEAD;
  }
  const systemMessage = { role: 'system', content: system };
  const recent = [history.at(-1)];
  let used = TEMPLATE_RESERVE + await cost(systemMessage) + await cost(recent[0]);
  // Walk backward by turns and stop as soon as the remaining budget is full.
  let index = history.length - 2;
  while (index >= 0 && used + responseLimit < CONTEXT_SIZE) {
    const end = index;
    if (history[index].role === 'assistant') index--;
    if (index < 0 || history[index].role !== 'user') break;
    const turn = history.slice(index, end + 1);
    let turnCost = 0;
    for (const message of turn) turnCost += await cost(message);
    if (used + turnCost + responseLimit > CONTEXT_SIZE) break;
    recent.unshift(...turn);
    used += turnCost;
    index--;
  }
  const dropped = history.length - recent.length;
  const maxTokens = Math.min(responseLimit, CONTEXT_SIZE - used);
  if (maxTokens < MIN_RESPONSE) {
    throw new Error('This message is too long for the model context. Shorten the prompt or split it into parts.');
  }
  return { messages: [systemMessage, ...recent], maxTokens, promptTokens: used, dropped };
}

export function failureKind(error) {
  const message = String(error?.message || error).toLowerCase();
  if (/context|sequence length|too many tokens|exceed.*token|prompt.*long/.test(message)) return 'context';
  if (/gpu|device lost|out of memory|allocation|buffer.*size|webgpu/.test(message)) return 'gpu';
  return 'other';
}
