import Script from "next/script";

/** A Crisp website ID is a UUID; anything else is ignored rather than written into a script. */
const CRISP_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Crisp support chat, only when `CRISP_WEBSITE_ID` is set. The hosted LedaChat
 * sets it; self-hosted installs leave it empty and never load Crisp. Read at
 * build time on static pages, so redeploy after changing it.
 */
export function CrispChat() {
  const id = process.env.CRISP_WEBSITE_ID?.trim();
  if (!id || !CRISP_ID.test(id)) return null;
  return (
    <Script id="crisp-chat" strategy="afterInteractive">
      {`window.$crisp = window.$crisp || [];
window.CRISP_WEBSITE_ID = ${JSON.stringify(id)};
const script = document.createElement("script");
script.src = "https://client.crisp.chat/l.js";
script.async = true;
document.head.appendChild(script);`}
    </Script>
  );
}
