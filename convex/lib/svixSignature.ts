function safeEqual(left: string, right: string): boolean {
  if (left.length !== right.length) return false;
  let difference = 0;
  for (let index = 0; index < left.length; index += 1) {
    difference |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }
  return difference === 0;
}

function base64Bytes(value: string): Uint8Array {
  const normalized = value.replaceAll('-', '+').replaceAll('_', '/');
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
  return Uint8Array.from(atob(padded), (character) => character.charCodeAt(0));
}

export async function verifySvixSignature(args: {
  secret: string | undefined;
  eventId: string;
  timestamp: string;
  signatures: string;
  body: string;
  now?: number;
}): Promise<boolean> {
  if (!args.secret?.trim() || !args.eventId || !args.signatures) return false;
  const seconds = Number(args.timestamp);
  const now = args.now ?? Date.now();
  if (!Number.isFinite(seconds) || Math.abs(now / 1000 - seconds) > 5 * 60) return false;

  let secret: Uint8Array;
  try {
    const configured = args.secret.trim();
    secret = base64Bytes(configured.startsWith('whsec_') ? configured.slice(6) : configured);
  } catch {
    return false;
  }

  try {
    const key = await crypto.subtle.importKey(
      'raw',
      new Uint8Array(secret).buffer as ArrayBuffer,
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign'],
    );
    const expected = new Uint8Array(await crypto.subtle.sign(
      'HMAC',
      key,
      new TextEncoder().encode(`${args.eventId}.${args.timestamp}.${args.body}`),
    ));
    let binary = '';
    for (const byte of expected) binary += String.fromCharCode(byte);
    const expectedBase64 = btoa(binary);
    return args.signatures.split(' ').some((entry) => {
      const [version, signature] = entry.split(',');
      return version === 'v1' && Boolean(signature) && safeEqual(signature, expectedBase64);
    });
  } catch {
    return false;
  }
}
