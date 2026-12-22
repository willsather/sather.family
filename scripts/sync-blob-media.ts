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
  // local family photos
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

  // existing remote portraits & cemeteries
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

  // norwegian ancestral churches (wikimedia commons public domain)
  {
    key: "brottum-kirke-historic",
    pathname: "family/norway/brottum-kirke-historic.jpeg",
    remoteUrl:
      "https://upload.wikimedia.org/wikipedia/commons/c/cd/Br%C3%B8ttum_krk.jpg",
    contentType: "image/jpeg",
  },
  {
    key: "ringsaker-kirke",
    pathname: "family/norway/ringsaker-kirke.jpeg",
    remoteUrl:
      "https://upload.wikimedia.org/wikipedia/commons/7/74/Ringsaker_kirke.jpg",
    contentType: "image/jpeg",
  },
  {
    key: "gamlekyrkja-vradal",
    pathname: "family/norway/gamlekyrkja-vradal.jpeg",
    remoteUrl:
      "https://upload.wikimedia.org/wikipedia/commons/0/07/Gamlekyrkja_Vr%C3%A5dal.jpg",
    contentType: "image/jpeg",
  },
  {
    key: "dal-kirke-1864",
    pathname: "family/norway/dal-kirke-1864.jpeg",
    remoteUrl:
      "https://upload.wikimedia.org/wikipedia/commons/3/39/Landskap_med_Dal_kirke.jpg",
    contentType: "image/jpeg",
  },
  {
    key: "moland-kirke-fyresdal",
    pathname: "family/norway/moland-kirke-fyresdal.jpeg",
    remoteUrl:
      "https://upload.wikimedia.org/wikipedia/commons/2/2f/Moland_kirke_og_presteg%C3%A5rd.jpeg",
    contentType: "image/jpeg",
  },

  // concordia confirmation classes, churchbooks & landmarks
  {
    key: "concordia-confirm-1898",
    pathname: "family/juve/concordia-confirm-1898.jpeg",
    remoteUrl:
      "https://www.concordianews.org/images/cc/confirmation/1898-1.jpg",
    contentType: "image/jpeg",
  },
  {
    key: "concordia-confirm-1898-book",
    pathname: "family/juve/concordia-confirm-1898-book.jpeg",
    remoteUrl:
      "https://www.concordianews.org/images/cc/confirmation/records/1898.jpg",
    contentType: "image/jpeg",
  },
  {
    key: "concordia-confirm-1899",
    pathname: "family/juve/concordia-confirm-1899.jpeg",
    remoteUrl: "https://www.concordianews.org/images/cc/confirmation/1899.jpg",
    contentType: "image/jpeg",
  },
  {
    key: "concordia-confirm-1904",
    pathname: "family/juve/concordia-confirm-1904.jpeg",
    remoteUrl: "https://www.concordianews.org/images/cc/confirmation/1904.jpg",
    contentType: "image/jpeg",
  },
  {
    key: "concordia-confirm-1904-book",
    pathname: "family/juve/concordia-confirm-1904-book.jpeg",
    remoteUrl:
      "https://www.concordianews.org/images/cc/confirmation/records/1904-1906.jpg",
    contentType: "image/jpeg",
  },
  {
    key: "old-concordia-church-1884",
    pathname: "family/juve/old-concordia-church-1884.jpeg",
    remoteUrl: "https://www.concordianews.org/images/cc/photos/pix/cc11.jpg",
    contentType: "image/jpeg",
  },
  {
    key: "kassenborg-block-1923",
    pathname: "family/juve/kassenborg-block-1923.jpeg",
    remoteUrl:
      "https://www.thefmextra.com/wp-content/uploads/2026/02/Kassenborg-Block-1923.jpg",
    contentType: "image/jpeg",
  },
  {
    key: "concordia-college-trustee-1895",
    pathname: "family/juve/concordia-college-trustee-1895.jpeg",
    remoteUrl:
      "https://digitalhorizonsonline.org/iiif/2/p16921coll17:273/full/730,/0/default.jpg",
    contentType: "image/jpeg",
  },
  {
    key: "stone-church-houston-1972",
    pathname: "family/juve/stone-church-houston-1972.jpeg",
    remoteUrl:
      "https://www.lakesnwoods.com/images7/Houston-Lutheran-Stone-1972-MNHS.jpg",
    contentType: "image/jpeg",
  },
  {
    key: "keene-lutheran-cemetery",
    pathname: "family/sather/keene-lutheran-cemetery.jpeg",
    remoteUrl:
      "https://images.findagrave.com/photos1024/photos/2011/286/CEM1528021_131864238574.jpg",
    contentType: "image/jpeg",
  },

  // sather, garden & juve gravestones
  {
    key: "carl-sather-gravestone",
    pathname: "family/sather/carl-sather-gravestone.jpeg",
    remoteUrl:
      "https://images.findagrave.com/photos/2015/294/145458313_1445544172.jpg",
    contentType: "image/jpeg",
  },
  {
    key: "bernice-sather-gravestone",
    pathname: "family/sather/bernice-sather-gravestone.jpeg",
    remoteUrl:
      "https://images.findagrave.com/photos/2020/194/114416420_b4b13005-6338-4f32-b712-57c50fb3db70.jpeg",
    contentType: "image/jpeg",
  },
  {
    key: "christian-sather-gravestone",
    pathname: "family/sather/christian-sather-gravestone.jpeg",
    remoteUrl:
      "https://images.findagrave.com/photos/2020/129/78632588_3699ca32-7ec3-4eeb-9c5d-46a250c3bdf2.jpeg",
    contentType: "image/jpeg",
  },
  {
    key: "edwin-garden-gravestone",
    pathname: "family/sather/edwin-garden-gravestone.jpeg",
    remoteUrl:
      "https://images.findagrave.com/photos/2021/266/59331945_d07019b8-49db-4258-b87f-a6303ba1facc.jpeg",
    contentType: "image/jpeg",
  },
  {
    key: "johannes-garden-gravestone",
    pathname: "family/sather/johannes-garden-gravestone.jpeg",
    remoteUrl:
      "https://images.findagrave.com/photos/2021/266/59331821_347e4c00-096e-496b-996a-6131340a1e27.jpeg",
    contentType: "image/jpeg",
  },
  {
    key: "gordon-juve-gravestone",
    pathname: "family/juve/gordon-juve-gravestone.jpeg",
    remoteUrl:
      "https://images.findagrave.com/photos/2009/231/40918054_125083424644.jpg",
    contentType: "image/jpeg",
  },
  {
    key: "alden-juve-gravestone",
    pathname: "family/juve/alden-juve-gravestone.jpeg",
    remoteUrl:
      "https://images.findagrave.com/photos/2009/233/41003447_125099642215.jpg",
    contentType: "image/jpeg",
  },
  {
    key: "andreas-kassenborg-gravestone",
    pathname: "family/juve/andreas-kassenborg-gravestone.jpeg",
    remoteUrl:
      "https://images.findagrave.com/photos/2010/248/58265687_128381197079.jpg",
    contentType: "image/jpeg",
  },
  {
    key: "torgrim-morken-gravestone",
    pathname: "family/juve/torgrim-morken-gravestone.jpeg",
    remoteUrl:
      "https://images.findagrave.com/photos/2010/179/54285362_127785459010.jpg",
    contentType: "image/jpeg",
  },
  {
    key: "peder-boen-gravestone",
    pathname: "family/juve/peder-boen-gravestone.jpeg",
    remoteUrl:
      "https://images.findagrave.com/photos/2019/141/51749217_3ec0cebf-c1de-4f2c-aa24-27e555e43526.jpeg",
    contentType: "image/jpeg",
  },
  {
    key: "gunhild-juve-gravestone",
    pathname: "family/juve/gunhild-juve-gravestone.jpeg",
    remoteUrl:
      "https://images.findagrave.com/photos/2021/262/153959835_fd324f64-c0cd-42ec-8eea-dd4666b4043b.jpeg",
    contentType: "image/jpeg",
  },

  // koopman, heathfield, luschen, bohlken, visser, panichi & rutar photos/gravestones
  {
    key: "siefke-margaretha-bohlken-portrait",
    pathname: "family/koopman/siefke-margaretha-bohlken-portrait.jpeg",
    remoteUrl: "https://iagenweb.org/plymouth/Photos/BohlkenSiefkecouple.jpg",
    contentType: "image/jpeg",
  },
  {
    key: "william-koopman-gravestone",
    pathname: "family/koopman/william-koopman-gravestone.jpeg",
    remoteUrl:
      "https://images.findagrave.com/photos/2013/55/47504599_136182663900.jpg",
    contentType: "image/jpeg",
  },
  {
    key: "margaret-koopman-gravestone",
    pathname: "family/koopman/margaret-koopman-gravestone.jpeg",
    remoteUrl:
      "https://images.findagrave.com/photos/2010/333/47504596_129113329495.jpg",
    contentType: "image/jpeg",
  },
  {
    key: "henry-koopman-gravestone",
    pathname: "family/koopman/henry-koopman-gravestone.jpeg",
    remoteUrl:
      "https://images.findagrave.com/photos/2010/333/47504594_129113310763.jpg",
    contentType: "image/jpeg",
  },
  {
    key: "charles-heathfield-gravestone",
    pathname: "family/koopman/charles-heathfield-gravestone.jpeg",
    remoteUrl:
      "https://images.findagrave.com/photos/2011/170/47504155_130862374506.jpg",
    contentType: "image/jpeg",
  },
  {
    key: "jane-heathfield-gravestone",
    pathname: "family/koopman/jane-heathfield-gravestone.jpeg",
    remoteUrl:
      "https://images.findagrave.com/photos/2010/329/47504158_129080668355.jpg",
    contentType: "image/jpeg",
  },
  {
    key: "gerhard-luschen-gravestone",
    pathname: "family/koopman/gerhard-luschen-gravestone.jpeg",
    remoteUrl:
      "https://images.findagrave.com/photos/2011/173/70201206_130884709825.jpg",
    contentType: "image/jpeg",
  },
  {
    key: "mary-luschen-gravestone",
    pathname: "family/koopman/mary-luschen-gravestone.jpeg",
    remoteUrl:
      "https://images.findagrave.com/photos/2011/173/70201139_130884186796.jpg",
    contentType: "image/jpeg",
  },
  {
    key: "isaac-visser-gravestone",
    pathname: "family/koopman/isaac-visser-gravestone.jpeg",
    remoteUrl:
      "https://images.findagrave.com/photos/2018/216/76696104_4f25d9ed-7632-4e23-bf8f-b4c5d2d20440.jpeg",
    contentType: "image/jpeg",
  },
  {
    key: "bastiana-visser-gravestone",
    pathname: "family/koopman/bastiana-visser-gravestone.jpeg",
    remoteUrl:
      "https://images.findagrave.com/photos/2018/216/76696121_21438ab7-1e4c-4198-b561-79b575994048.jpeg",
    contentType: "image/jpeg",
  },
  {
    key: "peter-panichi-portrait",
    pathname: "family/rutar/peter-panichi-portrait.jpeg",
    remoteUrl:
      "https://cdn.tukioswebsites.com/social/facebook/fb_3/ed5873ef-263b-474d-87d5-cb916ca5a456/68d1500d593a849dc25ecb5aa25dc56d_2826740ab4e58dbafde71d95dc866089",
    contentType: "image/jpeg",
  },
  {
    key: "margaret-rutar-hermann-portrait",
    pathname: "family/rutar/margaret-rutar-hermann-portrait.jpeg",
    remoteUrl:
      "https://cdn.tukioswebsites.com/social/facebook/fb_3/bc070a09-8f6e-4f4f-988f-5e33eed72c7c/3120c547b29ed58bb0cc5273cb55d15b_2826740ab4e58dbafde71d95dc866089",
    contentType: "image/jpeg",
  },
  {
    key: "steve-jasper-portrait",
    pathname: "family/koopman/steve-jasper-portrait.jpeg",
    remoteUrl:
      "https://cdn.tukioswebsites.com/social/facebook/fb_3/6bbbcc48-19c4-46fb-8cb7-a403e5788227/7cbd8be57c9456d3ff8b63a0930c513b_0109e61f1c9fb73fcd4c638dbbd14664",
    contentType: "image/jpeg",
  },

  // sparks archival portraits, 1950 nara census sheets & ky settlement map
  {
    key: "sparks-1950-census-rockwall",
    pathname: "family/sparks/sparks-1950-census-rockwall.jpeg",
    remoteUrl:
      "https://nara-1950-census.s3.amazonaws.com/1950census/43290879-Texas/43290879-Texas-187531/43290879-Texas-187531-0007.jpg",
    contentType: "image/jpeg",
  },
  {
    key: "sparks-1950-census-urbana",
    pathname: "family/sparks/sparks-1950-census-urbana.jpeg",
    remoteUrl:
      "https://nara-1950-census.s3.amazonaws.com/1950census/43290879-Illinois/43290879-Illinois-016835/43290879-Illinois-016835-0018.jpg",
    contentType: "image/jpeg",
  },
  {
    key: "bateman-sparks-portrait",
    pathname: "family/sparks/bateman-sparks-portrait.jpeg",
    remoteUrl: "https://sparksfamilyassn.org/pix2/pix080/1835-WN095Cover.jpeg",
    contentType: "image/jpeg",
  },
  {
    key: "catherine-habermeir-portrait",
    pathname: "family/sparks/catherine-habermeir-portrait.jpeg",
    remoteUrl: "https://sparksfamilyassn.org/pix2/pix140/3152-WN140.jpeg",
    contentType: "image/jpeg",
  },
  {
    key: "ernest-sparks-brothers-portrait",
    pathname: "family/sparks/ernest-sparks-brothers-portrait.jpeg",
    remoteUrl: "https://sparksfamilyassn.org/pix2/pix140/3153-WN140.jpeg",
    contentType: "image/jpeg",
  },
  {
    key: "hannah-sparks-christy-portrait",
    pathname: "family/sparks/hannah-sparks-christy-portrait.jpeg",
    remoteUrl: "https://sparksfamilyassn.org/pix2/pix140/3129-WN140Cover.jpeg",
    contentType: "image/jpeg",
  },
  {
    key: "isaac-sparks-family-portrait",
    pathname: "family/sparks/isaac-sparks-family-portrait.jpeg",
    remoteUrl: "https://sparksfamilyassn.org/pix2/pix140/3155-WN140.jpeg",
    contentType: "image/jpeg",
  },
  {
    key: "walter-sparks-ky-map",
    pathname: "family/sparks/walter-sparks-ky-map.jpeg",
    remoteUrl: "https://sparksfamilyassn.org/pix2/pix140/3134-WN140.jpeg",
    contentType: "image/jpeg",
  },
  {
    key: "col-richard-sparks-jr-portrait",
    pathname: "family/sparks/col-richard-sparks-jr-portrait.jpeg",
    remoteUrl: "https://sparksfamilyassn.org/pix2/pix080/1671-WN087Cover.jpeg",
    contentType: "image/jpeg",
  },
];

