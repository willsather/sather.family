import { localDev, none, vercelOidc } from "eve/channels/auth";
import { eveChannel } from "eve/channels/eve";

export default eveChannel({
  // sather.family is a public family archive website and this agent exposes only
  // read-only archival lookup tools (defaultTools: false, no sandbox/shell access).
  auth: [vercelOidc(), localDev(), none()],
});
