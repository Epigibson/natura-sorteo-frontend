/** Comparte la landing pública del sorteo (sin exponer folios ni códigos privados). */
export async function sharePublicRaffle(
  slug: string,
  title?: string,
  prize?: string,
  priceMin = 30,
  priceMax = 50,
): Promise<'native' | 'whatsapp'> {
  const url = `${window.location.origin}/sorteo/${slug}`;
  const headline = title || 'Sorteo Natura';
  const prizeLine = prize ? `🎁 Premio: ${prize}\n` : '';
  const text =
    `🎟️ ¡Ya tengo mi boleto en ${headline}!\n` +
    prizeLine +
    `🎰 Raspadito digital de $${priceMin} a $${priceMax} MXN.\n` +
    `🍀 Escoge tu folio y raspa el tuyo aquí: ${url}`;

  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({ title: headline, text, url });
      return 'native';
    } catch {
      // Si el usuario cancela o falla Web Share, cae a WhatsApp
    }
  }

  window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank');
  return 'whatsapp';
}