async function main() {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    throw new Error("BLOB_READ_WRITE_TOKEN is not set");
  }

  const existing = await list({ prefix: "family/", limit: 1000 });
  const existingMap = new Map(existing.blobs.map((b) => [b.pathname, b.url]));

  const manifest: Record<string, { url: string; pathname: string }> = {};

  for (const target of TARGETS) {
    const existingUrl = existingMap.get(target.pathname);
    if (existingUrl) {
      manifest[target.key] = {
        url: existingUrl,
        pathname: target.pathname,
      };
      console.log(`[skip] ${target.key}`);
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
            "User-Agent": "sather-family-archive/1.0 (https://sather.family)",
          },
          signal: AbortSignal.timeout(20000),
        });
        if (!res.ok) {
          console.warn(`[warn] failed ${target.key}: HTTP ${res.status}`);
          continue;
        }
        const ct = res.headers.get("content-type");
        if (ct?.startsWith("image/")) {
          contentType = ct.split(";")[0];
        }
        const arr = await res.arrayBuffer();
        if (arr.byteLength < 1000) {
          console.warn(`[warn] too small ${target.key}: ${arr.byteLength}B`);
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
      console.log(`[ok] ${target.key}`);
    } catch (err) {
      console.warn(`[warn] error ${target.key}:`, err);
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
