#!/bin/sh
# Builds build/kleos.apk with the plain Android command-line tools, no Gradle.
# Usage: ./build.sh [install]   TOOLS can point at another copy of the tools.
# APP and NAME set the app id and the name under its icon, so this game installs beside Kleos.
set -eu
cd "$(dirname "$0")"
TOOLS="${TOOLS:-$(cd .. && pwd)/.android-tools}"
export JAVA_HOME="${JAVA_HOME_17:-$(echo "$TOOLS"/x/jdk/*/Contents/Home)}" HOME="$TOOLS/home"
export PATH="$JAVA_HOME/bin:$PATH"
BT="$TOOLS/x/bt/android-16"; JAR="$TOOLS/x/pf/android-36/android.jar"; ADB="$TOOLS/x/pt/platform-tools/adb"
APP="${APP:-com.golemstreantsrobots.game}"; NAME="${NAME:-Golems Treants Robots}"
OUT=build; rm -rf "$OUT/work"; mkdir -p "$OUT/work/classes" "$HOME"
sed "s/android:label=\"[^\"]*\"/android:label=\"$NAME\"/" android/AndroidManifest.xml > "$OUT/work/AndroidManifest.xml"
"$BT/aapt2" compile --dir android/res -o "$OUT/work/res.zip"
"$BT/aapt2" link -o "$OUT/work/base.apk" -I "$JAR" --manifest "$OUT/work/AndroidManifest.xml" --rename-manifest-package "$APP" -A www "$OUT/work/res.zip"
javac -nowarn -Xlint:-options -source 8 -target 8 -bootclasspath "$JAR:$BT/core-lambda-stubs.jar" -d "$OUT/work/classes" $(find android/src -name '*.java')
"$BT/d8" --release --min-api 26 --lib "$JAR" --output "$OUT/work" $(find "$OUT/work/classes" -name '*.class')
(cd "$OUT/work" && zip -q base.apk classes.dex)
"$BT/zipalign" -f 4 "$OUT/work/base.apk" "$OUT/work/aligned.apk"
# A throwaway signing key, made on the first build and kept out of git. Updates need the same key.
[ -f debug.keystore ] || keytool -genkeypair -keystore debug.keystore -storepass android -keypass android -alias debug -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Kleos Debug" 2>/dev/null
"$BT/apksigner" sign --ks debug.keystore --ks-pass pass:android --out "$OUT/kleos.apk" "$OUT/work/aligned.apk"
"$BT/apksigner" verify "$OUT/kleos.apk"
echo "Built $OUT/kleos.apk ($(du -h "$OUT/kleos.apk" | cut -f1 | tr -d ' '))"
if [ "${1:-}" = install ]; then "$ADB" install -r "$OUT/kleos.apk"; "$ADB" shell am start -n "$APP/com.kleos.mobile.MainActivity"; fi
