// Name: TurboWarp-Voice-Chat
// ID: kubohiroyavoicechat
// Description: Voice chat with an AI: OpenAI Realtime or browser speech, tools from blocks, and forced coffee breaks.
// By: Hiroya Kubo
// License: MPL-2.0
// Version: 0.6.10
// Package: @kubohiroya/turbowarp-voice-chat
// Repository: https://github.com/kubohiroya/turbowarp-voice-chat

(function (Scratch) {
  'use strict';

//#region src/config.ts
var extensionConfig = {
	id: "kubohiroyavoicechat",
	slug: "turbowarp-voice-chat",
	name: "TurboWarp-Voice-Chat",
	description: "Voice chat with an AI: OpenAI Realtime or browser speech, tools from blocks, and forced coffee breaks.",
	author: "Hiroya Kubo",
	license: "MPL-2.0",
	unsandboxed: true,
	docsURI: "https://kubohiroya.github.io/turbowarp-voice-chat/",
	blockIconURI: "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA0OCA0OCI+PHBhdGggZD0iTTYgOGgyNGE0IDQgMCAwIDEgNCA0djEyYTQgNCAwIDAgMS00IDRIMTZsLTcgNnYtNkg2YTQgNCAwIDAgMS00LTRWMTJhNCA0IDAgMCAxIDQtNHoiIGZpbGw9IiMxMEEzN0YiLz48cGF0aCBkPSJNNDIgMThoLTR2MTBhNiA2IDAgMCAxLTYgNkgyMHYyYTQgNCAwIDAgMCA0IDRoMTBsNiA1di01aDJhNCA0IDAgMCAwIDQtNFYyMmE0IDQgMCAwIDAtNC00eiIgZmlsbD0iI0YyOUMzOCIvPjxwYXRoIGQ9Ik0xMSAxOGgxNE0xMSAyM2g5IiBzdHJva2U9IiNmZmYiIHN0cm9rZS13aWR0aD0iMyIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PC9zdmc+"
};
//#endregion
//#region node_modules/.pnpm/@kubohiroya+turbowarp-extension-data-editor@0.13.8_react@18.3.1/node_modules/@kubohiroya/turbowarp-extension-data-editor/dist/fixed-input-schema.js
var numberToken = /^-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?(?:[eE][+-]?[0-9]+)?$/u;
var invalidNumber = Object.freeze({
	kind: "invalid",
	code: "fixed-number-input-invalid"
});
/**
* Parse a NEW numeric draft according to NP-finite-new-input-v1.
* Never apply this to opening/no-op raw values or use it as an owner validator.
* Keep the validated token so negative zero, precision and exponent spelling survive.
*/
function parseFixedNumberInput(input) {
	if (typeof input === "number") {
		if (!Number.isFinite(input)) return invalidNumber;
		return Object.freeze({
			kind: "valid",
			token: Object.is(input, -0) ? "-0" : String(input),
			value: input
		});
	}
	if (typeof input !== "string") return invalidNumber;
	const token = input.trim();
	if (!numberToken.test(token)) return invalidNumber;
	const value = Number(token);
	return Number.isFinite(value) ? Object.freeze({
		kind: "valid",
		token,
		value
	}) : invalidNumber;
}
//#endregion
//#region node_modules/.pnpm/@kubohiroya+turbowarp-extension-data-editor@0.13.8_react@18.3.1/node_modules/@kubohiroya/turbowarp-extension-data-editor/dist/fixed-input-owner.js
var revision = "fixed-inputs-v1";
var schemaPath = "schemas/block-editor-fixed-inputs.schema.json";
var isNumeric = (schema) => schema.type === "number" || schema.type === "integer";
/** Saved spellings such as `001` are projections only. A blank or nonfinite field stays readonly. */
function readNumber(value) {
	if (typeof value !== "string" && typeof value !== "number" || typeof value === "string" && value.trim() === "") throw new TypeError("Invalid numeric projection.");
	const number = Number(value);
	if (!Number.isFinite(number)) throw new TypeError("Invalid numeric projection.");
	return number;
}
function accepts(schema, candidate) {
	if (!isNumeric(schema)) return typeof candidate === "string" && schema.enum.includes(candidate);
	let number;
	try {
		number = readNumber(candidate);
	} catch (_a) {
		return false;
	}
	return (schema.type !== "integer" || Number.isInteger(number)) && (schema.minimum === void 0 || number >= schema.minimum) && (schema.maximum === void 0 || number <= schema.maximum) && (schema.exclusiveMinimum === void 0 || number > schema.exclusiveMinimum) && (!schema.enum || schema.enum.includes(number));
}
function schemaBundle(owner, opcode, argument, schema) {
	const { repository } = owner;
	const source = {
		repository,
		path: schemaPath,
		symbol: `/$defs/${opcode}/properties/${argument}`
	};
	return {
		identity: {
			ownerId: repository,
			contractId: `${opcode}.${argument}`,
			revision,
			variantId: "fixed"
		},
		dialect: "draft-07",
		root: {
			retrievalUri: `${owner.schemas.$id}?binding=${opcode}.${argument}`,
			document: schema,
			artifact: {
				role: "canonical-schema",
				source
			}
		},
		resources: [],
		provenance: {
			canonicalSources: [
				source,
				{
					repository,
					path: "src/block-definitions.json"
				},
				{
					repository,
					path: "src/extension.ts",
					symbol: opcode
				}
			],
			generatedFiles: [],
			referenceSchemas: [],
			generationSources: []
		}
	};
}
function binding(owner, opcode, argument, schema) {
	const numeric = isNumeric(schema);
	const { projectChoice = (_opcode, _argument, value) => value, validate = () => true } = owner;
	return {
		argument,
		schemaBundle: schemaBundle(owner, opcode, argument, schema),
		control: numeric ? { kind: "number" } : {
			kind: "enum",
			choices: schema.enum.map((value) => ({
				value,
				label: String(value)
			}))
		},
		read(value) {
			if (numeric) return readNumber(value);
			if (typeof value !== "string") throw new TypeError("Invalid string projection.");
			return projectChoice(opcode, argument, value);
		},
		encode(value) {
			if (numeric) {
				const parsed = parseFixedNumberInput(value);
				if (parsed.kind !== "valid") throw new TypeError("Invalid new number.");
				return parsed.token;
			}
			if (typeof value !== "string" || !schema.enum.includes(value)) throw new TypeError("Invalid new enum value.");
			return value;
		},
		validateCandidate(candidate, _context, snapshot) {
			return accepts(schema, candidate) && validate(opcode, argument, candidate, snapshot) ? [] : [{
				path: argument,
				message: "Check this value before saving."
			}];
		}
	};
}
/** Registers at once, and again for each project until disposed. */
function startRegistration(scratch, runtime, definitions) {
	const { gui = {} } = scratch || {};
	const api = gui.blockEditors;
	if (!api || api.apiVersion !== 1 || typeof api.registerFixedInputEditor !== "function") return void 0;
	const events = runtime || {};
	const removers = [];
	let registered = false;
	let disposed = false;
	let between = false;
	const release = () => {
		registered = false;
		for (const remove of removers.splice(0).reverse()) remove();
	};
	const register = () => {
		if (disposed || registered) return;
		registered = true;
		try {
			for (const definition of definitions) {
				const remove = api.registerFixedInputEditor(definition);
				if (typeof remove !== "function") throw new TypeError("Invalid fixed input registration disposer.");
				removers.push(remove);
			}
		} catch (error) {
			release();
			throw error;
		}
	};
	const restore = () => {
		between = false;
		try {
			register();
		} catch (error) {
			console.error("Fixed input editors were not registered again:", error);
		}
	};
	const suspend = () => {
		between = true;
		release();
	};
	const dispose = () => {
		if (disposed) return;
		disposed = true;
		if (events.off) {
			events.off("RUNTIME_DISPOSED", suspend);
			events.off("PROJECT_LOADED", restore);
		}
		release();
	};
	try {
		register();
		if (events.on) {
			events.on("RUNTIME_DISPOSED", suspend);
			events.on("PROJECT_LOADED", restore);
		}
	} catch (error) {
		dispose();
		throw error;
	}
	return {
		register,
		betweenProjects: () => between,
		dispose
	};
}
/**
* Registers `definitions` again for each project, until disposed. An extension that does this itself
* must stop, or its editors are registered twice. Returns `undefined` without GUI support.
*/
function registerFixedInputDefinitions(scratch, runtime, definitions) {
	const registration = startRegistration(scratch, runtime, definitions);
	return registration && registration.dispose;
}
/** Builds and registers the fixed-input editors of an extension from its ID, its schemas and its own rules. */
function createFixedInputOwnerEditors(owner) {
	const { extensionId, repository } = owner;
	const options = () => Object.entries(owner.schemas.$defs).map(([opcode, { properties }]) => ({
		apiVersion: 1,
		extensionId,
		editorId: `${extensionId}.fixed.${opcode}`,
		opcodes: [`${extensionId}_${opcode}`],
		contractId: `${repository}.${opcode}.fixed`,
		contractRevision: revision,
		validationContext: () => ({
			consumerId: repository,
			nowMs: 0,
			settings: null
		}),
		bindings: Object.entries(properties).map(([argument, schema]) => binding(owner, opcode, argument, schema))
	}));
	return {
		options,
		register(scratch, runtime, visibleBlocks) {
			const visible = new Set(visibleBlocks.map((block) => `${extensionId}_${(block || {}).opcode}`));
			return registerFixedInputDefinitions(scratch, runtime, options().filter(({ opcodes }) => opcodes.some((opcode) => visible.has(opcode))));
		}
	};
}
//#endregion
//#region src/fixed-input-editors.ts
var editors = createFixedInputOwnerEditors({
	extensionId: "kubohiroyavoicechat",
	repository: "turbowarp-voice-chat",
	schemas: {
		$schema: "http://json-schema.org/draft-07/schema#",
		$id: "https://kubohiroya.github.io/turbowarp-voice-chat/schemas/block-editor-fixed-inputs.schema.json",
		title: "turbowarp-voice-chat fixed editing contracts",
		$defs: {
			"setSpeechInput": {
				"type": "object",
				"properties": { "INPUT": {
					"type": "string",
					"enum": ["realtime", "browser"]
				} },
				"additionalProperties": false
			},
			"setSpeechOutput": {
				"type": "object",
				"properties": { "OUTPUT": {
					"type": "string",
					"enum": [
						"realtime",
						"browser",
						"text"
					]
				} },
				"additionalProperties": false
			},
			"setAllowInterruptions": {
				"type": "object",
				"properties": { "ONOFF": {
					"type": "string",
					"enum": ["off", "on"]
				} },
				"additionalProperties": false
			},
			"setCoffeeBreak": {
				"type": "object",
				"properties": {
					"TALK": {
						"type": "number",
						"minimum": 0
					},
					"BREAK": {
						"type": "number",
						"minimum": 0
					},
					"AFTER": {
						"type": "string",
						"enum": ["resume", "stop"]
					}
				},
				"additionalProperties": false
			},
			"defineFunction": {
				"type": "object",
				"properties": { "EXPORT": {
					"type": "string",
					"enum": ["tool", "none"]
				} },
				"additionalProperties": false
			},
			"usageValue": {
				"type": "object",
				"properties": { "FIELD": {
					"type": "string",
					"enum": [
						"costUSD",
						"responses",
						"inputTokens",
						"outputTokens",
						"cachedInputTokens",
						"textInputTokens",
						"audioInputTokens",
						"textOutputTokens",
						"audioOutputTokens"
					]
				} },
				"additionalProperties": false
			}
		}
	},
	validate: (opcode, argument, candidate) => opcode !== "setCoffeeBreak" || !["TALK", "BREAK"].includes(argument) || Number.isFinite(Number(candidate) * 60)
});
editors.options;
var registerFixedInputEditors = editors.register;
//#endregion
//#region node_modules/.pnpm/@kubohiroya+turbowarp-named-functions@0.35.0/node_modules/@kubohiroya/turbowarp-named-functions/dist/composition.js
var KEY$1 = /^([0-9a-f]{32}):(.*)$/su;
var isFunctionId$1 = (value) => typeof value === "string" && /^[0-9a-f]{32}$/u.test(value);
/** How to name a function where one is called: by its id when it has one. */
var functionKey$1 = ({ id, name }) => id === void 0 ? name : `${id}:${name}`;
/** Null for a plain name. A name with a colon cannot be taken for one, as names without an id have none. */
function readFunctionKey$1(text) {
	const found = KEY$1.exec(text);
	return found && {
		id: found[1],
		name: found[2]
	};
}
/** Attributes of mutations are kept in lower case. */
var ATTRIBUTE$1 = "functionid";
var ID$1 = /^[0-9a-f]{16}$/u;
/** Clones share the blocks of their sprite, and so this. */
var known$1 = /* @__PURE__ */ new WeakMap();
function knownOf$1(container) {
	let found = known$1.get(container);
	if (!found) known$1.set(container, found = {
		blocks: /* @__PURE__ */ new Map(),
		ids: /* @__PURE__ */ new Map()
	});
	return found;
}
var readId$1 = ({ mutation }) => {
	const id = mutation?.[ATTRIBUTE$1];
	return typeof id === "string" && ID$1.test(id) ? id : void 0;
};
var blockOf$1 = ({ _blocks }, id) => id !== void 0 && Object.hasOwn(_blocks, id) ? _blocks[id] : void 0;
/** The id of the function in this block. A block without one, or with that of another block, is given one. */
function anonymousFunctionIdOf$1(block, container) {
	const { blocks, ids } = knownOf$1(container);
	const saved = readId$1(block);
	let id = saved ?? ids.get(block.id) ?? digest$1(block, container, 0);
	for (let attempt = 1; isTaken(id); attempt++) id = digest$1(block, container, attempt);
	blocks.set(id, block.id);
	ids.set(block.id, id);
	if (id !== saved) block.mutation = {
		...typeof block.mutation === "object" && block.mutation !== null ? block.mutation : {
			tagName: "mutation",
			children: []
		},
		[ATTRIBUTE$1]: id
	};
	return id;
	function isTaken(wanted) {
		const holder = blocks.get(wanted);
		if (holder === void 0 || holder === block.id) return false;
		const other = blockOf$1(container, holder);
		return other !== void 0 && readId$1(other) === wanted;
	}
}
function findAnonymousFunction$1(id, container, opcode) {
	const isIt = (block) => block?.opcode === opcode && anonymousFunctionIdOf$1(block, container) === id;
	const last = blockOf$1(container, knownOf$1(container).blocks.get(id));
	return isIt(last) ? last : Object.values(container._blocks).find(isIt);
}
/** Two hashes of 32 bits. This tells functions apart, it does not protect anything. */
function digest$1(block, container, attempt) {
	const text = JSON.stringify([
		attempt,
		block.id,
		content$1(block, container)
	]);
	let a = 3735928559;
	let b = 1103547991;
	for (let index = 0; index < text.length; index++) {
		const code = text.charCodeAt(index);
		a = Math.imul(a ^ code, 2654435761);
		b = Math.imul(b ^ code, 1597334677);
	}
	a = Math.imul(a ^ a >>> 16, 2246822507) ^ Math.imul(b ^ b >>> 13, 3266489909);
	b = Math.imul(b ^ b >>> 16, 2246822507) ^ Math.imul(a ^ a >>> 13, 3266489909);
	return [a, b].map((part) => (part >>> 0).toString(16).padStart(8, "0")).join("");
}
/** What the block and those in it say, without their ids. */
function content$1(block, container) {
	const inside = (id) => {
		const stack = [];
		for (let at = blockOf$1(container, id ?? void 0); at; at = blockOf$1(container, at.next ?? void 0)) stack.push(content$1(at, container));
		return stack;
	};
	return [
		block.opcode,
		Object.entries(block.fields ?? {}).map(([name, { value }]) => [name, value]),
		Object.entries(block.inputs ?? {}).map(([name, input]) => [name, inside(input.block)])
	];
}
function readLiteralInput$1(block, blocks, inputName) {
	const input = block.inputs?.[inputName];
	if (!input) throw new Error(`${inputName} is missing`);
	if (input.block && input.block !== input.shadow) throw new Error(`${inputName} must be literal text, not a reporter block`);
	const shadowId = input.shadow ?? input.block;
	const shadow = shadowId ? blocks[shadowId] : void 0;
	const field = shadow?.fields ? Object.values(shadow.fields)[0] : void 0;
	if (!field) throw new Error(`${inputName} is missing`);
	return String(field.value ?? "");
}
function readOptionalLiteralInput$1(block, blocks, inputName) {
	if (!block.inputs?.[inputName]) return void 0;
	return readLiteralInput$1(block, blocks, inputName);
}
/** Reads a dropdown that does not accept reporters; the VM stores it as a field on the block. */
function readMenuField$1(block, fieldName) {
	const field = block.fields?.[fieldName];
	if (!field) throw new Error(`${fieldName} is missing`);
	return String(field.value ?? "");
}
/**
* The blocks stacked under `block`, in order. Shadow blocks are skipped, and a `next` chain that
* loops or leaves the container stops the walk instead of hanging.
*/
function stackBelow$1(block, blocks) {
	const stack = [];
	const seen = /* @__PURE__ */ new Set([block.id]);
	let nextId = block.next ?? null;
	while (nextId) {
		if (seen.has(nextId)) break;
		seen.add(nextId);
		const next = blocks[nextId];
		if (!next) break;
		if (next.shadow !== true) stack.push(next);
		nextId = next.next ?? null;
	}
	return stack;
}
/**
* A small JSON Schema validator for function arguments and returns. It interprets the schema at run time and
* never generates code, so it also works where `eval` is unavailable (for example Cloudflare Workers).
*
* Supported keywords: type, properties, required, additionalProperties (boolean), items, enum,
* const, minimum, maximum, minLength, maxLength, minItems, maxItems. Other keywords, such as
* description and title, are ignored.
*
* `x-function` marks a value that must be a function. Only its form is checked here; whether a given function
* fits needs the functions of the project, see `function-reference.ts`.
*/
var FUNCTION_TYPE_KEYWORD$1 = "x-function";
function validateAgainstSchema$1(value, schema, path = "$") {
	const rule = asRecord$2$2(schema);
	if (!rule) throw new Error(`${path} must be a JSON Schema object`);
	assertSchemaNode$1(rule, path);
	return validateValue$1(value, rule, path);
}
/** Reject malformed schemas before a function definition or call can use them. */
function validateSchemaDefinition$1(schema, label = "schema") {
	const rule = asRecord$2$2(schema);
	if (!rule) throw new Error(`${label} must be a JSON object`);
	assertSchemaNode$1(rule, label);
}
function validateValue$1(value, rule, path) {
	const errors = [];
	if (rule.type !== void 0) {
		const types = Array.isArray(rule.type) ? rule.type : [rule.type];
		if (!types.some((type) => matchesType$1(value, type))) return [`${path} must be ${types.join(" or ")}`];
	}
	if (Array.isArray(rule.enum) && !rule.enum.some((candidate) => deepEqual$1(candidate, value))) errors.push(`${path} must be one of ${rule.enum.map((item) => JSON.stringify(item)).join(", ")}`);
	if ("const" in rule && !deepEqual$1(rule.const, value)) errors.push(`${path} must be ${JSON.stringify(rule.const)}`);
	if (typeof value === "number") {
		if (typeof rule.minimum === "number" && value < rule.minimum) errors.push(`${path} must be >= ${rule.minimum}`);
		if (typeof rule.maximum === "number" && value > rule.maximum) errors.push(`${path} must be <= ${rule.maximum}`);
	}
	if (typeof value === "string") {
		const length = [...value].length;
		if (typeof rule.minLength === "number" && length < rule.minLength) errors.push(`${path} must have at least ${rule.minLength} characters`);
		if (typeof rule.maxLength === "number" && length > rule.maxLength) errors.push(`${path} must have at most ${rule.maxLength} characters`);
	}
	if (Array.isArray(value)) {
		if (typeof rule.minItems === "number" && value.length < rule.minItems) errors.push(`${path} must have at least ${rule.minItems} items`);
		if (typeof rule.maxItems === "number" && value.length > rule.maxItems) errors.push(`${path} must have at most ${rule.maxItems} items`);
		if (rule.items !== void 0) value.forEach((item, index) => errors.push(...validateValue$1(item, rule.items, `${path}[${index}]`)));
	}
	const object = asRecord$2$2(value);
	if (object) {
		const properties = asRecord$2$2(rule.properties) ?? {};
		if (Array.isArray(rule.required)) {
			for (const name of rule.required) if (typeof name === "string" && !Object.hasOwn(object, name)) errors.push(`${path}.${name} is required`);
		}
		for (const [name, child] of Object.entries(object)) if (Object.hasOwn(properties, name)) errors.push(...validateValue$1(child, properties[name], `${path}.${name}`));
		else if (rule.additionalProperties === false) errors.push(`${path}.${name} is not allowed`);
	}
	return errors;
}
function assertSchemaNode$1(rule, path) {
	const validTypes = /* @__PURE__ */ new Set([
		"object",
		"array",
		"string",
		"number",
		"integer",
		"boolean",
		"null"
	]);
	if (rule.type !== void 0) {
		const types = Array.isArray(rule.type) ? rule.type : [rule.type];
		if (types.length === 0 || types.some((type) => typeof type !== "string" || !validTypes.has(type))) throw new Error(`${path}.type must be a supported JSON Schema type or non-empty type array`);
	}
	if (rule.properties !== void 0) {
		const properties = asRecord$2$2(rule.properties);
		if (!properties) throw new Error(`${path}.properties must be an object`);
		for (const [name, child] of Object.entries(properties)) {
			const childRule = asRecord$2$2(child);
			if (!childRule) throw new Error(`${path}.properties.${name} must be a JSON Schema object`);
			assertSchemaNode$1(childRule, `${path}.properties.${name}`);
		}
	}
	if (rule.required !== void 0 && (!Array.isArray(rule.required) || rule.required.some((name) => typeof name !== "string"))) throw new Error(`${path}.required must be an array of strings`);
	if (rule.additionalProperties !== void 0 && typeof rule.additionalProperties !== "boolean") throw new Error(`${path}.additionalProperties must be a boolean`);
	if (rule.items !== void 0) {
		const items = asRecord$2$2(rule.items);
		if (!items) throw new Error(`${path}.items must be a JSON Schema object`);
		assertSchemaNode$1(items, `${path}.items`);
	}
	const functionType = rule[FUNCTION_TYPE_KEYWORD$1];
	if (functionType !== void 0) {
		const label = `${path}.${FUNCTION_TYPE_KEYWORD$1}`;
		const signature = asRecord$2$2(functionType);
		if (!signature) throw new Error(`${label} must be an object with args and returns`);
		if (signature.args !== void 0 && !Array.isArray(signature.args)) throw new Error(`${label}.args must be an array of JSON Schema objects`);
		const parts = [...(signature.args ?? []).map((part, index) => [`args[${index}]`, part]), ...signature.returns === void 0 ? [] : [["returns", signature.returns]]];
		for (const [name, part] of parts) validateSchemaDefinition$1(part, `${label}.${name}`);
	}
	if (rule.enum !== void 0 && (!Array.isArray(rule.enum) || rule.enum.length === 0)) throw new Error(`${path}.enum must be a non-empty array`);
	for (const keyword of ["minimum", "maximum"]) if (rule[keyword] !== void 0 && (typeof rule[keyword] !== "number" || !Number.isFinite(rule[keyword]))) throw new Error(`${path}.${keyword} must be a finite number`);
	for (const keyword of [
		"minLength",
		"maxLength",
		"minItems",
		"maxItems"
	]) {
		const value = rule[keyword];
		if (value !== void 0 && (typeof value !== "number" || !Number.isInteger(value) || value < 0)) throw new Error(`${path}.${keyword} must be a non-negative integer`);
	}
	if (typeof rule.minimum === "number" && typeof rule.maximum === "number" && rule.minimum > rule.maximum) throw new Error(`${path}.minimum cannot exceed maximum`);
	if (typeof rule.minLength === "number" && typeof rule.maxLength === "number" && rule.minLength > rule.maxLength) throw new Error(`${path}.minLength cannot exceed maxLength`);
	if (typeof rule.minItems === "number" && typeof rule.maxItems === "number" && rule.minItems > rule.maxItems) throw new Error(`${path}.minItems cannot exceed maxItems`);
}
function matchesType$1(value, type) {
	switch (type) {
		case "object": return asRecord$2$2(value) !== null;
		case "array": return Array.isArray(value);
		case "string": return typeof value === "string";
		case "number": return typeof value === "number" && Number.isFinite(value);
		case "integer": return typeof value === "number" && Number.isInteger(value);
		case "boolean": return typeof value === "boolean";
		case "null": return value === null;
		default: return false;
	}
}
function deepEqual$1(left, right) {
	return JSON.stringify(left) === JSON.stringify(right);
}
function asRecord$2$2(value) {
	return typeof value === "object" && value !== null && !Array.isArray(value) ? value : null;
}
/**
* Functions as values.
*
* A function value is a reference, `{"$function": "add"}`, so it can be kept in a variable, a list, or a
* saved project as JSON text. A reference to a function of one sprite also names that sprite, because
* another sprite may have a different function of the same name. What a function takes and returns is
* read from its definition, never from the reference.
*
* JSON Schema has no type for functions. A schema says that a value must be one with the keyword
* `x-function`, which validators that do not know it ignore:
*
*   {"x-function": {"args": [{"type": "number"}], "returns": {"type": "number"}}}
*
* `args` is a list because functions are matched by position: `compare(a, b)` and `compare(x, y)` fit
* the same signature.
*/
function toFunctionRef$1(definition) {
	if (definition.anonymous) return {
		$function: anonymousReferenceName$1(definition.anonymous.id),
		sprite: definition.targetName
	};
	if (definition.id !== void 0) return { $function: functionKey$1(definition) };
	return definition.scope === "global" ? { $function: definition.name } : {
		$function: definition.name,
		sprite: definition.targetName
	};
}
/** Reads a reference from JSON or from its text; null for anything else, such as a plain function name. */
function readFunctionRef$1(value) {
	let candidate = value;
	if (typeof value === "string") {
		if (!value.trimStart().startsWith("{")) return null;
		try {
			candidate = JSON.parse(value);
		} catch {
			return null;
		}
	}
	const { $function: name, sprite, with: kept } = asRecord$1$4(candidate) ?? {};
	if (typeof name !== "string" || sprite !== void 0 && typeof sprite !== "string") return null;
	const captured = readCaptured$1(kept);
	return {
		$function: name,
		...sprite === void 0 ? {} : { sprite },
		...captured ? { with: captured } : {}
	};
}
function readCaptured$1(value) {
	const { args, item, awaited, scope } = asRecord$1$4(value) ?? {};
	const named = asRecord$1$4(args);
	const variables = asRecord$1$4(scope);
	const loop = Array.isArray(item) && typeof item[1] === "number" ? [item[0], item[1]] : void 0;
	const settled = readAwaited(awaited);
	return named || loop || settled || variables ? {
		...named ? { args: named } : {},
		...loop ? { item: loop } : {},
		...settled ? { awaited: settled } : {},
		...variables ? { scope: variables } : {}
	} : void 0;
}
function readAwaited(value) {
	const record = asRecord$1$4(value);
	if (!record) return void 0;
	if (typeof record.error === "string") return { error: record.error };
	return Object.hasOwn(record, "value") ? { value: record.value } : void 0;
}
/** As `resolveFunction`, for a reference: it never finds another sprite's function of the same name. */
function resolveFunctionRef$1(functions, ref, caller) {
	if (ref.sprite !== void 0) {
		const own = functions.find((definition) => definition.scope === "sprite" && definition.name === ref.$function && definition.targetName === ref.sprite);
		if (own) return caller && sameSprite$1(own.target, caller) ? {
			definition: own,
			runAs: caller
		} : void 0;
	}
	const found = resolveFunction$1(functions, ref.$function, readFunctionKey$1(ref.$function) ? caller : void 0);
	return found && (ref.sprite === void 0 || found.definition.targetName === ref.sprite) ? found : void 0;
}
/** Turns arguments given as a list into named ones, in the order of the definition. Extra ones are dropped. */
function namedArguments$1(args, { parameters }) {
	const names = Object.keys(asRecord$1$4(parameters.properties) ?? {});
	if (!Array.isArray(args) || names.length === 0 && args.length > 0) return args;
	return Object.fromEntries(names.slice(0, args.length).map((name, index) => [name, args[index]]));
}
/** Whether a schema asks for a function anywhere. */
function hasFunctionType$1(schema) {
	const rule = asRecord$1$4(schema);
	if (!rule) return false;
	return rule["x-function"] !== void 0 || hasFunctionType$1(rule.items) || Object.values(asRecord$1$4(rule.properties) ?? {}).some(hasFunctionType$1);
}
/**
* Checks every function inside a value against the signature its schema asks for. `resolve` finds a
* function as the script that receives the value would.
*/
function checkFunctionValues$1(value, schema, resolve, path = "$") {
	const expected = asRecord$1$4(schema[FUNCTION_TYPE_KEYWORD$1]);
	if (expected) {
		const ref = readFunctionRef$1(typeof value === "string" ? null : value);
		if (!ref) return [`${path} must be a function, such as {"$function":"add"}`];
		const definition = resolve(ref);
		if (typeof definition === "string") return [`${path}: ${definition}`];
		const issue = signatureIssue$1(signatureOf$1(definition), expected);
		return issue ? [`${path}: function ${definition.name} does not fit: ${issue}`] : [];
	}
	if (Array.isArray(value)) {
		const items = asRecord$1$4(schema.items);
		return items ? value.flatMap((item, index) => checkFunctionValues$1(item, items, resolve, `${path}[${index}]`)) : [];
	}
	const object = asRecord$1$4(value);
	const properties = asRecord$1$4(schema.properties);
	if (!object || !properties) return [];
	return Object.entries(properties).flatMap(([name, rule]) => Object.hasOwn(object, name) ? checkFunctionValues$1(object[name], rule, resolve, `${path}.${name}`) : []);
}
function signatureOf$1({ parameters, returns, anonymous }) {
	const required = Array.isArray(parameters.required) ? parameters.required : [];
	return {
		parameters: Object.entries(asRecord$1$4(parameters.properties) ?? {}).map(([name, schema]) => ({
			name,
			schema,
			required: required.includes(name)
		})),
		returns,
		undeclared: anonymous !== void 0
	};
}
function signatureOfType$1(type) {
	return {
		parameters: (type.args ?? []).map((schema, index) => ({
			name: String(index + 1),
			schema,
			required: true
		})),
		returns: asRecord$1$4(type.returns) ?? void 0
	};
}
/** Why a function cannot be used where `expected` is asked for, or null when nothing speaks against it. */
function signatureIssue$1(actual, expected) {
	const given = expected.args;
	if (given) {
		const missing = actual.parameters.slice(given.length).filter(({ required }) => required);
		if (missing.length > 0) return `it is given ${given.length} argument${given.length === 1 ? "" : "s"}, but also needs ${missing.map(({ name }) => name).join(", ")}`;
		for (const [index, { name, schema }] of actual.parameters.slice(0, given.length).entries()) {
			const issue = typeIssue$1(given[index], schema, `argument ${name}`, false);
			if (issue) return issue;
		}
	}
	const returns = asRecord$1$4(expected.returns);
	return returns && !actual.undeclared ? typeIssue$1(actual.returns ?? {}, returns, "its result", true) : null;
}
/**
* Why a value described by `from` may not suit `to`. Types are compared, not limits or allowed values.
* With `strict`, a type that `from` leaves out is an issue too, because nothing checks it later.
*/
function typeIssue$1(from, to, what, strict) {
	const wanted = asRecord$1$4(to[FUNCTION_TYPE_KEYWORD$1]);
	const offered = asRecord$1$4(from[FUNCTION_TYPE_KEYWORD$1]);
	if (wanted) {
		if (offered) {
			const issue = signatureIssue$1(signatureOfType$1(offered), wanted);
			return issue && `${what}: ${issue}`;
		}
		return from.type === void 0 && !strict ? null : `${what} must be declared as a function`;
	}
	if (to.type === void 0) return null;
	const fromTypes = offered ? ["object"] : typesOf$1(from);
	if (fromTypes.length === 0) return strict ? `${what} has no declared type, but must be ${typesOf$1(to).join(" or ")}` : null;
	const accepted = typesOf$1(to);
	const refused = fromTypes.filter((type) => !accepted.includes(type) && !(type === "integer" && accepted.includes("number")));
	if (refused.length > 0) return `${what} is ${refused.join(" or ")}, but must be ${accepted.join(" or ")}`;
	const items = asRecord$1$4(to.items);
	if (items && fromTypes.includes("array")) {
		const issue = typeIssue$1(asRecord$1$4(from.items) ?? {}, items, `an item of ${what}`, strict);
		if (issue) return issue;
	}
	if (!fromTypes.includes("object") || offered) return null;
	const properties = asRecord$1$4(from.properties) ?? {};
	const always = Array.isArray(from.required) ? from.required : [];
	for (const name of strict && Array.isArray(to.required) ? to.required : []) if (!always.includes(name)) return `${what} may lack ${name}`;
	for (const [name, rule] of Object.entries(asRecord$1$4(to.properties) ?? {})) {
		if (!Object.hasOwn(properties, name)) continue;
		const issue = typeIssue$1(properties[name], rule, `${name} of ${what}`, strict);
		if (issue) return issue;
	}
	return null;
}
function typesOf$1({ type }) {
	return type === void 0 ? [] : Array.isArray(type) ? type : [type];
}
function asRecord$1$4(value) {
	return typeof value === "object" && value !== null && !Array.isArray(value) ? value : null;
}
/** The definition values in a block's mutation, or null when it has none, such as a `define function` hat. */
function readDefinitionValues$1(mutation) {
	const saved = asRecord$5(asRecord$5(asRecord$5(mutation)?.blockInfo)?.namedDefinition);
	if (!saved) return null;
	const text = (key) => typeof saved[key] === "string" ? saved[key] : "";
	return {
		...isFunctionId$1(saved.id) ? { id: saved.id } : {},
		name: text("name"),
		scope: saved.scope === "sprite" ? "sprite" : "global",
		description: text("description"),
		schema: text("schema"),
		returns: text("returns"),
		exportAs: saved.exportAs === "tool" ? "tool" : "none",
		runMode: saved.runMode === "frames" ? "frames" : "instant"
	};
}
function asRecord$5(value) {
	return typeof value === "object" && value !== null && !Array.isArray(value) ? value : null;
}
var FUNCTION_NAME_PATTERN$1 = /^[A-Za-z0-9_-]{1,64}$/u;
var MAX_DESCRIPTION_LENGTH$1 = 1024;
/**
* Reads every `define function` hat in the project. NAME, DESCRIPTION, and SCHEMA are part of the
* tool contract sent to the model before any script runs, so they must be literal text.
*/
function scanFunctionDefinitions$1(targets, hatOpcode, options = {}) {
	const scanned = [];
	const errors = [];
	for (const target of targets) {
		if (target.isOriginal === false) continue;
		const targetName = target.getName?.() ?? (target.isStage ? "Stage" : "sprite");
		const blocks = target.blocks._blocks;
		for (const block of Object.values(blocks)) {
			if (!isHat$1(block, hatOpcode)) continue;
			const where = `${targetName} (block ${block.id})`;
			try {
				scanned.push({
					definition: readDefinition$1(block, blocks, targetName, target, options),
					where
				});
			} catch (error) {
				errors.push(`${where}: ${error instanceof Error ? error.message : String(error)}`);
			}
		}
	}
	const functions = [];
	const globals = /* @__PURE__ */ new Map();
	for (const { definition, where } of scanned) {
		if (definition.scope !== "global" || definition.id !== void 0) continue;
		const previous = globals.get(definition.name);
		if (previous !== void 0) {
			errors.push(`${where}: function "${definition.name}" is already defined in ${previous}`);
			continue;
		}
		globals.set(definition.name, where);
		functions.push(definition);
	}
	const locals = /* @__PURE__ */ new Map();
	for (const { definition, where } of scanned) {
		if (definition.scope !== "sprite" || definition.id !== void 0) continue;
		const global = globals.get(definition.name);
		if (global !== void 0) {
			errors.push(`${where}: function "${definition.name}" is already defined for all sprites in ${global}`);
			continue;
		}
		const own = locals.get(definition.target) ?? /* @__PURE__ */ new Map();
		locals.set(definition.target, own);
		const previous = own.get(definition.name);
		if (previous !== void 0) {
			errors.push(`${where}: function "${definition.name}" is already defined in ${previous}`);
			continue;
		}
		own.set(definition.name, where);
		functions.push(definition);
	}
	const tools = new Set(functions.filter(({ exportAs }) => exportAs === "tool").map(({ name }) => name));
	for (const { definition, where } of scanned) {
		if (definition.id === void 0) continue;
		const { name, target, exportAs } = definition;
		if (functions.some((other) => other.target === target && other.name === name) || exportAs === "tool" && tools.has(name)) {
			errors.push(`${where}: function "${name}" is already defined`);
			continue;
		}
		if (exportAs === "tool") tools.add(name);
		functions.push(definition);
	}
	functions.sort((left, right) => left.name < right.name ? -1 : left.name > right.name ? 1 : 0);
	return {
		functions,
		errors
	};
}
/** True when both are the same sprite: the original, one of its clones, or the stage itself. */
function sameSprite$1(left, right) {
	return left === right || left.sprite !== void 0 && left.sprite === right.sprite;
}
/**
* Finds the function a call names. A caller's own sprite function runs as the caller (a clone runs it
* as itself, as with a custom block); a global function runs as the sprite or stage that defines it.
* Without a caller (a call from outside the project), only global functions are visible.
*/
function resolveFunction$1(functions, name, caller) {
	const key = readFunctionKey$1(name);
	if (key) {
		const found = functions.find(({ id }) => id === key.id);
		if (!found) return void 0;
		if (found.scope === "global") return {
			definition: found,
			runAs: found.target
		};
		return caller && sameSprite$1(found.target, caller) ? {
			definition: found,
			runAs: caller
		} : void 0;
	}
	if (caller) {
		const own = functions.find((definition) => definition.scope === "sprite" && definition.name === name && sameSprite$1(definition.target, caller));
		if (own) return {
			definition: own,
			runAs: caller
		};
	}
	const globals = functions.filter((definition) => definition.scope === "global" && definition.name === name);
	const global = globals.find(({ id, target }) => id === void 0 || caller && sameSprite$1(target, caller)) ?? (globals.length === 1 ? globals[0] : void 0);
	return global ? {
		definition: global,
		runAs: global.target
	} : void 0;
}
/** Functions a script of `caller` can call: its sprite's own functions, then the global ones. */
function visibleFunctions$1(functions, caller) {
	return functions.filter((definition) => definition.scope === "global" || caller !== void 0 && sameSprite$1(definition.target, caller));
}
function toFunctionTools$1(functions) {
	return functions.filter((definition) => definition.exportAs === "tool").map((definition) => ({
		type: "function",
		name: definition.name,
		description: definition.description,
		parameters: definition.parameters
	}));
}
function readDefinition$1(block, blocks, targetName, target, options) {
	const values = readHat$1(block, blocks);
	const name = values.name.trim();
	const stored = readDefinitionValues$1(block.mutation);
	const id = stored?.id;
	if (id !== void 0 && name === "") throw new Error("a function needs a name");
	if ((id === void 0 || stored?.exportAs === "tool") && !FUNCTION_NAME_PATTERN$1.test(name)) throw new Error("function name must be 1-64 letters, digits, \"_\" or \"-\"");
	const description = readHatText$1(block, blocks, "DESCRIPTION", "description").trim();
	if (description.length > 1024) throw new Error(`description must be at most ${MAX_DESCRIPTION_LENGTH$1} characters`);
	const parameters = parseSchema$1(readHatText$1(block, blocks, "SCHEMA", "schema"), "args schema", true, options);
	const returnsText = stored ? stored.returns : readOptionalLiteralInput$1(block, blocks, "RETURNS");
	const returns = returnsText === void 0 || returnsText.trim() === "" ? void 0 : parseSchema$1(returnsText, "returns schema", false, options);
	const exportAs = (stored?.exportAs ?? String(block.fields?.EXPORT?.value ?? "none")) === "tool" ? "tool" : "none";
	if (exportAs === "tool" && description.length === 0) throw new Error("a function exported as a tool needs a description");
	if (exportAs === "tool" && hasFunctionType$1(parameters)) throw new Error("a function exported as a tool cannot take a function as an argument");
	const { scope } = values;
	if (exportAs === "tool" && scope !== "global") throw new Error("a function exported as a tool must be for all sprites");
	return {
		...id === void 0 ? {} : { id },
		name,
		scope,
		description,
		parameters,
		...returns ? { returns } : {},
		exportAs,
		runMode: stored?.runMode ?? readRunMode$1(block),
		targetName,
		target,
		blockId: block.id
	};
}
function isHat$1(block, hatOpcode) {
	return block.topLevel !== false && (typeof hatOpcode === "string" ? block.opcode === hatOpcode : hatOpcode.includes(block.opcode));
}
/** A hat that shows its arguments keeps its values in the mutation; `define function` in its inputs. */
function readHatText$1(block, blocks, input, key) {
	return readDefinitionValues$1(block.mutation)?.[key] ?? readLiteralInput$1(block, blocks, input);
}
function readHat$1(block, blocks) {
	return {
		name: readHatText$1(block, blocks, "NAME", "name"),
		scope: readDefinitionValues$1(block.mutation)?.scope ?? readScope$1(block)
	};
}
/** RUN is a menu field, absent from hats saved before it existed. */
function readRunMode$1(block) {
	const value = block.fields?.RUN?.value;
	if (value === void 0 || value === null || value === "instant") return "instant";
	if (value === "frames") return "frames";
	throw new Error(`unknown run mode "${String(value)}"`);
}
/** SCOPE is a menu field. Hats saved before it existed have none and keep their global meaning. */
function readScope$1(block) {
	const value = block.fields?.SCOPE?.value;
	if (value === void 0 || value === null || value === "global") return "global";
	if (value === "sprite") return "sprite";
	throw new Error(`unknown function scope "${String(value)}"`);
}
/**
* SCHEMA and RETURNS hold either JSON Schema text or, when the consumer supports it, the name of a
* `define schema` hat. Text that is not JSON is treated as a name, so existing JSON projects are
* unaffected.
*/
function parseSchema$1(text, label, requireObjectType, options) {
	let value;
	try {
		value = JSON.parse(text);
	} catch {
		if (options.resolveSchema) return resolveNamed$1(text, label, requireObjectType, options.resolveSchema);
		throw new Error(`${label} must be valid JSON`);
	}
	if (typeof value !== "object" || value === null || Array.isArray(value)) throw new Error(`${label} must be a JSON object`);
	const schema = value;
	if (requireObjectType && schema.type !== "object") throw new Error("args schema must have \"type\": \"object\"");
	validateSchemaDefinition$1(schema, label);
	return schema;
}
function resolveNamed$1(text, label, requireObjectType, resolveSchema) {
	const schema = resolveSchema(text, label);
	if (requireObjectType && schema.type !== "object") throw new Error("args schema must have \"type\": \"object\"");
	validateSchemaDefinition$1(schema, label);
	return schema;
}
/**
* Functions without a name, written where they are used.
*
* The block holds the script of the function and reports a function value for it, like the `function`
* block does for a named one: `{"$function": "#<id>", "sprite": "Cat"}`. A name never contains `#`,
* so the two cannot be confused. The value stands for the block, not for a copy of its script: it is
* found again by the id it keeps (see `anonymous-id.ts`) on every call, and stops working when the block is deleted.
* What the script reads from the functions around it is in the value too; see `closures.ts`.
*/
var PREFIX$1 = "#";
/** Stands in messages where another function has its name. */
var SHOWN_NAME$1 = "anonymous function";
var anonymousFunctionId$1 = (name) => name.startsWith(PREFIX$1) ? name.slice(1) : null;
/** What `$function` holds in the value of the function with this id. */
var anonymousReferenceName$1 = (id) => PREFIX$1 + id;
/** The arguments of the block, typed as `x, y`. */
function anonymousParameters$1(block, blocks) {
	const names = readLiteralInput$1(block, blocks, "PARAMETERS").split(/[,、，]/u).map((name) => name.trim()).filter((name) => name !== "");
	const repeated = names.find((name, index) => names.indexOf(name) !== index);
	if (repeated !== void 0) throw new Error(`An anonymous function has two arguments called ${repeated}.`);
	return names;
}
var nameOf$1 = (target) => target.getName?.() ?? (target.isStage ? "Stage" : "sprite");
/** Throws when the arguments cannot be read. */
function readAnonymousFunction$1(target, block) {
	const blocks = target.blocks._blocks;
	return {
		name: SHOWN_NAME$1,
		scope: "sprite",
		description: "",
		parameters: {
			type: "object",
			properties: Object.fromEntries(anonymousParameters$1(block, blocks).map((name) => [name, {}]))
		},
		exportAs: "none",
		runMode: "instant",
		targetName: nameOf$1(target),
		target,
		blockId: block.id,
		anonymous: {
			id: anonymousFunctionIdOf$1(block, target.blocks),
			firstBlockId: block.inputs?.["SUBSTACK"]?.block ?? null
		}
	};
}
/**
* Finds the function by its value. Any sprite that was given the value can call it. It runs as the sprite
* that holds the block, or as the caller when that is a clone of the same sprite.
*/
function resolveAnonymousFunction$1(targets, opcode, id, sprite, caller) {
	for (const target of targets) {
		if (target.isOriginal === false) continue;
		if (sprite !== void 0 && nameOf$1(target) !== sprite) continue;
		const block = findAnonymousFunction$1(id, target.blocks, opcode);
		if (!block) continue;
		return {
			definition: readAnonymousFunction$1(target, block),
			runAs: caller && sameSprite$1(target, caller) ? caller : target
		};
	}
}
/**
* Lowers `define schema` block stacks into the canonical JSON Schema objects consumed by
* `validateAgainstSchema`.
*
* The builder is declarative: it reads literal block fields before any script runs and never
* executes the blocks it reads. Every schema it produces is checked with `validateSchemaDefinition`,
* so a block-built schema and a hand-written JSON one go through one validator and one diagnostic
* format.
*/
var SCHEMA_NAME_PATTERN$1 = /^[A-Za-z0-9_.-]{1,128}$/u;
/** Complete SemVer, as the named-data schema identity contract requires. */
var SCHEMA_VERSION_PATTERN$1 = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/u;
var PROPERTY_TYPES$1 = {
	string: () => ({ type: "string" }),
	number: () => ({ type: "number" }),
	integer: () => ({ type: "integer" }),
	boolean: () => ({ type: "boolean" }),
	null: () => ({ type: "null" }),
	object: () => ({ type: "object" }),
	array: () => ({ type: "array" }),
	"array of string": () => ({
		type: "array",
		items: { type: "string" }
	}),
	"array of number": () => ({
		type: "array",
		items: { type: "number" }
	}),
	"array of integer": () => ({
		type: "array",
		items: { type: "integer" }
	}),
	"array of boolean": () => ({
		type: "array",
		items: { type: "boolean" }
	}),
	"array of object": () => ({
		type: "array",
		items: { type: "object" }
	})
};
var CONSTRAINT_KEYWORDS$1 = /* @__PURE__ */ new Set([
	"minimum",
	"maximum",
	"minLength",
	"maxLength",
	"minItems",
	"maxItems"
]);
/** Keywords that describe the array itself rather than each of its items. */
var ARRAY_LEVEL_KEYWORDS$1 = /* @__PURE__ */ new Set(["minItems", "maxItems"]);
/**
* Reads every `define schema` hat in the project and lowers it to a canonical JSON Schema.
* A hat that cannot be read is reported in `errors` and left out of `schemas`.
*/
function scanSchemaDefinitions$1(targets, opcodes) {
	const drafts = [];
	const errors = [];
	const seen = /* @__PURE__ */ new Map();
	for (const target of targets) {
		if (target.isOriginal === false) continue;
		const targetName = target.getName?.() ?? (target.isStage ? "Stage" : "sprite");
		const blocks = target.blocks._blocks;
		for (const block of Object.values(blocks)) {
			if (block.opcode !== opcodes.hat || block.topLevel === false) continue;
			const where = `${targetName} (block ${block.id})`;
			try {
				const draft = readDraft$1(block, blocks, opcodes, targetName);
				const key = `${draft.name}@${draft.version}`;
				const previous = seen.get(key);
				if (previous !== void 0) throw new Error(`schema "${key}" is already defined in ${previous}`);
				seen.set(key, where);
				drafts.push(draft);
			} catch (error) {
				errors.push(`${where}: ${messageOf$1$2(error)}`);
			}
		}
	}
	const byKey = new Map(drafts.map((draft) => [`${draft.name}@${draft.version}`, draft]));
	const schemas = [];
	for (const draft of drafts) try {
		const schema = lowerDraft$1(draft, byKey, []);
		validateSchemaDefinition$1(schema, `schema ${draft.name}`);
		schemas.push({
			name: draft.name,
			version: draft.version,
			schema,
			targetName: draft.targetName,
			blockId: draft.blockId
		});
	} catch (error) {
		errors.push(`${draft.targetName} (block ${draft.blockId}): ${messageOf$1$2(error)}`);
	}
	schemas.sort((left, right) => compare$1(`${left.name}@${left.version}`, `${right.name}@${right.version}`));
	return {
		schemas,
		errors
	};
}
/** Parses `Name` or `Name@1.2.3`. */
function parseSchemaReference$1(text, label) {
	const trimmed = text.trim();
	const at = trimmed.lastIndexOf("@");
	const name = at > 0 ? trimmed.slice(0, at) : trimmed;
	const version = at > 0 ? trimmed.slice(at + 1) : void 0;
	if (!SCHEMA_NAME_PATTERN$1.test(name)) throw new Error(`${label} must be 1-128 letters, digits, ".", "_" or "-"`);
	if (version !== void 0 && !SCHEMA_VERSION_PATTERN$1.test(version)) throw new Error(`${label} version "${version}" must be a complete SemVer value such as 1.0.0`);
	return version === void 0 ? { name } : {
		name,
		version
	};
}
/**
* Resolves a `Name` or `Name@1.2.3` reference against scanned schemas. An unknown name or version
* fails; a name with several versions and no pinned version is ambiguous rather than guessed.
*/
function resolveSchemaReference$1(schemas, text, label) {
	const reference = parseSchemaReference$1(text, label);
	const matches = schemas.filter((candidate) => candidate.name === reference.name);
	if (matches.length === 0) throw new Error(`${label} refers to unknown schema "${reference.name}"`);
	if (reference.version !== void 0) {
		const exact = matches.find((candidate) => candidate.version === reference.version);
		if (!exact) {
			const available = matches.map((candidate) => candidate.version).join(", ");
			throw new Error(`${label} refers to unknown version "${reference.version}" of schema "${reference.name}" (defined: ${available})`);
		}
		return exact.schema;
	}
	if (matches.length > 1) {
		const available = matches.map((candidate) => candidate.version).join(", ");
		throw new Error(`${label} refers to schema "${reference.name}", which has several versions (${available}); pin one as "${reference.name}@${matches[0]?.version}"`);
	}
	return matches[0].schema;
}
function readDraft$1(hat, blocks, opcodes, targetName) {
	const name = readLiteralInput$1(hat, blocks, "NAME").trim();
	if (!SCHEMA_NAME_PATTERN$1.test(name)) throw new Error("schema name must be 1-128 letters, digits, \".\", \"_\" or \"-\"");
	const version = readLiteralInput$1(hat, blocks, "VERSION").trim();
	if (!SCHEMA_VERSION_PATTERN$1.test(version)) throw new Error(`schema version "${version}" must be a complete SemVer value such as 1.0.0`);
	const draft = {
		name,
		version,
		properties: [],
		targetName,
		blockId: hat.id
	};
	const declared = /* @__PURE__ */ new Set();
	for (const block of stackBelow$1(hat, blocks)) if (block.opcode === opcodes.property) draft.properties.push(readProperty$1(block, blocks, declared));
	else if (block.opcode === opcodes.propertySchema || block.opcode === opcodes.propertyArraySchema) draft.properties.push(readReferenceProperty$1(block, blocks, declared, block.opcode === opcodes.propertyArraySchema));
	else if (block.opcode === opcodes.propertyFunction) draft.properties.push(readFunctionProperty$1(block, blocks, declared));
	else if (block.opcode === opcodes.constraint) applyConstraint$1(block, blocks, draft);
	else if (block.opcode === opcodes.allowedValues) applyAllowedValues$1(block, blocks, draft);
	else if (block.opcode === opcodes.additionalProperties) {
		if (draft.additionalProperties !== void 0) throw new Error("\"allow undeclared properties\" is used more than once in this schema");
		draft.additionalProperties = readMenuField$1(block, "ALLOW") === "yes";
	} else throw new Error(`${block.opcode} cannot be used inside a "define schema" stack`);
	return draft;
}
function readProperty$1(block, blocks, declared) {
	const name = readPropertyName$1(block, blocks, declared);
	const typeName = readMenuField$1(block, "TYPE");
	const build = PROPERTY_TYPES$1[typeName];
	if (!build) throw new Error(`property "${name}" has unsupported type "${typeName}"`);
	return {
		name,
		required: readPresence$1(block),
		schema: build()
	};
}
function readReferenceProperty$1(block, blocks, declared, asArray) {
	const name = readPropertyName$1(block, blocks, declared);
	const reference = parseSchemaReference$1(readLiteralInput$1(block, blocks, "SCHEMA"), `property "${name}" schema`);
	return {
		name,
		required: readPresence$1(block),
		reference,
		referenceIsArray: asArray
	};
}
function readFunctionProperty$1(block, blocks, declared) {
	const name = readPropertyName$1(block, blocks, declared);
	const read = (text, label) => {
		if (text === "any") return { schema: {} };
		const build = Object.hasOwn(PROPERTY_TYPES$1, text) ? PROPERTY_TYPES$1[text] : void 0;
		return build ? { schema: build() } : { reference: parseSchemaReference$1(text, `${label} of function property "${name}"`) };
	};
	const args = readLiteralInput$1(block, blocks, "ARGS").trim();
	const returns = readLiteralInput$1(block, blocks, "RETURNS").trim();
	return {
		name,
		required: readPresence$1(block),
		signature: {
			args: args === "" ? [] : args.split(",").map((text, index) => read(text.trim(), `argument ${index + 1}`)),
			...returns === "" ? {} : { returns: read(returns, "the result") }
		}
	};
}
function readPropertyName$1(block, blocks, declared) {
	const name = readLiteralInput$1(block, blocks, "NAME").trim();
	if (name.length === 0) throw new Error("a property needs a name");
	if (declared.has(name)) throw new Error(`property "${name}" is declared more than once`);
	declared.add(name);
	return name;
}
function readPresence$1(block) {
	return readMenuField$1(block, "PRESENCE") === "required";
}
function applyConstraint$1(block, blocks, draft) {
	const keyword = readMenuField$1(block, "KEYWORD");
	if (!CONSTRAINT_KEYWORDS$1.has(keyword)) throw new Error(`unsupported limit "${keyword}"`);
	const target = constraintTarget$1(draft, `limit "${keyword}"`, keyword);
	const raw = readLiteralInput$1(block, blocks, "VALUE").trim();
	const value = Number(raw);
	if (raw.length === 0 || !Number.isFinite(value)) throw new Error(`limit "${keyword}" needs a number, not "${raw}"`);
	if (target[keyword] !== void 0) throw new Error(`limit "${keyword}" is set more than once on property "${lastProperty$1(draft).name}"`);
	target[keyword] = value;
}
function applyAllowedValues$1(block, blocks, draft) {
	const target = constraintTarget$1(draft, "\"allowed values\"", "enum");
	const property = lastProperty$1(draft);
	if (target.enum !== void 0) throw new Error(`"allowed values" is set more than once on property "${property.name}"`);
	const values = parseAllowedValues$1(readLiteralInput$1(block, blocks, "VALUES"), property.name);
	const type = target.type;
	if (type !== void 0) {
		for (const value of values) if (validateAgainstSchema$1(value, { type }).length > 0) throw new Error(`allowed value ${JSON.stringify(value)} does not match the declared type of property "${property.name}"`);
	}
	target.enum = values;
}
/**
* Where a limit or an allowed-values list belongs. For an array property the item keywords describe
* each item, while `minItems`/`maxItems` describe the array.
*/
function constraintTarget$1(draft, label, keyword) {
	const property = lastProperty$1(draft, label);
	if (!property.schema) throw new Error(`${label} cannot be used on property "${property.name}", which ${property.signature ? "holds a function" : "uses another schema"}`);
	if (!(property.schema.type === "array")) {
		if (ARRAY_LEVEL_KEYWORDS$1.has(keyword)) throw new Error(`${label} can only be used on an array property, not "${property.name}"`);
		return property.schema;
	}
	if (ARRAY_LEVEL_KEYWORDS$1.has(keyword)) return property.schema;
	const items = property.schema.items;
	if (items === void 0 || typeof items !== "object" || items === null || Array.isArray(items)) throw new Error(`${label} needs property "${property.name}" to declare an item type, such as "array of number"`);
	return items;
}
function lastProperty$1(draft, label = "this block") {
	const property = draft.properties.at(-1);
	if (!property) throw new Error(`${label} must come after a property block`);
	return property;
}
/** JSON array text, or a comma-separated list of strings. */
function parseAllowedValues$1(text, propertyName) {
	const trimmed = text.trim();
	if (trimmed.length === 0) throw new Error(`"allowed values" for property "${propertyName}" is empty`);
	if (trimmed.startsWith("[")) {
		let parsed;
		try {
			parsed = JSON.parse(trimmed);
		} catch {
			throw new Error(`"allowed values" for property "${propertyName}" must be valid JSON`);
		}
		if (!Array.isArray(parsed) || parsed.length === 0) throw new Error(`"allowed values" for property "${propertyName}" must be a non-empty JSON array`);
		return parsed;
	}
	const values = trimmed.split(",").map((value) => value.trim()).filter((value) => value.length > 0);
	if (values.length === 0) throw new Error(`"allowed values" for property "${propertyName}" is empty`);
	return values;
}
function lowerDraft$1(draft, byKey, stack) {
	const key = `${draft.name}@${draft.version}`;
	if (stack.includes(key)) throw new Error(`schema reference cycle: ${[...stack, key].join(" -> ")}`);
	if (stack.length >= 16) throw new Error(`schema references nest deeper than 16 levels`);
	const nextStack = [...stack, key];
	const properties = {};
	const required = [];
	for (const property of draft.properties) {
		if (property.signature) {
			const { args, returns } = property.signature;
			const lower = (type) => "schema" in type ? type.schema : lowerReference$1({
				...property,
				...type
			}, draft, byKey, nextStack);
			properties[property.name] = {
				type: "object",
				properties: {
					$function: { type: "string" },
					sprite: { type: "string" }
				},
				required: ["$function"],
				[FUNCTION_TYPE_KEYWORD$1]: {
					args: args.map(lower),
					...returns ? { returns: lower(returns) } : {}
				}
			};
		} else properties[property.name] = property.reference ? lowerReference$1(property, draft, byKey, nextStack) : property.schema;
		if (property.required) required.push(property.name);
	}
	return {
		type: "object",
		properties,
		...required.length > 0 ? { required } : {},
		...draft.additionalProperties === void 0 ? {} : { additionalProperties: draft.additionalProperties }
	};
}
function lowerReference$1(property, draft, byKey, stack) {
	const reference = property.reference;
	const lowered = lowerDraft$1(findDraft$1(byKey, reference, `property "${property.name}" of schema ${draft.name}`), byKey, stack);
	return property.referenceIsArray ? {
		type: "array",
		items: lowered
	} : lowered;
}
function findDraft$1(byKey, reference, label) {
	if (reference.version !== void 0) {
		const exact = byKey.get(`${reference.name}@${reference.version}`);
		if (!exact) throw new Error(`${label} refers to unknown schema "${reference.name}@${reference.version}"`);
		return exact;
	}
	const matches = [...byKey.values()].filter((candidate) => candidate.name === reference.name);
	if (matches.length === 0) throw new Error(`${label} refers to unknown schema "${reference.name}"`);
	if (matches.length > 1) {
		const available = matches.map((candidate) => candidate.version).join(", ");
		throw new Error(`${label} refers to schema "${reference.name}", which has several versions (${available}); pin one as "${reference.name}@${matches[0]?.version}"`);
	}
	return matches[0];
}
function compare$1(left, right) {
	return left < right ? -1 : left > right ? 1 : 0;
}
function messageOf$1$2(error) {
	return error instanceof Error ? error.message : String(error);
}
/**
* Keeps what the `define function` and `define schema` hats of the project say, so that a call does not
* read every block again.
*
* What is kept is used only while the project is known to be unchanged. Before each use, the sprites are
* compared with the ones that were read: which they are, their order and names, their block tables, and the
* version of each table. The VM replaces `blocks._cache.scripts` with a new object at every change of a
* block (`Blocks.resetCache`), at once, and also where it reports no change; that object is the version.
* The comparison takes time for each sprite and clone, and none for blocks.
*
* `PROJECT_CHANGED` alone is not enough: the VM adds a duplicated sprite, and the sprites of a project
* being loaded, without it. It is still followed, because the VM reports a changed field before it resets
* its cache, and for tools that write a block themselves and then only report it.
*
* Where block tables have no version, nothing is kept.
*/
var CHANGE_EVENTS$1 = [
	"PROJECT_CHANGED",
	"PROJECT_LOADED",
	"RUNTIME_DISPOSED"
];
var DefinitionCatalog$1 = class {
	constructor(runtime, hatOpcodes, schemaOpcodes) {
		this.runtime = runtime;
		this.hatOpcodes = hatOpcodes;
		this.schemaOpcodes = schemaOpcodes;
		this.kept = null;
		this.forget = () => {
			this.kept = null;
		};
		for (const event of CHANGE_EVENTS$1) if (runtime.prependListener) runtime.prependListener(event, this.forget);
		else runtime.on(event, this.forget);
	}
	/** The definitions of the project as it is now. */
	current() {
		if (this.kept && isUnchanged$1(this.kept.from, this.runtime.targets)) return this.kept.definitions;
		const from = readTargets$1(this.runtime.targets);
		const definitions = this.read();
		this.kept = from && {
			definitions,
			from
		};
		return definitions;
	}
	release() {
		for (const event of CHANGE_EVENTS$1) this.runtime.off?.(event, this.forget);
		this.forget();
	}
	read() {
		const { targets } = this.runtime;
		const schemas = this.schemaOpcodes ? scanSchemaDefinitions$1(targets, this.schemaOpcodes) : {
			schemas: [],
			errors: []
		};
		const functions = scanFunctionDefinitions$1(targets, this.hatOpcodes, this.schemaOpcodes ? { resolveSchema: (reference, label) => resolveSchemaReference$1(schemas.schemas, reference, label) } : {});
		const byName = /* @__PURE__ */ new Map();
		const byId = /* @__PURE__ */ new Map();
		for (const definition of functions.functions) {
			if (definition.id !== void 0 && !byId.has(definition.id)) byId.set(definition.id, definition);
			const named = byName.get(definition.name);
			if (named) named.push(definition);
			else byName.set(definition.name, [definition]);
		}
		return {
			functions,
			schemas,
			byName,
			byId
		};
	}
};
/** What to compare later, or null when a block table has no version. Clones share the blocks of their sprite. */
function readTargets$1(targets) {
	const read = [];
	for (const target of targets) {
		if (target.isOriginal === false) continue;
		const version = target.blocks._cache?.scripts;
		if (!version) return null;
		read.push({
			target,
			name: target.getName?.(),
			blocks: target.blocks._blocks,
			version
		});
	}
	return read;
}
function isUnchanged$1(read, targets) {
	let index = 0;
	for (const target of targets) {
		if (target.isOriginal === false) continue;
		const before = read[index++];
		if (before?.target !== target || before.version !== target.blocks._cache?.scripts || before.blocks !== target.blocks._blocks || before.name !== target.getName?.()) return false;
	}
	return index === read.length;
}
/** What a call rejects with. */
var CallFailure$1 = class extends Error {
	constructor(code, message, options) {
		super(message, options);
		this.code = code;
		this.name = "CallFailure";
	}
};
var WATCHED_BLOCKS_PORT$1 = Symbol.for("@kubohiroya/turbowarp-named-functions/watched-blocks/v1");
function areWatched$1(runtime, blocks) {
	return runtime[WATCHED_BLOCKS_PORT$1]?.watches(blocks) === true;
}
/**
* Whether the host keeps a new thread of a function in the interpreter on purpose. One that cannot use the port turns
* the compiler off only while the VM starts the thread: the setting says on, and yet the VM has not tried.
*/
function mustInterpret$1(runtime, thread) {
	if (runtime.compilerOptions?.enabled === true && thread.isCompiled === false && !thread.triedToCompile) return true;
	const blocks = thread.blockContainer ?? thread.target?.blocks;
	return blocks !== void 0 && areWatched$1(runtime, blocks);
}
/** `Thread.STATUS_RUNNING` of the VM. */
var RUNNING$1 = 0;
/** The VM sees a settled promise after a few microtasks: one for each promise that wraps the first. */
var MICROTASKS_TO_WAKE$1 = 10;
function outcomeToPromise$1(outcome) {
	if (outcome.state === "fulfilled") return Promise.resolve(outcome.value);
	if (outcome.state === "rejected") return Promise.reject(outcome.error);
	return outcome.promise;
}
var FunctionDispatcher$1 = class {
	constructor(runtime, options = {}) {
		this.runtime = runtime;
		this.options = options;
		this.running = /* @__PURE__ */ new Set();
		this.nextFrame = [];
		this.frame = 0;
		this.byThread = /* @__PURE__ */ new Map();
		this.interpretedCallers = 0;
		this.callsOnStack = 0;
		this.resumable = [];
		this.resuming = false;
		this.onAfterExecute = () => this.afterStep();
		this.onStopAll = () => this.cancelAll("The project was stopped.");
		this.timeoutMs = options.timeoutMs;
		this.setTimer = options.setTimer ?? ((callback, ms) => setTimeout(callback, ms));
		this.clearTimer = options.clearTimer ?? ((handle) => clearTimeout(handle));
		this.now = options.now ?? (() => performance.now());
		const port = runtime.getThreadExecutionPort?.();
		this.port = port?.version === 1 ? port : null;
		runtime.on("AFTER_EXECUTE", this.onAfterExecute);
		runtime.on("PROJECT_STOP_ALL", this.onStopAll);
	}
	/** True when calls can run inside the calling block. */
	get runsSynchronously() {
		return this.port !== null;
	}
	/** Whether the thread runs a function. */
	runsFunction(thread) {
		return thread !== void 0 && this.byThread.has(thread);
	}
	/**
	* Starts a function and reports right away whether it already settled. With the port, a function that
	* does not wait settles before this returns, unless it runs `frames` or neither it nor its caller is
	* compiled.
	*/
	invokeNow(request) {
		const { caller } = request;
		const outer = caller && this.byThread.get(caller);
		const depthInFrame = outer?.frame === this.frame ? outer.depthInFrame + 1 : 1;
		const invocation = this.createInvocation(request, depthInFrame);
		invocation.promise.catch(() => void 0);
		this.running.add(invocation);
		this.watchSignal(invocation);
		const runsInsideCall = this.port !== null && request.runMode !== "frames" && this.callsOnStack < 128;
		if (!runsInsideCall && depthInFrame > 50) this.nextFrame.push({
			invocation,
			request
		});
		else this.run(invocation, request, runsInsideCall);
		if (invocation.outcome) return invocation.outcome;
		this.armTimer(invocation);
		invocation.waitingCaller = caller;
		return {
			state: "pending",
			promise: invocation.promise
		};
	}
	/** Hat predicate: true only for a script that a call started. The thread is bound before its hat runs. */
	matchHat(name, thread) {
		return thread !== void 0 && this.byThread.get(thread)?.name === name.trim();
	}
	argumentsFor(thread) {
		const invocation = thread ? this.byThread.get(thread) : void 0;
		if (!invocation) throw new Error("This block can only be used inside a running function.");
		return invocation.args;
	}
	/** What the running function kept from the script that made it, if anything. */
	capturedFor(thread) {
		return thread && this.byThread.get(thread)?.captured;
	}
	returnFrom(thread, value) {
		const invocation = thread ? this.byThread.get(thread) : void 0;
		if (!invocation) throw new Error("return can only be used inside a running function.");
		this.settleWithValue(invocation, value);
	}
	/** The script that waits for the function that this thread runs. */
	callerOf(thread) {
		return this.byThread.get(thread)?.blockedCaller;
	}
	/** Ends the script with an error, which its call reports. False when no call waits for it. */
	failFrom(thread, error) {
		const invocation = this.byThread.get(thread);
		if (invocation) this.settle(invocation, error);
		if (!thread.isKilled) this.runtime._stopThread?.(thread);
		return invocation !== void 0;
	}
	/** Lets a function go on in this frame, which does so as soon as its thread is no longer waiting. */
	wake(thread) {
		this.wakeCaller(thread);
	}
	cancelAll(reason) {
		this.nextFrame = [];
		for (const invocation of [...this.running]) this.settle(invocation, new CallFailure$1("CANCELLED", reason));
	}
	watchSignal(invocation) {
		const { signal } = invocation;
		if (!signal) return;
		invocation.onAbort = () => this.interrupt(invocation);
		signal.addEventListener("abort", invocation.onAbort);
	}
	/** Stops a call with the calls that its function waits for. Those it only started go on. */
	interrupt(invocation, reason = stopped$1(invocation)) {
		this.settle(invocation, reason);
		const stack = invocation.thread ? [invocation.thread] : [];
		if (stack.length === 0) return;
		const waiting = /* @__PURE__ */ new Map();
		for (const other of this.running) {
			if (!other.blockedCaller) continue;
			const calls = waiting.get(other.blockedCaller);
			if (calls) calls.push(other);
			else waiting.set(other.blockedCaller, [other]);
		}
		for (let thread = stack.pop(); thread; thread = stack.pop()) {
			if (!thread.isKilled) this.runtime._stopThread?.(thread);
			for (const other of waiting.get(thread) ?? []) {
				this.settle(other, stopped$1(other));
				if (other.thread) stack.push(other.thread);
			}
		}
	}
	/** A block threw. The sequencer would run it again in every frame, so the script is stopped. */
	fail(invocation, error) {
		const message = error instanceof Error ? error.message : String(error);
		this.interrupt(invocation, new CallFailure$1("CALL_FAILED", message, { cause: error }));
	}
	/** The script is over, and no `return` has settled the call. */
	endWithoutReturn(invocation) {
		const { thread } = invocation;
		const isDeleted = () => thread?.target && thread.topBlock !== void 0 && !thread.target.blocks._blocks[thread.topBlock];
		if (thread?.isKilled || isDeleted()) this.settle(invocation, stopped$1(invocation));
		else this.settleWithValue(invocation, null);
	}
	get pendingCount() {
		return this.running.size;
	}
	release() {
		this.cancelAll("Named functions were released.");
		this.runtime.off?.("AFTER_EXECUTE", this.onAfterExecute);
		this.runtime.off?.("PROJECT_STOP_ALL", this.onStopAll);
	}
	run(invocation, request, insideCall) {
		try {
			const thread = this.startThread(this.port, request.script, request.anonymous === true);
			invocation.thread = thread;
			this.byThread.set(thread, invocation);
			request.onThread?.(thread);
			if (this.port && insideCall && this.runInsideCall(this.port, thread, request.caller) === "done") this.endWithoutReturn(invocation);
		} catch (error) {
			this.fail(invocation, error);
		}
	}
	startThread(port, { blockId, target }, anonymous) {
		if (port && !anonymous) return port.startScript(blockId, target);
		const thread = this.runtime._pushThread?.(blockId, target);
		if (!thread) throw new Error("This runtime cannot run a function.");
		return thread;
	}
	/** Runs the thread now, or returns null and leaves it to the sequencer when running it now is unsafe. */
	runInsideCall(port, thread, caller) {
		if (this.options.compileFunctions !== false && thread.isCompiled === false && !thread.triedToCompile && !mustInterpret$1(this.runtime, thread)) thread.tryCompile?.();
		const interpretedCaller = caller?.isCompiled === false;
		if (thread.isCompiled !== true && (interpretedCaller || this.interpretedCallers > 0)) return null;
		return this.runOnStack(port, thread, interpretedCaller);
	}
	runOnStack(port, thread, interpretedCaller) {
		this.callsOnStack += 1;
		if (interpretedCaller) this.interpretedCallers += 1;
		try {
			return port.runNow(thread);
		} finally {
			this.callsOnStack -= 1;
			if (interpretedCaller) this.interpretedCallers -= 1;
		}
	}
	/** Lets the function that waited for this call go on, unless it is drawn frame by frame. */
	wakeCaller(waitingCaller) {
		if (!this.port || !waitingCaller || this.byThread.get(waitingCaller)?.runMode !== "instant") return;
		if (waitingCaller.status === RUNNING$1) return;
		this.resumable.push(waitingCaller);
		if (!this.resuming) this.resumeCallers(this.port);
	}
	/**
	* Runs in microtasks, so never inside a block or the sequencer. A function that is not ready, or that the
	* time does not reach, is left to the sequencer, which goes on with it in the next frame.
	*/
	async resumeCallers(port) {
		this.resuming = true;
		const start = this.now();
		for (let thread = this.resumable.shift(); thread; thread = this.resumable.shift()) {
			for (let i = 0; i < MICROTASKS_TO_WAKE$1 && thread.status !== RUNNING$1; i++) await Promise.resolve();
			const invocation = this.byThread.get(thread);
			if (!invocation || thread.status !== RUNNING$1 || !this.runtime.threads.includes(thread) || this.runtime.blockExecutionObserver?.paused || this.now() - start >= 20) continue;
			try {
				if (this.runOnStack(port, thread, false) === "done") this.endWithoutReturn(invocation);
			} catch (error) {
				this.fail(invocation, error);
			}
		}
		this.resuming = false;
	}
	createInvocation(request, depthInFrame) {
		let resolve = () => void 0;
		let reject = () => void 0;
		const promise = new Promise((resolvePromise, rejectPromise) => {
			resolve = resolvePromise;
			reject = rejectPromise;
		});
		return {
			name: request.name,
			args: request.args,
			captured: request.captured,
			...request.returnSchema === void 0 ? {} : { returnSchema: request.returnSchema },
			...request.checkReturn ? { checkReturn: request.checkReturn } : {},
			waitingCaller: void 0,
			blockedCaller: request.background ? void 0 : request.caller,
			owner: request.background ? void 0 : request.owner,
			signal: request.signal,
			onAbort: void 0,
			runMode: request.runMode ?? "instant",
			promise,
			resolve,
			reject,
			thread: null,
			frame: this.frame,
			depthInFrame,
			timer: null,
			settled: false,
			outcome: null
		};
	}
	armTimer(invocation) {
		if (this.timeoutMs === void 0) return;
		invocation.timer = this.setTimer(() => this.interrupt(invocation, new CallFailure$1("TIMEOUT", `Function ${invocation.name} timed out.`)), this.timeoutMs);
	}
	afterStep() {
		this.frame += 1;
		if (this.running.size === 0) return;
		const alive = new Set(this.runtime.threads);
		let targets;
		for (const invocation of [...this.running]) {
			const { owner, settled, thread } = invocation;
			if (settled) continue;
			if (owner && !(targets ?? (targets = new Set(this.runtime.targets))).has(owner)) this.interrupt(invocation);
			else if (thread && !alive.has(thread)) this.endWithoutReturn(invocation);
		}
		const waiting = this.nextFrame;
		this.nextFrame = [];
		for (const { invocation, request } of waiting) {
			if (invocation.settled) continue;
			invocation.frame = this.frame;
			invocation.depthInFrame = 1;
			this.run(invocation, request, false);
		}
	}
	settle(invocation, error, value) {
		if (invocation.settled) return;
		invocation.settled = true;
		if (invocation.timer !== null) this.clearTimer(invocation.timer);
		if (invocation.onAbort) invocation.signal?.removeEventListener("abort", invocation.onAbort);
		this.running.delete(invocation);
		if (invocation.thread) this.byThread.delete(invocation.thread);
		if (error) {
			invocation.outcome = {
				state: "rejected",
				error
			};
			invocation.reject(error);
		} else {
			invocation.outcome = {
				state: "fulfilled",
				value
			};
			invocation.resolve(value);
		}
		this.wakeCaller(invocation.waitingCaller);
	}
	settleWithValue(invocation, value) {
		if (invocation.returnSchema !== void 0) {
			const errors = validateAgainstSchema$1(value, invocation.returnSchema);
			if (errors.length === 0) errors.push(...invocation.checkReturn?.(value) ?? []);
			if (errors.length > 0) {
				this.settle(invocation, new CallFailure$1("INVALID_RETURN", `Invalid return value for ${invocation.name}: ${errors.join("; ")}`));
				return;
			}
		}
		this.settle(invocation, null, value);
	}
};
var stopped$1 = ({ name }) => new CallFailure$1("CANCELLED", `Function ${name} was stopped.`);
/** Resolves a dotted path such as `items.0.name` inside parsed JSON arguments. */
function readArgumentPath(args, path) {
	const trimmed = path.trim();
	if (trimmed.length === 0) return args;
	let current = args;
	for (const segment of trimmed.split(".")) {
		if (current === null || typeof current !== "object") return void 0;
		current = current[segment];
	}
	return current;
}
/** Converts a value for a Scratch reporter: objects and arrays become JSON text. */
function toScratchValue(value) {
	if (value === void 0 || value === null) return "";
	if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") return value;
	return JSON.stringify(value);
}
/** Parses block text: JSON text becomes JSON, anything else stays a string. */
function parseJsonOrText(text) {
	const trimmed = text.trim();
	if (trimmed.length === 0) return "";
	try {
		return JSON.parse(trimmed);
	} catch {
		return text;
	}
}
/**
* Composition API: named functions without TurboWarp block definitions.
*
* A consumer extension owns its `define function` hat (and its opcode) and forwards the hat
* predicate and the argument/return blocks here. Importing this module does not register a
* TurboWarp extension and does not touch the `Scratch` global.
*/
function createNamedFunctions$1(options) {
	return new NamedFunctionsImpl$1(options);
}
var NamedFunctionsImpl$1 = class {
	constructor(options) {
		this.options = options;
		this.promises = /* @__PURE__ */ new Map();
		this.waiting = [];
		this.inFlight = 0;
		this.nextPromiseId = 1;
		this.forgetPromises = () => this.promises.clear();
		this.maxInFlight = Math.max(1, options.maxInFlight ?? 8);
		this.maxRetained = Math.max(1, options.maxRetainedPromises ?? 256);
		const hatOpcodes = [options.functionHatOpcode, ...options.functionHatWithArgumentsOpcode ? [options.functionHatWithArgumentsOpcode] : []];
		this.catalog = new DefinitionCatalog$1(options.runtime, hatOpcodes, options.schemaBlockOpcodes);
		const dispatcherOptions = {
			...options.compileFunctions === void 0 ? {} : { compileFunctions: options.compileFunctions },
			...options.timeoutMs === void 0 ? {} : { timeoutMs: options.timeoutMs },
			...options.setTimer ? { setTimer: options.setTimer } : {},
			...options.clearTimer ? { clearTimer: options.clearTimer } : {}
		};
		this.dispatcher = new FunctionDispatcher$1(options.runtime, dispatcherOptions);
		options.runtime.on("PROJECT_STOP_ALL", this.forgetPromises);
	}
	scan() {
		const { functions, errors } = this.catalog.current().functions;
		return {
			functions: functions.map(copyDefinition$1),
			errors: [...errors]
		};
	}
	schemas() {
		const { schemas, errors } = this.catalog.current().schemas;
		return {
			schemas: schemas.map((entry) => ({
				...entry,
				schema: structuredClone(entry.schema)
			})),
			errors: [...errors]
		};
	}
	tools() {
		const { functions, schemas } = this.catalog.current();
		const errors = [...schemas.errors, ...functions.errors];
		if (errors.length > 0) throw new Error(`Invalid function definitions: ${errors.join("; ")}`);
		return toFunctionTools$1(functions.functions.map(copyDefinition$1));
	}
	isDefined(name, caller) {
		try {
			return this.find(name, caller) !== void 0;
		} catch {
			return false;
		}
	}
	resolve(callee, caller) {
		const resolved = this.find(callee, caller);
		return resolved && {
			...resolved,
			definition: copyDefinition$1(resolved.definition)
		};
	}
	reference(name, caller) {
		const functions = this.named(name);
		const resolved = resolveCallee$1(functions, name, caller);
		if (!resolved) throw new Error(unknownFunctionMessage$1(functions, name, caller));
		return toFunctionRef$1(resolved.definition);
	}
	anonymousReference(blockId, target, captured) {
		const block = target.blocks._blocks[blockId];
		if (!block || block.opcode !== this.options.anonymousFunctionOpcode) throw new Error("This block is not an anonymous function.");
		return {
			...toFunctionRef$1(readAnonymousFunction$1(target, block)),
			...captured ? { with: captured } : {}
		};
	}
	visible(caller) {
		const functions = visibleFunctions$1(this.catalog.current().functions.functions, caller).map(copyDefinition$1);
		return [...functions.filter((definition) => definition.scope === "sprite"), ...functions.filter((definition) => definition.scope === "global")];
	}
	get runsSynchronously() {
		return this.dispatcher.runsSynchronously;
	}
	call(callee, args, options = {}) {
		return outcomeToPromise$1(this.callNow(callee, args, options));
	}
	callNow(given, givenArgs, options = {}) {
		return this.invoke(given, givenArgs, options, false);
	}
	/** `background` is for a script that goes on without the result. */
	invoke(given, givenArgs, options, background) {
		if (options.signal?.aborted) return rejected$1("The call was stopped before it began.", "CANCELLED");
		const ref = readFunctionRef$1(given);
		const callee = ref ?? given;
		const caller = options.caller ? options.caller.target : options.target;
		let resolved;
		try {
			resolved = this.find(callee, caller);
		} catch (error) {
			return rejected$1(messageOf$3(error), "NOT_FOUND");
		}
		if (!resolved) {
			const named = this.named(callee);
			return rejected$1(unknownFunctionMessage$1(named, callee, caller), unknownFunctionProblem$1(named, callee, caller));
		}
		const { definition, runAs } = resolved;
		const { name } = definition;
		if (options.exportedOnly && definition.exportAs !== "tool") return rejected$1(`Function ${name} is not exported as a tool.`, "OUT_OF_SCOPE");
		const args = namedArguments$1(givenArgs, definition);
		const checkFunctions = (value, schema) => hasFunctionType$1(schema) ? checkFunctionValues$1(value, schema, (ref) => this.find(ref, runAs)?.definition ?? unknownFunctionMessage$1(this.named(ref), ref, runAs)) : [];
		const errors = validateAgainstSchema$1(args, definition.parameters);
		if (errors.length === 0) errors.push(...checkFunctions(args, definition.parameters));
		if (errors.length > 0) return rejected$1(`Invalid arguments for ${name}: ${errors.join("; ")}`, "INVALID_ARGUMENTS");
		const { anonymous } = definition;
		if (anonymous && anonymous.firstBlockId === null) return {
			state: "fulfilled",
			value: null
		};
		return this.dispatcher.invokeNow({
			name,
			anonymous: anonymous !== void 0,
			args,
			captured: ref?.with,
			caller: options.caller,
			returnSchema: definition.returns,
			checkReturn: (value) => checkFunctions(value, definition.returns ?? {}),
			script: {
				target: runAs,
				blockId: anonymous?.firstBlockId ?? definition.blockId
			},
			runMode: definition.runMode,
			onThread: options.onThread,
			owner: caller,
			signal: options.signal,
			background
		});
	}
	start(callee, args, options = {}) {
		const call = () => outcomeToPromise$1(this.invoke(callee, args, options, true));
		return this.adopt(this.dispatcher.runsFunction(options.caller) ? Promise.resolve().then(call) : this.acquireSlot().then(() => call().finally(() => this.releaseSlot())));
	}
	adopt(promise) {
		const id = `p_${this.nextPromiseId++}`;
		const entry = {
			promise,
			settled: false
		};
		promise.then(() => entry.settled = true, () => entry.settled = true);
		this.promises.set(id, entry);
		this.evictSettled();
		return { $promise: id };
	}
	await(ref) {
		const entry = this.lookup(ref);
		return entry ? entry.promise : Promise.reject(/* @__PURE__ */ new Error("Unknown or expired promise reference."));
	}
	async awaitAll(refs) {
		if (!Array.isArray(refs)) throw new Error("await all needs a JSON array of promise references.");
		return (await Promise.allSettled(refs.map((ref) => this.await(ref)))).map((result) => result.status === "fulfilled" ? result.value : { $error: messageOf$3(result.reason) });
	}
	isSettled(ref) {
		return this.lookup(ref)?.settled ?? false;
	}
	matchHat(name, thread) {
		return this.dispatcher.matchHat(name, thread);
	}
	argumentsFor(thread) {
		return this.dispatcher.argumentsFor(thread);
	}
	capturedFor(thread) {
		return this.dispatcher.capturedFor(thread);
	}
	returnFrom(thread, value) {
		this.dispatcher.returnFrom(thread, value);
	}
	callerOf(thread) {
		return this.dispatcher.callerOf(thread);
	}
	failFrom(thread, error) {
		return this.dispatcher.failFrom(thread, error);
	}
	wake(thread) {
		this.dispatcher.wake(thread);
	}
	cancelAll(reason) {
		this.dispatcher.cancelAll(reason);
	}
	release() {
		this.dispatcher.release();
		this.catalog.release();
		this.options.runtime.off?.("PROJECT_STOP_ALL", this.forgetPromises);
		this.promises.clear();
	}
	/** The function with or without a name that `caller` can call. Throws for a broken one without a name. */
	find(callee, caller) {
		const ref = readFunctionRef$1(callee);
		const id = ref && anonymousFunctionId$1(ref.$function);
		if (!ref || id === null) return resolveCallee$1(this.named(callee), callee, caller);
		const { anonymousFunctionOpcode: opcode, runtime } = this.options;
		return opcode === void 0 ? void 0 : resolveAnonymousFunction$1(runtime.targets, opcode, id, ref.sprite, caller);
	}
	/** Every function of the name that is called, whichever sprites can call it. */
	named(callee) {
		const { byId, byName } = this.catalog.current();
		const name = calleeName$1(callee);
		const key = readFunctionKey$1(name);
		const found = key && byId.get(key.id);
		return key ? found ? [found] : [] : byName.get(name) ?? [];
	}
	lookup(ref) {
		const id = typeof ref === "object" && ref !== null && typeof ref.$promise === "string" ? ref.$promise : void 0;
		return id ? this.promises.get(id) : void 0;
	}
	acquireSlot() {
		if (this.inFlight < this.maxInFlight) {
			this.inFlight += 1;
			return Promise.resolve();
		}
		return new Promise((resolve) => this.waiting.push(() => {
			this.inFlight += 1;
			resolve();
		}));
	}
	releaseSlot() {
		this.inFlight -= 1;
		this.waiting.shift()?.();
	}
	evictSettled() {
		if (this.promises.size <= this.maxRetained) return;
		for (const [id, entry] of this.promises) {
			if (this.promises.size <= this.maxRetained) break;
			if (entry.settled) this.promises.delete(id);
		}
	}
};
/** The sprite stays the one of the VM; the schemas are the caller's to change. */
function copyDefinition$1(definition) {
	return {
		...definition,
		parameters: structuredClone(definition.parameters),
		...definition.returns ? { returns: structuredClone(definition.returns) } : {}
	};
}
function calleeName$1(callee) {
	return readFunctionRef$1(callee)?.$function ?? String(callee).trim();
}
function resolveCallee$1(functions, callee, caller) {
	const ref = readFunctionRef$1(callee);
	return ref ? resolveFunctionRef$1(functions, ref, caller) : resolveFunction$1(functions, String(callee).trim(), caller);
}
/** Names the sprite that owns a function the caller cannot see, so the fix is obvious. */
function unknownFunctionMessage$1(functions, callee, caller) {
	const ref = readFunctionRef$1(callee);
	if (ref && anonymousFunctionId$1(ref.$function) !== null) return "The anonymous function is gone. Run the block that makes it again: it was deleted, or its sprite was renamed, or the value is from an older version of this extension.";
	const key = readFunctionKey$1(calleeName$1(callee));
	const name = key?.name ?? calleeName$1(callee);
	const named = functions.filter((definition) => key ? definition.id === key.id : definition.name === name);
	if (!key && named.length > 1 && named.every(({ id, scope }) => id !== void 0 && scope === "global")) return `Several sprites define a function ${name}. Choose one from the menu of a block.`;
	const elsewhere = (ref?.sprite === void 0 ? void 0 : named.find(({ targetName }) => targetName === ref.sprite)) ?? named[0];
	if (elsewhere && ref && caller && ref.sprite !== elsewhere.targetName && sameSprite$1(elsewhere.target, caller)) return `Function ${name} belongs to ${elsewhere.targetName}; a function value for it is ${JSON.stringify(toFunctionRef$1(elsewhere))}.`;
	if (!elsewhere) return `Unknown function: ${name}`;
	return caller ? `Function ${name} belongs to ${elsewhere.targetName}; make it for all sprites to call it from here.` : `Function ${name} belongs to ${elsewhere.targetName}; only functions for all sprites can be called from outside.`;
}
/** What `unknownFunctionMessage` says, as a code. */
function unknownFunctionProblem$1(functions, callee, caller) {
	const ref = readFunctionRef$1(callee);
	const meant = ref?.sprite === void 0 ? functions : functions.filter(({ targetName }) => targetName === ref.sprite);
	if (meant.some(({ scope }) => scope === "global")) return "AMBIGUOUS_NAME";
	return meant.some(({ target }) => !caller || !sameSprite$1(target, caller)) ? "OUT_OF_SCOPE" : "NOT_FOUND";
}
function rejected$1(message, code) {
	return {
		state: "rejected",
		error: new CallFailure$1(code, message)
	};
}
function messageOf$3(error) {
	return error instanceof Error ? error.message : String(error);
}
var block_definitions_default = {
	extensionName: "Voice Chat",
	blocks: [
		{
			"opcode": "configureRelay",
			"blockType": "COMMAND",
			"text": "configure local relay [ENDPOINT]",
			"description": "Sets the loopback origin of the local capability-proxy relay.",
			"descriptionJa": "localhostで動くcapability-proxy中継のループバックoriginを設定します。",
			"arguments": { "ENDPOINT": {
				"type": "STRING",
				"defaultValue": "http://127.0.0.1:8787"
			} }
		},
		{
			"opcode": "pairRelay",
			"blockType": "COMMAND",
			"text": "pair local relay with one-time code [CODE]",
			"description": "Exchanges the eight-digit code printed by the relay for a token kept only in memory.",
			"descriptionJa": "中継が表示した8桁のコードを、メモリだけに保持するtokenと交換します。",
			"arguments": { "CODE": {
				"type": "STRING",
				"defaultValue": "00000000"
			} }
		},
		{
			"opcode": "isRelayPaired",
			"blockType": "BOOLEAN",
			"text": "local relay paired?",
			"description": "Reports whether an unexpired relay token is held in memory.",
			"descriptionJa": "有効期限内の中継のtokenを保持しているかを返します。",
			"arguments": {}
		},
		{
			"opcode": "setModel",
			"blockType": "COMMAND",
			"text": "set AI model to [MODEL]",
			"description": "Chooses the model for the next conversation. mini is much cheaper.",
			"descriptionJa": "次の会話で使うモデルを選びます。miniのほうがかなり安価です。",
			"arguments": { "MODEL": {
				"type": "STRING",
				"defaultValue": "gpt-realtime-2.1-mini",
				"menu": "models"
			} }
		},
		{
			"opcode": "setInstructions",
			"blockType": "COMMAND",
			"text": "set AI instructions to [TEXT]",
			"description": "Sets the system instructions for the next conversation.",
			"descriptionJa": "次の会話で使うシステムへの指示を設定します。",
			"arguments": { "TEXT": {
				"type": "STRING",
				"defaultValue": "You are a friendly character in a game. Answer in one or two short sentences."
			} }
		},
		{
			"opcode": "setSpeechInput",
			"blockType": "COMMAND",
			"text": "hear my voice with [INPUT]",
			"description": "realtime sends microphone audio to the model; browser recognizes speech in the browser and sends text (cheaper).",
			"descriptionJa": "realtimeはマイクの音声をモデルに送ります。browserはブラウザで音声認識して文字列を送ります（安価）。",
			"arguments": { "INPUT": {
				"type": "STRING",
				"defaultValue": "realtime",
				"menu": "inputs"
			} }
		},
		{
			"opcode": "setSpeechOutput",
			"blockType": "COMMAND",
			"text": "speak replies with [OUTPUT]",
			"description": "realtime plays the model's voice; browser reads the text with the browser's voice (cheaper); text does not speak.",
			"descriptionJa": "realtimeはモデルの声で話します。browserは応答の文字列をブラウザの声で読み上げます（安価）。textは読み上げません。",
			"arguments": { "OUTPUT": {
				"type": "STRING",
				"defaultValue": "realtime",
				"menu": "outputs"
			} }
		},
		{
			"opcode": "setLanguage",
			"blockType": "COMMAND",
			"text": "set browser speech language to [LANG]",
			"description": "Sets the language of browser speech recognition and speech output.",
			"descriptionJa": "ブラウザの音声認識と読み上げの言語を設定します。",
			"arguments": { "LANG": {
				"type": "STRING",
				"defaultValue": "ja-JP",
				"menu": "languages"
			} }
		},
		{
			"opcode": "setRealtimeVoice",
			"blockType": "COMMAND",
			"text": "set AI voice to [VOICE]",
			"description": "Sets the model's voice used with realtime speech output.",
			"descriptionJa": "realtimeの音声出力で使うモデルの声を設定します。",
			"arguments": { "VOICE": {
				"type": "STRING",
				"defaultValue": "marin",
				"menu": "voices"
			} }
		},
		{
			"opcode": "setAllowInterruptions",
			"blockType": "COMMAND",
			"text": "allow interrupting the AI [ONOFF]",
			"description": "With browser input and output, on lets you talk over a reply to stop it (use a headset). off pauses listening while the AI speaks.",
			"descriptionJa": "ブラウザの音声入力と読み上げを使う場合、onにすると応答の読み上げ中に話しかけて止められます（ヘッドセット推奨）。offでは読み上げ中は聞き取りを止めます。",
			"arguments": { "ONOFF": {
				"type": "STRING",
				"defaultValue": "off",
				"menu": "onOff"
			} }
		},
		{
			"opcode": "setCoffeeBreak",
			"blockType": "COMMAND",
			"text": "force a coffee break every [TALK] minutes for [BREAK] minutes, then [AFTER]",
			"description": "Ends the conversation after TALK minutes, waits BREAK minutes, then resumes with a fresh session or stops. TALK 0 turns forced breaks off.",
			"descriptionJa": "TALK分ごとに会話を区切り、BREAK分休んだあと、新しいセッションで再開するか終了します。TALKを0にすると強制的な休憩をしません。",
			"arguments": {
				"TALK": {
					"type": "NUMBER",
					"defaultValue": "10"
				},
				"BREAK": {
					"type": "NUMBER",
					"defaultValue": "5"
				},
				"AFTER": {
					"type": "STRING",
					"defaultValue": "resume",
					"menu": "afterBreak"
				}
			}
		},
		{
			"opcode": "takeBreakNow",
			"blockType": "COMMAND",
			"text": "take a coffee break now",
			"description": "Starts a coffee break immediately.",
			"descriptionJa": "すぐに休憩を始めます。",
			"arguments": {}
		},
		{
			"opcode": "endBreakNow",
			"blockType": "COMMAND",
			"text": "end the coffee break now",
			"description": "Ends the coffee break early.",
			"descriptionJa": "休憩を早めに終えます。",
			"arguments": {}
		},
		{
			"opcode": "whenBreakStarts",
			"blockType": "HAT",
			"text": "when coffee break starts",
			"description": "Starts when a coffee break begins.",
			"descriptionJa": "休憩が始まったときに起動します。",
			"arguments": {}
		},
		{
			"opcode": "whenBreakEnds",
			"blockType": "HAT",
			"text": "when coffee break ends",
			"description": "Starts when a coffee break ends.",
			"descriptionJa": "休憩が終わったときに起動します。",
			"arguments": {}
		},
		{
			"opcode": "isOnBreak",
			"blockType": "BOOLEAN",
			"text": "on coffee break?",
			"description": "Reports whether a coffee break is in progress.",
			"descriptionJa": "休憩中かを返します。",
			"arguments": {}
		},
		{
			"opcode": "breakSecondsLeft",
			"blockType": "REPORTER",
			"text": "coffee break seconds left",
			"description": "Reports the seconds left in the current coffee break.",
			"descriptionJa": "今の休憩の残り秒数を返します。",
			"arguments": {}
		},
		{
			"opcode": "startConversation",
			"blockType": "COMMAND",
			"text": "start conversation",
			"description": "Connects and starts listening with the current settings.",
			"descriptionJa": "現在の設定で接続し、聞き取りを始めます。",
			"arguments": {}
		},
		{
			"opcode": "endConversation",
			"blockType": "COMMAND",
			"text": "end conversation",
			"description": "Disconnects, stops listening and speaking, and cancels any coffee break.",
			"descriptionJa": "切断し、聞き取りと読み上げを止め、休憩も取り消します。",
			"arguments": {}
		},
		{
			"opcode": "isActive",
			"blockType": "BOOLEAN",
			"text": "in conversation?",
			"description": "Reports whether a conversation is running (including its coffee breaks).",
			"descriptionJa": "会話中か（休憩中も含む）を返します。",
			"arguments": {}
		},
		{
			"opcode": "conversationStatus",
			"blockType": "REPORTER",
			"text": "conversation status",
			"description": "Reports idle, connecting, listening, thinking, speaking, or break.",
			"descriptionJa": "idle、connecting、listening、thinking、speaking、breakのいずれかを返します。",
			"arguments": {}
		},
		{
			"opcode": "sendText",
			"blockType": "COMMAND",
			"text": "say [TEXT] to the AI",
			"description": "Sends typed text as if you had said it.",
			"descriptionJa": "話しかけたのと同じように、文字列をAIに送ります。",
			"arguments": { "TEXT": {
				"type": "STRING",
				"defaultValue": "Hello!"
			} }
		},
		{
			"opcode": "whenUserSays",
			"blockType": "HAT",
			"text": "when I say something",
			"description": "Starts when browser speech recognition hears you (browser input only).",
			"descriptionJa": "ブラウザの音声認識があなたの発話を聞き取ったときに起動します（browserの音声入力のときだけ）。",
			"arguments": {}
		},
		{
			"opcode": "userSaid",
			"blockType": "REPORTER",
			"text": "what I said",
			"description": "Reports your most recent recognized utterance.",
			"descriptionJa": "直近に認識されたあなたの発話を返します。",
			"arguments": {}
		},
		{
			"opcode": "whenAiReplies",
			"blockType": "HAT",
			"text": "when the AI replies",
			"description": "Starts when a reply with text or a transcript arrives.",
			"descriptionJa": "応答（文字列または音声の書き起こし）が届いたときに起動します。",
			"arguments": {}
		},
		{
			"opcode": "aiReply",
			"blockType": "REPORTER",
			"text": "AI reply",
			"description": "Reports the most recent reply text or transcript.",
			"descriptionJa": "直近の応答の文字列、または音声の書き起こしを返します。",
			"arguments": {}
		},
		{
			"opcode": "defineFunction",
			"blockType": "HAT",
			"text": "define function [NAME] description [DESCRIPTION] args schema [SCHEMA] export as [EXPORT]",
			"description": "Defines a function. With export as tool, the AI can call it. NAME, DESCRIPTION, and SCHEMA must be literal text.",
			"descriptionJa": "関数を定義します。export asをtoolにすると、AIから呼べるようになります。NAME、DESCRIPTION、SCHEMAには文字列を直接書く必要があります。",
			"arguments": {
				"NAME": {
					"type": "STRING",
					"defaultValue": "get_score"
				},
				"DESCRIPTION": {
					"type": "STRING",
					"defaultValue": "Returns the player's current score."
				},
				"SCHEMA": {
					"type": "STRING",
					"defaultValue": "{\"type\":\"object\",\"properties\":{}}"
				},
				"EXPORT": {
					"type": "STRING",
					"defaultValue": "tool",
					"menu": "exportModes"
				}
			}
		},
		{
			"opcode": "functionArgument",
			"blockType": "REPORTER",
			"text": "function argument [PATH]",
			"description": "Inside a function, reports the argument at a dotted path.",
			"descriptionJa": "関数の中で、ドット区切りのパスにある引数を返します。",
			"arguments": { "PATH": {
				"type": "STRING",
				"defaultValue": "city"
			} }
		},
		{
			"opcode": "functionArgumentsJson",
			"blockType": "REPORTER",
			"text": "function arguments JSON",
			"description": "Inside a function, reports all arguments as JSON text.",
			"descriptionJa": "関数の中で、すべての引数をJSONテキストとして返します。",
			"arguments": {}
		},
		{
			"opcode": "returnValue",
			"blockType": "COMMAND",
			"text": "return [VALUE]",
			"description": "Inside a function, returns a value and ends the script.",
			"descriptionJa": "関数の中で値を返し、スクリプトを終了します。",
			"arguments": { "VALUE": {
				"type": "STRING",
				"defaultValue": "{\"score\":10}"
			} }
		},
		{
			"opcode": "usageValue",
			"blockType": "REPORTER",
			"text": "AI usage [FIELD]",
			"description": "Reports usage totals since the last reset. costUSD is an estimate; the OpenAI dashboard is authoritative.",
			"descriptionJa": "最後にリセットしてからの使用量を返します。costUSDは概算で、正確な請求額はOpenAIの管理画面で確認してください。",
			"arguments": { "FIELD": {
				"type": "STRING",
				"defaultValue": "costUSD",
				"menu": "usageFields"
			} }
		},
		{
			"opcode": "resetUsage",
			"blockType": "COMMAND",
			"text": "reset AI usage",
			"description": "Clears the usage totals.",
			"descriptionJa": "使用量の合計を0に戻します。",
			"arguments": {}
		},
		{
			"opcode": "lastError",
			"blockType": "REPORTER",
			"text": "last voice chat error",
			"description": "Reports the most recent error, or an empty string.",
			"descriptionJa": "直近のエラーを返します。エラーがなければ空文字列を返します。",
			"arguments": {}
		}
	],
	menus: {
		"models": {
			"acceptReporters": true,
			"items": ["gpt-realtime-2.1-mini", "gpt-realtime-2.1"]
		},
		"inputs": {
			"acceptReporters": false,
			"items": ["realtime", "browser"]
		},
		"outputs": {
			"acceptReporters": false,
			"items": [
				"realtime",
				"browser",
				"text"
			]
		},
		"languages": {
			"acceptReporters": true,
			"items": [
				"ja-JP",
				"en-US",
				"en-GB",
				"zh-CN",
				"ko-KR",
				"fr-FR",
				"de-DE",
				"es-ES"
			]
		},
		"voices": {
			"acceptReporters": true,
			"items": [
				"alloy",
				"ash",
				"ballad",
				"cedar",
				"coral",
				"echo",
				"marin",
				"sage",
				"shimmer",
				"verse"
			]
		},
		"onOff": {
			"acceptReporters": false,
			"items": ["off", "on"]
		},
		"afterBreak": {
			"acceptReporters": false,
			"items": ["resume", "stop"]
		},
		"exportModes": {
			"acceptReporters": false,
			"items": ["tool", "none"]
		},
		"usageFields": {
			"acceptReporters": false,
			"items": [
				"costUSD",
				"responses",
				"inputTokens",
				"outputTokens",
				"cachedInputTokens",
				"textInputTokens",
				"audioInputTokens",
				"textOutputTokens",
				"audioOutputTokens"
			]
		}
	}
};
//#endregion
//#region node_modules/.pnpm/@kubohiroya+turbowarp-named-functions@0.32.0/node_modules/@kubohiroya/turbowarp-named-functions/dist/composition.js
var KEY = /^([0-9a-f]{32}):(.*)$/su;
var isFunctionId = (value) => typeof value === "string" && /^[0-9a-f]{32}$/u.test(value);
/** How to name a function where one is called: by its id when it has one. */
var functionKey = ({ id, name }) => id === void 0 ? name : `${id}:${name}`;
/** Null for a plain name. A name with a colon cannot be taken for one, as names without an id have none. */
function readFunctionKey(text) {
	const found = KEY.exec(text);
	return found && {
		id: found[1],
		name: found[2]
	};
}
/** Attributes of mutations are kept in lower case. */
var ATTRIBUTE = "functionid";
var ID = /^[0-9a-f]{16}$/u;
/** Clones share the blocks of their sprite, and so this. */
var known = /* @__PURE__ */ new WeakMap();
function knownOf(container) {
	let found = known.get(container);
	if (!found) known.set(container, found = {
		blocks: /* @__PURE__ */ new Map(),
		ids: /* @__PURE__ */ new Map()
	});
	return found;
}
var readId = ({ mutation }) => {
	const id = mutation?.[ATTRIBUTE];
	return typeof id === "string" && ID.test(id) ? id : void 0;
};
var blockOf = ({ _blocks }, id) => id !== void 0 && Object.hasOwn(_blocks, id) ? _blocks[id] : void 0;
/** The id of the function in this block. A block without one, or with that of another block, is given one. */
function anonymousFunctionIdOf(block, container) {
	const { blocks, ids } = knownOf(container);
	const saved = readId(block);
	let id = saved ?? ids.get(block.id) ?? digest(block, container, 0);
	for (let attempt = 1; isTaken(id); attempt++) id = digest(block, container, attempt);
	blocks.set(id, block.id);
	ids.set(block.id, id);
	if (id !== saved) block.mutation = {
		...typeof block.mutation === "object" && block.mutation !== null ? block.mutation : {
			tagName: "mutation",
			children: []
		},
		[ATTRIBUTE]: id
	};
	return id;
	function isTaken(wanted) {
		const holder = blocks.get(wanted);
		if (holder === void 0 || holder === block.id) return false;
		const other = blockOf(container, holder);
		return other !== void 0 && readId(other) === wanted;
	}
}
function findAnonymousFunction(id, container, opcode) {
	const isIt = (block) => block?.opcode === opcode && anonymousFunctionIdOf(block, container) === id;
	const last = blockOf(container, knownOf(container).blocks.get(id));
	return isIt(last) ? last : Object.values(container._blocks).find(isIt);
}
/** Two hashes of 32 bits. This tells functions apart, it does not protect anything. */
function digest(block, container, attempt) {
	const text = JSON.stringify([
		attempt,
		block.id,
		content(block, container)
	]);
	let a = 3735928559;
	let b = 1103547991;
	for (let index = 0; index < text.length; index++) {
		const code = text.charCodeAt(index);
		a = Math.imul(a ^ code, 2654435761);
		b = Math.imul(b ^ code, 1597334677);
	}
	a = Math.imul(a ^ a >>> 16, 2246822507) ^ Math.imul(b ^ b >>> 13, 3266489909);
	b = Math.imul(b ^ b >>> 16, 2246822507) ^ Math.imul(a ^ a >>> 13, 3266489909);
	return [a, b].map((part) => (part >>> 0).toString(16).padStart(8, "0")).join("");
}
/** What the block and those in it say, without their ids. */
function content(block, container) {
	const inside = (id) => {
		const stack = [];
		for (let at = blockOf(container, id ?? void 0); at; at = blockOf(container, at.next ?? void 0)) stack.push(content(at, container));
		return stack;
	};
	return [
		block.opcode,
		Object.entries(block.fields ?? {}).map(([name, { value }]) => [name, value]),
		Object.entries(block.inputs ?? {}).map(([name, input]) => [name, inside(input.block)])
	];
}
function readLiteralInput(block, blocks, inputName) {
	const input = block.inputs?.[inputName];
	if (!input) throw new Error(`${inputName} is missing`);
	if (input.block && input.block !== input.shadow) throw new Error(`${inputName} must be literal text, not a reporter block`);
	const shadowId = input.shadow ?? input.block;
	const shadow = shadowId ? blocks[shadowId] : void 0;
	const field = shadow?.fields ? Object.values(shadow.fields)[0] : void 0;
	if (!field) throw new Error(`${inputName} is missing`);
	return String(field.value ?? "");
}
function readOptionalLiteralInput(block, blocks, inputName) {
	if (!block.inputs?.[inputName]) return void 0;
	return readLiteralInput(block, blocks, inputName);
}
/** Reads a dropdown that does not accept reporters; the VM stores it as a field on the block. */
function readMenuField(block, fieldName) {
	const field = block.fields?.[fieldName];
	if (!field) throw new Error(`${fieldName} is missing`);
	return String(field.value ?? "");
}
/**
* The blocks stacked under `block`, in order. Shadow blocks are skipped, and a `next` chain that
* loops or leaves the container stops the walk instead of hanging.
*/
function stackBelow(block, blocks) {
	const stack = [];
	const seen = /* @__PURE__ */ new Set([block.id]);
	let nextId = block.next ?? null;
	while (nextId) {
		if (seen.has(nextId)) break;
		seen.add(nextId);
		const next = blocks[nextId];
		if (!next) break;
		if (next.shadow !== true) stack.push(next);
		nextId = next.next ?? null;
	}
	return stack;
}
/**
* A small JSON Schema validator for function arguments and returns. It interprets the schema at run time and
* never generates code, so it also works where `eval` is unavailable (for example Cloudflare Workers).
*
* Supported keywords: type, properties, required, additionalProperties (boolean), items, enum,
* const, minimum, maximum, minLength, maxLength, minItems, maxItems. Other keywords, such as
* description and title, are ignored.
*
* `x-function` marks a value that must be a function. Only its form is checked here; whether a given function
* fits needs the functions of the project, see `function-reference.ts`.
*/
var FUNCTION_TYPE_KEYWORD = "x-function";
function validateAgainstSchema(value, schema, path = "$") {
	const rule = asRecord$2(schema);
	if (!rule) throw new Error(`${path} must be a JSON Schema object`);
	assertSchemaNode(rule, path);
	return validateValue(value, rule, path);
}
/** Reject malformed schemas before a function definition or call can use them. */
function validateSchemaDefinition(schema, label = "schema") {
	const rule = asRecord$2(schema);
	if (!rule) throw new Error(`${label} must be a JSON object`);
	assertSchemaNode(rule, label);
}
function validateValue(value, rule, path) {
	const errors = [];
	if (rule.type !== void 0) {
		const types = Array.isArray(rule.type) ? rule.type : [rule.type];
		if (!types.some((type) => matchesType(value, type))) return [`${path} must be ${types.join(" or ")}`];
	}
	if (Array.isArray(rule.enum) && !rule.enum.some((candidate) => deepEqual(candidate, value))) errors.push(`${path} must be one of ${rule.enum.map((item) => JSON.stringify(item)).join(", ")}`);
	if ("const" in rule && !deepEqual(rule.const, value)) errors.push(`${path} must be ${JSON.stringify(rule.const)}`);
	if (typeof value === "number") {
		if (typeof rule.minimum === "number" && value < rule.minimum) errors.push(`${path} must be >= ${rule.minimum}`);
		if (typeof rule.maximum === "number" && value > rule.maximum) errors.push(`${path} must be <= ${rule.maximum}`);
	}
	if (typeof value === "string") {
		const length = [...value].length;
		if (typeof rule.minLength === "number" && length < rule.minLength) errors.push(`${path} must have at least ${rule.minLength} characters`);
		if (typeof rule.maxLength === "number" && length > rule.maxLength) errors.push(`${path} must have at most ${rule.maxLength} characters`);
	}
	if (Array.isArray(value)) {
		if (typeof rule.minItems === "number" && value.length < rule.minItems) errors.push(`${path} must have at least ${rule.minItems} items`);
		if (typeof rule.maxItems === "number" && value.length > rule.maxItems) errors.push(`${path} must have at most ${rule.maxItems} items`);
		if (rule.items !== void 0) value.forEach((item, index) => errors.push(...validateValue(item, rule.items, `${path}[${index}]`)));
	}
	const object = asRecord$2(value);
	if (object) {
		const properties = asRecord$2(rule.properties) ?? {};
		if (Array.isArray(rule.required)) {
			for (const name of rule.required) if (typeof name === "string" && !Object.hasOwn(object, name)) errors.push(`${path}.${name} is required`);
		}
		for (const [name, child] of Object.entries(object)) if (Object.hasOwn(properties, name)) errors.push(...validateValue(child, properties[name], `${path}.${name}`));
		else if (rule.additionalProperties === false) errors.push(`${path}.${name} is not allowed`);
	}
	return errors;
}
function assertSchemaNode(rule, path) {
	const validTypes = /* @__PURE__ */ new Set([
		"object",
		"array",
		"string",
		"number",
		"integer",
		"boolean",
		"null"
	]);
	if (rule.type !== void 0) {
		const types = Array.isArray(rule.type) ? rule.type : [rule.type];
		if (types.length === 0 || types.some((type) => typeof type !== "string" || !validTypes.has(type))) throw new Error(`${path}.type must be a supported JSON Schema type or non-empty type array`);
	}
	if (rule.properties !== void 0) {
		const properties = asRecord$2(rule.properties);
		if (!properties) throw new Error(`${path}.properties must be an object`);
		for (const [name, child] of Object.entries(properties)) {
			const childRule = asRecord$2(child);
			if (!childRule) throw new Error(`${path}.properties.${name} must be a JSON Schema object`);
			assertSchemaNode(childRule, `${path}.properties.${name}`);
		}
	}
	if (rule.required !== void 0 && (!Array.isArray(rule.required) || rule.required.some((name) => typeof name !== "string"))) throw new Error(`${path}.required must be an array of strings`);
	if (rule.additionalProperties !== void 0 && typeof rule.additionalProperties !== "boolean") throw new Error(`${path}.additionalProperties must be a boolean`);
	if (rule.items !== void 0) {
		const items = asRecord$2(rule.items);
		if (!items) throw new Error(`${path}.items must be a JSON Schema object`);
		assertSchemaNode(items, `${path}.items`);
	}
	const functionType = rule[FUNCTION_TYPE_KEYWORD];
	if (functionType !== void 0) {
		const label = `${path}.${FUNCTION_TYPE_KEYWORD}`;
		const signature = asRecord$2(functionType);
		if (!signature) throw new Error(`${label} must be an object with args and returns`);
		if (signature.args !== void 0 && !Array.isArray(signature.args)) throw new Error(`${label}.args must be an array of JSON Schema objects`);
		const parts = [...(signature.args ?? []).map((part, index) => [`args[${index}]`, part]), ...signature.returns === void 0 ? [] : [["returns", signature.returns]]];
		for (const [name, part] of parts) validateSchemaDefinition(part, `${label}.${name}`);
	}
	if (rule.enum !== void 0 && (!Array.isArray(rule.enum) || rule.enum.length === 0)) throw new Error(`${path}.enum must be a non-empty array`);
	for (const keyword of ["minimum", "maximum"]) if (rule[keyword] !== void 0 && (typeof rule[keyword] !== "number" || !Number.isFinite(rule[keyword]))) throw new Error(`${path}.${keyword} must be a finite number`);
	for (const keyword of [
		"minLength",
		"maxLength",
		"minItems",
		"maxItems"
	]) {
		const value = rule[keyword];
		if (value !== void 0 && (typeof value !== "number" || !Number.isInteger(value) || value < 0)) throw new Error(`${path}.${keyword} must be a non-negative integer`);
	}
	if (typeof rule.minimum === "number" && typeof rule.maximum === "number" && rule.minimum > rule.maximum) throw new Error(`${path}.minimum cannot exceed maximum`);
	if (typeof rule.minLength === "number" && typeof rule.maxLength === "number" && rule.minLength > rule.maxLength) throw new Error(`${path}.minLength cannot exceed maxLength`);
	if (typeof rule.minItems === "number" && typeof rule.maxItems === "number" && rule.minItems > rule.maxItems) throw new Error(`${path}.minItems cannot exceed maxItems`);
}
function matchesType(value, type) {
	switch (type) {
		case "object": return asRecord$2(value) !== null;
		case "array": return Array.isArray(value);
		case "string": return typeof value === "string";
		case "number": return typeof value === "number" && Number.isFinite(value);
		case "integer": return typeof value === "number" && Number.isInteger(value);
		case "boolean": return typeof value === "boolean";
		case "null": return value === null;
		default: return false;
	}
}
function deepEqual(left, right) {
	return JSON.stringify(left) === JSON.stringify(right);
}
function asRecord$2(value) {
	return typeof value === "object" && value !== null && !Array.isArray(value) ? value : null;
}
/**
* Functions as values.
*
* A function value is a reference, `{"$function": "add"}`, so it can be kept in a variable, a list, or a
* saved project as JSON text. A reference to a function of one sprite also names that sprite, because
* another sprite may have a different function of the same name. What a function takes and returns is
* read from its definition, never from the reference.
*
* JSON Schema has no type for functions. A schema says that a value must be one with the keyword
* `x-function`, which validators that do not know it ignore:
*
*   {"x-function": {"args": [{"type": "number"}], "returns": {"type": "number"}}}
*
* `args` is a list because functions are matched by position: `compare(a, b)` and `compare(x, y)` fit
* the same signature.
*/
function toFunctionRef(definition) {
	if (definition.anonymous) return {
		$function: anonymousReferenceName(definition.anonymous.id),
		sprite: definition.targetName
	};
	if (definition.id !== void 0) return { $function: functionKey(definition) };
	return definition.scope === "global" ? { $function: definition.name } : {
		$function: definition.name,
		sprite: definition.targetName
	};
}
/** Reads a reference from JSON or from its text; null for anything else, such as a plain function name. */
function readFunctionRef(value) {
	let candidate = value;
	if (typeof value === "string") {
		if (!value.trimStart().startsWith("{")) return null;
		try {
			candidate = JSON.parse(value);
		} catch {
			return null;
		}
	}
	const { $function: name, sprite, with: kept } = asRecord$1$1(candidate) ?? {};
	if (typeof name !== "string" || sprite !== void 0 && typeof sprite !== "string") return null;
	const captured = readCaptured(kept);
	return {
		$function: name,
		...sprite === void 0 ? {} : { sprite },
		...captured ? { with: captured } : {}
	};
}
function readCaptured(value) {
	const { args, item, scope } = asRecord$1$1(value) ?? {};
	const named = asRecord$1$1(args);
	const variables = asRecord$1$1(scope);
	const loop = Array.isArray(item) && typeof item[1] === "number" ? [item[0], item[1]] : void 0;
	return named || loop || variables ? {
		...named ? { args: named } : {},
		...loop ? { item: loop } : {},
		...variables ? { scope: variables } : {}
	} : void 0;
}
/** As `resolveFunction`, for a reference: it never finds another sprite's function of the same name. */
function resolveFunctionRef(functions, ref, caller) {
	if (ref.sprite !== void 0) {
		const own = functions.find((definition) => definition.scope === "sprite" && definition.name === ref.$function && definition.targetName === ref.sprite);
		if (own) return caller && sameSprite(own.target, caller) ? {
			definition: own,
			runAs: caller
		} : void 0;
	}
	const found = resolveFunction(functions, ref.$function, readFunctionKey(ref.$function) ? caller : void 0);
	return found && (ref.sprite === void 0 || found.definition.targetName === ref.sprite) ? found : void 0;
}
/** Turns arguments given as a list into named ones, in the order of the definition. Extra ones are dropped. */
function namedArguments(args, { parameters }) {
	const names = Object.keys(asRecord$1$1(parameters.properties) ?? {});
	if (!Array.isArray(args) || names.length === 0 && args.length > 0) return args;
	return Object.fromEntries(names.slice(0, args.length).map((name, index) => [name, args[index]]));
}
/** Whether a schema asks for a function anywhere. */
function hasFunctionType(schema) {
	const rule = asRecord$1$1(schema);
	if (!rule) return false;
	return rule["x-function"] !== void 0 || hasFunctionType(rule.items) || Object.values(asRecord$1$1(rule.properties) ?? {}).some(hasFunctionType);
}
/**
* Checks every function inside a value against the signature its schema asks for. `resolve` finds a
* function as the script that receives the value would.
*/
function checkFunctionValues(value, schema, resolve, path = "$") {
	const expected = asRecord$1$1(schema[FUNCTION_TYPE_KEYWORD]);
	if (expected) {
		const ref = readFunctionRef(typeof value === "string" ? null : value);
		if (!ref) return [`${path} must be a function, such as {"$function":"add"}`];
		const definition = resolve(ref);
		if (typeof definition === "string") return [`${path}: ${definition}`];
		const issue = signatureIssue(signatureOf(definition), expected);
		return issue ? [`${path}: function ${definition.name} does not fit: ${issue}`] : [];
	}
	if (Array.isArray(value)) {
		const items = asRecord$1$1(schema.items);
		return items ? value.flatMap((item, index) => checkFunctionValues(item, items, resolve, `${path}[${index}]`)) : [];
	}
	const object = asRecord$1$1(value);
	const properties = asRecord$1$1(schema.properties);
	if (!object || !properties) return [];
	return Object.entries(properties).flatMap(([name, rule]) => Object.hasOwn(object, name) ? checkFunctionValues(object[name], rule, resolve, `${path}.${name}`) : []);
}
function signatureOf({ parameters, returns, anonymous }) {
	const required = Array.isArray(parameters.required) ? parameters.required : [];
	return {
		parameters: Object.entries(asRecord$1$1(parameters.properties) ?? {}).map(([name, schema]) => ({
			name,
			schema,
			required: required.includes(name)
		})),
		returns,
		undeclared: anonymous !== void 0
	};
}
function signatureOfType(type) {
	return {
		parameters: (type.args ?? []).map((schema, index) => ({
			name: String(index + 1),
			schema,
			required: true
		})),
		returns: asRecord$1$1(type.returns) ?? void 0
	};
}
/** Why a function cannot be used where `expected` is asked for, or null when nothing speaks against it. */
function signatureIssue(actual, expected) {
	const given = expected.args;
	if (given) {
		const missing = actual.parameters.slice(given.length).filter(({ required }) => required);
		if (missing.length > 0) return `it is given ${given.length} argument${given.length === 1 ? "" : "s"}, but also needs ${missing.map(({ name }) => name).join(", ")}`;
		for (const [index, { name, schema }] of actual.parameters.slice(0, given.length).entries()) {
			const issue = typeIssue(given[index], schema, `argument ${name}`, false);
			if (issue) return issue;
		}
	}
	const returns = asRecord$1$1(expected.returns);
	return returns && !actual.undeclared ? typeIssue(actual.returns ?? {}, returns, "its result", true) : null;
}
/**
* Why a value described by `from` may not suit `to`. Types are compared, not limits or allowed values.
* With `strict`, a type that `from` leaves out is an issue too, because nothing checks it later.
*/
function typeIssue(from, to, what, strict) {
	const wanted = asRecord$1$1(to[FUNCTION_TYPE_KEYWORD]);
	const offered = asRecord$1$1(from[FUNCTION_TYPE_KEYWORD]);
	if (wanted) {
		if (offered) {
			const issue = signatureIssue(signatureOfType(offered), wanted);
			return issue && `${what}: ${issue}`;
		}
		return from.type === void 0 && !strict ? null : `${what} must be declared as a function`;
	}
	if (to.type === void 0) return null;
	const fromTypes = offered ? ["object"] : typesOf(from);
	if (fromTypes.length === 0) return strict ? `${what} has no declared type, but must be ${typesOf(to).join(" or ")}` : null;
	const accepted = typesOf(to);
	const refused = fromTypes.filter((type) => !accepted.includes(type) && !(type === "integer" && accepted.includes("number")));
	if (refused.length > 0) return `${what} is ${refused.join(" or ")}, but must be ${accepted.join(" or ")}`;
	const items = asRecord$1$1(to.items);
	if (items && fromTypes.includes("array")) {
		const issue = typeIssue(asRecord$1$1(from.items) ?? {}, items, `an item of ${what}`, strict);
		if (issue) return issue;
	}
	if (!fromTypes.includes("object") || offered) return null;
	const properties = asRecord$1$1(from.properties) ?? {};
	const always = Array.isArray(from.required) ? from.required : [];
	for (const name of strict && Array.isArray(to.required) ? to.required : []) if (!always.includes(name)) return `${what} may lack ${name}`;
	for (const [name, rule] of Object.entries(asRecord$1$1(to.properties) ?? {})) {
		if (!Object.hasOwn(properties, name)) continue;
		const issue = typeIssue(properties[name], rule, `${name} of ${what}`, strict);
		if (issue) return issue;
	}
	return null;
}
function typesOf({ type }) {
	return type === void 0 ? [] : Array.isArray(type) ? type : [type];
}
function asRecord$1$1(value) {
	return typeof value === "object" && value !== null && !Array.isArray(value) ? value : null;
}
/** The definition values in a block's mutation, or null when it has none, such as a `define function` hat. */
function readDefinitionValues(mutation) {
	const saved = asRecord$3(asRecord$3(asRecord$3(mutation)?.blockInfo)?.namedDefinition);
	if (!saved) return null;
	const text = (key) => typeof saved[key] === "string" ? saved[key] : "";
	return {
		...isFunctionId(saved.id) ? { id: saved.id } : {},
		name: text("name"),
		scope: saved.scope === "sprite" ? "sprite" : "global",
		description: text("description"),
		schema: text("schema"),
		returns: text("returns"),
		exportAs: saved.exportAs === "tool" ? "tool" : "none",
		runMode: saved.runMode === "frames" ? "frames" : "instant"
	};
}
function asRecord$3(value) {
	return typeof value === "object" && value !== null && !Array.isArray(value) ? value : null;
}
var FUNCTION_NAME_PATTERN = /^[A-Za-z0-9_-]{1,64}$/u;
var MAX_DESCRIPTION_LENGTH = 1024;
/**
* Reads every `define function` hat in the project. NAME, DESCRIPTION, and SCHEMA are part of the
* tool contract sent to the model before any script runs, so they must be literal text.
*/
function scanFunctionDefinitions(targets, hatOpcode, options = {}) {
	const scanned = [];
	const errors = [];
	for (const target of targets) {
		if (target.isOriginal === false) continue;
		const targetName = target.getName?.() ?? (target.isStage ? "Stage" : "sprite");
		const blocks = target.blocks._blocks;
		for (const block of Object.values(blocks)) {
			if (!isHat(block, hatOpcode)) continue;
			const where = `${targetName} (block ${block.id})`;
			try {
				scanned.push({
					definition: readDefinition(block, blocks, targetName, target, options),
					where
				});
			} catch (error) {
				errors.push(`${where}: ${error instanceof Error ? error.message : String(error)}`);
			}
		}
	}
	const functions = [];
	const globals = /* @__PURE__ */ new Map();
	for (const { definition, where } of scanned) {
		if (definition.scope !== "global" || definition.id !== void 0) continue;
		const previous = globals.get(definition.name);
		if (previous !== void 0) {
			errors.push(`${where}: function "${definition.name}" is already defined in ${previous}`);
			continue;
		}
		globals.set(definition.name, where);
		functions.push(definition);
	}
	const locals = /* @__PURE__ */ new Map();
	for (const { definition, where } of scanned) {
		if (definition.scope !== "sprite" || definition.id !== void 0) continue;
		const global = globals.get(definition.name);
		if (global !== void 0) {
			errors.push(`${where}: function "${definition.name}" is already defined for all sprites in ${global}`);
			continue;
		}
		const own = locals.get(definition.target) ?? /* @__PURE__ */ new Map();
		locals.set(definition.target, own);
		const previous = own.get(definition.name);
		if (previous !== void 0) {
			errors.push(`${where}: function "${definition.name}" is already defined in ${previous}`);
			continue;
		}
		own.set(definition.name, where);
		functions.push(definition);
	}
	const tools = new Set(functions.filter(({ exportAs }) => exportAs === "tool").map(({ name }) => name));
	for (const { definition, where } of scanned) {
		if (definition.id === void 0) continue;
		const { name, target, exportAs } = definition;
		if (functions.some((other) => other.target === target && other.name === name) || exportAs === "tool" && tools.has(name)) {
			errors.push(`${where}: function "${name}" is already defined`);
			continue;
		}
		if (exportAs === "tool") tools.add(name);
		functions.push(definition);
	}
	functions.sort((left, right) => left.name < right.name ? -1 : left.name > right.name ? 1 : 0);
	return {
		functions,
		errors
	};
}
/** True when both are the same sprite: the original, one of its clones, or the stage itself. */
function sameSprite(left, right) {
	return left === right || left.sprite !== void 0 && left.sprite === right.sprite;
}
/**
* Finds the function a call names. A caller's own sprite function runs as the caller (a clone runs it
* as itself, as with a custom block); a global function runs as the sprite or stage that defines it.
* Without a caller (a call from outside the project), only global functions are visible.
*/
function resolveFunction(functions, name, caller) {
	const key = readFunctionKey(name);
	if (key) {
		const found = functions.find(({ id }) => id === key.id);
		if (!found) return void 0;
		if (found.scope === "global") return {
			definition: found,
			runAs: found.target
		};
		return caller && sameSprite(found.target, caller) ? {
			definition: found,
			runAs: caller
		} : void 0;
	}
	if (caller) {
		const own = functions.find((definition) => definition.scope === "sprite" && definition.name === name && sameSprite(definition.target, caller));
		if (own) return {
			definition: own,
			runAs: caller
		};
	}
	const globals = functions.filter((definition) => definition.scope === "global" && definition.name === name);
	const global = globals.find(({ id, target }) => id === void 0 || caller && sameSprite(target, caller)) ?? (globals.length === 1 ? globals[0] : void 0);
	return global ? {
		definition: global,
		runAs: global.target
	} : void 0;
}
/** Functions a script of `caller` can call: its sprite's own functions, then the global ones. */
function visibleFunctions(functions, caller) {
	return functions.filter((definition) => definition.scope === "global" || caller !== void 0 && sameSprite(definition.target, caller));
}
function toFunctionTools(functions) {
	return functions.filter((definition) => definition.exportAs === "tool").map((definition) => ({
		type: "function",
		name: definition.name,
		description: definition.description,
		parameters: definition.parameters
	}));
}
function readDefinition(block, blocks, targetName, target, options) {
	const values = readHat(block, blocks);
	const name = values.name.trim();
	const stored = readDefinitionValues(block.mutation);
	const id = stored?.id;
	if (id !== void 0 && name === "") throw new Error("a function needs a name");
	if ((id === void 0 || stored?.exportAs === "tool") && !FUNCTION_NAME_PATTERN.test(name)) throw new Error("function name must be 1-64 letters, digits, \"_\" or \"-\"");
	const description = readHatText(block, blocks, "DESCRIPTION", "description").trim();
	if (description.length > 1024) throw new Error(`description must be at most ${MAX_DESCRIPTION_LENGTH} characters`);
	const parameters = parseSchema(readHatText(block, blocks, "SCHEMA", "schema"), "args schema", true, options);
	const returnsText = stored ? stored.returns : readOptionalLiteralInput(block, blocks, "RETURNS");
	const returns = returnsText === void 0 || returnsText.trim() === "" ? void 0 : parseSchema(returnsText, "returns schema", false, options);
	const exportAs = (stored?.exportAs ?? String(block.fields?.EXPORT?.value ?? "none")) === "tool" ? "tool" : "none";
	if (exportAs === "tool" && description.length === 0) throw new Error("a function exported as a tool needs a description");
	if (exportAs === "tool" && hasFunctionType(parameters)) throw new Error("a function exported as a tool cannot take a function as an argument");
	const { scope } = values;
	if (exportAs === "tool" && scope !== "global") throw new Error("a function exported as a tool must be for all sprites");
	return {
		...id === void 0 ? {} : { id },
		name,
		scope,
		description,
		parameters,
		...returns ? { returns } : {},
		exportAs,
		runMode: stored?.runMode ?? readRunMode(block),
		targetName,
		target,
		blockId: block.id
	};
}
function isHat(block, hatOpcode) {
	return block.topLevel !== false && (typeof hatOpcode === "string" ? block.opcode === hatOpcode : hatOpcode.includes(block.opcode));
}
/** A hat that shows its arguments keeps its values in the mutation; `define function` in its inputs. */
function readHatText(block, blocks, input, key) {
	return readDefinitionValues(block.mutation)?.[key] ?? readLiteralInput(block, blocks, input);
}
function readHat(block, blocks) {
	return {
		name: readHatText(block, blocks, "NAME", "name"),
		scope: readDefinitionValues(block.mutation)?.scope ?? readScope(block)
	};
}
/** RUN is a menu field, absent from hats saved before it existed. */
function readRunMode(block) {
	const value = block.fields?.RUN?.value;
	if (value === void 0 || value === null || value === "instant") return "instant";
	if (value === "frames") return "frames";
	throw new Error(`unknown run mode "${String(value)}"`);
}
/** SCOPE is a menu field. Hats saved before it existed have none and keep their global meaning. */
function readScope(block) {
	const value = block.fields?.SCOPE?.value;
	if (value === void 0 || value === null || value === "global") return "global";
	if (value === "sprite") return "sprite";
	throw new Error(`unknown function scope "${String(value)}"`);
}
/**
* SCHEMA and RETURNS hold either JSON Schema text or, when the consumer supports it, the name of a
* `define schema` hat. Text that is not JSON is treated as a name, so existing JSON projects are
* unaffected.
*/
function parseSchema(text, label, requireObjectType, options) {
	let value;
	try {
		value = JSON.parse(text);
	} catch {
		if (options.resolveSchema) return resolveNamed(text, label, requireObjectType, options.resolveSchema);
		throw new Error(`${label} must be valid JSON`);
	}
	if (typeof value !== "object" || value === null || Array.isArray(value)) throw new Error(`${label} must be a JSON object`);
	const schema = value;
	if (requireObjectType && schema.type !== "object") throw new Error("args schema must have \"type\": \"object\"");
	validateSchemaDefinition(schema, label);
	return schema;
}
function resolveNamed(text, label, requireObjectType, resolveSchema) {
	const schema = resolveSchema(text, label);
	if (requireObjectType && schema.type !== "object") throw new Error("args schema must have \"type\": \"object\"");
	validateSchemaDefinition(schema, label);
	return schema;
}
/**
* Functions without a name, written where they are used.
*
* The block holds the script of the function and reports a function value for it, like the `function`
* block does for a named one: `{"$function": "#<id>", "sprite": "Cat"}`. A name never contains `#`,
* so the two cannot be confused. The value stands for the block, not for a copy of its script: it is
* found again by the id it keeps (see `anonymous-id.ts`) on every call, and stops working when the block is deleted.
* What the script reads from the functions around it is in the value too; see `closures.ts`.
*/
var PREFIX = "#";
/** Stands in messages where another function has its name. */
var SHOWN_NAME = "anonymous function";
var anonymousFunctionId = (name) => name.startsWith(PREFIX) ? name.slice(1) : null;
/** What `$function` holds in the value of the function with this id. */
var anonymousReferenceName = (id) => PREFIX + id;
/** The arguments of the block, typed as `x, y`. */
function anonymousParameters(block, blocks) {
	const names = readLiteralInput(block, blocks, "PARAMETERS").split(/[,、，]/u).map((name) => name.trim()).filter((name) => name !== "");
	const repeated = names.find((name, index) => names.indexOf(name) !== index);
	if (repeated !== void 0) throw new Error(`An anonymous function has two arguments called ${repeated}.`);
	return names;
}
var nameOf = (target) => target.getName?.() ?? (target.isStage ? "Stage" : "sprite");
/** Throws when the arguments cannot be read. */
function readAnonymousFunction(target, block) {
	const blocks = target.blocks._blocks;
	return {
		name: SHOWN_NAME,
		scope: "sprite",
		description: "",
		parameters: {
			type: "object",
			properties: Object.fromEntries(anonymousParameters(block, blocks).map((name) => [name, {}]))
		},
		exportAs: "none",
		runMode: "instant",
		targetName: nameOf(target),
		target,
		blockId: block.id,
		anonymous: {
			id: anonymousFunctionIdOf(block, target.blocks),
			firstBlockId: block.inputs?.["SUBSTACK"]?.block ?? null
		}
	};
}
/**
* Finds the function by its value. Any sprite that was given the value can call it. It runs as the sprite
* that holds the block, or as the caller when that is a clone of the same sprite.
*/
function resolveAnonymousFunction(targets, opcode, id, sprite, caller) {
	for (const target of targets) {
		if (target.isOriginal === false) continue;
		if (sprite !== void 0 && nameOf(target) !== sprite) continue;
		const block = findAnonymousFunction(id, target.blocks, opcode);
		if (!block) continue;
		return {
			definition: readAnonymousFunction(target, block),
			runAs: caller && sameSprite(target, caller) ? caller : target
		};
	}
}
/**
* Lowers `define schema` block stacks into the canonical JSON Schema objects consumed by
* `validateAgainstSchema`.
*
* The builder is declarative: it reads literal block fields before any script runs and never
* executes the blocks it reads. Every schema it produces is checked with `validateSchemaDefinition`,
* so a block-built schema and a hand-written JSON one go through one validator and one diagnostic
* format.
*/
var SCHEMA_NAME_PATTERN = /^[A-Za-z0-9_.-]{1,128}$/u;
/** Complete SemVer, as the named-data schema identity contract requires. */
var SCHEMA_VERSION_PATTERN = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/u;
var PROPERTY_TYPES = {
	string: () => ({ type: "string" }),
	number: () => ({ type: "number" }),
	integer: () => ({ type: "integer" }),
	boolean: () => ({ type: "boolean" }),
	null: () => ({ type: "null" }),
	object: () => ({ type: "object" }),
	array: () => ({ type: "array" }),
	"array of string": () => ({
		type: "array",
		items: { type: "string" }
	}),
	"array of number": () => ({
		type: "array",
		items: { type: "number" }
	}),
	"array of integer": () => ({
		type: "array",
		items: { type: "integer" }
	}),
	"array of boolean": () => ({
		type: "array",
		items: { type: "boolean" }
	}),
	"array of object": () => ({
		type: "array",
		items: { type: "object" }
	})
};
var CONSTRAINT_KEYWORDS = /* @__PURE__ */ new Set([
	"minimum",
	"maximum",
	"minLength",
	"maxLength",
	"minItems",
	"maxItems"
]);
/** Keywords that describe the array itself rather than each of its items. */
var ARRAY_LEVEL_KEYWORDS = /* @__PURE__ */ new Set(["minItems", "maxItems"]);
/**
* Reads every `define schema` hat in the project and lowers it to a canonical JSON Schema.
* A hat that cannot be read is reported in `errors` and left out of `schemas`.
*/
function scanSchemaDefinitions(targets, opcodes) {
	const drafts = [];
	const errors = [];
	const seen = /* @__PURE__ */ new Map();
	for (const target of targets) {
		if (target.isOriginal === false) continue;
		const targetName = target.getName?.() ?? (target.isStage ? "Stage" : "sprite");
		const blocks = target.blocks._blocks;
		for (const block of Object.values(blocks)) {
			if (block.opcode !== opcodes.hat || block.topLevel === false) continue;
			const where = `${targetName} (block ${block.id})`;
			try {
				const draft = readDraft(block, blocks, opcodes, targetName);
				const key = `${draft.name}@${draft.version}`;
				const previous = seen.get(key);
				if (previous !== void 0) throw new Error(`schema "${key}" is already defined in ${previous}`);
				seen.set(key, where);
				drafts.push(draft);
			} catch (error) {
				errors.push(`${where}: ${messageOf$1$1(error)}`);
			}
		}
	}
	const byKey = new Map(drafts.map((draft) => [`${draft.name}@${draft.version}`, draft]));
	const schemas = [];
	for (const draft of drafts) try {
		const schema = lowerDraft(draft, byKey, []);
		validateSchemaDefinition(schema, `schema ${draft.name}`);
		schemas.push({
			name: draft.name,
			version: draft.version,
			schema,
			targetName: draft.targetName,
			blockId: draft.blockId
		});
	} catch (error) {
		errors.push(`${draft.targetName} (block ${draft.blockId}): ${messageOf$1$1(error)}`);
	}
	schemas.sort((left, right) => compare(`${left.name}@${left.version}`, `${right.name}@${right.version}`));
	return {
		schemas,
		errors
	};
}
/** Parses `Name` or `Name@1.2.3`. */
function parseSchemaReference(text, label) {
	const trimmed = text.trim();
	const at = trimmed.lastIndexOf("@");
	const name = at > 0 ? trimmed.slice(0, at) : trimmed;
	const version = at > 0 ? trimmed.slice(at + 1) : void 0;
	if (!SCHEMA_NAME_PATTERN.test(name)) throw new Error(`${label} must be 1-128 letters, digits, ".", "_" or "-"`);
	if (version !== void 0 && !SCHEMA_VERSION_PATTERN.test(version)) throw new Error(`${label} version "${version}" must be a complete SemVer value such as 1.0.0`);
	return version === void 0 ? { name } : {
		name,
		version
	};
}
/**
* Resolves a `Name` or `Name@1.2.3` reference against scanned schemas. An unknown name or version
* fails; a name with several versions and no pinned version is ambiguous rather than guessed.
*/
function resolveSchemaReference(schemas, text, label) {
	const reference = parseSchemaReference(text, label);
	const matches = schemas.filter((candidate) => candidate.name === reference.name);
	if (matches.length === 0) throw new Error(`${label} refers to unknown schema "${reference.name}"`);
	if (reference.version !== void 0) {
		const exact = matches.find((candidate) => candidate.version === reference.version);
		if (!exact) {
			const available = matches.map((candidate) => candidate.version).join(", ");
			throw new Error(`${label} refers to unknown version "${reference.version}" of schema "${reference.name}" (defined: ${available})`);
		}
		return exact.schema;
	}
	if (matches.length > 1) {
		const available = matches.map((candidate) => candidate.version).join(", ");
		throw new Error(`${label} refers to schema "${reference.name}", which has several versions (${available}); pin one as "${reference.name}@${matches[0]?.version}"`);
	}
	return matches[0].schema;
}
function readDraft(hat, blocks, opcodes, targetName) {
	const name = readLiteralInput(hat, blocks, "NAME").trim();
	if (!SCHEMA_NAME_PATTERN.test(name)) throw new Error("schema name must be 1-128 letters, digits, \".\", \"_\" or \"-\"");
	const version = readLiteralInput(hat, blocks, "VERSION").trim();
	if (!SCHEMA_VERSION_PATTERN.test(version)) throw new Error(`schema version "${version}" must be a complete SemVer value such as 1.0.0`);
	const draft = {
		name,
		version,
		properties: [],
		targetName,
		blockId: hat.id
	};
	const declared = /* @__PURE__ */ new Set();
	for (const block of stackBelow(hat, blocks)) if (block.opcode === opcodes.property) draft.properties.push(readProperty(block, blocks, declared));
	else if (block.opcode === opcodes.propertySchema || block.opcode === opcodes.propertyArraySchema) draft.properties.push(readReferenceProperty(block, blocks, declared, block.opcode === opcodes.propertyArraySchema));
	else if (block.opcode === opcodes.propertyFunction) draft.properties.push(readFunctionProperty(block, blocks, declared));
	else if (block.opcode === opcodes.constraint) applyConstraint(block, blocks, draft);
	else if (block.opcode === opcodes.allowedValues) applyAllowedValues(block, blocks, draft);
	else if (block.opcode === opcodes.additionalProperties) {
		if (draft.additionalProperties !== void 0) throw new Error("\"allow undeclared properties\" is used more than once in this schema");
		draft.additionalProperties = readMenuField(block, "ALLOW") === "yes";
	} else throw new Error(`${block.opcode} cannot be used inside a "define schema" stack`);
	return draft;
}
function readProperty(block, blocks, declared) {
	const name = readPropertyName(block, blocks, declared);
	const typeName = readMenuField(block, "TYPE");
	const build = PROPERTY_TYPES[typeName];
	if (!build) throw new Error(`property "${name}" has unsupported type "${typeName}"`);
	return {
		name,
		required: readPresence(block),
		schema: build()
	};
}
function readReferenceProperty(block, blocks, declared, asArray) {
	const name = readPropertyName(block, blocks, declared);
	const reference = parseSchemaReference(readLiteralInput(block, blocks, "SCHEMA"), `property "${name}" schema`);
	return {
		name,
		required: readPresence(block),
		reference,
		referenceIsArray: asArray
	};
}
function readFunctionProperty(block, blocks, declared) {
	const name = readPropertyName(block, blocks, declared);
	const read = (text, label) => {
		if (text === "any") return { schema: {} };
		const build = Object.hasOwn(PROPERTY_TYPES, text) ? PROPERTY_TYPES[text] : void 0;
		return build ? { schema: build() } : { reference: parseSchemaReference(text, `${label} of function property "${name}"`) };
	};
	const args = readLiteralInput(block, blocks, "ARGS").trim();
	const returns = readLiteralInput(block, blocks, "RETURNS").trim();
	return {
		name,
		required: readPresence(block),
		signature: {
			args: args === "" ? [] : args.split(",").map((text, index) => read(text.trim(), `argument ${index + 1}`)),
			...returns === "" ? {} : { returns: read(returns, "the result") }
		}
	};
}
function readPropertyName(block, blocks, declared) {
	const name = readLiteralInput(block, blocks, "NAME").trim();
	if (name.length === 0) throw new Error("a property needs a name");
	if (declared.has(name)) throw new Error(`property "${name}" is declared more than once`);
	declared.add(name);
	return name;
}
function readPresence(block) {
	return readMenuField(block, "PRESENCE") === "required";
}
function applyConstraint(block, blocks, draft) {
	const keyword = readMenuField(block, "KEYWORD");
	if (!CONSTRAINT_KEYWORDS.has(keyword)) throw new Error(`unsupported limit "${keyword}"`);
	const target = constraintTarget(draft, `limit "${keyword}"`, keyword);
	const raw = readLiteralInput(block, blocks, "VALUE").trim();
	const value = Number(raw);
	if (raw.length === 0 || !Number.isFinite(value)) throw new Error(`limit "${keyword}" needs a number, not "${raw}"`);
	if (target[keyword] !== void 0) throw new Error(`limit "${keyword}" is set more than once on property "${lastProperty(draft).name}"`);
	target[keyword] = value;
}
function applyAllowedValues(block, blocks, draft) {
	const target = constraintTarget(draft, "\"allowed values\"", "enum");
	const property = lastProperty(draft);
	if (target.enum !== void 0) throw new Error(`"allowed values" is set more than once on property "${property.name}"`);
	const values = parseAllowedValues(readLiteralInput(block, blocks, "VALUES"), property.name);
	const type = target.type;
	if (type !== void 0) {
		for (const value of values) if (validateAgainstSchema(value, { type }).length > 0) throw new Error(`allowed value ${JSON.stringify(value)} does not match the declared type of property "${property.name}"`);
	}
	target.enum = values;
}
/**
* Where a limit or an allowed-values list belongs. For an array property the item keywords describe
* each item, while `minItems`/`maxItems` describe the array.
*/
function constraintTarget(draft, label, keyword) {
	const property = lastProperty(draft, label);
	if (!property.schema) throw new Error(`${label} cannot be used on property "${property.name}", which ${property.signature ? "holds a function" : "uses another schema"}`);
	if (!(property.schema.type === "array")) {
		if (ARRAY_LEVEL_KEYWORDS.has(keyword)) throw new Error(`${label} can only be used on an array property, not "${property.name}"`);
		return property.schema;
	}
	if (ARRAY_LEVEL_KEYWORDS.has(keyword)) return property.schema;
	const items = property.schema.items;
	if (items === void 0 || typeof items !== "object" || items === null || Array.isArray(items)) throw new Error(`${label} needs property "${property.name}" to declare an item type, such as "array of number"`);
	return items;
}
function lastProperty(draft, label = "this block") {
	const property = draft.properties.at(-1);
	if (!property) throw new Error(`${label} must come after a property block`);
	return property;
}
/** JSON array text, or a comma-separated list of strings. */
function parseAllowedValues(text, propertyName) {
	const trimmed = text.trim();
	if (trimmed.length === 0) throw new Error(`"allowed values" for property "${propertyName}" is empty`);
	if (trimmed.startsWith("[")) {
		let parsed;
		try {
			parsed = JSON.parse(trimmed);
		} catch {
			throw new Error(`"allowed values" for property "${propertyName}" must be valid JSON`);
		}
		if (!Array.isArray(parsed) || parsed.length === 0) throw new Error(`"allowed values" for property "${propertyName}" must be a non-empty JSON array`);
		return parsed;
	}
	const values = trimmed.split(",").map((value) => value.trim()).filter((value) => value.length > 0);
	if (values.length === 0) throw new Error(`"allowed values" for property "${propertyName}" is empty`);
	return values;
}
function lowerDraft(draft, byKey, stack) {
	const key = `${draft.name}@${draft.version}`;
	if (stack.includes(key)) throw new Error(`schema reference cycle: ${[...stack, key].join(" -> ")}`);
	if (stack.length >= 16) throw new Error(`schema references nest deeper than 16 levels`);
	const nextStack = [...stack, key];
	const properties = {};
	const required = [];
	for (const property of draft.properties) {
		if (property.signature) {
			const { args, returns } = property.signature;
			const lower = (type) => "schema" in type ? type.schema : lowerReference({
				...property,
				...type
			}, draft, byKey, nextStack);
			properties[property.name] = {
				type: "object",
				properties: {
					$function: { type: "string" },
					sprite: { type: "string" }
				},
				required: ["$function"],
				[FUNCTION_TYPE_KEYWORD]: {
					args: args.map(lower),
					...returns ? { returns: lower(returns) } : {}
				}
			};
		} else properties[property.name] = property.reference ? lowerReference(property, draft, byKey, nextStack) : property.schema;
		if (property.required) required.push(property.name);
	}
	return {
		type: "object",
		properties,
		...required.length > 0 ? { required } : {},
		...draft.additionalProperties === void 0 ? {} : { additionalProperties: draft.additionalProperties }
	};
}
function lowerReference(property, draft, byKey, stack) {
	const reference = property.reference;
	const lowered = lowerDraft(findDraft(byKey, reference, `property "${property.name}" of schema ${draft.name}`), byKey, stack);
	return property.referenceIsArray ? {
		type: "array",
		items: lowered
	} : lowered;
}
function findDraft(byKey, reference, label) {
	if (reference.version !== void 0) {
		const exact = byKey.get(`${reference.name}@${reference.version}`);
		if (!exact) throw new Error(`${label} refers to unknown schema "${reference.name}@${reference.version}"`);
		return exact;
	}
	const matches = [...byKey.values()].filter((candidate) => candidate.name === reference.name);
	if (matches.length === 0) throw new Error(`${label} refers to unknown schema "${reference.name}"`);
	if (matches.length > 1) {
		const available = matches.map((candidate) => candidate.version).join(", ");
		throw new Error(`${label} refers to schema "${reference.name}", which has several versions (${available}); pin one as "${reference.name}@${matches[0]?.version}"`);
	}
	return matches[0];
}
function compare(left, right) {
	return left < right ? -1 : left > right ? 1 : 0;
}
function messageOf$1$1(error) {
	return error instanceof Error ? error.message : String(error);
}
/**
* Keeps what the `define function` and `define schema` hats of the project say, so that a call does not
* read every block again.
*
* What is kept is used only while the project is known to be unchanged. Before each use, the sprites are
* compared with the ones that were read: which they are, their order and names, their block tables, and the
* version of each table. The VM replaces `blocks._cache.scripts` with a new object at every change of a
* block (`Blocks.resetCache`), at once, and also where it reports no change; that object is the version.
* The comparison takes time for each sprite and clone, and none for blocks.
*
* `PROJECT_CHANGED` alone is not enough: the VM adds a duplicated sprite, and the sprites of a project
* being loaded, without it. It is still followed, because the VM reports a changed field before it resets
* its cache, and for tools that write a block themselves and then only report it.
*
* Where block tables have no version, nothing is kept.
*/
var CHANGE_EVENTS = [
	"PROJECT_CHANGED",
	"PROJECT_LOADED",
	"RUNTIME_DISPOSED"
];
var DefinitionCatalog = class {
	constructor(runtime, hatOpcodes, schemaOpcodes) {
		this.runtime = runtime;
		this.hatOpcodes = hatOpcodes;
		this.schemaOpcodes = schemaOpcodes;
		this.kept = null;
		this.forget = () => {
			this.kept = null;
		};
		for (const event of CHANGE_EVENTS) if (runtime.prependListener) runtime.prependListener(event, this.forget);
		else runtime.on(event, this.forget);
	}
	/** The definitions of the project as it is now. */
	current() {
		if (this.kept && isUnchanged(this.kept.from, this.runtime.targets)) return this.kept.definitions;
		const from = readTargets(this.runtime.targets);
		const definitions = this.read();
		this.kept = from && {
			definitions,
			from
		};
		return definitions;
	}
	release() {
		for (const event of CHANGE_EVENTS) this.runtime.off?.(event, this.forget);
		this.forget();
	}
	read() {
		const { targets } = this.runtime;
		const schemas = this.schemaOpcodes ? scanSchemaDefinitions(targets, this.schemaOpcodes) : {
			schemas: [],
			errors: []
		};
		const functions = scanFunctionDefinitions(targets, this.hatOpcodes, this.schemaOpcodes ? { resolveSchema: (reference, label) => resolveSchemaReference(schemas.schemas, reference, label) } : {});
		const byName = /* @__PURE__ */ new Map();
		const byId = /* @__PURE__ */ new Map();
		for (const definition of functions.functions) {
			if (definition.id !== void 0 && !byId.has(definition.id)) byId.set(definition.id, definition);
			const named = byName.get(definition.name);
			if (named) named.push(definition);
			else byName.set(definition.name, [definition]);
		}
		return {
			functions,
			schemas,
			byName,
			byId
		};
	}
};
/** What to compare later, or null when a block table has no version. Clones share the blocks of their sprite. */
function readTargets(targets) {
	const read = [];
	for (const target of targets) {
		if (target.isOriginal === false) continue;
		const version = target.blocks._cache?.scripts;
		if (!version) return null;
		read.push({
			target,
			name: target.getName?.(),
			blocks: target.blocks._blocks,
			version
		});
	}
	return read;
}
function isUnchanged(read, targets) {
	let index = 0;
	for (const target of targets) {
		if (target.isOriginal === false) continue;
		const before = read[index++];
		if (before?.target !== target || before.version !== target.blocks._cache?.scripts || before.blocks !== target.blocks._blocks || before.name !== target.getName?.()) return false;
	}
	return index === read.length;
}
/** What a call rejects with. */
var CallFailure = class extends Error {
	constructor(code, message, options) {
		super(message, options);
		this.code = code;
		this.name = "CallFailure";
	}
};
var WATCHED_BLOCKS_PORT = Symbol.for("@kubohiroya/turbowarp-named-functions/watched-blocks/v1");
function areWatched(runtime, blocks) {
	return runtime[WATCHED_BLOCKS_PORT]?.watches(blocks) === true;
}
/**
* Whether the host keeps a new thread of a function in the interpreter on purpose. One that cannot use the port turns
* the compiler off only while the VM starts the thread: the setting says on, and yet the VM has not tried.
*/
function mustInterpret(runtime, thread) {
	if (runtime.compilerOptions?.enabled === true && thread.isCompiled === false && !thread.triedToCompile) return true;
	const blocks = thread.blockContainer ?? thread.target?.blocks;
	return blocks !== void 0 && areWatched(runtime, blocks);
}
/** `Thread.STATUS_RUNNING` of the VM. */
var RUNNING = 0;
/** The VM sees a settled promise after a few microtasks: one for each promise that wraps the first. */
var MICROTASKS_TO_WAKE = 10;
function outcomeToPromise(outcome) {
	if (outcome.state === "fulfilled") return Promise.resolve(outcome.value);
	if (outcome.state === "rejected") return Promise.reject(outcome.error);
	return outcome.promise;
}
var FunctionDispatcher = class {
	constructor(runtime, options = {}) {
		this.runtime = runtime;
		this.options = options;
		this.running = /* @__PURE__ */ new Set();
		this.nextFrame = [];
		this.frame = 0;
		this.byThread = /* @__PURE__ */ new Map();
		this.interpretedCallers = 0;
		this.callsOnStack = 0;
		this.resumable = [];
		this.resuming = false;
		this.onAfterExecute = () => this.afterStep();
		this.onStopAll = () => this.cancelAll("The project was stopped.");
		this.timeoutMs = options.timeoutMs;
		this.setTimer = options.setTimer ?? ((callback, ms) => setTimeout(callback, ms));
		this.clearTimer = options.clearTimer ?? ((handle) => clearTimeout(handle));
		this.now = options.now ?? (() => performance.now());
		const port = runtime.getThreadExecutionPort?.();
		this.port = port?.version === 1 ? port : null;
		runtime.on("AFTER_EXECUTE", this.onAfterExecute);
		runtime.on("PROJECT_STOP_ALL", this.onStopAll);
	}
	/** True when calls can run inside the calling block. */
	get runsSynchronously() {
		return this.port !== null;
	}
	/** Whether the thread runs a function. */
	runsFunction(thread) {
		return thread !== void 0 && this.byThread.has(thread);
	}
	/**
	* Starts a function and reports right away whether it already settled. With the port, a function that
	* does not wait settles before this returns, unless it runs `frames` or neither it nor its caller is
	* compiled.
	*/
	invokeNow(request) {
		const { caller } = request;
		const outer = caller && this.byThread.get(caller);
		const depthInFrame = outer?.frame === this.frame ? outer.depthInFrame + 1 : 1;
		const invocation = this.createInvocation(request, depthInFrame);
		invocation.promise.catch(() => void 0);
		this.running.add(invocation);
		this.watchSignal(invocation);
		const runsInsideCall = this.port !== null && request.runMode !== "frames" && this.callsOnStack < 128;
		if (!runsInsideCall && depthInFrame > 50) this.nextFrame.push({
			invocation,
			request
		});
		else this.run(invocation, request, runsInsideCall);
		if (invocation.outcome) return invocation.outcome;
		this.armTimer(invocation);
		invocation.waitingCaller = caller;
		return {
			state: "pending",
			promise: invocation.promise
		};
	}
	/** Hat predicate: true only for a script that a call started. The thread is bound before its hat runs. */
	matchHat(name, thread) {
		return thread !== void 0 && this.byThread.get(thread)?.name === name.trim();
	}
	argumentsFor(thread) {
		const invocation = thread ? this.byThread.get(thread) : void 0;
		if (!invocation) throw new Error("This block can only be used inside a running function.");
		return invocation.args;
	}
	/** What the running function kept from the script that made it, if anything. */
	capturedFor(thread) {
		return thread && this.byThread.get(thread)?.captured;
	}
	returnFrom(thread, value) {
		const invocation = thread ? this.byThread.get(thread) : void 0;
		if (!invocation) throw new Error("return can only be used inside a running function.");
		this.settleWithValue(invocation, value);
	}
	cancelAll(reason) {
		this.nextFrame = [];
		for (const invocation of [...this.running]) this.settle(invocation, new CallFailure("CANCELLED", reason));
	}
	watchSignal(invocation) {
		const { signal } = invocation;
		if (!signal) return;
		invocation.onAbort = () => this.interrupt(invocation);
		signal.addEventListener("abort", invocation.onAbort);
	}
	/** Stops a call with the calls that its function waits for. Those it only started go on. */
	interrupt(invocation, reason = stopped(invocation)) {
		this.settle(invocation, reason);
		const stack = invocation.thread ? [invocation.thread] : [];
		if (stack.length === 0) return;
		const waiting = /* @__PURE__ */ new Map();
		for (const other of this.running) {
			if (!other.blockedCaller) continue;
			const calls = waiting.get(other.blockedCaller);
			if (calls) calls.push(other);
			else waiting.set(other.blockedCaller, [other]);
		}
		for (let thread = stack.pop(); thread; thread = stack.pop()) {
			if (!thread.isKilled) this.runtime._stopThread?.(thread);
			for (const other of waiting.get(thread) ?? []) {
				this.settle(other, stopped(other));
				if (other.thread) stack.push(other.thread);
			}
		}
	}
	/** A block threw. The sequencer would run it again in every frame, so the script is stopped. */
	fail(invocation, error) {
		const message = error instanceof Error ? error.message : String(error);
		this.interrupt(invocation, new CallFailure("CALL_FAILED", message, { cause: error }));
	}
	/** The script is over, and no `return` has settled the call. */
	endWithoutReturn(invocation) {
		const { thread } = invocation;
		const isDeleted = () => thread?.target && thread.topBlock !== void 0 && !thread.target.blocks._blocks[thread.topBlock];
		if (thread?.isKilled || isDeleted()) this.settle(invocation, stopped(invocation));
		else this.settleWithValue(invocation, null);
	}
	get pendingCount() {
		return this.running.size;
	}
	release() {
		this.cancelAll("Named functions were released.");
		this.runtime.off?.("AFTER_EXECUTE", this.onAfterExecute);
		this.runtime.off?.("PROJECT_STOP_ALL", this.onStopAll);
	}
	run(invocation, request, insideCall) {
		try {
			const thread = this.startThread(this.port, request.script, request.anonymous === true);
			invocation.thread = thread;
			this.byThread.set(thread, invocation);
			request.onThread?.(thread);
			if (this.port && insideCall && this.runInsideCall(this.port, thread, request.caller) === "done") this.endWithoutReturn(invocation);
		} catch (error) {
			this.fail(invocation, error);
		}
	}
	startThread(port, { blockId, target }, anonymous) {
		if (port && !anonymous) return port.startScript(blockId, target);
		const thread = this.runtime._pushThread?.(blockId, target);
		if (!thread) throw new Error("This runtime cannot run a function.");
		return thread;
	}
	/** Runs the thread now, or returns null and leaves it to the sequencer when running it now is unsafe. */
	runInsideCall(port, thread, caller) {
		if (this.options.compileFunctions !== false && thread.isCompiled === false && !thread.triedToCompile && !mustInterpret(this.runtime, thread)) thread.tryCompile?.();
		const interpretedCaller = caller?.isCompiled === false;
		if (thread.isCompiled !== true && (interpretedCaller || this.interpretedCallers > 0)) return null;
		return this.runOnStack(port, thread, interpretedCaller);
	}
	runOnStack(port, thread, interpretedCaller) {
		this.callsOnStack += 1;
		if (interpretedCaller) this.interpretedCallers += 1;
		try {
			return port.runNow(thread);
		} finally {
			this.callsOnStack -= 1;
			if (interpretedCaller) this.interpretedCallers -= 1;
		}
	}
	/** Lets the function that waited for this call go on, unless it is drawn frame by frame. */
	wakeCaller({ waitingCaller }) {
		if (!this.port || !waitingCaller || this.byThread.get(waitingCaller)?.runMode !== "instant") return;
		if (waitingCaller.status === RUNNING) return;
		this.resumable.push(waitingCaller);
		if (!this.resuming) this.resumeCallers(this.port);
	}
	/**
	* Runs in microtasks, so never inside a block or the sequencer. A function that is not ready, or that the
	* time does not reach, is left to the sequencer, which goes on with it in the next frame.
	*/
	async resumeCallers(port) {
		this.resuming = true;
		const start = this.now();
		for (let thread = this.resumable.shift(); thread; thread = this.resumable.shift()) {
			for (let i = 0; i < MICROTASKS_TO_WAKE && thread.status !== RUNNING; i++) await Promise.resolve();
			const invocation = this.byThread.get(thread);
			if (!invocation || thread.status !== RUNNING || !this.runtime.threads.includes(thread) || this.runtime.blockExecutionObserver?.paused || this.now() - start >= 20) continue;
			try {
				if (this.runOnStack(port, thread, false) === "done") this.endWithoutReturn(invocation);
			} catch (error) {
				this.fail(invocation, error);
			}
		}
		this.resuming = false;
	}
	createInvocation(request, depthInFrame) {
		let resolve = () => void 0;
		let reject = () => void 0;
		const promise = new Promise((resolvePromise, rejectPromise) => {
			resolve = resolvePromise;
			reject = rejectPromise;
		});
		return {
			name: request.name,
			args: request.args,
			captured: request.captured,
			...request.returnSchema === void 0 ? {} : { returnSchema: request.returnSchema },
			...request.checkReturn ? { checkReturn: request.checkReturn } : {},
			waitingCaller: void 0,
			blockedCaller: request.background ? void 0 : request.caller,
			owner: request.background ? void 0 : request.owner,
			signal: request.signal,
			onAbort: void 0,
			runMode: request.runMode ?? "instant",
			promise,
			resolve,
			reject,
			thread: null,
			frame: this.frame,
			depthInFrame,
			timer: null,
			settled: false,
			outcome: null
		};
	}
	armTimer(invocation) {
		if (this.timeoutMs === void 0) return;
		invocation.timer = this.setTimer(() => this.interrupt(invocation, new CallFailure("TIMEOUT", `Function ${invocation.name} timed out.`)), this.timeoutMs);
	}
	afterStep() {
		this.frame += 1;
		if (this.running.size === 0) return;
		const alive = new Set(this.runtime.threads);
		let targets;
		for (const invocation of [...this.running]) {
			const { owner, settled, thread } = invocation;
			if (settled) continue;
			if (owner && !(targets ?? (targets = new Set(this.runtime.targets))).has(owner)) this.interrupt(invocation);
			else if (thread && !alive.has(thread)) this.endWithoutReturn(invocation);
		}
		const waiting = this.nextFrame;
		this.nextFrame = [];
		for (const { invocation, request } of waiting) {
			if (invocation.settled) continue;
			invocation.frame = this.frame;
			invocation.depthInFrame = 1;
			this.run(invocation, request, false);
		}
	}
	settle(invocation, error, value) {
		if (invocation.settled) return;
		invocation.settled = true;
		if (invocation.timer !== null) this.clearTimer(invocation.timer);
		if (invocation.onAbort) invocation.signal?.removeEventListener("abort", invocation.onAbort);
		this.running.delete(invocation);
		if (invocation.thread) this.byThread.delete(invocation.thread);
		if (error) {
			invocation.outcome = {
				state: "rejected",
				error
			};
			invocation.reject(error);
		} else {
			invocation.outcome = {
				state: "fulfilled",
				value
			};
			invocation.resolve(value);
		}
		this.wakeCaller(invocation);
	}
	settleWithValue(invocation, value) {
		if (invocation.returnSchema !== void 0) {
			const errors = validateAgainstSchema(value, invocation.returnSchema);
			if (errors.length === 0) errors.push(...invocation.checkReturn?.(value) ?? []);
			if (errors.length > 0) {
				this.settle(invocation, new CallFailure("INVALID_RETURN", `Invalid return value for ${invocation.name}: ${errors.join("; ")}`));
				return;
			}
		}
		this.settle(invocation, null, value);
	}
};
var stopped = ({ name }) => new CallFailure("CANCELLED", `Function ${name} was stopped.`);
/**
* Composition API: named functions without TurboWarp block definitions.
*
* A consumer extension owns its `define function` hat (and its opcode) and forwards the hat
* predicate and the argument/return blocks here. Importing this module does not register a
* TurboWarp extension and does not touch the `Scratch` global.
*/
function createNamedFunctions(options) {
	return new NamedFunctionsImpl(options);
}
var NamedFunctionsImpl = class {
	constructor(options) {
		this.options = options;
		this.promises = /* @__PURE__ */ new Map();
		this.waiting = [];
		this.inFlight = 0;
		this.nextPromiseId = 1;
		this.forgetPromises = () => this.promises.clear();
		this.maxInFlight = Math.max(1, options.maxInFlight ?? 8);
		this.maxRetained = Math.max(1, options.maxRetainedPromises ?? 256);
		const hatOpcodes = [options.functionHatOpcode, ...options.functionHatWithArgumentsOpcode ? [options.functionHatWithArgumentsOpcode] : []];
		this.catalog = new DefinitionCatalog(options.runtime, hatOpcodes, options.schemaBlockOpcodes);
		const dispatcherOptions = {
			...options.compileFunctions === void 0 ? {} : { compileFunctions: options.compileFunctions },
			...options.timeoutMs === void 0 ? {} : { timeoutMs: options.timeoutMs },
			...options.setTimer ? { setTimer: options.setTimer } : {},
			...options.clearTimer ? { clearTimer: options.clearTimer } : {}
		};
		this.dispatcher = new FunctionDispatcher(options.runtime, dispatcherOptions);
		options.runtime.on("PROJECT_STOP_ALL", this.forgetPromises);
	}
	scan() {
		const { functions, errors } = this.catalog.current().functions;
		return {
			functions: functions.map(copyDefinition),
			errors: [...errors]
		};
	}
	schemas() {
		const { schemas, errors } = this.catalog.current().schemas;
		return {
			schemas: schemas.map((entry) => ({
				...entry,
				schema: structuredClone(entry.schema)
			})),
			errors: [...errors]
		};
	}
	tools() {
		const { functions, schemas } = this.catalog.current();
		const errors = [...schemas.errors, ...functions.errors];
		if (errors.length > 0) throw new Error(`Invalid function definitions: ${errors.join("; ")}`);
		return toFunctionTools(functions.functions.map(copyDefinition));
	}
	isDefined(name, caller) {
		try {
			return this.find(name, caller) !== void 0;
		} catch {
			return false;
		}
	}
	resolve(callee, caller) {
		const resolved = this.find(callee, caller);
		return resolved && {
			...resolved,
			definition: copyDefinition(resolved.definition)
		};
	}
	reference(name, caller) {
		const functions = this.named(name);
		const resolved = resolveCallee(functions, name, caller);
		if (!resolved) throw new Error(unknownFunctionMessage(functions, name, caller));
		return toFunctionRef(resolved.definition);
	}
	anonymousReference(blockId, target, captured) {
		const block = target.blocks._blocks[blockId];
		if (!block || block.opcode !== this.options.anonymousFunctionOpcode) throw new Error("This block is not an anonymous function.");
		return {
			...toFunctionRef(readAnonymousFunction(target, block)),
			...captured ? { with: captured } : {}
		};
	}
	visible(caller) {
		const functions = visibleFunctions(this.catalog.current().functions.functions, caller).map(copyDefinition);
		return [...functions.filter((definition) => definition.scope === "sprite"), ...functions.filter((definition) => definition.scope === "global")];
	}
	get runsSynchronously() {
		return this.dispatcher.runsSynchronously;
	}
	call(callee, args, options = {}) {
		return outcomeToPromise(this.callNow(callee, args, options));
	}
	callNow(given, givenArgs, options = {}) {
		return this.invoke(given, givenArgs, options, false);
	}
	/** `background` is for a script that goes on without the result. */
	invoke(given, givenArgs, options, background) {
		if (options.signal?.aborted) return rejected("The call was stopped before it began.", "CANCELLED");
		const ref = readFunctionRef(given);
		const callee = ref ?? given;
		const caller = options.caller ? options.caller.target : options.target;
		let resolved;
		try {
			resolved = this.find(callee, caller);
		} catch (error) {
			return rejected(messageOf$2(error), "NOT_FOUND");
		}
		if (!resolved) {
			const named = this.named(callee);
			return rejected(unknownFunctionMessage(named, callee, caller), unknownFunctionProblem(named, callee, caller));
		}
		const { definition, runAs } = resolved;
		const { name } = definition;
		if (options.exportedOnly && definition.exportAs !== "tool") return rejected(`Function ${name} is not exported as a tool.`, "OUT_OF_SCOPE");
		const args = namedArguments(givenArgs, definition);
		const checkFunctions = (value, schema) => hasFunctionType(schema) ? checkFunctionValues(value, schema, (ref) => this.find(ref, runAs)?.definition ?? unknownFunctionMessage(this.named(ref), ref, runAs)) : [];
		const errors = validateAgainstSchema(args, definition.parameters);
		if (errors.length === 0) errors.push(...checkFunctions(args, definition.parameters));
		if (errors.length > 0) return rejected(`Invalid arguments for ${name}: ${errors.join("; ")}`, "INVALID_ARGUMENTS");
		const { anonymous } = definition;
		if (anonymous && anonymous.firstBlockId === null) return {
			state: "fulfilled",
			value: null
		};
		return this.dispatcher.invokeNow({
			name,
			anonymous: anonymous !== void 0,
			args,
			captured: ref?.with,
			caller: options.caller,
			returnSchema: definition.returns,
			checkReturn: (value) => checkFunctions(value, definition.returns ?? {}),
			script: {
				target: runAs,
				blockId: anonymous?.firstBlockId ?? definition.blockId
			},
			runMode: definition.runMode,
			onThread: options.onThread,
			owner: caller,
			signal: options.signal,
			background
		});
	}
	start(callee, args, options = {}) {
		const call = () => outcomeToPromise(this.invoke(callee, args, options, true));
		return this.adopt(this.dispatcher.runsFunction(options.caller) ? Promise.resolve().then(call) : this.acquireSlot().then(() => call().finally(() => this.releaseSlot())));
	}
	adopt(promise) {
		const id = `p_${this.nextPromiseId++}`;
		const entry = {
			promise,
			settled: false
		};
		promise.then(() => entry.settled = true, () => entry.settled = true);
		this.promises.set(id, entry);
		this.evictSettled();
		return { $promise: id };
	}
	await(ref) {
		const entry = this.lookup(ref);
		return entry ? entry.promise : Promise.reject(/* @__PURE__ */ new Error("Unknown or expired promise reference."));
	}
	async awaitAll(refs) {
		if (!Array.isArray(refs)) throw new Error("await all needs a JSON array of promise references.");
		return (await Promise.allSettled(refs.map((ref) => this.await(ref)))).map((result) => result.status === "fulfilled" ? result.value : { $error: messageOf$2(result.reason) });
	}
	isSettled(ref) {
		return this.lookup(ref)?.settled ?? false;
	}
	matchHat(name, thread) {
		return this.dispatcher.matchHat(name, thread);
	}
	argumentsFor(thread) {
		return this.dispatcher.argumentsFor(thread);
	}
	capturedFor(thread) {
		return this.dispatcher.capturedFor(thread);
	}
	returnFrom(thread, value) {
		this.dispatcher.returnFrom(thread, value);
	}
	cancelAll(reason) {
		this.dispatcher.cancelAll(reason);
	}
	release() {
		this.dispatcher.release();
		this.catalog.release();
		this.options.runtime.off?.("PROJECT_STOP_ALL", this.forgetPromises);
		this.promises.clear();
	}
	/** The function with or without a name that `caller` can call. Throws for a broken one without a name. */
	find(callee, caller) {
		const ref = readFunctionRef(callee);
		const id = ref && anonymousFunctionId(ref.$function);
		if (!ref || id === null) return resolveCallee(this.named(callee), callee, caller);
		const { anonymousFunctionOpcode: opcode, runtime } = this.options;
		return opcode === void 0 ? void 0 : resolveAnonymousFunction(runtime.targets, opcode, id, ref.sprite, caller);
	}
	/** Every function of the name that is called, whichever sprites can call it. */
	named(callee) {
		const { byId, byName } = this.catalog.current();
		const name = calleeName(callee);
		const key = readFunctionKey(name);
		const found = key && byId.get(key.id);
		return key ? found ? [found] : [] : byName.get(name) ?? [];
	}
	lookup(ref) {
		const id = typeof ref === "object" && ref !== null && typeof ref.$promise === "string" ? ref.$promise : void 0;
		return id ? this.promises.get(id) : void 0;
	}
	acquireSlot() {
		if (this.inFlight < this.maxInFlight) {
			this.inFlight += 1;
			return Promise.resolve();
		}
		return new Promise((resolve) => this.waiting.push(() => {
			this.inFlight += 1;
			resolve();
		}));
	}
	releaseSlot() {
		this.inFlight -= 1;
		this.waiting.shift()?.();
	}
	evictSettled() {
		if (this.promises.size <= this.maxRetained) return;
		for (const [id, entry] of this.promises) {
			if (this.promises.size <= this.maxRetained) break;
			if (entry.settled) this.promises.delete(id);
		}
	}
};
/** The sprite stays the one of the VM; the schemas are the caller's to change. */
function copyDefinition(definition) {
	return {
		...definition,
		parameters: structuredClone(definition.parameters),
		...definition.returns ? { returns: structuredClone(definition.returns) } : {}
	};
}
function calleeName(callee) {
	return readFunctionRef(callee)?.$function ?? String(callee).trim();
}
function resolveCallee(functions, callee, caller) {
	const ref = readFunctionRef(callee);
	return ref ? resolveFunctionRef(functions, ref, caller) : resolveFunction(functions, String(callee).trim(), caller);
}
/** Names the sprite that owns a function the caller cannot see, so the fix is obvious. */
function unknownFunctionMessage(functions, callee, caller) {
	const ref = readFunctionRef(callee);
	if (ref && anonymousFunctionId(ref.$function) !== null) return "The anonymous function is gone. Run the block that makes it again: it was deleted, or its sprite was renamed, or the value is from an older version of this extension.";
	const key = readFunctionKey(calleeName(callee));
	const name = key?.name ?? calleeName(callee);
	const named = functions.filter((definition) => key ? definition.id === key.id : definition.name === name);
	if (!key && named.length > 1 && named.every(({ id, scope }) => id !== void 0 && scope === "global")) return `Several sprites define a function ${name}. Choose one from the menu of a block.`;
	const elsewhere = (ref?.sprite === void 0 ? void 0 : named.find(({ targetName }) => targetName === ref.sprite)) ?? named[0];
	if (elsewhere && ref && caller && ref.sprite !== elsewhere.targetName && sameSprite(elsewhere.target, caller)) return `Function ${name} belongs to ${elsewhere.targetName}; a function value for it is ${JSON.stringify(toFunctionRef(elsewhere))}.`;
	if (!elsewhere) return `Unknown function: ${name}`;
	return caller ? `Function ${name} belongs to ${elsewhere.targetName}; make it for all sprites to call it from here.` : `Function ${name} belongs to ${elsewhere.targetName}; only functions for all sprites can be called from outside.`;
}
/** What `unknownFunctionMessage` says, as a code. */
function unknownFunctionProblem(functions, callee, caller) {
	const ref = readFunctionRef(callee);
	const meant = ref?.sprite === void 0 ? functions : functions.filter(({ targetName }) => targetName === ref.sprite);
	if (meant.some(({ scope }) => scope === "global")) return "AMBIGUOUS_NAME";
	return meant.some(({ target }) => !caller || !sameSprite(target, caller)) ? "OUT_OF_SCOPE" : "NOT_FOUND";
}
function rejected(message, code) {
	return {
		state: "rejected",
		error: new CallFailure(code, message)
	};
}
function messageOf$2(error) {
	return error instanceof Error ? error.message : String(error);
}
//#endregion
//#region node_modules/.pnpm/@kubohiroya+turbowarp-openai-realtime-api@0.7.9/node_modules/@kubohiroya/turbowarp-openai-realtime-api/dist/composition.js
/**
* Conversation logic over a transport: sending user text, collecting assistant output, and
* answering function calls with `function_call_output` followed by one `response.create`.
*/
var RealtimeSession = class {
	constructor(hooks) {
		this.hooks = hooks;
		this.stateValue = "disconnected";
		this.transport = null;
		this.generation = 0;
	}
	get state() {
		return this.stateValue;
	}
	async open(transport, clientSecret, microphone) {
		this.close();
		const generation = ++this.generation;
		this.transport = transport;
		this.setState("connecting");
		try {
			await transport.connect({
				clientSecret,
				microphone,
				onEvent: (event) => {
					if (generation === this.generation) this.handleEvent(event);
				},
				onClose: (reason) => {
					if (generation !== this.generation) return;
					this.transport = null;
					this.hooks.onError(reason);
					this.setState("failed");
				}
			});
		} catch (error) {
			if (generation === this.generation) {
				this.transport = null;
				this.setState("failed");
			}
			throw error;
		}
		if (generation === this.generation) this.setState("connected");
	}
	close() {
		this.generation += 1;
		const transport = this.transport;
		this.transport = null;
		transport?.close();
		if (this.stateValue !== "disconnected") this.setState("disconnected");
	}
	sendText(text) {
		this.send({
			type: "conversation.item.create",
			item: {
				type: "message",
				role: "user",
				content: [{
					type: "input_text",
					text
				}]
			}
		});
		this.send({ type: "response.create" });
	}
	send(event) {
		if (!this.transport || this.stateValue !== "connected") throw new Error("Not connected to Realtime.");
		this.transport.send(event);
	}
	async handleEvent(event) {
		if (event.type === "error") {
			this.hooks.onError(describeApiError(event));
			return;
		}
		if (event.type !== "response.done") return;
		const response = event.response;
		if (typeof response === "object" && response !== null && "usage" in response) this.hooks.onUsage?.(response.usage);
		const output = readResponseOutput(event);
		if (output.text.length > 0) this.hooks.onResponseText(output.text);
		if (output.calls.length === 0) return;
		const generation = this.generation;
		const results = await Promise.all(output.calls.map((call) => this.runCall(call)));
		if (generation !== this.generation || !this.transport) return;
		for (const result of results) this.transport.send({
			type: "conversation.item.create",
			item: {
				type: "function_call_output",
				call_id: result.callId,
				output: result.output
			}
		});
		this.transport.send({ type: "response.create" });
	}
	async runCall(call) {
		let args;
		try {
			args = call.argumentsJson.trim().length === 0 ? {} : JSON.parse(call.argumentsJson);
		} catch {
			return {
				callId: call.callId,
				output: JSON.stringify({ error: "Arguments were not valid JSON." })
			};
		}
		try {
			const value = await this.hooks.callFunction(call.name, args);
			return {
				callId: call.callId,
				output: JSON.stringify(value ?? null)
			};
		} catch (error) {
			const message = error instanceof Error ? error.message : String(error);
			this.hooks.onError(message);
			return {
				callId: call.callId,
				output: JSON.stringify({ error: message })
			};
		}
	}
	setState(state) {
		this.stateValue = state;
		this.hooks.onStateChange?.(state);
	}
};
function readResponseOutput(event) {
	const response = asRecord$1(event.response);
	const items = Array.isArray(response?.output) ? response.output : [];
	const texts = [];
	const calls = [];
	for (const rawItem of items) {
		const item = asRecord$1(rawItem);
		if (!item) continue;
		if (item.type === "function_call" && typeof item.name === "string" && typeof item.call_id === "string") calls.push({
			callId: item.call_id,
			name: item.name,
			argumentsJson: typeof item.arguments === "string" ? item.arguments : ""
		});
		else if (item.type === "message" && Array.isArray(item.content)) for (const rawPart of item.content) {
			const part = asRecord$1(rawPart);
			if (typeof part?.text === "string") texts.push(part.text);
			else if (typeof part?.transcript === "string") texts.push(part.transcript);
		}
	}
	return {
		text: texts.join(""),
		calls
	};
}
function describeApiError(event) {
	const error = asRecord$1(event.error);
	return `${typeof error?.message === "string" ? error.message : "Unknown Realtime API error."}${typeof error?.code === "string" ? ` (${error.code})` : ""}`;
}
function asRecord$1(value) {
	return typeof value === "object" && value !== null && !Array.isArray(value) ? value : null;
}
var LOOPBACK_HOSTNAMES = /* @__PURE__ */ new Set([
	"127.0.0.1",
	"localhost",
	"[::1]"
]);
var TOKEN_PATTERN = /^[A-Za-z0-9_-]{20,}$/u;
var CLIENT_SECRET_PATTERN = /^ek_[A-Za-z0-9_-]+$/u;
/** Accepts only a plain loopback HTTP origin so the relay token can never leave this machine. */
function normalizeRelayEndpoint(endpoint) {
	let url;
	try {
		url = new URL(endpoint.trim());
	} catch {
		throw new TypeError("Relay endpoint must be a valid URL.");
	}
	if (url.protocol !== "http:" || !LOOPBACK_HOSTNAMES.has(url.hostname)) throw new TypeError("Relay endpoint must use HTTP on a loopback hostname.");
	if (url.username.length > 0 || url.password.length > 0 || url.search.length > 0 || url.hash.length > 0 || url.pathname !== "/" && url.pathname !== "") throw new TypeError("Relay endpoint must contain only its loopback origin.");
	return url.origin;
}
async function pairWithRelay(endpoint, code, fetcher = fetch, now = Date.now) {
	const origin = normalizeRelayEndpoint(endpoint);
	const trimmed = code.trim();
	if (!/^\d{8}$/u.test(trimmed)) throw new TypeError("Relay pairing code must contain exactly eight digits.");
	const record = requireRecord(await requestJson(fetcher, `${origin}/v1/pair`, {
		method: "POST",
		headers: { "content-type": "application/json" },
		body: JSON.stringify({ code: trimmed }),
		redirect: "error"
	}), "Relay returned an invalid pairing response.");
	const token = String(record.token ?? "");
	if (!TOKEN_PATTERN.test(token)) throw new Error("Relay returned an invalid pairing token.");
	if (typeof record.expiresAt !== "number" || !Number.isFinite(record.expiresAt) || record.expiresAt <= now()) throw new Error("Relay returned an invalid session expiration.");
	return {
		endpoint: origin,
		token,
		expiresAt: record.expiresAt
	};
}
async function requestClientSecret(session, request, fetcher = fetch, now = Date.now) {
	if (session.expiresAt <= now()) throw new Error("Relay session has expired. Pair with the local relay again.");
	const data = requireRecord(requireRecord(await requestJson(fetcher, `${session.endpoint}/v1/openai/realtime/client-secrets`, {
		method: "POST",
		headers: {
			"content-type": "application/json",
			authorization: `Bearer ${session.token}`
		},
		body: JSON.stringify({ session: request }),
		redirect: "error"
	}), "Relay returned an invalid client secret response.").data, "Relay returned an invalid client secret response.");
	const value = String(data.value ?? "");
	if (!CLIENT_SECRET_PATTERN.test(value)) throw new Error("Relay returned an invalid client secret.");
	if (typeof data.expiresAt !== "number" || !Number.isFinite(data.expiresAt) || data.expiresAt <= now()) throw new Error("Relay returned an expired client secret.");
	return {
		value,
		expiresAt: data.expiresAt,
		model: String(data.model ?? "")
	};
}
async function requestJson(fetcher, url, init) {
	const response = await fetcher(url, init);
	const text = await response.text();
	let result = null;
	if (text.length > 0) try {
		result = JSON.parse(text);
	} catch {
		throw new Error(`Relay returned a non-JSON response (${response.status}).`);
	}
	if (!response.ok) throw new Error(`Relay request failed (${response.status}): ${errorDetail(result)}`);
	return result;
}
function requireRecord(value, message) {
	if (typeof value !== "object" || value === null || Array.isArray(value)) throw new Error(message);
	return value;
}
function errorDetail(value) {
	if (typeof value === "object" && value !== null) {
		const error = value.error;
		if (typeof error === "object" && error !== null) {
			const message = error.message;
			if (typeof message === "string") return message;
		}
	}
	return "unknown error";
}
var MAX_INSTRUCTIONS_LENGTH = 16384;
var VOICE_PATTERN = /^[a-z0-9_-]{1,32}$/u;
var MODEL_PATTERN = /^[A-Za-z0-9._:-]{1,128}$/u;
function defaultSessionSettings() {
	return {
		model: "",
		instructions: "",
		voice: "marin",
		outputMode: "audio"
	};
}
/** Accepts an empty string (relay default) or a model identifier; the relay decides what is allowed. */
function normalizeModel(value) {
	const model = value.trim();
	if (model.length > 0 && !MODEL_PATTERN.test(model)) throw new TypeError("Model must be a model identifier.");
	return model;
}
function normalizeVoice(value) {
	const voice = value.trim().toLowerCase();
	if (!VOICE_PATTERN.test(voice)) throw new TypeError("Voice must be a lowercase identifier.");
	return voice;
}
function normalizeInstructions(value) {
	if (value.length > 16384) throw new TypeError(`Instructions must be at most ${MAX_INSTRUCTIONS_LENGTH} characters.`);
	return value;
}
function normalizeOutputMode(value) {
	if (value === "audio" || value === "text") return value;
	throw new TypeError("Output must be audio or text.");
}
function buildSessionRequest(settings, tools) {
	if (tools.length > 32) throw new TypeError(`At most 32 functions can be exported as tools.`);
	const request = {
		voice: settings.voice,
		outputModalities: [settings.outputMode]
	};
	if (settings.model.length > 0) request.model = settings.model;
	if (settings.instructions.length > 0) request.instructions = settings.instructions;
	if (tools.length > 0) request.tools = tools.map((tool) => ({ ...tool }));
	return request;
}
var MODEL_PRICES = {
	"gpt-realtime-2.1": {
		textInput: 4,
		cachedTextInput: .4,
		textOutput: 24,
		audioInput: 32,
		cachedAudioInput: .4,
		audioOutput: 64
	},
	"gpt-realtime-2.1-mini": {
		textInput: .6,
		cachedTextInput: .06,
		textOutput: 2.4,
		audioInput: 10,
		cachedAudioInput: .3,
		audioOutput: 20
	}
};
function emptyUsage() {
	return {
		responses: 0,
		inputTokens: 0,
		outputTokens: 0,
		cachedInputTokens: 0,
		textInputTokens: 0,
		audioInputTokens: 0,
		cachedTextInputTokens: 0,
		cachedAudioInputTokens: 0,
		textOutputTokens: 0,
		audioOutputTokens: 0,
		estimatedCostUsd: 0,
		unpricedResponses: 0
	};
}
/** Adds one `response.usage` object to the totals. Unknown or malformed usage counts as zero tokens. */
function addUsage(totals, usage, model) {
	const root = asRecord(usage);
	if (!root) return totals;
	const input = asRecord(root.input_token_details);
	const output = asRecord(root.output_token_details);
	const cachedDetails = asRecord(input?.cached_tokens_details);
	const textInput = count(input?.text_tokens);
	const audioInput = count(input?.audio_tokens);
	const cached = count(input?.cached_tokens);
	const cachedText = cachedDetails ? count(cachedDetails.text_tokens) : Math.min(cached, textInput);
	const cachedAudio = cachedDetails ? count(cachedDetails.audio_tokens) : Math.max(0, cached - cachedText);
	const textOutput = count(output?.text_tokens);
	const audioOutput = count(output?.audio_tokens);
	const next = {
		responses: totals.responses + 1,
		inputTokens: totals.inputTokens + count(root.input_tokens),
		outputTokens: totals.outputTokens + count(root.output_tokens),
		cachedInputTokens: totals.cachedInputTokens + cached,
		textInputTokens: totals.textInputTokens + textInput,
		audioInputTokens: totals.audioInputTokens + audioInput,
		cachedTextInputTokens: totals.cachedTextInputTokens + cachedText,
		cachedAudioInputTokens: totals.cachedAudioInputTokens + cachedAudio,
		textOutputTokens: totals.textOutputTokens + textOutput,
		audioOutputTokens: totals.audioOutputTokens + audioOutput,
		estimatedCostUsd: totals.estimatedCostUsd,
		unpricedResponses: totals.unpricedResponses
	};
	const price = MODEL_PRICES[model];
	if (!price) {
		next.unpricedResponses += 1;
		return next;
	}
	next.estimatedCostUsd += (Math.max(0, textInput - cachedText) * price.textInput + cachedText * price.cachedTextInput + Math.max(0, audioInput - cachedAudio) * price.audioInput + cachedAudio * price.cachedAudioInput + textOutput * price.textOutput + audioOutput * price.audioOutput) / 1e6;
	return next;
}
function count(value) {
	return typeof value === "number" && Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
}
function asRecord(value) {
	return typeof value === "object" && value !== null && !Array.isArray(value) ? value : null;
}
var REALTIME_CALLS_URL = "https://api.openai.com/v1/realtime/calls";
var EVENTS_CHANNEL = "oai-events";
function browserWebRtcDependencies() {
	return {
		createPeerConnection: () => new RTCPeerConnection(),
		getUserMedia: (constraints) => navigator.mediaDevices.getUserMedia(constraints),
		createAudioElement: () => {
			const element = document.createElement("audio");
			element.autoplay = true;
			return element;
		},
		fetch: (input, init) => fetch(input, init)
	};
}
/** Browser-to-OpenAI WebRTC session authenticated with an ephemeral client secret. */
var WebRtcTransport = class {
	constructor(deps = browserWebRtcDependencies()) {
		this.deps = deps;
		this.peer = null;
		this.channel = null;
		this.microphone = null;
		this.audio = null;
		this.closed = false;
	}
	async connect(options) {
		this.closed = false;
		try {
			const peer = this.deps.createPeerConnection();
			this.peer = peer;
			const audio = this.deps.createAudioElement();
			this.audio = audio;
			peer.ontrack = (event) => {
				audio.srcObject = event.streams[0] ?? null;
			};
			if (options.microphone) {
				const stream = await this.deps.getUserMedia({ audio: true });
				this.microphone = stream;
				for (const track of stream.getAudioTracks()) peer.addTrack(track, stream);
			} else peer.addTransceiver("audio", { direction: "recvonly" });
			const channel = peer.createDataChannel(EVENTS_CHANNEL);
			this.channel = channel;
			channel.onmessage = (message) => {
				const event = parseEvent(message.data);
				if (event) options.onEvent(event);
			};
			channel.onclose = () => this.handleClose(options, "The Realtime data channel closed.");
			peer.onconnectionstatechange = () => {
				if (peer.connectionState === "failed" || peer.connectionState === "closed") this.handleClose(options, `The Realtime connection ${peer.connectionState}.`);
			};
			const opened = waitForOpen(channel, this.deps.channelOpenTimeoutMs ?? 15e3);
			opened.catch(() => void 0);
			const offer = await peer.createOffer();
			await peer.setLocalDescription(offer);
			const response = await this.deps.fetch(REALTIME_CALLS_URL, {
				method: "POST",
				body: offer.sdp ?? "",
				headers: {
					authorization: `Bearer ${options.clientSecret}`,
					"content-type": "application/sdp"
				},
				redirect: "error"
			});
			const answer = await response.text();
			if (!response.ok) throw new Error(`Realtime call setup failed (${response.status}).`);
			await peer.setRemoteDescription({
				type: "answer",
				sdp: answer
			});
			await opened;
		} catch (error) {
			this.close();
			throw error;
		}
	}
	send(event) {
		if (!this.channel || this.channel.readyState !== "open") throw new Error("Not connected to Realtime.");
		this.channel.send(JSON.stringify(event));
	}
	close() {
		this.closed = true;
		const channel = this.channel;
		const peer = this.peer;
		this.channel = null;
		this.peer = null;
		if (channel) {
			channel.onmessage = null;
			channel.onclose = null;
			channel.close();
		}
		if (peer) {
			peer.onconnectionstatechange = null;
			peer.ontrack = null;
			peer.close();
		}
		for (const track of this.microphone?.getTracks() ?? []) track.stop();
		this.microphone = null;
		if (this.audio) {
			this.audio.srcObject = null;
			this.audio = null;
		}
	}
	handleClose(options, reason) {
		if (this.closed) return;
		this.close();
		options.onClose(reason);
	}
};
function parseEvent(data) {
	if (typeof data !== "string") return null;
	try {
		const value = JSON.parse(data);
		if (typeof value === "object" && value !== null && typeof value.type === "string") return value;
	} catch {}
	return null;
}
function waitForOpen(channel, timeoutMs) {
	if (channel.readyState === "open") return Promise.resolve();
	return new Promise((resolve, reject) => {
		const timer = setTimeout(() => reject(/* @__PURE__ */ new Error("Timed out opening the Realtime data channel.")), timeoutMs);
		channel.addEventListener("open", () => {
			clearTimeout(timer);
			resolve();
		}, { once: true });
	});
}
/**
* Composition API: the OpenAI Realtime capability without TurboWarp block definitions.
*
* A downstream extension (for example `@kubohiroya/turbowarp-voice-chat`) owns its own blocks and
* hats, and passes its own `define function` hat opcode. Importing this module does not register
* any TurboWarp extension and does not touch the `Scratch` global.
*/
var DEFAULT_RELAY_ENDPOINT = "http://127.0.0.1:8787";
function createRealtimeComposition(options) {
	return new Composition(options);
}
/** The model waits for the result of a function it calls, so a function that never returns must fail. */
var FUNCTION_TIMEOUT_MS = 3e4;
var Composition = class {
	constructor(options) {
		this.options = options;
		this.relayEndpoint = DEFAULT_RELAY_ENDPOINT;
		this.relaySession = null;
		this.settingsValue = defaultSessionSettings();
		this.timeLimitSeconds = 0;
		this.connectedAt = null;
		this.timeLimitTimer = null;
		this.activeModelValue = "";
		this.lastResponse = "";
		this.usageTotals = emptyUsage();
		this.listeners = /* @__PURE__ */ new Set();
		this.fetcher = options.fetch ?? ((input, init) => fetch(input, init));
		this.createTransport = options.createTransport ?? (() => new WebRtcTransport());
		this.now = options.now ?? Date.now;
		this.setTimer = options.setTimer ?? ((callback, ms) => setTimeout(callback, ms));
		this.clearTimer = options.clearTimer ?? ((handle) => clearTimeout(handle));
		this.ownsFunctions = options.functions === void 0;
		this.namedFunctions = options.functions ?? createNamedFunctions({
			runtime: options.runtime,
			functionHatOpcode: options.functionHatOpcode,
			timeoutMs: FUNCTION_TIMEOUT_MS
		});
		this.session = new RealtimeSession({
			callFunction: (name, args) => this.namedFunctions.call(name, args, { exportedOnly: true }),
			onResponseText: (text) => {
				this.lastResponse = text;
				this.emit({
					type: "response",
					text
				});
			},
			onError: (message) => this.emit({
				type: "error",
				message
			}),
			onStateChange: (state) => this.handleState(state),
			onUsage: (usage) => {
				this.usageTotals = addUsage(this.usageTotals, usage, this.activeModelValue);
				this.emit({
					type: "usage",
					usage: this.usage()
				});
			}
		});
	}
	configureRelay(endpoint) {
		this.relayEndpoint = normalizeRelayEndpoint(endpoint);
		this.relaySession = null;
	}
	async pairRelay(code) {
		this.relaySession = await pairWithRelay(this.relayEndpoint, code, this.fetcher, this.now);
	}
	isRelayPaired() {
		return this.relaySession !== null && this.relaySession.expiresAt > this.now();
	}
	setModel(model) {
		this.settingsValue = {
			...this.settingsValue,
			model: normalizeModel(model)
		};
	}
	setInstructions(text) {
		this.settingsValue = {
			...this.settingsValue,
			instructions: normalizeInstructions(text)
		};
	}
	setVoice(voice) {
		this.settingsValue = {
			...this.settingsValue,
			voice: normalizeVoice(voice)
		};
	}
	setOutputMode(mode) {
		this.settingsValue = {
			...this.settingsValue,
			outputMode: normalizeOutputMode(mode)
		};
	}
	setSessionTimeLimit(seconds) {
		if (!Number.isFinite(seconds) || seconds < 0) throw new TypeError("Session time limit must be zero or a positive number of seconds.");
		this.timeLimitSeconds = seconds;
	}
	get settings() {
		return { ...this.settingsValue };
	}
	get sessionTimeLimitSeconds() {
		return this.timeLimitSeconds;
	}
	scanFunctions() {
		return this.namedFunctions.scan();
	}
	get functions() {
		return this.namedFunctions;
	}
	async connect(options) {
		if (!this.relaySession || !this.isRelayPaired()) throw new Error("Pair with the local relay first.");
		const request = buildSessionRequest(this.settingsValue, this.namedFunctions.tools());
		const secret = await requestClientSecret(this.relaySession, request, this.fetcher, this.now);
		this.activeModelValue = secret.model || this.settingsValue.model;
		await this.session.open(this.createTransport(), secret.value, options.microphone);
	}
	disconnect() {
		this.session.close();
	}
	get state() {
		return this.session.state;
	}
	get activeModel() {
		return this.activeModelValue;
	}
	sessionElapsedSeconds() {
		return this.connectedAt === null ? 0 : Math.max(0, (this.now() - this.connectedAt) / 1e3);
	}
	sendText(text) {
		this.session.sendText(text);
	}
	get lastResponseText() {
		return this.lastResponse;
	}
	matchFunctionHat(name, thread) {
		return this.namedFunctions.matchHat(name, thread);
	}
	functionArguments(thread) {
		return this.namedFunctions.argumentsFor(thread);
	}
	returnFromFunction(thread, value) {
		this.namedFunctions.returnFrom(thread, value);
	}
	usage() {
		return { ...this.usageTotals };
	}
	resetUsage() {
		this.usageTotals = emptyUsage();
		this.emit({
			type: "usage",
			usage: this.usage()
		});
	}
	subscribe(listener) {
		this.listeners.add(listener);
		return () => this.listeners.delete(listener);
	}
	release() {
		this.disconnect();
		this.listeners.clear();
		if (this.ownsFunctions) this.namedFunctions.release();
	}
	handleState(state) {
		if (state === "connected") {
			this.connectedAt = this.now();
			if (this.timeLimitSeconds > 0) this.timeLimitTimer = this.setTimer(() => this.reachTimeLimit(), this.timeLimitSeconds * 1e3);
		} else if (state !== "connecting") {
			this.connectedAt = null;
			this.cancelTimeLimit();
			this.namedFunctions.cancelAll("The Realtime session ended.");
		}
		this.emit({
			type: "state",
			state
		});
	}
	reachTimeLimit() {
		this.timeLimitTimer = null;
		if (this.session.state !== "connected") return;
		this.session.close();
		this.emit({ type: "sessionTimeLimitReached" });
	}
	cancelTimeLimit() {
		if (this.timeLimitTimer !== null) this.clearTimer(this.timeLimitTimer);
		this.timeLimitTimer = null;
	}
	emit(event) {
		for (const listener of [...this.listeners]) listener(event);
	}
};
//#endregion
//#region node_modules/.pnpm/@kubohiroya+turbowarp-web-speech@0.6.1/node_modules/@kubohiroya/turbowarp-web-speech/dist/composition.js
/** Errors after which restarting in continuous mode would only loop. */
var FATAL_ERRORS = /* @__PURE__ */ new Set([
	"not-allowed",
	"service-not-allowed",
	"audio-capture",
	"network",
	"language-not-supported"
]);
/**
* Wraps SpeechRecognition. In continuous mode the browser still ends the session after silence, so
* the controller restarts it until `stop()` is called or a fatal error occurs.
*/
var RecognitionController = class {
	constructor(environment, emit) {
		this.environment = environment;
		this.emit = emit;
		this.recognition = null;
		this.wanted = false;
		this.active = false;
		this.options = {
			lang: "ja-JP",
			mode: "once",
			interimResults: true
		};
	}
	isSupported() {
		return this.environment.createRecognition() !== null;
	}
	get listening() {
		return this.active;
	}
	start(options) {
		this.stop();
		const recognition = this.environment.createRecognition();
		if (!recognition) throw new Error("Speech recognition is not supported in this browser.");
		this.options = options;
		this.recognition = recognition;
		this.wanted = true;
		recognition.lang = options.lang;
		recognition.continuous = options.mode === "continuous";
		recognition.interimResults = options.interimResults;
		recognition.maxAlternatives = 1;
		recognition.onstart = () => this.setActive(recognition, true);
		recognition.onspeechstart = () => {
			if (this.recognition === recognition) this.emit({ type: "speechStart" });
		};
		recognition.onresult = (event) => {
			if (this.recognition === recognition) this.handleResult(event);
		};
		recognition.onerror = (event) => {
			if (this.recognition !== recognition) return;
			if (FATAL_ERRORS.has(event.error)) this.wanted = false;
			this.emit({
				type: "error",
				error: event.error,
				message: describeError(event.error, event.message)
			});
		};
		recognition.onend = () => {
			if (this.recognition !== recognition) return;
			if (this.wanted && this.options.mode === "continuous") try {
				recognition.start();
				return;
			} catch {}
			this.wanted = false;
			this.setActive(recognition, false);
			this.recognition = null;
		};
		recognition.start();
	}
	/** Stops listening and delivers any pending final result. */
	stop() {
		const recognition = this.recognition;
		this.wanted = false;
		if (recognition) recognition.stop();
	}
	/** Stops listening immediately and discards pending results. */
	abort() {
		const recognition = this.recognition;
		this.wanted = false;
		this.recognition = null;
		if (recognition) {
			recognition.abort();
			this.setActive(recognition, false, true);
		}
	}
	handleResult(event) {
		let interim = "";
		for (let index = event.resultIndex; index < event.results.length; index += 1) {
			const result = event.results[index];
			const best = result?.[0];
			if (!result || !best) continue;
			if (result.isFinal) this.emit({
				type: "final",
				text: best.transcript.trim(),
				confidence: best.confidence
			});
			else interim += best.transcript;
		}
		if (interim.length > 0) this.emit({
			type: "interim",
			text: interim.trim()
		});
	}
	setActive(recognition, active, force = false) {
		if (!force && this.recognition !== recognition) return;
		if (this.active === active) return;
		this.active = active;
		this.emit({
			type: "listening",
			listening: active
		});
	}
};
function describeError(error, message) {
	return {
		"not-allowed": "Microphone access was denied.",
		"service-not-allowed": "Speech recognition is not allowed in this browser (it may not work in TurboWarp Desktop).",
		"audio-capture": "No microphone was found.",
		network: "The speech recognition service could not be reached.",
		"no-speech": "No speech was detected.",
		aborted: "Listening was aborted.",
		"language-not-supported": "This recognition language is not supported."
	}[error] ?? (message && message.length > 0 ? message : `Speech recognition error: ${error}`);
}
/** The real browser environment. Chrome and Safari expose recognition as webkitSpeechRecognition. */
function browserEnvironment() {
	const scope = globalThis;
	const Recognition = scope.SpeechRecognition ?? scope.webkitSpeechRecognition;
	const Utterance = scope.SpeechSynthesisUtterance;
	return {
		createRecognition: () => Recognition ? new Recognition() : null,
		synthesis: scope.speechSynthesis && Utterance ? scope.speechSynthesis : null,
		createUtterance: (text) => {
			if (!Utterance) throw new Error("Speech synthesis is not supported in this browser.");
			return new Utterance(text);
		}
	};
}
function defaultSpeechSettings() {
	return {
		lang: "ja-JP",
		voice: "",
		rate: 1,
		pitch: 1,
		volume: 1
	};
}
/** Wraps speechSynthesis. `speak` resolves when the utterance ends or is cancelled. */
var SynthesisController = class {
	constructor(environment, voiceWaitMs = 1e3) {
		this.environment = environment;
		this.voiceWaitMs = voiceWaitMs;
		this.settings = defaultSpeechSettings();
		this.pending = 0;
	}
	isSupported() {
		return this.environment.synthesis !== null;
	}
	get speaking() {
		return this.pending > 0 || (this.environment.synthesis?.speaking ?? false);
	}
	get currentSettings() {
		return { ...this.settings };
	}
	configure(settings) {
		const next = {
			...this.settings,
			...settings
		};
		next.rate = clamp(next.rate, .1, 10, "Speech rate");
		next.pitch = clamp(next.pitch, 0, 2, "Speech pitch");
		next.volume = clamp(next.volume, 0, 1, "Speech volume");
		this.settings = next;
	}
	/** Voices of this browser; those matching the speech language come first. */
	voices() {
		const primary = this.settings.lang.split("-")[0]?.toLowerCase() ?? "";
		const matches = (voice) => voice.lang.toLowerCase().startsWith(primary) ? 0 : 1;
		return [...this.environment.synthesis?.getVoices() ?? []].sort((left, right) => matches(left) - matches(right)).map((voice) => ({
			name: voice.name,
			lang: voice.lang,
			default: voice.default,
			localService: voice.localService
		}));
	}
	speak(text) {
		const synthesis = this.environment.synthesis;
		if (!synthesis) return Promise.reject(/* @__PURE__ */ new Error("Speech synthesis is not supported in this browser."));
		if (text.trim().length === 0) return Promise.resolve();
		if (this.settings.voice.trim().length > 0 && synthesis.getVoices().length === 0) return this.voicesReady(this.voiceWaitMs).then(() => this.utter(text));
		return this.utter(text);
	}
	utter(text) {
		const synthesis = this.environment.synthesis;
		if (!synthesis) return Promise.reject(/* @__PURE__ */ new Error("Speech synthesis is not supported in this browser."));
		const utterance = this.environment.createUtterance(text);
		utterance.lang = this.settings.lang;
		utterance.voice = this.findVoice(synthesis.getVoices());
		utterance.rate = this.settings.rate;
		utterance.pitch = this.settings.pitch;
		utterance.volume = this.settings.volume;
		this.pending += 1;
		return new Promise((resolve, reject) => {
			const finish = (error) => {
				this.pending = Math.max(0, this.pending - 1);
				if (error) reject(error);
				else resolve();
			};
			utterance.onend = () => finish();
			utterance.onerror = (event) => {
				if (event.error === "canceled" || event.error === "interrupted") finish();
				else finish(/* @__PURE__ */ new Error(`Speech synthesis error: ${event.error}`));
			};
			synthesis.speak(utterance);
		});
	}
	cancel() {
		this.environment.synthesis?.cancel();
	}
	/** Resolves when the voice list is available, or after `timeoutMs`. */
	voicesReady(timeoutMs) {
		const synthesis = this.environment.synthesis;
		if (!synthesis || synthesis.getVoices().length > 0 || !synthesis.addEventListener) return Promise.resolve();
		return new Promise((resolve) => {
			const timer = setTimeout(resolve, timeoutMs);
			synthesis.addEventListener?.("voiceschanged", () => {
				clearTimeout(timer);
				resolve();
			});
		});
	}
	findVoice(voices) {
		const name = this.settings.voice.trim();
		if (name.length === 0) return null;
		return voices.find((voice) => voice.name === name) ?? null;
	}
};
function clamp(value, min, max, label) {
	if (!Number.isFinite(value)) throw new TypeError(`${label} must be a number.`);
	return Math.min(max, Math.max(min, value));
}
/**
* Composition API: browser speech recognition and synthesis without TurboWarp block definitions.
*
* Importing this module does not register a TurboWarp extension and does not touch the `Scratch`
* global. Everything runs in the browser; no API key or server of this package is involved.
*/
function createWebSpeech(options = {}) {
	return new WebSpeechImpl(options.environment ?? browserEnvironment());
}
var LANG_PATTERN = /^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$/u;
var WebSpeechImpl = class {
	constructor(environment) {
		this.listeners = /* @__PURE__ */ new Set();
		this.lang = "ja-JP";
		this.lastText = "";
		this.interim = "";
		this.confidence = 0;
		this.error = "";
		this.recognition = new RecognitionController(environment, (event) => this.onRecognition(event));
		this.synthesis = new SynthesisController(environment);
	}
	isRecognitionSupported() {
		return this.recognition.isSupported();
	}
	setRecognitionLanguage(lang) {
		this.lang = normalizeLang(lang);
	}
	get recognitionLanguage() {
		return this.lang;
	}
	startListening(mode) {
		this.recognition.start({
			lang: this.lang,
			mode,
			interimResults: true
		});
	}
	stopListening() {
		this.recognition.stop();
	}
	abortListening() {
		this.recognition.abort();
	}
	get listening() {
		return this.recognition.listening;
	}
	listenOnce() {
		return new Promise((resolve, reject) => {
			let result = null;
			const unsubscribe = this.subscribe((event) => {
				if (event.type === "final" && result === null) result = event.text;
				if (event.type === "listening" && !event.listening) {
					unsubscribe();
					resolve(result ?? "");
				}
			});
			try {
				this.startListening("once");
			} catch (error) {
				unsubscribe();
				reject(error);
			}
		});
	}
	get lastRecognizedText() {
		return this.lastText;
	}
	get interimText() {
		return this.interim;
	}
	get lastConfidence() {
		return this.confidence;
	}
	isSynthesisSupported() {
		return this.synthesis.isSupported();
	}
	configureSpeech(settings) {
		const next = { ...settings };
		if (next.lang !== void 0) next.lang = normalizeLang(next.lang);
		this.synthesis.configure(next);
	}
	get speechSettings() {
		return this.synthesis.currentSettings;
	}
	voices() {
		return this.synthesis.voices();
	}
	async speak(text) {
		this.emit({
			type: "speaking",
			speaking: true
		});
		try {
			await this.synthesis.speak(text);
		} catch (error) {
			this.error = error instanceof Error ? error.message : String(error);
			throw error;
		} finally {
			if (!this.synthesis.speaking) this.emit({
				type: "speaking",
				speaking: false
			});
		}
	}
	cancelSpeech() {
		this.synthesis.cancel();
	}
	get speaking() {
		return this.synthesis.speaking;
	}
	get lastError() {
		return this.error;
	}
	subscribe(listener) {
		this.listeners.add(listener);
		return () => this.listeners.delete(listener);
	}
	release() {
		this.recognition.abort();
		this.synthesis.cancel();
		this.listeners.clear();
	}
	onRecognition(event) {
		if (event.type === "final") {
			this.lastText = event.text;
			this.confidence = event.confidence;
			this.interim = "";
		} else if (event.type === "interim") this.interim = event.text;
		else if (event.type === "error") this.error = event.message;
		this.emit(event);
	}
	emit(event) {
		for (const listener of [...this.listeners]) listener(event);
	}
};
function normalizeLang(value) {
	const lang = value.trim();
	if (!LANG_PATTERN.test(lang)) throw new TypeError("Language must be a tag such as ja-JP or en-US.");
	return lang;
}
//#endregion
//#region src/voice-chat.ts
/**
* Orchestrates one spoken conversation over the upstream capabilities:
*
* - `realtime` input/output uses the Realtime session's own microphone and audio.
* - `browser` input uses Web Speech recognition and sends text; `browser` output speaks replies with
*   Web Speech synthesis. Both need only text from the model, which is much cheaper.
* - Browser input with Realtime audio output is refused: recognition would hear the assistant.
*
* With browser input and browser output, listening pauses while the assistant speaks (half duplex),
* unless interruptions are allowed; then speech that starts during a reply cancels the reply.
*
* A forced coffee break ends the session after `talkSeconds` using the Realtime session time limit,
* waits `breakSeconds`, and optionally resumes with a fresh session (and a fresh, cheaper context).
*/
var VoiceChat = class {
	constructor(options) {
		this.options = options;
		this.input = "realtime";
		this.output = "realtime";
		this.allowInterruptions = false;
		this.coffeeBreak = {
			talkSeconds: 0,
			breakSeconds: 0,
			autoResume: true
		};
		this.active = false;
		this.onBreak = false;
		this.breakEndsAt = null;
		this.breakTimer = null;
		this.statusValue = "idle";
		this.lastUserText = "";
		this.lastReplyText = "";
		this.listeners = /* @__PURE__ */ new Set();
		this.unsubscribes = [];
		this.now = options.now ?? Date.now;
		this.setTimer = options.setTimer ?? ((callback, ms) => setTimeout(callback, ms));
		this.clearTimer = options.clearTimer ?? ((handle) => clearTimeout(handle));
		this.unsubscribes.push(options.realtime.subscribe((event) => {
			if (event.type === "response") this.handleReply(event.text);
			else if (event.type === "sessionTimeLimitReached") this.startBreak();
			else if (event.type === "error") this.emit({
				type: "error",
				message: event.message
			});
			else if (event.type === "state" && event.state === "failed" && this.active && !this.onBreak) {
				this.active = false;
				this.options.speech.abortListening();
				this.setStatus("idle");
			}
		}), options.speech.subscribe((event) => {
			if (event.type === "final") this.handleUserSpeech(event.text);
			else if (event.type === "speechStart") this.handleSpeechStart();
			else if (event.type === "error" && this.active) this.emit({
				type: "error",
				message: event.message
			});
		}));
	}
	setInput(input) {
		this.input = input;
	}
	setOutput(output) {
		this.output = output;
	}
	setAllowInterruptions(allow) {
		this.allowInterruptions = allow;
	}
	setCoffeeBreak(settings) {
		for (const [label, value] of [["Talk time", settings.talkSeconds], ["Break time", settings.breakSeconds]]) if (!Number.isFinite(value) || value < 0) throw new TypeError(`${label} must be zero or more.`);
		this.coffeeBreak = { ...settings };
	}
	get settings() {
		return {
			input: this.input,
			output: this.output,
			allowInterruptions: this.allowInterruptions,
			coffeeBreak: { ...this.coffeeBreak }
		};
	}
	async start() {
		if (this.input === "browser" && this.output === "realtime") throw new Error("Browser speech input cannot be combined with Realtime audio output. Use browser or text output.");
		this.cancelBreakTimer();
		this.onBreak = false;
		this.breakEndsAt = null;
		this.active = true;
		this.setStatus("connecting");
		const { realtime, speech } = this.options;
		try {
			realtime.setOutputMode(this.output === "realtime" ? "audio" : "text");
			realtime.setSessionTimeLimit(this.coffeeBreak.talkSeconds);
			await realtime.connect({ microphone: this.input === "realtime" });
			if (!this.active) {
				realtime.disconnect();
				return;
			}
			if (this.input === "browser") speech.startListening("continuous");
			this.setStatus("listening");
		} catch (error) {
			this.active = false;
			this.setStatus("idle");
			throw error;
		}
	}
	end() {
		this.active = false;
		this.onBreak = false;
		this.breakEndsAt = null;
		this.cancelBreakTimer();
		this.options.realtime.disconnect();
		this.options.speech.abortListening();
		this.options.speech.cancelSpeech();
		this.setStatus("idle");
	}
	sendText(text) {
		if (!this.active || this.onBreak) throw new Error("Start the conversation first.");
		this.options.realtime.sendText(text);
		this.setStatus("thinking");
	}
	get isActive() {
		return this.active;
	}
	get status() {
		return this.statusValue;
	}
	get userText() {
		return this.lastUserText;
	}
	get replyText() {
		return this.lastReplyText;
	}
	takeBreak() {
		if (!this.active || this.onBreak) return;
		this.options.realtime.disconnect();
		this.startBreak();
	}
	endBreak() {
		if (!this.onBreak) return;
		this.cancelBreakTimer();
		this.onBreak = false;
		this.breakEndsAt = null;
		this.emit({ type: "breakEnd" });
		if (this.active && this.coffeeBreak.autoResume) this.start().catch((error) => this.emit({
			type: "error",
			message: messageOf$1(error)
		}));
		else {
			this.active = false;
			this.setStatus("idle");
		}
	}
	get isOnBreak() {
		return this.onBreak;
	}
	breakSecondsLeft() {
		if (!this.onBreak || this.breakEndsAt === null) return 0;
		return Math.max(0, Math.ceil((this.breakEndsAt - this.now()) / 1e3));
	}
	subscribe(listener) {
		this.listeners.add(listener);
		return () => this.listeners.delete(listener);
	}
	release() {
		this.end();
		for (const unsubscribe of this.unsubscribes.splice(0)) unsubscribe();
		this.listeners.clear();
	}
	handleUserSpeech(text) {
		if (!this.active || this.onBreak || this.input !== "browser" || text.trim().length === 0) return;
		this.lastUserText = text;
		this.emit({
			type: "userSaid",
			text
		});
		try {
			this.sendText(text);
		} catch (error) {
			this.emit({
				type: "error",
				message: messageOf$1(error)
			});
		}
	}
	handleSpeechStart() {
		if (this.active && this.allowInterruptions && this.options.speech.speaking) this.options.speech.cancelSpeech();
	}
	handleReply(text) {
		if (!this.active || this.onBreak) return;
		this.lastReplyText = text;
		this.emit({
			type: "reply",
			text
		});
		if (this.output !== "browser") {
			this.setStatus("listening");
			return;
		}
		const halfDuplex = this.input === "browser" && !this.allowInterruptions;
		if (halfDuplex) this.options.speech.abortListening();
		this.setStatus("speaking");
		this.options.speech.speak(text).catch((error) => this.emit({
			type: "error",
			message: messageOf$1(error)
		})).finally(() => {
			if (!this.active || this.onBreak) return;
			if (halfDuplex && !this.options.speech.listening) this.options.speech.startListening("continuous");
			if (this.statusValue === "speaking") this.setStatus("listening");
		});
	}
	startBreak() {
		if (!this.active || this.onBreak) return;
		this.onBreak = true;
		this.options.speech.abortListening();
		this.options.speech.cancelSpeech();
		this.setStatus("break");
		this.emit({ type: "breakStart" });
		if (this.coffeeBreak.breakSeconds > 0) {
			this.breakEndsAt = this.now() + this.coffeeBreak.breakSeconds * 1e3;
			this.breakTimer = this.setTimer(() => {
				this.breakTimer = null;
				this.endBreak();
			}, this.coffeeBreak.breakSeconds * 1e3);
		}
	}
	cancelBreakTimer() {
		if (this.breakTimer !== null) this.clearTimer(this.breakTimer);
		this.breakTimer = null;
	}
	setStatus(status) {
		if (this.statusValue === status) return;
		this.statusValue = status;
		this.emit({
			type: "status",
			status
		});
	}
	emit(event) {
		for (const listener of [...this.listeners]) listener(event);
	}
};
function messageOf$1(error) {
	return error instanceof Error ? error.message : String(error);
}
//#endregion
//#region src/composition.ts
/**
* Composition API: voice chat without TurboWarp block definitions.
*
* Wires one shared set of named functions into the Realtime composition (as tools) and combines it
* with Web Speech. Importing this module does not register a TurboWarp extension.
*/
function createVoiceChat(options) {
	const functions = options.functions ?? createNamedFunctions$1({
		runtime: options.runtime,
		functionHatOpcode: options.functionHatOpcode
	});
	const realtime = options.realtime ?? createRealtimeComposition({
		...options.realtimeOptions,
		runtime: options.runtime,
		functionHatOpcode: options.functionHatOpcode,
		functions
	});
	const speech = options.speech ?? createWebSpeech();
	const chat = new VoiceChat({
		realtime,
		speech,
		...options.now ? { now: options.now } : {},
		...options.setTimer ? { setTimer: options.setTimer } : {},
		...options.clearTimer ? { clearTimer: options.clearTimer } : {}
	});
	return {
		functions,
		realtime,
		speech,
		chat,
		release: () => {
			chat.release();
			realtime.release();
			speech.release();
			functions.release();
		}
	};
}
//#endregion
//#region src/extension.ts
var blockDefinitions = block_definitions_default.blocks;
var menuDefinitions = block_definitions_default.menus;
var hat = (name) => `${extensionConfig.id}_${name}`;
var DEFINE_FUNCTION_OPCODE = hat("defineFunction");
var HATS = {
	userSays: hat("whenUserSays"),
	aiReplies: hat("whenAiReplies"),
	breakStarts: hat("whenBreakStarts"),
	breakEnds: hat("whenBreakEnds")
};
var USAGE_FIELDS = {
	costUSD: (usage) => Math.round(usage.estimatedCostUsd * 1e6) / 1e6,
	responses: (usage) => usage.responses,
	inputTokens: (usage) => usage.inputTokens,
	outputTokens: (usage) => usage.outputTokens,
	cachedInputTokens: (usage) => usage.cachedInputTokens,
	textInputTokens: (usage) => usage.textInputTokens,
	audioInputTokens: (usage) => usage.audioInputTokens,
	textOutputTokens: (usage) => usage.textOutputTokens,
	audioOutputTokens: (usage) => usage.audioOutputTokens
};
/** Block surface over the voice-chat composition. */
var VoiceChatExtension = class {
	constructor(deps) {
		this.lastErrorMessage = "";
		this.fixedEditorRuntime = deps.runtime;
		this.voice = createVoiceChat({
			...deps,
			functionHatOpcode: DEFINE_FUNCTION_OPCODE
		});
		const { runtime } = deps;
		this.voice.chat.subscribe((event) => {
			if (event.type === "userSaid") runtime.startHats(HATS.userSays);
			else if (event.type === "reply") runtime.startHats(HATS.aiReplies);
			else if (event.type === "breakStart") runtime.startHats(HATS.breakStarts);
			else if (event.type === "breakEnd") runtime.startHats(HATS.breakEnds);
			else if (event.type === "error") this.lastErrorMessage = event.message;
		});
		runtime.on("PROJECT_STOP_ALL", () => this.voice.chat.end());
	}
	getInfo() {
		const info = {
			id: extensionConfig.id,
			name: Scratch.translate(block_definitions_default.extensionName),
			docsURI: extensionConfig.docsURI,
			blockIconURI: extensionConfig.blockIconURI,
			blocks: blockDefinitions.map((block) => this.toScratchBlock(block)),
			menus: Object.fromEntries(Object.entries(menuDefinitions).map(([id, menu]) => [id, {
				acceptReporters: menu.acceptReporters,
				items: [...menu.items]
			}]))
		};
		this.fixedEditorsDispose ?? (this.fixedEditorsDispose = registerFixedInputEditors(Scratch, this.fixedEditorRuntime, info.blocks));
		return info;
	}
	configureRelay(args) {
		this.record(() => this.voice.realtime.configureRelay(text(args.ENDPOINT)));
	}
	pairRelay(args) {
		return this.recordAsync(() => this.voice.realtime.pairRelay(text(args.CODE)));
	}
	isRelayPaired() {
		return this.voice.realtime.isRelayPaired();
	}
	setModel(args) {
		this.record(() => this.voice.realtime.setModel(text(args.MODEL)));
	}
	setInstructions(args) {
		this.record(() => this.voice.realtime.setInstructions(text(args.TEXT)));
	}
	setSpeechInput(args) {
		const input = text(args.INPUT) === "browser" ? "browser" : "realtime";
		this.voice.chat.setInput(input);
	}
	setSpeechOutput(args) {
		const value = text(args.OUTPUT);
		const output = value === "browser" || value === "text" ? value : "realtime";
		this.voice.chat.setOutput(output);
	}
	setLanguage(args) {
		this.record(() => {
			const lang = text(args.LANG);
			this.voice.speech.setRecognitionLanguage(lang);
			this.voice.speech.configureSpeech({ lang });
		});
	}
	setRealtimeVoice(args) {
		this.record(() => this.voice.realtime.setVoice(text(args.VOICE)));
	}
	setAllowInterruptions(args) {
		this.voice.chat.setAllowInterruptions(text(args.ONOFF) === "on");
	}
	setCoffeeBreak(args) {
		this.record(() => this.voice.chat.setCoffeeBreak({
			talkSeconds: Scratch.Cast.toNumber(args.TALK) * 60,
			breakSeconds: Scratch.Cast.toNumber(args.BREAK) * 60,
			autoResume: text(args.AFTER) !== "stop"
		}));
	}
	takeBreakNow() {
		this.voice.chat.takeBreak();
	}
	endBreakNow() {
		this.voice.chat.endBreak();
	}
	whenBreakStarts() {
		return true;
	}
	whenBreakEnds() {
		return true;
	}
	isOnBreak() {
		return this.voice.chat.isOnBreak;
	}
	breakSecondsLeft() {
		return this.voice.chat.breakSecondsLeft();
	}
	startConversation() {
		return this.recordAsync(() => this.voice.chat.start());
	}
	endConversation() {
		this.voice.chat.end();
	}
	isActive() {
		return this.voice.chat.isActive;
	}
	conversationStatus() {
		return this.voice.chat.status;
	}
	sendText(args) {
		this.record(() => this.voice.chat.sendText(text(args.TEXT)));
	}
	whenUserSays() {
		return true;
	}
	userSaid() {
		return this.voice.chat.userText;
	}
	whenAiReplies() {
		return true;
	}
	aiReply() {
		return this.voice.chat.replyText;
	}
	defineFunction(args, util) {
		return this.voice.functions.matchHat(text(args.NAME), util?.thread);
	}
	functionArgument(args, util) {
		try {
			return toScratchValue(readArgumentPath(this.voice.functions.argumentsFor(util?.thread), text(args.PATH)));
		} catch (error) {
			this.lastErrorMessage = messageOf(error);
			return "";
		}
	}
	functionArgumentsJson(_args, util) {
		try {
			return JSON.stringify(this.voice.functions.argumentsFor(util?.thread) ?? null);
		} catch (error) {
			this.lastErrorMessage = messageOf(error);
			return "";
		}
	}
	returnValue(args, util) {
		try {
			this.voice.functions.returnFrom(util?.thread, parseJsonOrText(text(args.VALUE)));
			util?.stopThisScript?.();
		} catch (error) {
			this.lastErrorMessage = messageOf(error);
		}
	}
	usageValue(args) {
		const read = USAGE_FIELDS[text(args.FIELD)];
		return read ? read(this.voice.realtime.usage()) : "";
	}
	resetUsage() {
		this.voice.realtime.resetUsage();
	}
	lastError() {
		return this.lastErrorMessage;
	}
	record(action) {
		try {
			action();
			this.lastErrorMessage = "";
		} catch (error) {
			this.lastErrorMessage = messageOf(error);
		}
	}
	async recordAsync(action) {
		try {
			await action();
			this.lastErrorMessage = "";
		} catch (error) {
			this.lastErrorMessage = messageOf(error);
		}
	}
	toScratchBlock(block) {
		const scratchBlock = {
			opcode: block.opcode,
			blockType: Scratch.BlockType[block.blockType],
			text: Scratch.translate(block.text),
			arguments: Object.fromEntries(Object.entries(block.arguments).map(([name, argument]) => [name, {
				type: Scratch.ArgumentType[argument.type],
				defaultValue: argument.defaultValue,
				...argument.menu ? { menu: argument.menu } : {}
			}]))
		};
		if (block.blockType === "HAT") scratchBlock.isEdgeActivated = false;
		return scratchBlock;
	}
};
function text(value) {
	return Scratch.Cast.toString(value);
}
function messageOf(error) {
	return error instanceof Error ? error.message : String(error);
}
//#endregion
//#region src/index.ts
if (extensionConfig.unsandboxed && !Scratch.extensions.unsandboxed) throw new Error(`${extensionConfig.name} must run unsandboxed.`);
var runtime = Scratch.vm?.runtime;
if (!runtime) throw new Error(`${extensionConfig.name} requires access to the TurboWarp VM runtime.`);
Scratch.extensions.register(new VoiceChatExtension({ runtime }));
//#endregion

})(Scratch);
