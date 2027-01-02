import { type BlockUtilityLike, type RuntimeLike, type RuntimeThread } from '@kubohiroya/turbowarp-named-functions/composition';
import { type VoiceChatCompositionOptions } from './composition.js';
export declare const DEFINE_FUNCTION_OPCODE: string;
export declare const HATS: {
    readonly userSays: string;
    readonly aiReplies: string;
    readonly breakStarts: string;
    readonly breakEnds: string;
};
/** The VM runtime, with what this extension needs to start its own hats. */
export type ExtensionRuntime = RuntimeLike & {
    startHats(opcode: string): RuntimeThread[];
};
export type VoiceChatExtensionDependencies = Omit<VoiceChatCompositionOptions, 'functionHatOpcode' | 'runtime'> & {
    runtime: ExtensionRuntime;
};
type Args = Record<string, unknown>;
type Util = BlockUtilityLike & {
    stopThisScript?: () => void;
};
/** Block surface over the voice-chat composition. */
export declare class VoiceChatExtension implements TurboWarpExtension {
    private readonly fixedEditorRuntime;
    private fixedEditorsDispose;
    private lastErrorMessage;
    private readonly voice;
    constructor(deps: VoiceChatExtensionDependencies);
    getInfo(): Record<string, unknown>;
    configureRelay(args: Args, util?: Util): void;
    pairRelay(args: Args, util?: Util): Promise<void>;
    isRelayPaired(): boolean;
    setModel(args: Args, util?: Util): void;
    setInstructions(args: Args, util?: Util): void;
    setSpeechInput(args: Args): void;
    setSpeechOutput(args: Args): void;
    setLanguage(args: Args, util?: Util): void;
    setRealtimeVoice(args: Args, util?: Util): void;
    setAllowInterruptions(args: Args): void;
    setCoffeeBreak(args: Args, util?: Util): void;
    takeBreakNow(): void;
    endBreakNow(): void;
    whenBreakStarts(): boolean;
    whenBreakEnds(): boolean;
    isOnBreak(): boolean;
    breakSecondsLeft(): number;
    startConversation(_args?: Args, util?: Util): Promise<void>;
    endConversation(): void;
    isActive(): boolean;
    conversationStatus(): string;
    sendText(args: Args, util?: Util): void;
    whenUserSays(): boolean;
    userSaid(): string;
    whenAiReplies(): boolean;
    aiReply(): string;
    defineFunction(args: Args, util?: Util): boolean;
    functionArgument(args: Args, util?: Util): string | number | boolean;
    functionArgumentsJson(_args: Args, util?: Util): string;
    returnValue(args: Args, util?: Util): void;
    usageValue(args: Args): number | string;
    resetUsage(): void;
    lastError(): string;
    private record;
    private recordAsync;
    /** In the `try` of Named Functions the error goes there, and is not kept here. */
    private failed;
    private toScratchBlock;
}
export {};
