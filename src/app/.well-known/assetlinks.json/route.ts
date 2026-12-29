// Lets share links open the Android app, as apple-app-site-association does on
// iOS. The fingerprint is of the key that signed the installed app: this one is
// the debug key. Add the release key's when the app goes on Google Play, or its
// links open in the browser.
export function GET() {
  return Response.json([
    {
      relation: ["delegate_permission/common.handle_all_urls"],
      target: {
        namespace: "android_app",
        package_name: "me.babono.kotek",
        sha256_cert_fingerprints: [
          "06:78:18:BB:45:E0:45:37:80:C8:5A:46:0F:4B:E3:8C:19:63:9A:4F:2D:DB:4A:35:99:71:44:4C:FE:E6:30:50",
        ],
      },
    },
  ]);
}
