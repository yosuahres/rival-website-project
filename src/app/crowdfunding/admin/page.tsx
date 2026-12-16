import ProgressSettingsForm from "@/components/crowdfunding/ProgressSettingsForm";
import { getSiteSettings } from "@/lib/crowdfunding/settings";

export default async function AdminPage() {
  const settings = await getSiteSettings();
  return <ProgressSettingsForm settings={settings} />;
}
