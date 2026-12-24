import type { Metadata } from "next";
import { AlertSettings } from "@/components/alert-settings";
import { DIGEST_HOUR, TIME_ZONE } from "@/lib/refresh";

export const metadata: Metadata = { title: "Alerts" };

export default function Alerts() {
  return (
    <div className="page">
      <h1>Alerts</h1>
      <p>Choose what this device is notified about. No account or email address is needed.</p>
      <AlertSettings hour={`${String(DIGEST_HOUR).padStart(2, "0")}:00 (${TIME_ZONE.replace("_", " ")} time)`} />
    </div>
  );
}
