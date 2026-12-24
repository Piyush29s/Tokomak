import { catalogue } from "@/data/catalogue";
import { getAllModels, getAllProviders } from "@/lib/catalogue";

export function GET() {
  return Response.json(
    {
      data: {
        version: catalogue.version,
        verifiedOn: catalogue.verifiedOn,
        currency: catalogue.currency,
        tokenUnit: catalogue.tokenUnit,
        providers: getAllProviders(),
        models: getAllModels().filter((m) => m.availability === "available"),
      },
    },
    { headers: { "Cache-Control": "public, max-age=300, s-maxage=3600" } },
  );
}
