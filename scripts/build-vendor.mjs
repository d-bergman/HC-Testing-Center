import { build } from "esbuild";
await build({
  entryPoints: {
    "firebase-app": "firebase/app", "firebase-auth": "firebase/auth", "firebase-database": "firebase/database",
    "dompurify": "dompurify", "marked": "marked", "lucide": "lucide"
  },
  bundle: true, splitting: true, format: "esm", minify: true, platform: "browser", target: "es2022", outdir: "assets/vendor"
});
console.log("Browser dependencies built into assets/vendor.");
