import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { ToolLoopAgent, isStepCount, tool } from "ai";

export async function run({ modelId, baseURL, apiKey, fetch, instructions, prompt, tools, limit }) {
  const magpie = createOpenAICompatible({ name: "magpie", baseURL, apiKey, fetch });
  const agent = new ToolLoopAgent({
    model: magpie.chatModel(modelId),
    instructions,
    tools: Object.fromEntries(tools.map(({ name, description, schema, execute }) =>
      [name, tool({ description, inputSchema: schema, execute })])),
    stopWhen: isStepCount(limit),
    maxRetries: 0,
  });
  await agent.generate({ prompt });
}
