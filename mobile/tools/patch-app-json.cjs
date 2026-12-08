const fs = require("fs");

const file = "app.json";
const json = JSON.parse(fs.readFileSync(file, "utf8"));
const e = json.expo;

e.name = "Smart Farm";
e.version = e.version || "1.0.0";
e.orientation = "portrait";
e.android = { ...(e.android || {}), package: "com.smartagriculture.app" };
if (fs.existsSync("google-services.json")) e.android.googleServicesFile = "./google-services.json";

const managed = ["expo-notifications", "expo-image-picker", "expo-location"];
const plugins = (e.plugins || []).filter((p) => !managed.includes(Array.isArray(p) ? p[0] : p));
plugins.push(
  ["expo-notifications", { color: "#2E7D32" }],
  ["expo-image-picker", {
    photosPermission: "Allow Smart Farm to access your photos so you can attach pictures.",
    cameraPermission: "Allow Smart Farm to use the camera to photograph crops.",
  }],
  ["expo-location", { locationWhenInUsePermission: "Allow Smart Farm to use your location to show local weather." }],
);
e.plugins = plugins;

fs.writeFileSync(file, JSON.stringify(json, null, 2) + "\n");
console.log("app.json updated");
