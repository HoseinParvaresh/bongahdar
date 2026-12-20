import fs from 'node:fs';
import path from 'node:path';

const manifestPath = path.resolve('android/app/src/main/AndroidManifest.xml');

if (!fs.existsSync(manifestPath)) {
  console.error(`AndroidManifest.xml not found at ${manifestPath}`);
  process.exit(1);
}

let manifest = fs.readFileSync(manifestPath, 'utf8');

// Lock the main game activity to landscape orientation (matching the game's landscape-only UI)
const activityTagPattern = /<activity\b([\s\S]*?android:name="[^"]*MainActivity"[\s\S]*?)>/;
if (!activityTagPattern.test(manifest)) {
  console.error('Could not locate MainActivity <activity> tag in AndroidManifest.xml');
  process.exit(1);
}

manifest = manifest.replace(activityTagPattern, (fullMatch, attrs) => {
  let updatedAttrs = attrs;
  if (/android:screenOrientation="/.test(updatedAttrs)) {
    updatedAttrs = updatedAttrs.replace(
      /android:screenOrientation="[^"]*"/,
      'android:screenOrientation="sensorLandscape"'
    );
  } else {
    updatedAttrs = `${updatedAttrs}\n            android:screenOrientation="sensorLandscape"`;
  }
  return `<activity${updatedAttrs}>`;
});

fs.writeFileSync(manifestPath, manifest, 'utf8');
console.log('Updated AndroidManifest.xml: locked MainActivity to sensorLandscape.');

// Optional: ensure fullscreen game feel in styles.xml if present
const stylesPath = path.resolve('android/app/src/main/res/values/styles.xml');
if (fs.existsSync(stylesPath)) {
  let styles = fs.readFileSync(stylesPath, 'utf8');
  if (!styles.includes('android:windowFullscreen')) {
    const noActionBarPattern = /(<style\s+name="AppTheme\.NoActionBar"[^>]*>)/;
    if (noActionBarPattern.test(styles)) {
      styles = styles.replace(
        noActionBarPattern,
        `$1\n        <item name="android:windowFullscreen">true</item>\n        <item name="android:windowLayoutInDisplayCutoutMode">shortEdges</item>`
      );
      fs.writeFileSync(stylesPath, styles, 'utf8');
      console.log('Updated styles.xml: enabled fullscreen and display cutout support.');
    }
  }
}
