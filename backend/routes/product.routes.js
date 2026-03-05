import { Router } from "express";
import {
  createProduct,
  deleteProduct,
  exportProductsCsv,
  getProductById,
  getProducts,
  updateProduct,
} from "../controllers/product.controller.js";
import { protect } from "../middleware/auth.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { checkSubscription } from "../middleware/subscription.middleware.js";
import {
  attachTenantFilter,
  enforceTenantBody,
  enforceTenantParam,
} from "../middleware/tenant.middleware.js";
import Product from "../models/Product.js";
import { validateBody } from "../middleware/validate.middleware.js";
import { productPayloadSchema } from "../validators/product.validators.js";

const router = Router();

router.use(protect, attachTenantFilter);

/**
 * @openapi
 * /products/export/csv:
 *   get:
 *     summary: Export tenant products as CSV
 */
router.get("/export/csv", authorizeRoles("admin", "manager"), exportProductsCsv);

/**
 * @openapi
 * /products:
 *   get:
 *     summary: List products
 *   post:
 *     summary: Create product
 */
router
  .route("/")
  .get(authorizeRoles("admin", "manager", "staff"), getProducts)
  .post(
    authorizeRoles("admin", "manager"),
    checkSubscription("products_limit"),
    validateBody(productPayloadSchema),
    enforceTenantBody,
    createProduct
  );

/**
 * @openapi
 * /products/{id}:
 *   get:
 *     summary: Get product by id
 *   put:
 *     summary: Update product
 *   delete:
 *     summary: Soft delete product
 */
router
  .route("/:id")
  .get(authorizeRoles("admin", "manager", "staff"), enforceTenantParam(Product), getProductById)
  .put(
    authorizeRoles("admin", "manager"),
    enforceTenantParam(Product),
    validateBody(productPayloadSchema),
    enforceTenantBody,
    updateProduct
  )
  .delete(authorizeRoles("admin"), enforceTenantParam(Product), deleteProduct);

export default router;
