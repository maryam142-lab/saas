import { Router } from "express";
import {
  createSale,
  downloadSaleInvoice,
  emailSaleInvoice,
  exportSalesCsv,
  getSales,
} from "../controllers/sale.controller.js";
import { protect } from "../middleware/auth.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { validateBody } from "../middleware/validate.middleware.js";
import { createSaleSchema, emailInvoiceSchema } from "../validators/sale.validators.js";

const router = Router();

router.use(protect);

/**
 * @openapi
 * /sales:
 *   get:
 *     summary: List tenant sales
 *   post:
 *     summary: Create a sale
 */
router.route("/")
  .get(authorizeRoles("admin", "manager", "staff"), getSales)
  .post(authorizeRoles("admin", "manager", "staff"), validateBody(createSaleSchema), createSale);

/**
 * @openapi
 * /sales/export/csv:
 *   get:
 *     summary: Export sales as CSV
 */
router.get("/export/csv", authorizeRoles("admin", "manager"), exportSalesCsv);

/**
 * @openapi
 * /sales/{id}/invoice:
 *   get:
 *     summary: Download invoice PDF for a sale
 */
router.get("/:saleId/invoice", authorizeRoles("admin", "manager", "staff"), downloadSaleInvoice);
router.post(
  "/:saleId/invoice/email",
  authorizeRoles("admin", "manager", "staff"),
  validateBody(emailInvoiceSchema),
  emailSaleInvoice
);

export default router;
