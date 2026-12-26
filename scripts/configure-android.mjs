import fs from 'node:fs';
import path from 'node:path';

const argStore = process.argv.find((a) => a.startsWith('--store='))?.split('=')[1];
const storeFlavor = (argStore || process.env.STORE_FLAVOR || process.env.VITE_STORE_FLAVOR || 'bazaar').toLowerCase();

if (storeFlavor !== 'bazaar' && storeFlavor !== 'myket') {
  console.error(`Invalid store flavor "${storeFlavor}". Use --store=bazaar or --store=myket.`);
  process.exit(1);
}

console.log(`Configuring Android project strictly for store flavor: ${storeFlavor}`);

const manifestPath = path.resolve('android/app/src/main/AndroidManifest.xml');
if (!fs.existsSync(manifestPath)) {
  console.error(`AndroidManifest.xml not found at ${manifestPath}`);
  process.exit(1);
}

let manifest = fs.readFileSync(manifestPath, 'utf8');

// 1. Lock MainActivity to landscape orientation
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

// 2. Strip any previous store-specific entries so re-running stays 100% isolated
manifest = manifest.replace(/\n?\s*<!--\s*STORE_BILLING_START[\s\S]*?STORE_BILLING_END\s*-->/g, '');
manifest = manifest.replace(/\n?\s*<uses-permission[^>]*PAY_THROUGH_BAZAAR[^>]*\/>/g, '');
manifest = manifest.replace(/\n?\s*<uses-permission[^>]*ir\.mservices\.market\.BILLING[^>]*\/>/g, '');

// 3. Inject strictly ONLY the selected store's permission & Android 11+ <queries>
if (storeFlavor === 'bazaar') {
  const bazaarManifestBlock = `
    <!-- STORE_BILLING_START: bazaar -->
    <uses-permission android:name="com.farsitel.bazaar.permission.PAY_THROUGH_BAZAAR" />
    <queries>
        <package android:name="com.farsitel.bazaar" />
    </queries>
    <!-- STORE_BILLING_END -->`;
  manifest = manifest.replace('</manifest>', `${bazaarManifestBlock}\n</manifest>`);
} else {
  const myketManifestBlock = `
    <!-- STORE_BILLING_START: myket -->
    <uses-permission android:name="ir.mservices.market.BILLING" />
    <queries>
        <package android:name="ir.mservices.market" />
        <intent>
            <action android:name="ir.mservices.market.InAppBillingService.BIND" />
        </intent>
    </queries>
    <!-- STORE_BILLING_END -->`;
  manifest = manifest.replace('</manifest>', `${myketManifestBlock}\n</manifest>`);
}

fs.writeFileSync(manifestPath, manifest, 'utf8');
console.log(`Updated AndroidManifest.xml (${storeFlavor} billing + sensorLandscape).`);

// 4. Enable fullscreen & display cutout support in styles.xml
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

// 5. Configure official Maven repository in android/settings.gradle or android/build.gradle
const repoUrl = storeFlavor === 'bazaar' ? 'https://jitpack.io' : 'https://maven.myket.ir';
const gradleSettingsPath = path.resolve('android/settings.gradle');
const rootBuildGradlePath = path.resolve('android/build.gradle');
let repoInjected = false;

