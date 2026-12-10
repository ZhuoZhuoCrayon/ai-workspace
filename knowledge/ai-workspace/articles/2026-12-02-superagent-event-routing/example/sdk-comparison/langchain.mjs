import { ChatOpenAICompletions } from "@langchain/openai";
import { createAgent, modelCallLimitMiddleware, tool } from "langchain";

export async function run({ modelId, baseURL, apiKey, fetch, instructions, prompt, tools, limit }) {
  const model = new ChatOpenAICompletions({
    model: modelId, configuration: { baseURL, fetch }, apiKey, maxRetries: 0,
  });
  const agent = createAgent({
    model,
    systemPrompt: instructions,
    tools: tools.map(({ name, description, schema, execute }) =>
      tool(execute, { name, description, schema })),
    middleware: [modelCallLimitMiddleware({ runLimit: limit, exitBehavior: "end" })],
  });
  await agent.invoke({ messages: [{ role: "user", content: prompt }] });
}
