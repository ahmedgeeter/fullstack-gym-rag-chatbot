import { getBrands } from "@/lib/repositories/catalog";
import { respondSuccess } from "@/lib/api/response";
import { handleApiError } from "@/lib/api/errors";

export async function GET() {
  try {
    return respondSuccess(await getBrands());
  } catch (error) {
    return handleApiError(error);
  }
}
