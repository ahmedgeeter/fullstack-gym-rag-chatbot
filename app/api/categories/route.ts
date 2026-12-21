import { getCategories } from "@/lib/repositories/catalog";
import { respondSuccess } from "@/lib/api/response";
import { handleApiError } from "@/lib/api/errors";

export async function GET() {
  try {
    return respondSuccess(await getCategories());
  } catch (error) {
    return handleApiError(error);
  }
}
