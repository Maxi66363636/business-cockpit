// Beim Mac-Bau auf Linux: App ad-hoc signieren (sonst startet sie auf Apple-Silicon-Macs nicht).
const { execFileSync } = require('child_process');
const path = require('path');
exports.default = async function (context) {
  if (context.electronPlatformName !== 'darwin' || process.platform === 'darwin') return;
  const app = path.join(context.appOutDir, `${context.packager.appInfo.productFilename}.app`);
  execFileSync('rcodesign', ['sign', app], { stdio: 'inherit' });
};