if (fs.existsSync(rootBuildGradlePath)) {
  let rootGradle = fs.readFileSync(rootBuildGradlePath, 'utf8');
  // Remove opposite store repo if re-run locally
  rootGradle = rootGradle.replace(/\s*maven\s*\{\s*url\s*['"]https:\/\/(jitpack\.io|maven\.myket\.ir)['"]\s*\}/g, '');
  if (/allprojects\s*\{[\s\S]*?repositories\s*\{/.test(rootGradle)) {
    rootGradle = rootGradle.replace(
      /(allprojects\s*\{[\s\S]*?repositories\s*\{)/,
      `$1\n        maven { url '${repoUrl}' }`
    );
    fs.writeFileSync(rootBuildGradlePath, rootGradle, 'utf8');
    repoInjected = true;
    console.log(`Added ${repoUrl} to android/build.gradle.`);
  }
}

if (!repoInjected && fs.existsSync(gradleSettingsPath)) {
  let settingsGradle = fs.readFileSync(gradleSettingsPath, 'utf8');
  settingsGradle = settingsGradle.replace(/\s*maven\s*\{\s*url\s*['"]https:\/\/(jitpack\.io|maven\.myket\.ir)['"]\s*\}/g, '');
  if (/repositories\s*\{/.test(settingsGradle)) {
    settingsGradle = settingsGradle.replace(
      /(repositories\s*\{)/,
      `$1\n        maven { url '${repoUrl}' }`
    );
    fs.writeFileSync(gradleSettingsPath, settingsGradle, 'utf8');
    console.log(`Added ${repoUrl} to android/settings.gradle.`);
  }
}

// 6. Configure official Gradle SDK dependency & placeholders strictly for the active store
const appBuildGradlePath = path.resolve('android/app/build.gradle');
if (fs.existsSync(appBuildGradlePath)) {
  let appGradle = fs.readFileSync(appBuildGradlePath, 'utf8');

  // Remove any previous store billing block
  appGradle = appGradle.replace(/\n?\s*\/\/\s*STORE_BILLING_START[\s\S]*?\/\/\s*STORE_BILLING_END/g, '');
  appGradle = appGradle.replace(/\n?\s*implementation\s+['"]com\.github\.cafebazaar\.Poolakey:poolakey:[^'"]+['"]/g, '');
  appGradle = appGradle.replace(/\n?\s*implementation\s+['"]ir\.myket:billing:[^'"]+['"]/g, '');

  if (storeFlavor === 'bazaar') {
    const depBlock = `    // STORE_BILLING_START: bazaar\n    implementation 'com.github.cafebazaar.Poolakey:poolakey:2.3.0'\n    // STORE_BILLING_END`;
    appGradle = appGradle.replace(/(dependencies\s*\{)/, `$1\n${depBlock}`);
  } else {
    const placeholdersBlock = `        // STORE_BILLING_START: myket\n        def marketApplicationId = "ir.mservices.market"\n        def marketBindAddress = "ir.mservices.market.InAppBillingService.BIND"\n        manifestPlaceholders += [\n            marketApplicationId: "\${marketApplicationId}",\n            marketBindAddress  : "\${marketBindAddress}",\n            marketPermission   : "\${marketApplicationId}.BILLING"\n        ]\n        // STORE_BILLING_END`;
    appGradle = appGradle.replace(/(defaultConfig\s*\{)/, `$1\n${placeholdersBlock}`);
    const depBlock = `    // STORE_BILLING_START: myket\n    implementation 'ir.myket:billing:2.3'\n    // STORE_BILLING_END`;
    appGradle = appGradle.replace(/(dependencies\s*\{)/, `$1\n${depBlock}`);
  }

  fs.writeFileSync(appBuildGradlePath, appGradle, 'utf8');
  console.log(`Updated android/app/build.gradle strictly for ${storeFlavor}.`);
}

// 7. Write store flavor string resource for native side inspection
const stringsPath = path.resolve('android/app/src/main/res/values/store_flavor.xml');
fs.writeFileSync(
  stringsPath,
  `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <string name="store_flavor">${storeFlavor}</string>\n</resources>\n`,
  'utf8'
);

// 8. Final safety assertion: zero opposite-store leakage in Manifest or app/build.gradle
const checkFiles = [manifestPath, appBuildGradlePath].filter((p) => fs.existsSync(p));
const forbidden = storeFlavor === 'bazaar'
  ? ['myket', 'ir.mservices']
  : ['bazaar', 'poolakey', 'farsitel'];

for (const file of checkFiles) {
  const content = fs.readFileSync(file, 'utf8').toLowerCase();
  for (const token of forbidden) {
    if (content.includes(token)) {
      console.error(`ISOLATION ERROR: Found forbidden "${token}" token inside ${file} during ${storeFlavor} build!`);
      process.exit(1);
    }
  }
}

console.log(`Isolation check PASSED for ${storeFlavor} Android configuration.`);
