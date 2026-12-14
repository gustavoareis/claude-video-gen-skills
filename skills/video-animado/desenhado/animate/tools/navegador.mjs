// Reserva de navegador: se o Chromium do Playwright não foi baixado (rede que bloqueia o CDN do Playwright),
// usa o Chrome ou o Edge já instalados no computador. PLAYWRIGHT_CHROME=<caminho> força um executável.
export function reserva(chromium) {
  if (!chromium || chromium.__reserva) return chromium;
  const orig = chromium.launch.bind(chromium);
  chromium.launch = async (o = {}) => {
    if (process.env.PLAYWRIGHT_CHROME) return orig({ ...o, executablePath: process.env.PLAYWRIGHT_CHROME });
    try { return await orig(o); } catch (e) {
      if (!/Executable doesn't exist|browserType\.launch/i.test(String(e?.message))) throw e;
      for (const channel of ['chrome', 'msedge']) { try { return await orig({ ...o, channel }); } catch {} }
      throw e;
    }
  };
  chromium.__reserva = true;
  return chromium;
}
