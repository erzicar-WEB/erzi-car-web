import { getSettings } from "@/lib/data";
import { whatsappUrl } from "@/lib/whatsapp";
import { WhatsAppFabLink } from "./whatsapp-fab-link";

export async function WhatsAppFab() {
  const { contact } = await getSettings();
  if (!contact?.whatsapp) return null;
  return <WhatsAppFabLink href={whatsappUrl(contact.whatsapp, "Merhaba, ürünleriniz hakkında bilgi almak istiyorum.")} />;
}
