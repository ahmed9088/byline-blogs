/**
 * @param {unknown} value
 * @returns {string}
 */
export const escapeXml = (value) =>
  String(value ?? '').replace(/[<>&"']/g, (character) => ({
    '<': '&lt;',
    '>': '&gt;',
    '&': '&amp;',
    '"': '&quot;',
    "'": '&apos;',
  })[character]);
