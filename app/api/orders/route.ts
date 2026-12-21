import { orderQuerySchema } from "@/lib/validators/orders";
import { respondError, respondSuccess } from "@/lib/api/response";
import { handleApiError } from "@/lib/api/errors";
import { findOrder } from "@/lib/repositories/orders";

export async function GET(request: Request) {
  try {
    const searchParams = new URL(request.url).searchParams;
    const query = orderQuerySchema.parse(Object.fromEntries(searchParams.entries()));
    const order = await findOrder(query.orderNumber, query.email);

    if (!order) {
      return respondError({ message: "Order not found.", code: "NOT_FOUND" }, 404);
    }

    return respondSuccess(order);
  } catch (error) {
    return handleApiError(error);
  }
}
