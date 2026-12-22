const { createServer } = require("http");
const { parse } = require("url");
const fs = require("fs");
const path = require("path");
const next = require("next");

const port = parseInt(process.env.PORT || "3000", 10);
const app = next({ dev: false });
const handle = app.getRequestHandler();

const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads");
const UPLOAD_MIME = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".gif": "image/gif",
};

function serveUpload(req, res, pathname) {
  if (!pathname.startsWith("/uploads/")) {
    return false;
  }
  let target;
  try {
    target = path.normalize(
      path.join(
        UPLOAD_DIR,
        decodeURIComponent(pathname.slice("/uploads/".length)),
      ),
    );
  } catch {
    return false;
  }
  if (!target.startsWith(UPLOAD_DIR + path.sep)) {
    return false;
  }
  fs.stat(target, (err, stat) => {
    if (err || !stat.isFile()) {
      res.statusCode = 404;
      res.setHeader("Content-Type", "text/plain");
      res.end("Not found");
      return;
    }
    res.setHeader(
      "Content-Type",
      UPLOAD_MIME[path.extname(target).toLowerCase()] ||
        "application/octet-stream",
    );
    res.setHeader("Content-Length", stat.size);
    res.setHeader("Cache-Control", "public, max-age=86400");
    fs.createReadStream(target).pipe(res);
  });
  return true;
}

app.prepare().then(() => {
  createServer((req, res) => {
    const parsedUrl = parse(req.url, true);
    if (!serveUpload(req, res, parsedUrl.pathname || "")) {
      handle(req, res, parsedUrl);
    }
  }).listen(port, () => {
    console.log(`Ready on port ${port}`);
  });
});
