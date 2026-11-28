import { createServer } from "node:http";
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { extname, resolve, sep } from "node:path";

const root = fileURLToPath(new URL("../", import.meta.url));
const portArgument = process.argv.indexOf("--port");
const port = Number(process.env.PORT || (portArgument >= 0 ? process.argv[portArgument + 1] : 4173));
const mime = new Map([
  [".html", "text/html; charset=utf-8"],
  [".js", "text/javascript; charset=utf-8"],
  [".css", "text/css; charset=utf-8"],
  [".md", "text/plain; charset=utf-8"],
  [".cs", "text/plain; charset=utf-8"],
  [".csproj", "text/xml; charset=utf-8"],
]);

createServer(async (request, response) => {
  try {
    const url = new URL(request.url, "http://localhost");
    const pathname = decodeURIComponent(url.pathname);
    const relative = pathname === "/" ? "index.html" : pathname.slice(1);
    const path = resolve(root, relative);
    const permitted = relative === "index.html" || ["src", "examples"].some(
      (directory) => path.startsWith(resolve(root, directory) + sep),
    );
    if (!permitted || !(await stat(path)).isFile()) throw new Error("Not found");
    response.writeHead(200, {
      "Content-Type": mime.get(extname(path)) || "application/octet-stream",
      "Cache-Control": "no-store",
    });
    createReadStream(path).pipe(response);
  } catch {
    response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    response.end("Not found");
  }
}).listen(port, "0.0.0.0", () => {
  console.log(`Electrical Technology Lab on port ${port}`);
});
