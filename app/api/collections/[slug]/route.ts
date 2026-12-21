import { getCollectionBySlug } from "@/lib/repositories/catalog";
import { respondSuccess, respondError } from "@/lib/api/response";
import { handleApiError } from "@/lib/api/errors";

type RouteParams = { params: Promise<{ slug: string }> };

export async function GET(_: Request, { params }: RouteParams) {
  try {
    const { slug } = await params;
    const collection = await getCollectionBySlug(slug);

    if (!collection) {
      return respondError({ message: "Collection not found.", code: "NOT_FOUND" }, 404);
    }

    return respondSuccess(collection);
  } catch (error) {
    return handleApiError(error);
  }
}
