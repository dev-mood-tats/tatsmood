import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Enlaces de vista previa de borradores desde WordPress (mu-plugins/tatsmood-headless.php,
 * apartado «Vista previa»). WordPress firma «product:<id>:<caduca>» con el mismo secreto que
 * los avisos de caché (WC_WEBHOOK_SECRET aquí, TATSMOOD_REVALIDATE_SECRET en wp-config.php).
 * Sin una firma válida y sin caducar, la vista previa no enseña nada: así nadie puede ver
 * un borrador adivinando su número.
 */
export function isValidPreviewToken(id: number, expires: string | undefined, token: string | undefined): boolean {
  const secret = process.env.WC_WEBHOOK_SECRET;
  if (!secret || !expires || !token || !/^\d+$/.test(expires) || !/^[a-f0-9]{64}$/.test(token)) return false;
  if (Number(expires) * 1000 < Date.now()) return false;
  const expected = createHmac("sha256", secret).update(`product:${id}:${expires}`).digest();
  const received = Buffer.from(token, "hex");
  return received.length === expected.length && timingSafeEqual(received, expected);
}
