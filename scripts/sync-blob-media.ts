import { config } from "dotenv";

config({ path: ".env.local" });
config();

import fs from "node:fs/promises";
import path from "node:path";
import { list, put } from "@vercel/blob";

interface MediaTarget {
  key: string;
  pathname: string;
  localPath?: string;
  remoteUrl?: string;
  contentType: string;
}

const TARGETS: MediaTarget[] = [
  {
    key: "william-sather",
    pathname: "family/core/william-sather.jpeg",
    localPath: "public/pictures/core/william-sather.jpeg",
    contentType: "image/jpeg",
  },
  {
    key: "benjamin-sather",
    pathname: "family/core/benjamin-sather.jpeg",
    localPath: "public/pictures/core/benjamin-sather.jpeg",
    contentType: "image/jpeg",
  },
  {
    key: "jonathan-sather",
    pathname: "family/core/jonathan-sather.jpeg",
    localPath: "public/pictures/core/jonathan-sather.jpeg",
    contentType: "image/jpeg",
  },
  {
    key: "michael-leigha-sather",
    pathname: "family/core/michael-leigha-sather.jpeg",
    localPath: "public/pictures/core/michael-leigha-sather.jpeg",
    contentType: "image/jpeg",
  },
  {
    key: "christian-mathea-sather",
    pathname: "family/sather/christian-mathea-sather.jpeg",
    localPath: "public/pictures/sather/christian-mathea-sather.jpeg",
    contentType: "image/jpeg",
  },
  {
    key: "christian-mathea-sather-family",
    pathname: "family/sather/christian-mathea-sather-family.jpeg",
    localPath: "public/pictures/sather/christian-mathea-sather-family.jpeg",
    contentType: "image/jpeg",
  },
  {
    key: "mathias-otillia-sather",
    pathname: "family/sather/mathias-otillia-sather.jpeg",
    localPath: "public/pictures/sather/mathias-otillia-sather.jpeg",
    contentType: "image/jpeg",
  },
  {
    key: "bernice-sather-portrait",
    pathname: "family/sather/bernice-sather-portrait.jpeg",
    remoteUrl:
      "https://cdn.tukioswebsites.com/social/facebook/fb_3/fd8f397d-af7a-48dd-87cf-46d66d8fe936/e0c7926b76b99233a1343f93d6ec9426_2826740ab4e58dbafde71d95dc866089",
    contentType: "image/jpeg",
  },
  {
    key: "marilyn-klemetson-portrait",
    pathname: "family/sather/marilyn-klemetson-portrait.jpeg",
    remoteUrl:
      "https://cdn.tukioswebsites.com/social/facebook/fb_3/fa0db192-008f-42c8-b34b-b81d6140558d/56fd74e292ff6f31fa42d0f93245d791_2826740ab4e58dbafde71d95dc866089",
    contentType: "image/jpeg",
  },
  {
    key: "mick-sather-portrait",
    pathname: "family/sather/mick-sather-portrait.jpeg",
    remoteUrl:
      "https://www.keslingfuneralhome.net/fh_live/12400/12468/images/obituaries/6837852_fbse.jpg?cb=46083.5028475231447374",
    contentType: "image/jpeg",
  },
  {
    key: "sylvia-burtness-portrait",
    pathname: "family/sather/sylvia-burtness-portrait.jpeg",
    remoteUrl:
      "https://cdn.tukioswebsites.com/social/facebook/fb_3/778bc62b-efa1-4a3f-b443-0f380938b80c/5ad622e9ca086c49edf88ba6f6fe97e8_2826740ab4e58dbafde71d95dc866089",
    contentType: "image/jpeg",
  },
  {
    key: "john-o-juve-gravestone",
    pathname: "family/juve/john-o-juve-gravestone.jpeg",
    remoteUrl:
      "https://images.findagrave.com/photos/2009/245/41515285_125201036092.jpg",
    contentType: "image/jpeg",
  },
  {
    key: "concordia-cemetery",
    pathname: "family/juve/concordia-cemetery.jpeg",
    remoteUrl:
      "https://images.findagrave.com/photos1024/photos/2021/214/CEM2304548_a0d48c07-b56b-422c-bf7d-9dfc8e8bcca0.jpeg",
    contentType: "image/jpeg",
  },
  {
    key: "ness-lutheran-cemetery",
    pathname: "family/sather/ness-lutheran-cemetery.jpeg",
    remoteUrl:
      "https://images.findagrave.com/photos1024/photos/2010/292/CEM47131065_128756161670.jpg",
    contentType: "image/jpeg",
  },
  {
    key: "audrey-koopman-portrait",
    pathname: "family/koopman/audrey-koopman-portrait.jpeg",
    remoteUrl:
      "https://marshallradio.net/wp-content/uploads/2022/06/Audrey-Koopman.jpg",
    contentType: "image/jpeg",
  },
  {
    key: "sherman-sparks-1950",
    pathname: "family/sparks/sherman-sparks-1950.jpeg",
    remoteUrl:
      "https://mavmatrix.uta.edu/specialcollections_startelegram1950s/3600/preview.jpg",
    contentType: "image/jpeg",
  },
  {
    key: "sherman-sparks-1986",
    pathname: "family/sparks/sherman-sparks-1986.jpeg",
    remoteUrl: "http://www.sparksfamilyassn.org/pix2/pix130/2985-WN136.jpeg",
    contentType: "image/jpeg",
  },
  {
    key: "sherman-billie-sparks-1952-cornerstone",
    pathname: "family/sparks/sherman-billie-sparks-1952-cornerstone.jpeg",
    remoteUrl:
      "https://blueribbonnews.com/wp-content/uploads/2021/08/sparks-4-1024x768.jpg",
    contentType: "image/jpeg",
  },
];

