import { handoff, type HandoffInputData } from "@openai/agents";
import { Coder } from "../agents/coder.js";
import { Designer } from "../agents/designer.js";

function isComputerItem(item: any): boolean {
  const type = item?.rawItem?.type ?? item?.type;
  // The SDK's internal item type for a computer-tool result is
  // "computer_call_result" — it's only renamed to "computer_call_output"
  // when serialized for the OpenAI Responses API request, which happens
  // after this filter runs. Checking the wire-format name here means the
  // result item silently slips through, leaving an orphaned
  // computer_call_output in a sub-agent's request that never had the
  // computer tool enabled to begin with.
  return type === "computer_call" || type === "computer_call_result";
}

function stripComputerItems(input: HandoffInputData): HandoffInputData {
  return {
    ...input,
    inputHistory: Array.isArray(input.inputHistory)
      ? input.inputHistory.filter((item) => !isComputerItem(item))
      : input.inputHistory,
    preHandoffItems: input.preHandoffItems.filter(
      (item) => !isComputerItem(item),
    ),
    newItems: input.newItems.filter((item) => !isComputerItem(item)),
  };
}

export const CoderHandoff = handoff(Coder, {
  inputFilter: stripComputerItems,
});

export const DesignerHandoff = handoff(Designer, {
  inputFilter: stripComputerItems,
});
