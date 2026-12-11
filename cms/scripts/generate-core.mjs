// Jednorazowy generator plików core (controller/route/service) dla typów treści.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const apis = [
  "edition",
  "news-item",
  "article",
  "gallery",
  "result",
  "sponsor",
  "registration",
  "static-page",
];

const kinds = {
  controllers: "createCoreController",
  routes: "createCoreRouter",
  services: "createCoreService",
};

for (const api of apis) {
  for (const [dir, factory] of Object.entries(kinds)) {
    const target = join("src", "api", api, dir);
    mkdirSync(target, { recursive: true });
    writeFileSync(
      join(target, `${api}.ts`),
      `import { factories } from '@strapi/strapi';\n\nexport default factories.${factory}('api::${api}.${api}');\n`
    );
  }
}
console.log("OK");
