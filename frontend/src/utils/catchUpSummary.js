const DECISION_PATTERNS = [
  /\b(decided|agreed|agree|confirmed|confirm|finalized|finalize|approved|settled on|locked in|we'll go with|let's go with|going with|plan is|we will|let's do|booked|scheduled|deadline|moved to|rescheduled|voted|consensus)\b/i,
  /\b(final call|signed off|official|resolved|conclusion|action item|next step)\b/i,
];

const QUESTION_PATTERNS = [
  /\?$/,
  /\b(can you|could you|would you|will you|are you|did you|do you|have you|what do you think|thoughts|let me know|pls confirm|please confirm|any update)\b/i,
];

const URL_REGEX = /https?:\/\/[^\s<>()]+/gi;

function truncateText(text, max = 140) {
  const clean = (text || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1).trim()}…`;
}

function getSenderLabel(msg) {
  return msg.sender?.full_name || (msg.sender?.username ? `@${msg.sender.username}` : 'Member');
}

export function buildGroupCatchUpSummary(
  messages = [],
  currentUser = null,
  { isDirect = false } = {}
) {
  const incoming = messages.filter((m) => !m.is_deleted && m.sender_id !== currentUser?.id);

  const username = (currentUser?.username || '').toLowerCase();
  const fullName = (currentUser?.full_name || '').toLowerCase();
  const firstName = fullName.split(/\s+/)[0] || '';

  const keyDecisions = [];
  const questionsForYou = [];
  const sharedLinks = [];
  const seenUrls = new Set();

  for (const msg of incoming) {
    const content = (msg.content || '').trim();
    const sender = getSenderLabel(msg);

    // 1. Shared Links
    const textUrls = content.match(URL_REGEX) || [];
    for (const rawUrl of textUrls) {
      const url = rawUrl.replace(/[.,!?;:]+$/, '');
      if (!seenUrls.has(url)) {
        seenUrls.add(url);
        let domain = url;
        try {
          domain = new URL(url).hostname.replace(/^www\./, '');
        } catch {
          // keep raw
        }
        sharedLinks.push({
          id: `${msg.id}-${url}`,
          url,
          domain,
          context: truncateText(content.replace(rawUrl, '').trim(), 90),
          sender,
          createdAt: msg.created_at,
        });
      }
    }

    if (!content) continue;

    // 2. Questions Directed at You (in 1-to-1 chats, incoming questions are directed at you;
    // in group chats, match @username / name mentions or direct replies to your messages)
    const lower = content.toLowerCase();
    const mentionsUser =
      (username && (lower.includes(`@${username}`) || new RegExp(`\\b${username}\\b`, 'i').test(lower))) ||
      (firstName && firstName.length >= 2 && new RegExp(`\\b${firstName}\\b`, 'i').test(lower));
    const repliesToUser =
      msg.reply_to?.sender_id === currentUser?.id ||
      msg.reply_to?.sender?.id === currentUser?.id;
    const isQuestion =
      content.includes('?') || QUESTION_PATTERNS.some((re) => re.test(content));

    if (isQuestion && (isDirect || mentionsUser || repliesToUser)) {
      questionsForYou.push({
        id: msg.id,
        sender,
        text: truncateText(content, 160),
        reason: repliesToUser
          ? 'Replied to you'
          : mentionsUser
          ? 'Mentioned you'
          : 'Asked you',
        createdAt: msg.created_at,
      });
    }

    // 3. Key Decisions
    if (DECISION_PATTERNS.some((re) => re.test(content))) {
      keyDecisions.push({
        id: msg.id,
        sender,
        text: truncateText(content, 160),
        createdAt: msg.created_at,
      });
    }
  }

  // Fallback highlight if there were 100+ messages with no explicit decision keyword
  if (keyDecisions.length === 0 && incoming.length > 0) {
    const substantive = incoming
      .filter((m) => (m.content || '').trim().length >= 30 && !(m.content || '').trim().endsWith('?'))
      .slice(-4);
    for (const msg of substantive) {
      keyDecisions.push({
        id: msg.id,
        sender: getSenderLabel(msg),
        text: truncateText(msg.content, 150),
        createdAt: msg.created_at,
      });
    }
  }

  return {
    totalAnalyzed: incoming.length,
    keyDecisions: keyDecisions.slice(-6).reverse(),
    questionsForYou: questionsForYou.slice(-6).reverse(),
    sharedLinks: sharedLinks.slice(-8).reverse(),
  };
}