async function main() {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    throw new Error("BLOB_READ_WRITE_TOKEN is not set");
  }

  const existing = await list({ prefix: "family/" });
  const existingMap = new Map(existing.blobs.map((b) => [b.pathname, b.url]));

  const manifest: Record<string, { url: string; pathname: string }> = {};

  for (const target of TARGETS) {
    const existingUrl = existingMap.get(target.pathname);
    if (existingUrl) {
      manifest[target.key] = {
        url: existingUrl,
        pathname: target.pathname,
      };
      console.log(`[skip] ${target.key} already in blob`);
      continue;
    }

    try {
      let body: Buffer;
      let contentType = target.contentType;

      if (target.localPath) {
        body = await fs.readFile(path.resolve(process.cwd(), target.localPath));
      } else if (target.remoteUrl) {
        const res = await fetch(target.remoteUrl, {
          headers: {
            "User-Agent": "sather-family-archive/1.0",
          },
          signal: AbortSignal.timeout(15000),
        });
        if (!res.ok) {
          console.warn(
            `[warn] failed to fetch ${target.key}: HTTP ${res.status}`,
          );
          continue;
        }
        const ct = res.headers.get("content-type");
        if (ct?.startsWith("image/")) {
          contentType = ct.split(";")[0];
        }
        const arr = await res.arrayBuffer();
        if (arr.byteLength < 1000) {
          console.warn(
            `[warn] suspiciously small image for ${target.key}: ${arr.byteLength}B`,
          );
          continue;
        }
        body = Buffer.from(arr);
      } else {
        continue;
      }

      const blob = await put(target.pathname, body, {
        access: "public",
        contentType,
        addRandomSuffix: false,
        allowOverwrite: true,
      });

      manifest[target.key] = {
        url: blob.url,
        pathname: blob.pathname,
      };
      console.log(`[ok] ${target.key} -> ${blob.url}`);
    } catch (err) {
      console.warn(`[warn] error uploading ${target.key}:`, err);
    }
  }

  await fs.writeFile(
    path.resolve(process.cwd(), "src/db/blob-manifest.json"),
    `${JSON.stringify(manifest, null, 2)}\n`,
    "utf8",
  );
  console.log(`Saved manifest with ${Object.keys(manifest).length} assets.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
