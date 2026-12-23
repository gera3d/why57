const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const repositoryRoot = path.resolve(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(repositoryRoot, "case-studies", file), "utf8");
const stories = [
  "health-for-california-review-engine.html",
  "drivesavers-seo-overhaul.html",
  "nuvolum-deployment-platform.html",
  "dent-experts-storm-ops-flow.html",
  "ux-owl-sonoma-attorneys.html"
];

test("every story has one headline, a way to book, and the limits of its evidence", () => {
  for (const file of stories) {
    const html = read(file);
    assert.equal((html.match(/<h1\b/g) || []).length, 1, `${file} needs one clear headline`);
    assert.match(html, /<button class="b" data-call>/, `${file} needs a call button`);
    assert.match(html, /href="https:\/\/calendar\.app\.google\/93NLV73sQd1DXuUB6"/, `${file} should use the current booking calendar`);
    assert.match(html, /To be fair/, `${file} should say what its evidence does not show`);
    assert.match(html, new RegExp(`https:\\/\\/why57\\.com\\/case-studies\\/${file.replace(".", "\\.")}`), `${file} should keep its address in structured data`);
  }
});

test("earlier jobs are not called clients of 57", () => {
  const home = fs.readFileSync(path.join(repositoryRoot, "index.html"), "utf8");
  const clients = home.match(/<h3>Client stories<\/h3>([\s\S]*?)<h3>/)[1];
  assert.doesNotMatch(clients, /DriveSavers|Nuvolum|UX Owl/);
  assert.match(read("drivesavers-seo-overhaul.html"), /The 27% is DriveSavers’ own figure/);
});

test("unverified claims stay off the UX Owl story", () => {
  assert.doesNotMatch(read("ux-owl-sonoma-attorneys.html").replace(/<head>[\s\S]*?<\/head>/, ""), /30\s*(?:to|-|–|%)\s*(?:50)?/);
});
