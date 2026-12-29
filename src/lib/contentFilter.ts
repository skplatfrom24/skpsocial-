import type { AdminSettings } from '../types/skp.ts';

export interface ContentCheckResult {
  allowed: boolean;
  sanitizedText: string;
  reasons: string[];
  shouldWarn: boolean;
  detectedLanguage: 'English' | 'বাংলা' | 'हिन्दी' | 'العربية' | 'Unknown';
}

const PHONE_REGEX = /(\+?\d[\d\s\-()]{6,}\d)/g;
const URL_REGEX = /(https?:\/\/[^\s]+|www\.[^\s]+|\b[a-z0-9-]+\.(com|net|org|io|app|xyz|me|co|link)\b)/gi;
const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
const ADULT_WORDS = ['nsfw', 'xxx', 'escort', 'porn', 'nude'];

export function detectLanguage(text: string): ContentCheckResult['detectedLanguage'] {
  if (/[\u0980-\u09FF]/.test(text)) return 'বাংলা';
  if (/[\u0900-\u097F]/.test(text)) return 'हिन्दी';
  if (/[\u0600-\u06FF]/.test(text)) return 'العربية';
  if (/[a-zA-Z]/.test(text)) return 'English';
  return 'Unknown';
}

export function inspectContent(
  input: string,
  settings: AdminSettings,
  surface: 'chat' | 'comment' | 'bio' | 'username' | 'liveChat' = 'chat'
): ContentCheckResult {
  const cd = settings.contentDetection;
  const lm = settings.languageMediaFilter;
  let sanitized = input;
  const reasons: string[] = [];
  const lang = detectLanguage(input);

  const surfaceFiltered =
    (surface === 'chat' && settings.chat.enabled) ||
    (surface === 'comment' && lm.commentFilter) ||
    (surface === 'bio' && lm.bioFilter) ||
    (surface === 'username' && lm.usernameFilter) ||
    (surface === 'liveChat' && lm.liveChatFilter);

  if (surfaceFiltered && lm.blockedLanguages.includes(lang as never)) {
    reasons.push(`Language blocked: ${lang}`);
  }

  if (cd.enabled || (surface === 'chat' && (settings.chat.blockLinks || settings.chat.blockPhoneNumbers))) {
    if ((cd.detectLinks || (surface === 'chat' && settings.chat.blockLinks) || (surface === 'bio' && settings.profile.blockOutsideLinks)) && URL_REGEX.test(input)) {
      reasons.push('External link detected');
      if (cd.replaceWithMask || lm.autoReplaceMask) {
        sanitized = sanitized.replace(URL_REGEX, '***');
      }
    }
    if ((cd.detectPhone || (surface === 'chat' && settings.chat.blockPhoneNumbers)) && PHONE_REGEX.test(input)) {
      reasons.push('Phone number detected');
      if (cd.replaceWithMask || lm.autoReplaceMask) {
        sanitized = sanitized.replace(PHONE_REGEX, '***');
      }
    }
    if (cd.detectEmail && EMAIL_REGEX.test(input)) {
      reasons.push('Email address detected');
      if (cd.replaceWithMask || lm.autoReplaceMask) {
        sanitized = sanitized.replace(EMAIL_REGEX, '***');
      }
    }

    const bannedSet = new Set(
      `${cd.blockedWords},${settings.chat.blockedWords}`
        .split(',')
        .map((w) => w.trim().toLowerCase())
        .filter(Boolean)
    );
    if (cd.detectAdult) {
      ADULT_WORDS.forEach((w) => bannedSet.add(w));
    }

    if (cd.detectBannedWords && bannedSet.size > 0) {
      const lower = sanitized.toLowerCase();
      for (const word of bannedSet) {
        if (lower.includes(word)) {
          reasons.push(`Restricted term: ${word}`);
          if (cd.replaceWithMask || lm.autoReplaceMask) {
            const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            sanitized = sanitized.replace(new RegExp(escaped, 'gi'), '***');
          }
        }
      }
    }

    if (cd.detectSpam) {
      const repeated = /(.)\1{6,}/.test(input);
      if (repeated) {
        reasons.push('Spam repetition detected');
      }
    }
  }

  const allowed = !(cd.autoBlock && reasons.length > 0 && !cd.replaceWithMask && !lm.autoReplaceMask) &&
    !reasons.some((r) => r.startsWith('Language blocked:'));

  return {
    allowed,
    sanitizedText: sanitized,
    reasons,
    shouldWarn: reasons.length > 0,
    detectedLanguage: lang,
  };
}
