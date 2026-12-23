// Шифрование видео: AES-256-GCM, ключ из секретной фразы (PBKDF2). Формат: соль(16) + iv(12) + данные.
const Secret = {
  // регистр, лишние пробелы и «ё» не важны
  normalize: s => s.normalize('NFC').toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ').trim(),
  async key(phrase, salt, use) {
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(Secret.normalize(phrase)), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 600000 }, base, { name: 'AES-GCM', length: 256 }, false, [use]);
  },
  async encrypt(data, phrase) {
    const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
    const body = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await Secret.key(phrase, salt, 'encrypt'), data);
    return new Blob([salt, iv, body]);
  },
  async decrypt(buf, phrase) {
    const b = new Uint8Array(buf);
    const data = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.subarray(16, 28) }, await Secret.key(phrase, b.subarray(0, 16), 'decrypt'), b.subarray(28));
    const brand = new TextDecoder().decode(new Uint8Array(data, 4, Math.min(6, data.byteLength - 4)));
    return new Blob([data], { type: brand === 'ftypqt' ? 'video/quicktime' : 'video/mp4' });
  }
};
