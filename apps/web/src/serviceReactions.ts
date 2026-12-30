export const REACTIONS = [
  { code: 'like', emoji: '👍', label: 'Thích' },
  { code: 'love', emoji: '❤️', label: 'Yêu thích' },
  { code: 'care', emoji: '🥰', label: 'Thương thương' },
  { code: 'haha', emoji: '😂', label: 'Haha' },
  { code: 'wow', emoji: '😮', label: 'Wow' },
  { code: 'sad', emoji: '😢', label: 'Buồn' },
  { code: 'angry', emoji: '😡', label: 'Phẫn nộ' },
  { code: 'telegram-positive', emoji: '❤️ 😂 👍 🎉', label: 'Nhóm tích cực' },
  { code: 'telegram-negative', emoji: '👎 💩 🤮', label: 'Nhóm đặc biệt' },
] as const;
export type ReactionCode = typeof REACTIONS[number]['code'];
type ReactionService = { reactionCode?: ReactionCode; reactionGroup?: string; id: string | number; name: string; providerName?: string; platform: string };
const suffix = /\(\s*(like|love|care|haha|wow|sad|angry)\s*\)\s*$/i;
const telegramReactionName = /telegram\s+cảm\s+xúc\s+tin\s+nhắn/i;

// The provider exposes reactions as separate service IDs, not an add-order parameter.
// Only group explicitly advertised variants; never infer support from a generic "like" name.
export function serviceReaction(service: ReactionService): ReactionCode | null {
  if (service.reactionCode) return service.reactionCode;
  const name = service.providerName ?? service.name;
  if (telegramReactionName.test(name)) {
    if (/\bsv\s*66\b|yêu\s*thích|cười|tym|pháo\s*hoa/i.test(name)) return 'telegram-positive';
    if (/\bsv\s*65\b|chán\s*ghét|cứt|nôn/i.test(name)) return 'telegram-negative';
  }
  if (!/chọn cảm xúc/i.test(name)) return null;
  return (name.match(suffix)?.[1].toLowerCase() as ReactionCode | undefined) ?? null;
}

function reactionFamilyName(service: ReactionService, reaction: ReactionCode | null) {
  if (reaction === 'telegram-positive' || reaction === 'telegram-negative') return 'telegram-cảm-xúc-tin-nhắn';
  if (service.reactionGroup) return service.reactionGroup;
  return (service.providerName ?? service.name).replace(suffix, '').trim().toLowerCase();
}

export function groupReactionServices<T extends ReactionService>(services: T[]) {
  const groups = new Map<string, { key: string; name: string; variants: T[] }>();
  for (const service of services) {
    const reaction = serviceReaction(service);
    const canonical = reactionFamilyName(service, reaction);
    const key = reaction ? JSON.stringify([service.platform, canonical]) : `service:${service.id}`;
    const group = groups.get(key);
    if (group) group.variants.push(service);
    else groups.set(key, { key, name: canonical === 'telegram-cảm-xúc-tin-nhắn' ? 'Telegram cảm xúc tin nhắn' : service.name.replace(reaction ? suffix : /(?!)/, '').replaceAll('|', '').trim(), variants: [service] });
  }
  for (const group of groups.values()) {
    group.variants.sort((a, b) =>
      REACTIONS.findIndex(r => r.code === serviceReaction(a)) - REACTIONS.findIndex(r => r.code === serviceReaction(b)));
  }
  return [...groups.values()];
}
