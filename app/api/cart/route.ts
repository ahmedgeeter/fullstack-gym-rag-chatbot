import { respondSuccess } from "@/lib/api/response";
import { handleApiError } from "@/lib/api/errors";
import { cartItemSchema } from "@/lib/validators/cart";
import { getOrCreateCartToken } from "@/lib/utils/cart";
import { ensureCart, setCartItem } from "@/lib/repositories/cart";

/** Return the visitor's cart, creating it on the first visit. */
export async function POST() {
  try {
    const { token, isNew } = await getOrCreateCartToken();
    return respondSuccess(await ensureCart(token), null, isNew ? 201 : 200);
  } catch (error) {
    return handleApiError(error);
  }
}

/** Put a product in the cart, or change its quantity. */
export async function PATCH(request: Request) {
  try {
    const { productId, quantity } = cartItemSchema.parse(await request.json());
    const { token } = await getOrCreateCartToken();
    return respondSuccess(await setCartItem(token, productId, quantity));
  } catch (error) {
    return handleApiError(error);
  }
}
