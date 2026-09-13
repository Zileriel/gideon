import { handoff, type HandoffInputData } from "@openai/agents";
import { Coder } from "./coder.js";
import { Designer } from "./designer.js";

function isComputerItem(item: any): boolean {
  const type = item?.rawItem?.type ?? item?.type;
  return type === "computer_call" || type === "computer_call_output";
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

export const CoderHandoff = handoff(Coder, { inputFilter: stripComputerItems });
export const DesignerHandoff = handoff(Designer, {
  inputFilter: stripComputerItems,
});
