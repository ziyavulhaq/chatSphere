export const FILE_LIMITS = {
  IMAGE_MB: 8,
  VIDEO_MB: 40,
  DOCUMENT_MB: 15,
  AUDIO_MB: 12,
};

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const ALLOWED_VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime'];
const ALLOWED_AUDIO_TYPES = ['audio/webm', 'audio/mp4', 'audio/mpeg', 'audio/ogg', 'audio/wav'];
const ALLOWED_DOC_TYPES = [
  'application/pdf',
  'text/plain',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/zip',
];

export function validateUsername(username) {
  const clean = (username || '').trim();
  if (clean.length < 3 || clean.length > 24) {
    return 'Username must be between 3 and 24 characters.';
  }
  if (!/^[a-zA-Z0-9_]+$/.test(clean)) {
    return 'Username can only contain letters, numbers, and underscores.';
  }
  return null;
}

export function validateEmail(email) {
  const clean = (email || '').trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
    return 'Please enter a valid email address.';
  }
  return null;
}

export function validatePassword(password) {
  if (!password || password.length < 8) {
    return 'Password must be at least 8 characters long.';
  }
  if (!password.trim()) {
    return 'Password cannot consist only of spaces.';
  }
  return null;
}

export function validateWebsiteUrl(url) {
  const clean = (url || '').trim();
  if (!clean) return null;
  try {
    const parsed = new URL(clean);
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      return 'Website URL must start with http:// or https://.';
    }
    return null;
  } catch {
    return 'Please enter a valid website URL (e.g. https://example.com).';
  }
}

export function validateUploadFile(file, kind = 'any') {
  if (!file) return 'No file selected.';
  const mime = file.type;
  const mb = file.size / (1024 * 1024);

  if (kind === 'image') {
    if (!ALLOWED_IMAGE_TYPES.includes(mime)) {
      return 'Only JPG, PNG, WebP, or GIF images are allowed.';
    }
    if (mb > FILE_LIMITS.IMAGE_MB) {
      return `Image must be smaller than ${FILE_LIMITS.IMAGE_MB} MB.`;
    }
    return null;
  }

  if (kind === 'video') {
    if (!ALLOWED_VIDEO_TYPES.includes(mime)) {
      return 'Only MP4, WebM, or MOV videos are allowed.';
    }
    if (mb > FILE_LIMITS.VIDEO_MB) {
      return `Video must be smaller than ${FILE_LIMITS.VIDEO_MB} MB.`;
    }
    return null;
  }

  if (kind === 'audio') {
    if (!ALLOWED_AUDIO_TYPES.some((t) => mime.startsWith(t.split(';')[0]))) {
      return 'Unsupported audio format.';
    }
    if (mb > FILE_LIMITS.AUDIO_MB) {
      return `Voice message must be smaller than ${FILE_LIMITS.AUDIO_MB} MB.`;
    }
    return null;
  }

  if (kind === 'document') {
    if (!ALLOWED_DOC_TYPES.includes(mime)) {
      return 'Only PDF, TXT, DOC/DOCX, XLS/XLSX, or ZIP documents are allowed.';
    }
    if (mb > FILE_LIMITS.DOCUMENT_MB) {
      return `Document must be smaller than ${FILE_LIMITS.DOCUMENT_MB} MB.`;
    }
    return null;
  }

  const allAllowed = [
    ...ALLOWED_IMAGE_TYPES,
    ...ALLOWED_VIDEO_TYPES,
    ...ALLOWED_DOC_TYPES,
    ...ALLOWED_AUDIO_TYPES,
  ];
  if (!allAllowed.includes(mime)) {
    return 'Unsupported file type.';
  }
  const maxMb = ALLOWED_VIDEO_TYPES.includes(mime)
    ? FILE_LIMITS.VIDEO_MB
    : FILE_LIMITS.DOCUMENT_MB;
  if (mb > maxMb) {
    return `File exceeds the ${maxMb} MB size limit.`;
  }
  return null;
}

export function detectAttachmentType(file) {
  if (!file) return 'text';
  if (ALLOWED_IMAGE_TYPES.includes(file.type)) return 'image';
  if (ALLOWED_VIDEO_TYPES.includes(file.type)) return 'video';
  if (ALLOWED_AUDIO_TYPES.some((t) => file.type.startsWith(t))) return 'audio';
  return 'document';
}
