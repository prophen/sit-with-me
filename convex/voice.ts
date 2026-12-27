import { ConvexError, v } from 'convex/values';
import { action, env, query } from './_generated/server';
import { identify, limit } from './visitor';

/** What this deployment can do. Missing keys mean typing and ready-made steps, never an error. */
export const able = query({ args: {}, returns: v.object({ voice: v.boolean(), coach: v.boolean() }), handler: async () => ({ voice: !!env.ASSEMBLYAI_API_KEY, coach: !!env.OPENAI_API_KEY }) });

/** A pass that opens one short listening session. The browser streams straight to AssemblyAI, so recordings never reach this server. */
export const pass = action({
  args: { secret: v.string() }, returns: v.string(),
  handler: async (ctx, { secret }) => {
    const { owner } = await identify(secret), key = env.ASSEMBLYAI_API_KEY; if (!key) throw new ConvexError({ code: 'no_voice' }); await limit(ctx, 'voice', owner);
    const off = { enabled: false }, res = await fetch('https://token.assemblyai.com/v1/token', { method: 'POST', headers: { Authorization: key, 'Content-Type': 'application/json' }, body: JSON.stringify({ product: 'streaming', expires_in_seconds: 30, max_session_duration_seconds: 60, access: { tts: off, speech_to_speech: off, llm_gateway: off, sync: off, dictation: off } }) });
    if (!res.ok) { console.error('AssemblyAI pass refused', res.status); throw new ConvexError({ code: 'no_voice' }); }
    const { token } = (await res.json()) as { token?: unknown }; if (typeof token !== 'string') throw new ConvexError({ code: 'no_voice' }); return token;
  },
});
