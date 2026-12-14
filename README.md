# TurboWarp-Voice-Chat

<img src="assets/block-icon.svg" alt="" width="48" height="48">

English | [日本語](README.ja.md)

A TurboWarp extension for talking with an AI by voice. It combines the OpenAI Realtime API, the browser's own speech recognition and speech synthesis, functions written in blocks that the AI can call, and a forced coffee break that keeps conversations short and costs low.

**User guide:** [English](https://kubohiroya.github.io/turbowarp-voice-chat/)

## Minimal sample

[Open in TurboWarp Editor](https://turbowarp.org/editor?project_url=https%3A%2F%2Fkubohiroya.github.io%2Fturbowarp-voice-chat%2Fsamples%2Fone-turn-voice-chat.sb3) · [Download SB3](https://kubohiroya.github.io/turbowarp-voice-chat/samples/one-turn-voice-chat.sb3)

1. Open the sample, enable **Run without sandbox**, and allow the bundled extension. Green flag only resets local state.
2. Run your localhost relay, configure the provider there, then click **Configure**. Enter its loopback origin, then the eight-digit one-time pairing code. Never enter an API key. At the final prompt, press Enter with an empty answer to clear the entered code.
3. Confirm **Relay paired = true**, then click **Start**. This explicitly requests microphone access and sends your voice to the AI. The reply is text only; after one reply the session ends, or after 30 seconds. No speech playback is enabled.
4. Click **Stop / Clear** to end the session and clear settings/results. Before saving or sharing, complete the empty-answer prompt and clear; reopening the original sample also restores blank input values.

**Requirements:** A localhost @kubohiroya/capability-proxy with the openai provider, a billable OpenAI API account and an allowed model, plus a WebRTC browser and a microphone.

**Verification boundary:** Real relay pairing, microphone capture, recognition, model responses and billed one-turn conversation have not been verified. Automated checks cover blank/unpaired state and cancellation only, with browser audio muted. No real relay, API, microphone, or device success is claimed.

Editable sources and maintenance: [samples/README.md](samples/README.md).


## What it does

- Talks with an AI through [`@kubohiroya/capability-proxy`](https://github.com/kubohiroya/capability-proxy), which keeps the OpenAI API key on localhost.
- Lets you choose how your voice is heard and how replies are spoken, trading naturalness for cost:

  | Hear my voice with | Speak replies with | Feels | Cost |
  |---|---|---|---|
  | `realtime` | `realtime` | Most natural | Highest |
  | `realtime` | `browser` or `text` | Natural input, browser voice or no voice | Lower |
  | `browser` | `browser` | Turn-based | Lowest (text only to the AI) |
  | `browser` | `text` | Turn-based, no voice | Lowest |
  | `browser` | `realtime` | Not allowed (recognition would hear the AI) | — |

- Turns `define function ... export as tool` scripts into tools the AI can call.
- Forces a coffee break: after a set number of minutes the conversation pauses, and it resumes with a fresh session, which also keeps each session's cost down.
- Reports estimated usage and cost.

Built from the composition APIs of [`@kubohiroya/turbowarp-openai-realtime-api`](https://github.com/kubohiroya/turbowarp-openai-realtime-api), [`@kubohiroya/turbowarp-web-speech`](https://github.com/kubohiroya/turbowarp-web-speech), and [`@kubohiroya/turbowarp-named-functions`](https://github.com/kubohiroya/turbowarp-named-functions): it bundles their logic, not their blocks. See [Relationship to the upstream extensions](#relationship-to-the-upstream-extensions).

## Requirements and safety

- TurboWarp Web in Chrome, Edge, or Safari for `browser` speech input. TurboWarp Desktop can use `realtime` input and `browser` output, but usually not `browser` input.
- `capability-proxy` running on `127.0.0.1` with the `openai` provider.

> [!IMPORTANT]
> This extension must run unsandboxed. It uses the microphone, WebRTC, the browser's speech APIs, the localhost relay, and the VM runtime.
> Load extensions only from sources you trust.

- The relay token and ephemeral keys stay in memory; they are never saved in the project.
- `browser` speech input in Chrome and Edge sends microphone audio to the browser vendor's cloud service. `realtime` input sends it to OpenAI. Tell users before they speak.
- The AI chooses the arguments of exported functions. Treat them as untrusted input.
- Pressing the stop button ends the conversation, so a forgotten session does not keep costing money.

## Installation

### Built JavaScript

1. Download [`dist/turbowarp-voice-chat.js`](dist/turbowarp-voice-chat.js?raw=1).
2. Open **Extensions** in TurboWarp.
3. Choose **Custom Extension** and load the file.
4. Enable **Run without sandbox**.

### npm package

```bash
pnpm add --save-exact @kubohiroya/turbowarp-voice-chat@0.6.1
```

Standalone bundle:

```text
node_modules/@kubohiroya/turbowarp-voice-chat/dist/turbowarp-voice-chat.js
```

## Relationship to the upstream extensions

This extension imports the `/composition` entry point of each upstream package, which is a plain
TypeScript library that registers nothing. The built file therefore calls
`Scratch.extensions.register` once and declares one extension ID, `kubohiroyavoicechat`, with the
block set below. It does not contain the `kubohiroyaopenairealtime`, `kubohiroyawebspeech`, or
`kubohiroyanamedfunctions` extensions.

Two consequences follow.

- **Do not load it alongside those three.** Nothing prevents it, but two extensions would compete
  for the microphone, the browser speech APIs, the relay pairing, and the `define function` hat, and
  each extension's realtime session would be billed separately.
- **A project saved with their blocks does not carry over.** An SB3 stores each block as
  `<extensionId>_<opcode>`, so scripts built with, say, `kubohiroyawebspeech_speak` do not resolve
  under this extension, and its block set is not a superset of theirs: `speak`, `startListening`,
  `callFunction`, `connect`, and others have no equivalent here. Keep using the upstream extension,
  or rewrite the scripts and migrate the IDs with
  [`sb3-toolchain extensions migrate-id`](https://github.com/kubohiroya/sb3-toolchain/blob/main/docs/extension-id-migration.md).

To load several extensions as one permission unit, bundle them at the project level rather than
expecting one extension to embed another. See [Use in an SB3 project](#use-in-an-sb3-project).

## Use in an SB3 project

[`@kubohiroya/sb3-toolchain`](https://github.com/kubohiroya/sb3-toolchain) manages an SB3 as
Git-diffable source and can keep this extension pinned inside it. Record the npm package as the
provenance of the embedded JavaScript, and opt in to the API manifest this repository publishes so
that an update reports block-level breaking changes before replacing the file.

```jsonc
// one entry of the "extensions" array in app/embedded-extensions.json
{
  "id": "kubohiroyavoicechat",
  "path": "extensions/kubohiroyavoicechat.js",
  "mediaType": "text/javascript",
  "parameters": [],
  "encoding": "base64",
  "source": {
    "provider": "npm",
    "package": "@kubohiroya/turbowarp-voice-chat",
    "version": "0.1.0",
    "artifact": "dist/turbowarp-voice-chat.js",
    "integrity": "sha256-<SHA-256 of the installed dist/turbowarp-voice-chat.js>",
    "apiManifest": {
      "artifact": "dist/extension-manifest.json",
      "path": "extensions/kubohiroyavoicechat.manifest.json",
      "formatVersion": 1,
      "integrity": "sha256-<SHA-256 of the installed dist/extension-manifest.json>"
    }
  }
}
```

`sb3-toolchain extensions update` fills in both `integrity` values from the installed package and
verifies them offline on every later `check` and `build`. After installing a newer exact version,
update the pin and rebuild:

```bash
pnpm add --save-exact @kubohiroya/turbowarp-voice-chat@0.6.1
sb3-toolchain extensions update app kubohiroyavoicechat --yes
sb3-toolchain check app
sb3-toolchain build app --output dist/project.sb3
```

If the project embeds this extension together with others and you want TurboWarp to ask once instead
of once per extension, bundle them in the generated SB3. The expanded source keeps the individual
extensions, and only the built SB3 exposes one composite extension.

```bash
sb3-toolchain extensions bundle app --id projectbundle --name 'Project Extension Bundle' \
  kubohiroyavoicechat kubohiroyawebspeech --yes
```

This changes the loading boundary, not the security decision: the user still authorizes unsandboxed
JavaScript, once. See
[`docs/extension-bundles.md`](https://github.com/kubohiroya/sb3-toolchain/blob/main/docs/extension-bundles.md).

## Quick start

```text
when green flag clicked
configure local relay [http://127.0.0.1:8787]
pair local relay with one-time code [12345678]
set AI model to [gpt-realtime-2.1-mini]
hear my voice with [browser]
speak replies with [browser]
set browser speech language to [ja-JP]
force a coffee break every (10) minutes for (5) minutes, then [resume]
start conversation

when the AI replies
say (AI reply)

when coffee break starts
say [Coffee break!]
```

## Block reference

The block reference is generated from
[`src/block-definitions.json`](src/block-definitions.json). Do not edit the
generated section manually.

<!-- BEGIN GENERATED BLOCKS -->

### `configure local relay [ENDPOINT]`

Sets the loopback origin of the local capability-proxy relay.

| Property | Value |
|---|---|
| Type | Command |
| Opcode | `configureRelay` |
| `ENDPOINT` | String, default: `http://127.0.0.1:8787` |

### `pair local relay with one-time code [CODE]`

Exchanges the eight-digit code printed by the relay for a token kept only in memory.

| Property | Value |
|---|---|
| Type | Command |
| Opcode | `pairRelay` |
| `CODE` | String, default: `00000000` |

### `local relay paired?`

Reports whether an unexpired relay token is held in memory.

| Property | Value |
|---|---|
| Type | Boolean |
| Opcode | `isRelayPaired` |

### `set AI model to [MODEL]`

Chooses the model for the next conversation. mini is much cheaper.

| Property | Value |
|---|---|
| Type | Command |
| Opcode | `setModel` |
| `MODEL` | String, default: `gpt-realtime-2.1-mini`, choices: `gpt-realtime-2.1-mini`, `gpt-realtime-2.1` |

### `set AI instructions to [TEXT]`

Sets the system instructions for the next conversation.

| Property | Value |
|---|---|
| Type | Command |
| Opcode | `setInstructions` |
| `TEXT` | String, default: `You are a friendly character in a game. Answer in one or two short sentences.` |

### `hear my voice with [INPUT]`

realtime sends microphone audio to the model; browser recognizes speech in the browser and sends text (cheaper).

| Property | Value |
|---|---|
| Type | Command |
| Opcode | `setSpeechInput` |
| `INPUT` | String, default: `realtime`, choices: `realtime`, `browser` |

### `speak replies with [OUTPUT]`

realtime plays the model's voice; browser reads the text with the browser's voice (cheaper); text does not speak.

| Property | Value |
|---|---|
| Type | Command |
| Opcode | `setSpeechOutput` |
| `OUTPUT` | String, default: `realtime`, choices: `realtime`, `browser`, `text` |

### `set browser speech language to [LANG]`

Sets the language of browser speech recognition and speech output.

| Property | Value |
|---|---|
| Type | Command |
| Opcode | `setLanguage` |
| `LANG` | String, default: `ja-JP`, choices: `ja-JP`, `en-US`, `en-GB`, `zh-CN`, `ko-KR`, `fr-FR`, `de-DE`, `es-ES` |

### `set AI voice to [VOICE]`

Sets the model's voice used with realtime speech output.

| Property | Value |
|---|---|
| Type | Command |
| Opcode | `setRealtimeVoice` |
| `VOICE` | String, default: `marin`, choices: `alloy`, `ash`, `ballad`, `cedar`, `coral`, `echo`, `marin`, `sage`, `shimmer`, `verse` |

### `allow interrupting the AI [ONOFF]`

With browser input and output, on lets you talk over a reply to stop it (use a headset). off pauses listening while the AI speaks.

| Property | Value |
|---|---|
| Type | Command |
| Opcode | `setAllowInterruptions` |
| `ONOFF` | String, default: `off`, choices: `off`, `on` |

### `force a coffee break every [TALK] minutes for [BREAK] minutes, then [AFTER]`

Ends the conversation after TALK minutes, waits BREAK minutes, then resumes with a fresh session or stops. TALK 0 turns forced breaks off.

| Property | Value |
|---|---|
| Type | Command |
| Opcode | `setCoffeeBreak` |
| `TALK` | Number, default: `10` |
| `BREAK` | Number, default: `5` |
| `AFTER` | String, default: `resume`, choices: `resume`, `stop` |

### `take a coffee break now`

Starts a coffee break immediately.

| Property | Value |
|---|---|
| Type | Command |
| Opcode | `takeBreakNow` |

### `end the coffee break now`

Ends the coffee break early.

| Property | Value |
|---|---|
| Type | Command |
| Opcode | `endBreakNow` |

### `when coffee break starts`

Starts when a coffee break begins.

| Property | Value |
|---|---|
| Type | Hat |
| Opcode | `whenBreakStarts` |

### `when coffee break ends`

Starts when a coffee break ends.

| Property | Value |
|---|---|
| Type | Hat |
| Opcode | `whenBreakEnds` |

### `on coffee break?`

Reports whether a coffee break is in progress.

| Property | Value |
|---|---|
| Type | Boolean |
| Opcode | `isOnBreak` |

### `coffee break seconds left`

Reports the seconds left in the current coffee break.

| Property | Value |
|---|---|
| Type | Reporter |
| Opcode | `breakSecondsLeft` |

### `start conversation`

Connects and starts listening with the current settings.

| Property | Value |
|---|---|
| Type | Command |
| Opcode | `startConversation` |

### `end conversation`

Disconnects, stops listening and speaking, and cancels any coffee break.

| Property | Value |
|---|---|
| Type | Command |
| Opcode | `endConversation` |

### `in conversation?`

Reports whether a conversation is running (including its coffee breaks).

| Property | Value |
|---|---|
| Type | Boolean |
| Opcode | `isActive` |

### `conversation status`

Reports idle, connecting, listening, thinking, speaking, or break.

| Property | Value |
|---|---|
| Type | Reporter |
| Opcode | `conversationStatus` |

### `say [TEXT] to the AI`

Sends typed text as if you had said it.

| Property | Value |
|---|---|
| Type | Command |
| Opcode | `sendText` |
| `TEXT` | String, default: `Hello!` |

### `when I say something`

Starts when browser speech recognition hears you (browser input only).

| Property | Value |
|---|---|
| Type | Hat |
| Opcode | `whenUserSays` |

### `what I said`

Reports your most recent recognized utterance.

| Property | Value |
|---|---|
| Type | Reporter |
| Opcode | `userSaid` |

### `when the AI replies`

Starts when a reply with text or a transcript arrives.

| Property | Value |
|---|---|
| Type | Hat |
| Opcode | `whenAiReplies` |

### `AI reply`

Reports the most recent reply text or transcript.

| Property | Value |
|---|---|
| Type | Reporter |
| Opcode | `aiReply` |

### `define function [NAME] description [DESCRIPTION] args schema [SCHEMA] export as [EXPORT]`

Defines a function. With export as tool, the AI can call it. NAME, DESCRIPTION, and SCHEMA must be literal text.

| Property | Value |
|---|---|
| Type | Hat |
| Opcode | `defineFunction` |
| `NAME` | String, default: `get_score` |
| `DESCRIPTION` | String, default: `Returns the player's current score.` |
| `SCHEMA` | String, default: `{"type":"object","properties":{}}` |
| `EXPORT` | String, default: `tool`, choices: `tool`, `none` |

### `function argument [PATH]`

Inside a function, reports the argument at a dotted path.

| Property | Value |
|---|---|
| Type | Reporter |
| Opcode | `functionArgument` |
| `PATH` | String, default: `city` |

### `function arguments JSON`

Inside a function, reports all arguments as JSON text.

| Property | Value |
|---|---|
| Type | Reporter |
| Opcode | `functionArgumentsJson` |

### `return [VALUE]`

Inside a function, returns a value and ends the script.

| Property | Value |
|---|---|
| Type | Command |
| Opcode | `returnValue` |
| `VALUE` | String, default: `{"score":10}` |

### `AI usage [FIELD]`

Reports usage totals since the last reset. costUSD is an estimate; the OpenAI dashboard is authoritative.

| Property | Value |
|---|---|
| Type | Reporter |
| Opcode | `usageValue` |
| `FIELD` | String, default: `costUSD`, choices: `costUSD`, `responses`, `inputTokens`, `outputTokens`, `cachedInputTokens`, `textInputTokens`, `audioInputTokens`, `textOutputTokens`, `audioOutputTokens` |

### `reset AI usage`

Clears the usage totals.

| Property | Value |
|---|---|
| Type | Command |
| Opcode | `resetUsage` |

### `last voice chat error`

Reports the most recent error, or an empty string.

| Property | Value |
|---|---|
| Type | Reporter |
| Opcode | `lastError` |

<!-- END GENERATED BLOCKS -->

## Important behavior

| Situation | Behavior |
|---|---|
| `browser` input and `browser` output | Listening pauses while the AI speaks, so recognition does not hear the AI. With `allow interrupting the AI [on]`, listening continues and talking over a reply stops it; use a headset. |
| Forced coffee break | The session ends after TALK minutes (`when coffee break starts`). After BREAK minutes, `resume` starts a fresh session (`when coffee break ends`); `stop` ends the conversation. BREAK 0 keeps the break until `end the coffee break now`. |
| During a break | Nothing is sent to the AI and replies are ignored; the microphone is released. |
| A fresh session after a break | The AI does not remember the earlier conversation. Put anything it must remember into the instructions. |
| Settings changed while talking | Model, instructions, voice, and speech input/output apply from the next session. |
| Project stop | The conversation ends and the session closes. |
| Costs | `AI usage [costUSD]` is an estimate from published prices; the OpenAI dashboard is authoritative. `browser` input and output avoid audio tokens entirely. |

## Composition API

Importing the Composition API does not register the standalone TurboWarp extension.

```ts
import {createVoiceChat} from '@kubohiroya/turbowarp-voice-chat/composition';

const voice = createVoiceChat({
  runtime: Scratch.vm.runtime,
  functionHatOpcode: 'myextension_defineFunction'
});
voice.realtime.configureRelay('http://127.0.0.1:8787');
await voice.realtime.pairRelay('12345678');
voice.chat.setInput('browser');
voice.chat.setOutput('browser');
voice.chat.setCoffeeBreak({talkSeconds: 600, breakSeconds: 300, autoResume: true});
voice.chat.subscribe((event) => console.log(event));
await voice.chat.start();

voice.release();
```

`voice.functions`, `voice.realtime`, and `voice.speech` are the upstream compositions; `voice.chat`
orchestrates them.

`voice.chat` (a `VoiceChat`, also exported from `/composition`) has these members:

| Member | Purpose |
|---|---|
| `setInput('realtime' \| 'browser')` / `setOutput('realtime' \| 'browser' \| 'text')` | Where speech is recognized and where replies go. `browser` input with `realtime` output is refused by `start()` |
| `setAllowInterruptions(allow)` | Let speech during a reply cancel it |
| `setCoffeeBreak({talkSeconds, breakSeconds, autoResume})` | Forced coffee break. `talkSeconds` 0 turns it off; `breakSeconds` 0 keeps the break until `endBreak()`; negative or non-numeric values throw |
| `settings` | The current input, output, interruption flag and coffee break settings |
| `start()` / `end()` / `isActive` | Conversation lifecycle |
| `sendText(text)` | Send text to the AI |
| `status` | `idle`, `connecting`, `listening`, `thinking`, `speaking` or `break` |
| `userText` / `replyText` | The last thing the user said and the last AI reply |
| `takeBreak()` / `endBreak()` / `isOnBreak` / `breakSecondsLeft()` | Control and read the coffee break |
| `subscribe(listener)` | Events `status`, `userSaid`, `reply`, `breakStart`, `breakEnd` and `error`; returns an unsubscribe function |
| `release()` | End the conversation and detach listeners |

`createVoiceChat` also accepts `realtimeOptions` (passed to the Realtime composition), `realtime`, `speech` and `functions` (substitute the upstream compositions), and `now`, `setTimer` and `clearTimer` (replace the clock, for tests).

## Compatibility

| Identifier | Value | Stability |
|---|---|---|
| Product name | `TurboWarp-Voice-Chat` | Human-facing |
| Repository | `kubohiroya/turbowarp-voice-chat` | Current source location |
| npm package | `@kubohiroya/turbowarp-voice-chat` | Public package contract |
| Extension ID | `kubohiroyavoicechat` | Stored in SB3; migration required to change |
| Composition API | `@kubohiroya/turbowarp-voice-chat/composition` | Public package contract |
| API manifest | `dist/extension-manifest.json` (format version 1) | Contract from [`@kubohiroya/turbowarp-extension-manifest`](https://github.com/kubohiroya/turbowarp-extension-manifest); read by sb3-toolchain when a project embeds this extension |

## Development

Use Node.js 24 or newer and the pnpm version declared by `packageManager`.

```bash
npm install --global corepack@latest
corepack enable
pnpm install --frozen-lockfile
pnpm check
```

## License

[Mozilla Public License 2.0](LICENSE) (SPDX: `MPL-2.0`).

## Fixed input editing

With a compatible TurboWarp GUI, enable fixed-input forms to edit only standard literal fields. Numbers use complete finite JSON number tokens; menu fields use existing choices. Connected reporters and unavailable fields stay read-only and are never evaluated. Saving an unchanged form preserves exact existing raw values, including legacy spellings and unknown choices. Invalid drafts stay in the same editing session; cancel, project/target replacement, or block removal discards them. Disabling the GUI feature flag restores native field editing. This form does not run blocks, open network/audio/key/QR sessions, resolve names, or edit Schema arguments. Coffee-break minutes must be nonnegative and remain finite after multiplication by 60.

Canonical contracts: `schemas/block-editor-fixed-inputs.schema.json`; codecs and optional registration: `src/fixed-input-editors.ts`. These contracts describe new fixed-field candidates; they do not redefine all runtime data. The GUI integration is optional and existing standalone/composition APIs stay available.

- `setSpeechInput`: INPUT — [block documentation](https://kubohiroya.github.io/turbowarp-voice-chat/#block-setSpeechInput).
- `setSpeechOutput`: OUTPUT — [block documentation](https://kubohiroya.github.io/turbowarp-voice-chat/#block-setSpeechOutput).
- `setAllowInterruptions`: ONOFF — [block documentation](https://kubohiroya.github.io/turbowarp-voice-chat/#block-setAllowInterruptions).
- `setCoffeeBreak`: TALK, BREAK, AFTER — [block documentation](https://kubohiroya.github.io/turbowarp-voice-chat/#block-setCoffeeBreak).
- `defineFunction`: EXPORT — [block documentation](https://kubohiroya.github.io/turbowarp-voice-chat/#block-defineFunction).
- `usageValue`: FIELD — [block documentation](https://kubohiroya.github.io/turbowarp-voice-chat/#block-usageValue).
