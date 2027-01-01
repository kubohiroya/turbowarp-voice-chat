import { createFixedInputOwnerEditors } from "@kubohiroya/turbowarp-extension-data-editor";
import schemas from "../schemas/block-editor-fixed-inputs.schema.json" with { type: "json" };

const editors = createFixedInputOwnerEditors({
  extensionId: "kubohiroyavoicechat",
  repository: "turbowarp-voice-chat",
  schemas,
  // The timers run in seconds, so the minutes must stay finite after the conversion.
  validate: (opcode, argument, candidate) =>
    opcode !== "setCoffeeBreak" || !["TALK", "BREAK"].includes(argument) || Number.isFinite(Number(candidate) * 60),
});

export const fixedInputEditorOptions = editors.options;
export const registerFixedInputEditors = editors.register;
